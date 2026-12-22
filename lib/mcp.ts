import { McpServer } from "@modelcontextprotocol/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { books, FORMATS } from "@/db/schema";
import { bookToInput, validateBookFields, validateReadFields } from "./books";
import { type CoverChange, deleteRead, fillFromSource, logRead, saveBook, updateReadFields } from "./log";
import { downloadCover, getWork, searchBooks } from "./openlibrary";
import { getBook, listBooks, readingStats, usedGenres } from "./queries";

const INSTRUCTIONS = `NextRead is a personal reading log. A book is stored once (title + author,
ignoring case, identify it) and each time it was finished is a read with a date and a format.

Rules to keep:
- Genre is the owner's own way of sorting books and drives their charts. Prefer a genre they
  already use (list_genres); only make up a new one if asked. Never copy Open Library subjects
  into genre without being asked.
- To add details from Open Library, use search_open_library, pick the match that is clearly the
  same book, then apply_open_library_match. It only fills empty fields, so it's safe to apply.
  If no match is clearly the same book, skip it and say so rather than guessing.
- Dates are ISO (YYYY-MM-DD).`;

const ok = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] });
const fail = (message: string) => ({ content: [{ type: "text" as const, text: message }], isError: true });

const id = z.number().int().positive();
const isoDate = z.string().describe("ISO date, YYYY-MM-DD");
const format = z.enum(FORMATS);

/** A fresh server per request: the app keeps no MCP session state. */
export function createNextReadServer(): McpServer {
  const server = new McpServer({ name: "nextread", version: "1.0.0" }, { instructions: INSTRUCTIONS });

  server.registerTool(
    "list_books",
    {
      title: "List books",
      description:
        "Books in the log with their reads, by title. Filter by text in the title or author, or to books never matched to Open Library.",
      inputSchema: z.object({
        query: z.string().optional().describe("Text to find in the title or author"),
        unmatched: z.boolean().optional().describe("Only books never matched to Open Library"),
        limit: z.number().int().min(1).max(200).optional().describe("Default 50"),
        offset: z.number().int().min(0).optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async (args) => ok(listBooks(args)),
  );

  server.registerTool(
    "get_book",
    {
      title: "Get a book",
      description: "Everything stored about one book, including its description and reads.",
      inputSchema: z.object({ bookId: id }),
      annotations: { readOnlyHint: true },
    },
    async ({ bookId }) => {
      const book = getBook(bookId);
      return book ? ok(book) : fail(`No book ${bookId}`);
    },
  );

  server.registerTool(
    "list_genres",
    {
      title: "List genres",
      description: "The genres the owner already uses.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    async () => ok(usedGenres()),
  );

  server.registerTool(
    "reading_stats",
    {
      title: "Reading stats",
      description: "Counts of reads by genre, format and year, and pages read. Optionally for one year.",
      inputSchema: z.object({ year: z.number().int().min(1000).max(9999).optional() }),
      annotations: { readOnlyHint: true },
    },
    async ({ year }) => ok(readingStats(year)),
  );

  server.registerTool(
    "search_open_library",
    {
      title: "Search Open Library",
      description:
        "Search Open Library by ISBN, or by title and author. Returns possible matches; pass the right one's openLibraryKey to apply_open_library_match.",
      inputSchema: z.object({
        title: z.string().optional(),
        author: z.string().optional(),
        isbn: z.string().optional(),
      }),
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ title = "", author = "", isbn = "" }) => {
      if (!title.trim() && !isbn.trim()) return fail("Give a title or an ISBN");
      try {
        return ok(await searchBooks({ title, author, isbn }));
      } catch {
        return fail("Couldn't reach Open Library");
      }
    },
  );

  server.registerTool(
    "apply_open_library_match",
    {
      title: "Apply an Open Library match",
      description:
        "Fill in a book's missing author, ISBN, page count, year, description and cover from an Open Library work. Only empty fields are filled and genre is never set. Returns which fields were filled, and the work's subjects in case the owner wants one as a genre.",
      inputSchema: z.object({
        bookId: id,
        openLibraryKey: z.string().describe('The work key from search_open_library, e.g. "/works/OL893414W"'),
        isbn: z.string().optional().describe("The edition's ISBN, if known"),
      }),
      annotations: { openWorldHint: true, idempotentHint: true },
    },
    async ({ bookId, openLibraryKey, isbn }) => {
      const book = db.select().from(books).where(eq(books.id, bookId)).get();
      if (!book) return fail(`No book ${bookId}`);
      let work;
      try {
        work = await getWork(openLibraryKey, isbn);
      } catch {
        return fail("Couldn't reach Open Library");
      }
      if (!work) return fail(`Open Library has no work ${openLibraryKey}`);

      let cover: CoverChange = { kind: "keep" };
      let coverError: string | undefined;
      if (work.coverId) {
        try {
          cover = { kind: "set", ...(await downloadCover(work.coverId)) };
        } catch {
          coverError = "The cover couldn't be downloaded; the other details were still applied.";
        }
      }
      const found = validateBookFields({
        title: book.title,
        author: work.author,
        genre: "",
        isbn: work.isbn,
        pageCount: work.pageCount,
        publishedYear: work.publishedYear,
        description: work.description,
        openLibraryKey: work.openLibraryKey,
      });
      if (!found.ok) return fail(found.errors.join("; "));
      const filled = db.transaction((tx) => fillFromSource(tx, book, found.book, cover));
      return ok({ bookId, matched: `${work.title} by ${work.author}`, filled, subjects: work.subjects, coverError });
    },
  );

  server.registerTool(
    "log_read",
    {
      title: "Log a read",
      description:
        "Record finishing a book. If a book with the same title and author is already logged, this adds another read of it.",
      inputSchema: z.object({
        title: z.string(),
        author: z.string().optional(),
        dateFinished: isoDate,
        format,
        genre: z.string().optional().describe("Prefer one from list_genres"),
      }),
    },
    async ({ title, author = "", dateFinished, format, genre = "" }) => {
      const book = validateBookFields({ title, author, genre });
      const read = validateReadFields(dateFinished, format);
      if (!book.ok || !read.ok) return fail([...(book.ok ? [] : book.errors), ...(read.ok ? [] : read.errors)].join("; "));
      const result = db.transaction((tx) => logRead(tx, book.book, read.read));
      return ok(result);
    },
  );

  server.registerTool(
    "update_book",
    {
      title: "Edit a book",
      description:
        "Change a book's title, author, genre or details, for all its reads. Omit a field to keep it; pass null to clear it. Renaming it to a book already logged merges the two.",
      inputSchema: z.object({
        bookId: id,
        title: z.string().optional(),
        author: z.string().nullable().optional(),
        genre: z.string().nullable().optional(),
        isbn: z.string().nullable().optional(),
        pageCount: z.number().int().nullable().optional(),
        publishedYear: z.number().int().nullable().optional(),
        description: z.string().nullable().optional(),
      }),
      annotations: { idempotentHint: true },
    },
    async ({ bookId, ...patch }) => {
      const current = db.select().from(books).where(eq(books.id, bookId)).get();
      if (!current) return fail(`No book ${bookId}`);
      const input = bookToInput(current);
      for (const [k, v] of Object.entries(patch)) {
        if (v !== undefined) Object.assign(input, { [k]: v === null ? "" : String(v) });
      }
      const book = validateBookFields(input);
      if (!book.ok) return fail(book.errors.join("; "));
      const savedAs = db.transaction((tx) => saveBook(tx, bookId, book.book));
      return ok({ bookId: savedAs, mergedInto: savedAs !== bookId ? savedAs : undefined });
    },
  );

  server.registerTool(
    "update_read",
    {
      title: "Edit a read",
      description: "Change when a read was finished, or its format.",
      inputSchema: z.object({ readId: id, dateFinished: isoDate.optional(), format: format.optional() }),
      annotations: { idempotentHint: true },
    },
    async ({ readId, dateFinished, format }) => {
      const read = validateReadFields(dateFinished ?? "2000-01-01", format ?? "Book");
      if (!read.ok) return fail(read.errors.join("; "));
      const patch = {
        ...(dateFinished !== undefined && { dateFinished: read.read.dateFinished }),
        ...(format !== undefined && { format: read.read.format }),
      };
      const found = db.transaction((tx) => updateReadFields(tx, readId, patch));
      return found ? ok({ readId, ...patch }) : fail(`No read ${readId}`);
    },
  );

  server.registerTool(
    "delete_read",
    {
      title: "Delete a read",
      description: "Delete one read. If it was the book's last read, the book is deleted too.",
      inputSchema: z.object({ readId: id }),
      annotations: { destructiveHint: true },
    },
    async ({ readId }) => {
      db.transaction((tx) => deleteRead(tx, readId));
      return ok({ deleted: readId });
    },
  );

  return server;
}

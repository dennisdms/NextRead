import { and, count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { type Book, books, covers, reads } from "@/db/schema";
import type { BookFields, ReadFields } from "./books";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** What to do with a book's cover when saving it. */
export type CoverChange =
  | { kind: "keep" }
  | { kind: "remove" }
  | { kind: "set"; bytes: Buffer; mimeType: string };

function applyCover(tx: Tx, bookId: number, cover: CoverChange, onlyIfMissing = false) {
  if (cover.kind === "remove") {
    tx.delete(covers).where(eq(covers.bookId, bookId)).run();
  } else if (cover.kind === "set") {
    const row = { bookId, bytes: cover.bytes, mimeType: cover.mimeType };
    if (onlyIfMissing) tx.insert(covers).values(row).onConflictDoNothing().run();
    else tx.insert(covers).values(row).onConflictDoUpdate({ target: covers.bookId, set: row }).run();
  }
}

const DETAILS = ["genre", "isbn", "pageCount", "publishedYear", "description", "openLibraryKey"] as const;

/** Gives an existing book the genre and details it doesn't have yet. */
function fillMissing(tx: Tx, existing: Book, from: BookFields) {
  const missing: Partial<BookFields> = {};
  for (const k of DETAILS) {
    if (existing[k] === null && from[k] !== null) Object.assign(missing, { [k]: from[k] });
  }
  if (Object.keys(missing).length > 0) tx.update(books).set(missing).where(eq(books.id, existing.id)).run();
}

// Title + author identify a book, ignoring case and surrounding spaces.
function findBook(tx: Tx, title: string, author: string | null) {
  return tx
    .select()
    .from(books)
    .where(
      and(
        sql`lower(trim(${books.title})) = lower(trim(${title}))`,
        sql`lower(trim(coalesce(${books.author}, ''))) = lower(trim(${author ?? ""}))`,
      ),
    )
    .get();
}

/**
 * Logs a read, adding it to the book with the same title and author if there
 * is one. An existing book keeps its genre, details and cover, and only gains
 * the ones it didn't have.
 */
export function logRead(
  tx: Tx,
  book: BookFields,
  read: ReadFields,
  cover: CoverChange = { kind: "keep" },
): { bookId: number; title: string; reread: boolean } {
  const existing = findBook(tx, book.title, book.author);
  let bookId: number;
  if (existing) {
    bookId = existing.id;
    fillMissing(tx, existing, book);
  } else {
    bookId = tx.insert(books).values(book).returning({ id: books.id }).get().id;
  }
  applyCover(tx, bookId, cover, existing !== undefined);
  tx.insert(reads).values({ ...read, bookId }).run();
  return { bookId, title: existing?.title ?? book.title, reread: existing !== undefined };
}

/**
 * Saves a read's date and format, and its book's title, author, genre, details
 * and cover, which every read of that book shares.
 *
 * Renaming a book to one already logged moves all its reads onto that book, so
 * a title + author is never two books. That book keeps what it has, as when
 * logging a reread, and only gains what it was missing.
 * Returns false if there's no such read.
 */
export function updateRead(
  tx: Tx,
  readId: number,
  book: BookFields,
  read: ReadFields,
  cover: CoverChange = { kind: "keep" },
): boolean {
  const current = tx.select().from(reads).where(eq(reads.id, readId)).get();
  if (!current) return false;
  tx.update(reads).set(read).where(eq(reads.id, readId)).run();

  const bookId = current.bookId;
  const other = findBook(tx, book.title, book.author);
  if (other && other.id !== bookId) {
    tx.update(reads).set({ bookId: other.id }).where(eq(reads.bookId, bookId)).run();
    // Bring the cover along if the other book has none, before this one goes.
    tx.run(sql`INSERT OR IGNORE INTO covers (book_id, bytes, mime_type)
      SELECT ${other.id}, bytes, mime_type FROM covers WHERE book_id = ${bookId}`);
    tx.delete(books).where(eq(books.id, bookId)).run();
    fillMissing(tx, other, book);
    if (cover.kind === "set") applyCover(tx, other.id, cover, true);
    return true;
  }
  tx.update(books).set(book).where(eq(books.id, bookId)).run();
  applyCover(tx, bookId, cover);
  return true;
}

/** Deletes a read, and its book with it if that was the book's last read. */
export function deleteRead(tx: Tx, readId: number): void {
  const current = tx.select().from(reads).where(eq(reads.id, readId)).get();
  if (!current) return;
  tx.delete(reads).where(eq(reads.id, readId)).run();
  const left = tx.select({ n: count() }).from(reads).where(eq(reads.bookId, current.bookId)).get();
  if (!left?.n) tx.delete(books).where(eq(books.id, current.bookId)).run();
}

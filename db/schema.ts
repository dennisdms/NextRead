import { blob, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const FORMATS = ["Book", "Audiobook"] as const;
export type Format = (typeof FORMATS)[number];

/** A work: one row however many times it's read. Title + author identify it. */
export const books = sqliteTable("books", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  author: text("author"),
  genre: text("genre"),
  isbn: text("isbn"),
  pageCount: integer("page_count"),
  publishedYear: integer("published_year"),
  description: text("description"),
  // Open Library's work key, e.g. "/works/OL893414W", so it can be looked up again.
  openLibraryKey: text("open_library_key"),
});

/** A book's cover image, kept apart so listing books doesn't load image bytes. */
export const covers = sqliteTable("covers", {
  bookId: integer("book_id")
    .primaryKey()
    .references(() => books.id, { onDelete: "cascade" }),
  bytes: blob("bytes", { mode: "buffer" }).notNull(),
  mimeType: text("mime_type").notNull(),
});

/** One time a book was finished. */
export const reads = sqliteTable("reads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  bookId: integer("book_id")
    .notNull()
    .references(() => books.id, { onDelete: "cascade" }),
  // ISO date (YYYY-MM-DD), so string order is date order.
  dateFinished: text("date_finished").notNull(),
  format: text("format", { enum: FORMATS }).notNull(),
});

export type Book = typeof books.$inferSelect;
export type NewBook = typeof books.$inferInsert;
export type Read = typeof reads.$inferSelect;

import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const FORMATS = ["Book", "Audiobook"] as const;
export type Format = (typeof FORMATS)[number];

export const books = sqliteTable("books", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  // ISO date (YYYY-MM-DD), so string order is date order.
  dateFinished: text("date_finished").notNull(),
  title: text("title").notNull(),
  author: text("author"),
  genre: text("genre"),
  format: text("format", { enum: FORMATS }).notNull(),
});

export type Book = typeof books.$inferSelect;
export type NewBook = typeof books.$inferInsert;

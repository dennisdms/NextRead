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

/** Someone who can log in. Created and reset in the container: `node scripts/users.mjs`. */
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  // "<salt hex>:<scrypt hex>", written by scripts/users.mjs.
  passwordHash: text("password_hash").notNull(),
});

/** A logged-in browser. Only the SHA-256 of the cookie's token is stored. */
export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  // Unix milliseconds.
  expiresAt: integer("expires_at").notNull(),
});

/** An MCP client that registered itself (OAuth dynamic client registration). */
export const oauthClients = sqliteTable("oauth_clients", {
  clientId: text("client_id").primaryKey(),
  name: text("name").notNull(),
  // JSON array of loopback URLs, e.g. ["http://localhost:54212/callback"].
  redirectUris: text("redirect_uris").notNull(),
  // Unix milliseconds.
  createdAt: integer("created_at").notNull(),
});

/** A one-time OAuth authorization code, swapped for a token at /token. Only its SHA-256 is stored. */
export const oauthCodes = sqliteTable("oauth_codes", {
  codeHash: text("code_hash").primaryKey(),
  clientId: text("client_id")
    .notNull()
    .references(() => oauthClients.clientId, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  redirectUri: text("redirect_uri").notNull(),
  // PKCE: base64url SHA-256 of the client's code verifier.
  codeChallenge: text("code_challenge").notNull(),
  // Unix milliseconds.
  expiresAt: integer("expires_at").notNull(),
});

/** A bearer token for /mcp, issued at /token to an authorized client. Only its SHA-256 is stored. */
export const apiTokens = sqliteTable("api_tokens", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  // The client's name when it was authorized, e.g. "Claude Code".
  name: text("name").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  // Unix milliseconds.
  createdAt: integer("created_at").notNull(),
  lastUsedAt: integer("last_used_at"),
});

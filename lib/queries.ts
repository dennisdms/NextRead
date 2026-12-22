import { and, asc, count, eq, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { books, covers, reads } from "@/db/schema";
import type { Slice } from "@/app/Charts";

/** A read with its book's details: one row of the reading log. */
export type LogEntry = Awaited<ReturnType<typeof allReads>>[number];

const entryColumns = {
  id: reads.id,
  bookId: reads.bookId,
  dateFinished: reads.dateFinished,
  format: reads.format,
  title: books.title,
  author: books.author,
  genre: books.genre,
};

export function allReads() {
  return db
    .select(entryColumns)
    .from(reads)
    .innerJoin(books, eq(reads.bookId, books.id))
    .orderBy(asc(reads.dateFinished), asc(reads.id))
    .all();
}

/** A read with everything the edit form shows about its book. */
export function readById(id: number) {
  return db
    .select({
      ...entryColumns,
      isbn: books.isbn,
      pageCount: books.pageCount,
      publishedYear: books.publishedYear,
      description: books.description,
      openLibraryKey: books.openLibraryKey,
      hasCover: sql<number>`${covers.bookId} IS NOT NULL`,
    })
    .from(reads)
    .innerJoin(books, eq(reads.bookId, books.id))
    .leftJoin(covers, eq(covers.bookId, books.id))
    .where(eq(reads.id, id))
    .get();
}

export function usedGenres(): string[] {
  return db
    .selectDistinct({ genre: books.genre })
    .from(books)
    .where(isNotNull(books.genre))
    .orderBy(asc(books.genre))
    .all()
    .map((r) => r.genre!);
}

export function countBy<T>(items: T[], key: (item: T) => string): Slice[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return [...counts].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

const bookColumns = {
  id: books.id,
  title: books.title,
  author: books.author,
  genre: books.genre,
  isbn: books.isbn,
  pageCount: books.pageCount,
  publishedYear: books.publishedYear,
  openLibraryKey: books.openLibraryKey,
  hasCover: sql<number>`${covers.bookId} IS NOT NULL`.mapWith(Boolean),
};

/**
 * Books with their reads, by title. `query` matches title or author; `unmatched`
 * keeps only books never matched to Open Library.
 */
export function listBooks({
  query,
  unmatched = false,
  limit = 50,
  offset = 0,
}: { query?: string; unmatched?: boolean; limit?: number; offset?: number }) {
  const where = and(
    query
      ? or(
          sql`lower(${books.title}) LIKE ${`%${query.toLowerCase()}%`}`,
          sql`lower(coalesce(${books.author}, '')) LIKE ${`%${query.toLowerCase()}%`}`,
        )
      : undefined,
    unmatched ? isNull(books.openLibraryKey) : undefined,
  );
  const total = db.select({ n: count() }).from(books).where(where).get()?.n ?? 0;
  const rows = db
    .select(bookColumns)
    .from(books)
    .leftJoin(covers, eq(covers.bookId, books.id))
    .where(where)
    .orderBy(asc(books.title), asc(books.id))
    .limit(limit)
    .offset(offset)
    .all();
  const readsOf = readsByBook(rows.map((r) => r.id));
  return { total, books: rows.map((b) => ({ ...b, reads: readsOf.get(b.id) ?? [] })) };
}

/** One book with everything stored about it, or undefined. */
export function getBook(id: number) {
  const book = db
    .select({ ...bookColumns, description: books.description })
    .from(books)
    .leftJoin(covers, eq(covers.bookId, books.id))
    .where(eq(books.id, id))
    .get();
  return book && { ...book, reads: readsByBook([id]).get(id) ?? [] };
}

function readsByBook(bookIds: number[]) {
  const out = new Map<number, { readId: number; dateFinished: string; format: string }[]>();
  if (bookIds.length === 0) return out;
  const rows = db
    .select()
    .from(reads)
    .where(inArray(reads.bookId, bookIds))
    .orderBy(asc(reads.dateFinished), asc(reads.id))
    .all();
  for (const r of rows) {
    const list = out.get(r.bookId) ?? [];
    list.push({ readId: r.id, dateFinished: r.dateFinished, format: r.format });
    out.set(r.bookId, list);
  }
  return out;
}

/** Counts of reads by genre, format and year, optionally for one year. */
export function readingStats(year?: number) {
  const entries = allReads().filter((e) => year === undefined || e.dateFinished.startsWith(`${year}-`));
  const pages = db
    .select({ bookId: books.id, pageCount: books.pageCount })
    .from(books)
    .all()
    .reduce((m, b) => m.set(b.bookId, b.pageCount), new Map<number, number | null>());
  return {
    reads: entries.length,
    books: new Set(entries.map((e) => e.bookId)).size,
    pagesRead: entries.reduce((sum, e) => sum + (pages.get(e.bookId) ?? 0), 0),
    readsWithoutPageCount: entries.filter((e) => !pages.get(e.bookId)).length,
    byGenre: countBy(entries, (e) => e.genre ?? "(no genre)"),
    byFormat: countBy(entries, (e) => e.format),
    byYear: countBy(entries, (e) => e.dateFinished.slice(0, 4)).sort((a, b) => a.name.localeCompare(b.name)),
  };
}

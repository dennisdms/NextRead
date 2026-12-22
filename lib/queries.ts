import { asc, eq, isNotNull, sql } from "drizzle-orm";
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

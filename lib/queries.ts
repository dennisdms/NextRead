import { asc, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { books } from "@/db/schema";
import type { Slice } from "@/app/Charts";

export function allBooks() {
  return db.select().from(books).orderBy(asc(books.dateFinished), asc(books.id)).all();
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

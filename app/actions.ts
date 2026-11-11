"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { books } from "@/db/schema";
import { type BookInput, validateBook } from "@/lib/books";
import { parseBooksCsv, type SkippedRow } from "@/lib/csv";

export type BookFormState = { errors: string[]; values?: BookInput; saved?: number };

function readBookForm(formData: FormData): BookInput {
  const str = (k: string) => String(formData.get(k) ?? "");
  return {
    date: str("date"),
    title: str("title"),
    author: str("author"),
    genre: str("genre"),
    format: str("format"),
  };
}

export async function addBook(prev: BookFormState, formData: FormData): Promise<BookFormState> {
  const values = readBookForm(formData);
  const result = validateBook(values);
  if (!result.ok) return { errors: result.errors, values };
  db.insert(books).values(result.book).run();
  revalidatePath("/");
  return { errors: [], saved: (prev.saved ?? 0) + 1 };
}

export async function updateBook(
  id: number,
  _prev: BookFormState,
  formData: FormData,
): Promise<BookFormState> {
  const values = readBookForm(formData);
  const result = validateBook(values);
  if (!result.ok) return { errors: result.errors, values };
  db.update(books).set(result.book).where(eq(books.id, id)).run();
  revalidatePath("/");
  redirect("/");
}

export async function deleteBook(id: number): Promise<void> {
  db.delete(books).where(eq(books.id, id)).run();
  revalidatePath("/");
}

export type ImportState =
  | { status: "idle" }
  | { status: "error"; error: string }
  | { status: "done"; added: number; skipped: SkippedRow[] };

export async function importCsv(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", error: "Choose a CSV file to upload" };
  }
  const result = parseBooksCsv(await file.text());
  if (!result.ok) return { status: "error", error: result.error };
  if (result.books.length > 0) {
    db.transaction((tx) => {
      for (const b of result.books) tx.insert(books).values(b).run();
    });
  }
  revalidatePath("/");
  return { status: "done", added: result.books.length, skipped: result.skipped };
}

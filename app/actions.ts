"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { logOut as endSession, requireUser, revokeApiToken, safeNext, logIn as startSession } from "@/lib/auth";
import { type BookInput, validateBook } from "@/lib/books";
import { parseBooksCsv, type SkippedRow } from "@/lib/csv";
import { type CoverChange, deleteRead, logRead, updateRead } from "@/lib/log";
import { downloadCover, type LookupQuery, type Match, searchBooks, workDescription } from "@/lib/openlibrary";

export type FormValues = BookInput & { cover?: string };

export type BookFormState = {
  errors: string[];
  values?: FormValues;
  /** The read just saved, and what to say about it. */
  saved?: { readId: number; notice: string };
};

function readBookForm(formData: FormData): FormValues {
  const str = (k: string) => String(formData.get(k) ?? "");
  return {
    date: str("date"),
    title: str("title"),
    author: str("author"),
    genre: str("genre"),
    format: str("format"),
    isbn: str("isbn"),
    pageCount: str("pageCount"),
    publishedYear: str("publishedYear"),
    description: str("description"),
    openLibraryKey: str("openLibraryKey"),
    cover: str("cover"),
  };
}

/**
 * The form's cover field: blank keeps the cover, "remove" drops it, and an Open
 * Library cover id downloads that cover now, so it's kept even if they lose it.
 */
async function readCover(value: string): Promise<CoverChange | null> {
  if (value === "remove") return { kind: "remove" };
  if (!/^\d+$/.test(value)) return { kind: "keep" };
  try {
    return { kind: "set", ...(await downloadCover(value)) };
  } catch {
    return null;
  }
}

const COVER_FAILED = "Couldn't download the cover from Open Library. Try again, or remove the cover.";

export async function addBook(_prev: BookFormState, formData: FormData): Promise<BookFormState> {
  await requireUser();
  const values = readBookForm(formData);
  const result = validateBook(values);
  if (!result.ok) return { errors: result.errors, values };
  const cover = await readCover(values.cover ?? "");
  if (!cover) return { errors: [COVER_FAILED], values };
  const { book, read } = result;
  const { readId, reread, title } = db.transaction((tx) => logRead(tx, book, read, cover));
  revalidatePath("/");
  return {
    errors: [],
    saved: { readId, notice: reread ? `Logged another read of ${title}.` : `${title} is in the log.` },
  };
}

export async function updateBookRead(
  readId: number,
  _prev: BookFormState,
  formData: FormData,
): Promise<BookFormState> {
  await requireUser();
  const values = readBookForm(formData);
  const result = validateBook(values);
  if (!result.ok) return { errors: result.errors, values };
  const cover = await readCover(values.cover ?? "");
  if (!cover) return { errors: [COVER_FAILED], values };
  const { book, read } = result;
  if (!db.transaction((tx) => updateRead(tx, readId, book, read, cover))) {
    return { errors: ["This read is no longer in the log."], values };
  }
  revalidatePath("/");
  return { errors: [], saved: { readId, notice: "Changes saved." } };
}

export async function deleteBookRead(readId: number): Promise<void> {
  await requireUser();
  db.transaction((tx) => deleteRead(tx, readId));
  revalidatePath("/");
}

export type ImportState =
  | { status: "idle" }
  | { status: "error"; error: string }
  | { status: "done"; added: number; skipped: SkippedRow[] };

export async function importCsv(_prev: ImportState, formData: FormData): Promise<ImportState> {
  await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", error: "Choose a CSV file to upload" };
  }
  const result = parseBooksCsv(await file.text());
  if (!result.ok) return { status: "error", error: result.error };
  if (result.rows.length > 0) {
    db.transaction((tx) => {
      for (const { book, read } of result.rows) logRead(tx, book, read);
    });
  }
  revalidatePath("/");
  return { status: "done", added: result.rows.length, skipped: result.skipped };
}

export type LookupResult = { ok: true; matches: Match[] } | { ok: false; error: string };

export async function lookUpBooks(q: LookupQuery): Promise<LookupResult> {
  await requireUser();
  if (!q.isbn.trim() && !q.title.trim()) {
    return { ok: false, error: "Type a title or an ISBN to look up" };
  }
  try {
    return { ok: true, matches: await searchBooks(q) };
  } catch {
    return { ok: false, error: "Couldn't reach Open Library. Try again, or fill in the details yourself." };
  }
}

/** A picked match's description, which search results don't carry. "" if unknown or unreachable. */
export async function lookUpDescription(openLibraryKey: string): Promise<string> {
  await requireUser();
  try {
    return await workDescription(openLibraryKey);
  } catch {
    return "";
  }
}

export type LoginState = { error?: string; username?: string };

export async function logIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!(await startSession(username, password))) {
    return { error: "That username and password don't match.", username };
  }
  redirect(safeNext(formData.get("next")));
}

export async function logOut(): Promise<void> {
  await endSession();
  redirect("/login");
}

export async function disconnectApp(id: number): Promise<void> {
  const user = await requireUser();
  revokeApiToken(user.id, id);
  revalidatePath("/");
}

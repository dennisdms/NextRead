import { FORMATS, type Format } from "@/db/schema";

export type BookInput = {
  date: string;
  title: string;
  author: string;
  genre: string;
  format: string;
  // Details a look-up can fill in. Blank or missing means unknown.
  isbn?: string;
  pageCount?: string;
  publishedYear?: string;
  description?: string;
  openLibraryKey?: string;
};

/** What a book is, apart from any one reading of it. */
export type BookFields = {
  title: string;
  author: string | null;
  genre: string | null;
  isbn: string | null;
  pageCount: number | null;
  publishedYear: number | null;
  description: string | null;
  openLibraryKey: string | null;
};
/** One reading of a book. */
export type ReadFields = { dateFinished: string; format: Format };

export type ValidationResult =
  | { ok: true; book: BookFields; read: ReadFields }
  | { ok: false; errors: string[] };

const blankToNull = (s: string) => (s.trim() === "" ? null : s.trim());

/** Validates a book whose date is already ISO (YYYY-MM-DD). */
export function validateBook(input: BookInput): ValidationResult {
  const book = validateBookFields(input);
  const read = validateReadFields(input.date, input.format);
  const errors = [...(book.ok ? [] : book.errors), ...(read.ok ? [] : read.errors)];
  if (!book.ok || !read.ok) return { ok: false, errors };
  return { ok: true, book: book.book, read: read.read };
}

export type BookFieldsInput = Omit<BookInput, "date" | "format">;

/** Validates what a book is: title, author, genre and details. */
export function validateBookFields(
  input: BookFieldsInput,
): { ok: true; book: BookFields } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const title = input.title.trim();
  if (!title) errors.push("Title is required");

  const isbn = blankToNull((input.isbn ?? "").replace(/[\s-]/g, ""));
  if (isbn && !/^(\d{9}[\dX]|\d{13})$/i.test(isbn)) errors.push(`"${input.isbn}" is not a 10- or 13-digit ISBN`);
  const pageCount = wholeNumber(input.pageCount, "Page count", 1, 100_000, errors);
  const publishedYear = wholeNumber(input.publishedYear, "Year published", 0, 9999, errors);
  const openLibraryKey = blankToNull(input.openLibraryKey ?? "");
  if (openLibraryKey && !OPEN_LIBRARY_KEY.test(openLibraryKey)) errors.push("Open Library ID is not valid");

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    book: {
      title,
      author: blankToNull(input.author),
      genre: blankToNull(input.genre),
      isbn: isbn?.toUpperCase() ?? null,
      pageCount,
      publishedYear,
      description: blankToNull(input.description ?? ""),
      openLibraryKey,
    },
  };
}

/** Validates one reading: an ISO date and a format. */
export function validateReadFields(
  dateInput: string,
  formatInput: string,
): { ok: true; read: ReadFields } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const date = dateInput.trim();
  const format = matchFormat(formatInput);
  if (!date) errors.push("Date finished is required");
  else if (!isValidIsoDate(date)) errors.push(`"${date}" is not a valid date`);
  if (!format) errors.push(`Format must be one of: ${FORMATS.join(", ")}`);
  if (errors.length > 0 || !format) return { ok: false, errors };
  return { ok: true, read: { dateFinished: date, format } };
}

/** A stored book as the strings a form or tool would send, for re-validating after a change. */
export function bookToInput(book: BookFields): BookFieldsInput {
  return {
    title: book.title,
    author: book.author ?? "",
    genre: book.genre ?? "",
    isbn: book.isbn ?? "",
    pageCount: book.pageCount?.toString() ?? "",
    publishedYear: book.publishedYear?.toString() ?? "",
    description: book.description ?? "",
    openLibraryKey: book.openLibraryKey ?? "",
  };
}

export const OPEN_LIBRARY_KEY = /^\/works\/OL\d+W$/;

function wholeNumber(
  value: string | undefined,
  label: string,
  min: number,
  max: number,
  errors: string[],
): number | null {
  const v = (value ?? "").trim();
  if (!v) return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) {
    errors.push(`${label} must be a whole number from ${min} to ${max}`);
    return null;
  }
  return n;
}

export function matchFormat(value: string): Format | null {
  const v = value.trim().toLowerCase();
  return FORMATS.find((f) => f.toLowerCase() === v) ?? null;
}

function isValidIsoDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

/** Converts M/D/YYYY to YYYY-MM-DD, or null if it isn't a real date in that shape. */
export function usDateToIso(s: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return isValidIsoDate(iso) ? iso : null;
}

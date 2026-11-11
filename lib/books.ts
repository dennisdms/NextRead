import { FORMATS, type Format, type NewBook } from "@/db/schema";

export type BookInput = {
  date: string;
  title: string;
  author: string;
  genre: string;
  format: string;
};

export type ValidationResult =
  | { ok: true; book: NewBook }
  | { ok: false; errors: string[] };

const blankToNull = (s: string) => (s.trim() === "" ? null : s.trim());

/** Validates a book whose date is already ISO (YYYY-MM-DD). */
export function validateBook(input: BookInput): ValidationResult {
  const errors: string[] = [];
  const date = input.date.trim();
  const title = input.title.trim();
  const format = matchFormat(input.format);

  if (!date) errors.push("Date finished is required");
  else if (!isValidIsoDate(date)) errors.push(`"${date}" is not a valid date`);
  if (!title) errors.push("Title is required");
  if (!format) errors.push(`Format must be one of: ${FORMATS.join(", ")}`);

  if (errors.length > 0 || !format) return { ok: false, errors };
  return {
    ok: true,
    book: {
      dateFinished: date,
      title,
      author: blankToNull(input.author),
      genre: blankToNull(input.genre),
      format,
    },
  };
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

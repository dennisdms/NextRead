import Papa from "papaparse";
import type { NewBook } from "@/db/schema";
import { FORMATS } from "@/db/schema";
import { matchFormat, usDateToIso, validateBook } from "./books";

export type SkippedRow = { line: number; reasons: string[] };
export type CsvResult =
  | { ok: true; books: NewBook[]; skipped: SkippedRow[] }
  | { ok: false; error: string };

const COLUMNS = ["Date", "Title", "Author", "Genre", "Format"] as const;

export function parseBooksCsv(text: string): CsvResult {
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^﻿/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });

  const fields = parsed.meta.fields ?? [];
  const missing = COLUMNS.filter((c) => !fields.some((f) => f.toLowerCase() === c.toLowerCase()));
  if (missing.length > 0) {
    return { ok: false, error: `CSV is missing column(s): ${missing.join(", ")}` };
  }
  const col = (c: (typeof COLUMNS)[number]) => fields.find((f) => f.toLowerCase() === c.toLowerCase())!;

  const books: NewBook[] = [];
  const skipped: SkippedRow[] = [];

  parsed.data.forEach((row, i) => {
    // Line 1 is the header; data rows start at line 2.
    const line = i + 2;
    const get = (c: (typeof COLUMNS)[number]) => (row[col(c)] ?? "").trim();

    const rawDate = get("Date");
    const title = get("Title");
    const rawFormat = get("Format");
    const reasons: string[] = [];

    const isoDate = rawDate ? usDateToIso(rawDate) : null;
    if (!rawDate) reasons.push("missing date");
    else if (!isoDate) reasons.push(`date "${rawDate}" is not a valid M/D/YYYY date`);
    if (!title) reasons.push("missing title");

    if (!matchFormat(rawFormat)) {
      reasons.push(rawFormat ? `format "${rawFormat}" is not one of ${FORMATS.join(", ")}` : "missing format");
    }

    const result = validateBook({
      date: isoDate ?? "",
      title,
      author: get("Author"),
      genre: get("Genre"),
      format: rawFormat,
    });
    if (reasons.length > 0 || !result.ok) skipped.push({ line, reasons });
    else books.push(result.book);
  });

  return { ok: true, books, skipped };
}

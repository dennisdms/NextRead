import { OPEN_LIBRARY_KEY } from "./books";

/** A search result, already shaped like the form's fields. */
export type Match = {
  openLibraryKey: string;
  title: string;
  author: string;
  publishedYear: string;
  pageCount: string;
  isbn: string;
  coverId: string;
  subjects: string[];
};

export type LookupQuery = { title: string; author: string; isbn: string };

// Open Library asks clients to name themselves.
const HEADERS = { "User-Agent": "NextRead (self-hosted reading log)" };
const TIMEOUT_MS = 8000;
const MAX_COVER_BYTES = 2_000_000;

async function getJson(url: URL): Promise<unknown> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Open Library answered ${res.status}`);
  return res.json();
}

type SearchDoc = {
  key?: string;
  title?: string;
  subtitle?: string;
  author_name?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  isbn?: string[];
  cover_i?: number;
  subject?: string[];
};

const SEARCH_FIELDS =
  "key,title,subtitle,author_name,first_publish_year,number_of_pages_median,isbn,cover_i,subject";

/** Searches by ISBN if one is given, otherwise by title and author. */
export async function searchBooks(q: LookupQuery): Promise<Match[]> {
  const url = new URL("https://openlibrary.org/search.json");
  const isbn = q.isbn.replace(/[\s-]/g, "");
  if (isbn) url.searchParams.set("isbn", isbn);
  else {
    url.searchParams.set("title", q.title.trim());
    if (q.author.trim()) url.searchParams.set("author", q.author.trim());
  }
  url.searchParams.set("limit", "8");
  url.searchParams.set("fields", SEARCH_FIELDS);
  const data = (await getJson(url)) as { docs?: SearchDoc[] };
  return (data.docs ?? []).flatMap((d) => toMatch(d, isbn) ?? []);
}

/**
 * One work by its key, with its description, or null if Open Library doesn't
 * know it. `isbn` names the edition you have, if you know it.
 */
export async function getWork(
  openLibraryKey: string,
  isbn = "",
): Promise<(Match & { description: string }) | null> {
  if (!OPEN_LIBRARY_KEY.test(openLibraryKey)) return null;
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", `key:${openLibraryKey}`);
  url.searchParams.set("limit", "1");
  url.searchParams.set("fields", SEARCH_FIELDS);
  const data = (await getJson(url)) as { docs?: SearchDoc[] };
  const match = data.docs?.[0] ? toMatch(data.docs[0], isbn.replace(/[\s-]/g, "")) : null;
  if (!match || match.openLibraryKey !== openLibraryKey) return null;
  return { ...match, description: await workDescription(openLibraryKey) };
}

function toMatch(d: SearchDoc, isbn: string): Match | null {
  if (!d.key || !OPEN_LIBRARY_KEY.test(d.key) || !d.title) return null;
  return {
    openLibraryKey: d.key,
    title: d.subtitle ? `${d.title}: ${d.subtitle}` : d.title,
    author: (d.author_name ?? []).slice(0, 3).join(", "),
    publishedYear: d.first_publish_year ? String(d.first_publish_year) : "",
    pageCount: d.number_of_pages_median ? String(d.number_of_pages_median) : "",
    // Searching by ISBN means that edition; otherwise prefer an ISBN-13.
    isbn: isbn || (d.isbn ?? []).find((i) => /^\d{13}$/.test(i)) || (d.isbn ?? [])[0] || "",
    coverId: d.cover_i && d.cover_i > 0 ? String(d.cover_i) : "",
    subjects: usefulSubjects(d.subject ?? []),
  };
}

// Subjects are library tags. Keep the ones that read like genres.
const NOT_A_GENRE = /reviewed|accessible book|protected daisy|in library|large type|award|translations|[(:=]/i;

function usefulSubjects(subjects: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of subjects) {
    const name = s.trim();
    const k = name.toLowerCase();
    if (!name || name.length > 40 || NOT_A_GENRE.test(name) || seen.has(k)) continue;
    seen.add(k);
    out.push(name);
    if (out.length === 10) break;
  }
  return out;
}

/** The work's description, or "" if it has none. */
export async function workDescription(openLibraryKey: string): Promise<string> {
  if (!OPEN_LIBRARY_KEY.test(openLibraryKey)) return "";
  const data = (await getJson(new URL(`https://openlibrary.org${openLibraryKey}.json`))) as {
    description?: string | { value?: string };
  };
  const d = typeof data.description === "string" ? data.description : (data.description?.value ?? "");
  return d.trim();
}

export function coverPreviewUrl(coverId: string, size: "S" | "M" = "M"): string {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

/** Downloads a medium-sized cover. Throws if it can't be fetched or isn't an image. */
export async function downloadCover(coverId: string): Promise<{ bytes: Buffer; mimeType: string }> {
  if (!/^\d+$/.test(coverId)) throw new Error("Not an Open Library cover id");
  const res = await fetch(coverPreviewUrl(coverId), {
    headers: HEADERS,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const mimeType = res.headers.get("content-type")?.split(";")[0].trim() ?? "";
  if (!res.ok || !mimeType.startsWith("image/")) throw new Error("Open Library didn't send an image");
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_COVER_BYTES) throw new Error("Cover is empty or too large");
  return { bytes, mimeType };
}

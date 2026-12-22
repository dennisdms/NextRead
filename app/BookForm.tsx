"use client";

import { type ReactNode, useActionState, useEffect, useId, useRef, useState, useTransition } from "react";
import { FORMATS } from "@/db/schema";
import type { Match } from "@/lib/openlibrary";
import { type BookFormState, type FormValues, lookUpBooks, lookUpDescription } from "./actions";

type Props = {
  action: (prev: BookFormState, formData: FormData) => Promise<BookFormState>;
  genres: string[];
  initial?: FormValues;
  /** Where the book's stored cover is served, if it has one. */
  coverUrl?: string;
  submitLabel: string;
  /** Search Open Library as soon as the form opens. */
  lookUpNow?: boolean;
  /** Called with what was saved, once it has been. */
  onSaved: (saved: NonNullable<BookFormState["saved"]>) => void;
};

const EMPTY: FormValues = { date: "", title: "", author: "", genre: "", format: "Book" };

export function BookForm({ action, genres, initial = EMPTY, coverUrl, submitLabel, lookUpNow, onSaved }: Props) {
  const [state, formAction, pending] = useActionState(
    async (prev: BookFormState, formData: FormData) => {
      const next = await action(prev, formData);
      if (next.saved) onSaved(next.saved);
      return next;
    },
    { errors: [] },
  );
  // React resets the form after each submit; refill it from the submitted
  // values when there were errors, otherwise from the initial values.
  const values = state.values ?? initial;
  const formKey = state.values ? JSON.stringify(state.values) : "";

  return (
    <form action={formAction} key={formKey} className="book-form">
      {state.errors.length > 0 && (
        <ul role="alert" className="message error">
          {state.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <Fields
        initial={values}
        genres={genres}
        coverUrl={coverUrl}
        lookUpNow={lookUpNow && !state.values}
      />
      <button type="submit" className="button" disabled={pending}>
        {submitLabel}
      </button>
    </form>
  );
}

// Fields a look-up can fill, in the order they're compared.
const FILLABLE = ["title", "author", "isbn", "pageCount", "publishedYear", "description"] as const;
type Fillable = (typeof FILLABLE)[number];
type Values = Required<Omit<FormValues, "cover">>;

/** The cover as the form will save it. */
type Cover =
  | { kind: "stored" } // the book's current cover, kept
  | { kind: "none" } // no cover, or the stored one removed
  | { kind: "fetched"; coverId: string }; // download this Open Library cover on save

function initialCover(value: string | undefined, coverUrl: string | undefined): Cover {
  if (value && /^\d+$/.test(value)) return { kind: "fetched", coverId: value };
  if (value === "remove" || !coverUrl) return { kind: "none" };
  return { kind: "stored" };
}

function coverFieldValue(cover: Cover, hadCover: boolean): string {
  if (cover.kind === "fetched") return cover.coverId;
  if (cover.kind === "none" && hadCover) return "remove";
  return "";
}

const olCover = (id: string, size: "S" | "M") => `https://covers.openlibrary.org/b/id/${id}-${size}.jpg`;

function Fields({
  initial,
  genres,
  coverUrl,
  lookUpNow,
}: {
  initial: FormValues;
  genres: string[];
  coverUrl?: string;
  lookUpNow?: boolean;
}) {
  const genreId = useId();
  const [v, setV] = useState<Values>({
    isbn: "",
    pageCount: "",
    publishedYear: "",
    description: "",
    openLibraryKey: "",
    ...initial,
  });
  const [cover, setCover] = useState<Cover>(() => initialCover(initial.cover, coverUrl));
  // Fetched values that differ from what's already in a field, offered not applied.
  const [suggest, setSuggest] = useState<Partial<Record<Fillable, string>>>({});
  const [suggestCover, setSuggestCover] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [looking, startLooking] = useTransition();
  const [detailsOpen, setDetailsOpen] = useState(
    Boolean(initial.isbn || initial.pageCount || initial.publishedYear || initial.description || coverUrl),
  );

  const set = (k: keyof Values) => (e: { target: { value: string } }) =>
    setV((prev) => ({ ...prev, [k]: e.target.value }));

  const lookUp = () =>
    startLooking(async () => {
      setLookupError(null);
      const res = await lookUpBooks({ title: v.title, author: v.author, isbn: v.isbn });
      if (!res.ok) {
        setMatches(null);
        setLookupError(res.error);
      } else {
        setMatches(res.matches);
        if (res.matches.length === 0) setLookupError("Open Library has no match. Fill in the details yourself.");
      }
    });

  const looked = useRef(false);
  useEffect(() => {
    if (!lookUpNow || looked.current) return;
    looked.current = true;
    lookUp();
  });

  const pick = (m: Match) =>
    startLooking(async () => {
      const fetched: Record<Fillable, string> = {
        title: m.title,
        author: m.author,
        isbn: m.isbn,
        pageCount: m.pageCount,
        publishedYear: m.publishedYear,
        description: await lookUpDescription(m.openLibraryKey),
      };
      const next = { ...v };
      const offers: Partial<Record<Fillable, string>> = {};
      for (const k of FILLABLE) {
        const have = v[k].trim();
        const got = fetched[k].trim();
        if (!got) continue;
        // Only empty fields are filled; anything already typed stays.
        if (!have) next[k] = got;
        else if (have !== got) offers[k] = got;
      }
      if (!v.openLibraryKey) next.openLibraryKey = m.openLibraryKey;
      // Genre is never taken from the source, unless a subject is one of yours.
      if (!v.genre.trim()) {
        const yours = genres.find((g) => m.subjects.some((s) => s.toLowerCase() === g.toLowerCase()));
        if (yours) next.genre = yours;
      }
      setV(next);
      setSuggest(offers);
      setSubjects(m.subjects);
      if (m.coverId && cover.kind === "none") setCover({ kind: "fetched", coverId: m.coverId });
      setSuggestCover(m.coverId && cover.kind !== "none" ? m.coverId : null);
      if (next.isbn || next.pageCount || next.publishedYear || next.description || m.coverId) setDetailsOpen(true);
      setMatches(null);
      setPicked(m.title);
    });

  const accept = (k: Fillable) => {
    setV((prev) => ({ ...prev, [k]: suggest[k] ?? prev[k] }));
    setSuggest(({ [k]: _, ...rest }) => rest);
  };

  // Drop an offer once the field already says the same.
  const offer = (k: Fillable) =>
    suggest[k] !== undefined && suggest[k] !== v[k].trim() ? (
      <Suggestion value={suggest[k]} onUse={() => accept(k)} />
    ) : null;

  const coverSrc =
    cover.kind === "fetched" ? olCover(cover.coverId, "M") : cover.kind === "stored" ? coverUrl : null;

  return (
    <>
      <input type="hidden" name="openLibraryKey" value={v.openLibraryKey} />
      <input type="hidden" name="cover" value={coverFieldValue(cover, Boolean(coverUrl))} />

      <Field className="field-title" label="Title" after={offer("title")}>
        {(id) => <input id={id} name="title" required value={v.title} onChange={set("title")} />}
      </Field>
      <Field className="field-author" label="Author" optional after={offer("author")}>
        {(id) => <input id={id} name="author" value={v.author} onChange={set("author")} />}
      </Field>

      <div className="lookup">
        <button type="button" className="button quiet" onClick={lookUp} disabled={looking}>
          {looking ? "Looking up…" : "Look up"}
        </button>
        <p className="hint">
          {picked ? (
            <>
              Matched <cite>{picked}</cite> on Open Library. Check the form before saving.
            </>
          ) : (
            "Find details on Open Library by title and author, or by ISBN."
          )}
        </p>
        {lookupError && (
          <p role="alert" className="message error">
            {lookupError}
          </p>
        )}
        {matches && matches.length > 0 && (
          <ul className="matches" aria-label="Matches from Open Library">
            {matches.map((m) => (
              <li key={m.openLibraryKey}>
                <button type="button" className="match" onClick={() => pick(m)} disabled={looking}>
                  {m.coverId ? (
                    // A preview only; the cover is downloaded and kept when the book is saved.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={olCover(m.coverId, "S")} alt="" className="match-cover" />
                  ) : (
                    <span className="match-cover" />
                  )}
                  <span className="match-text">
                    <span className="match-title">{m.title}</span>
                    <span className="match-meta">
                      {[m.author, m.publishedYear].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <label className="field field-date">
        <span>Date finished</span>
        <input type="date" name="date" required value={v.date} onChange={set("date")} />
      </label>
      <label className="field field-format">
        <span>Format</span>
        <select name="format" value={v.format} onChange={set("format")}>
          {FORMATS.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <div className="field field-genre">
        <label htmlFor={genreId}>
          Genre <small>pick one or type a new one</small>
        </label>
        <input id={genreId} name="genre" list={`${genreId}-options`} value={v.genre} onChange={set("genre")} />
        <datalist id={`${genreId}-options`}>
          {genres.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
        {subjects.length > 0 && (
          <div className="subjects">
            <span className="hint">Open Library subjects:</span>
            {subjects.map((s) => (
              <button
                type="button"
                key={s}
                className="chip"
                aria-pressed={v.genre === s}
                onClick={() => setV((prev) => ({ ...prev, genre: s }))}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <details
        className="details"
        open={detailsOpen}
        onToggle={(e) => setDetailsOpen(e.currentTarget.open)}
      >
        <summary>Book details</summary>
        <div className="details-grid">
          <Field label="ISBN" optional after={offer("isbn")}>
            {(id) => <input id={id} name="isbn" inputMode="numeric" value={v.isbn} onChange={set("isbn")} />}
          </Field>
          <Field label="Pages" optional after={offer("pageCount")}>
            {(id) => (
              <input id={id} name="pageCount" inputMode="numeric" value={v.pageCount} onChange={set("pageCount")} />
            )}
          </Field>
          <Field label="Published" optional after={offer("publishedYear")}>
            {(id) => (
              <input
                id={id}
                name="publishedYear"
                inputMode="numeric"
                value={v.publishedYear}
                onChange={set("publishedYear")}
              />
            )}
          </Field>
          <Field className="field-wide" label="Description" optional after={offer("description")}>
            {(id) => (
              <textarea id={id} name="description" rows={4} value={v.description} onChange={set("description")} />
            )}
          </Field>
          <div className="field field-wide">
            <span>Cover</span>
            <div className="cover-row">
              {coverSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverSrc} alt="Cover" className="cover-preview" />
              ) : (
                <span className="hint">No cover. Look the book up to find one.</span>
              )}
              <div className="cover-actions">
                {coverSrc && (
                  <button type="button" className="link-button" onClick={() => setCover({ kind: "none" })}>
                    Remove cover
                  </button>
                )}
                {cover.kind === "none" && coverUrl && (
                  <button type="button" className="link-button" onClick={() => setCover({ kind: "stored" })}>
                    Keep the current cover
                  </button>
                )}
                {suggestCover && !(cover.kind === "fetched" && cover.coverId === suggestCover) && (
                  <span className="suggestion">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={olCover(suggestCover, "S")} alt="Cover from Open Library" />
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => {
                        setCover({ kind: "fetched", coverId: suggestCover });
                        setSuggestCover(null);
                      }}
                    >
                      Use this cover
                    </button>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </details>
    </>
  );
}

function Suggestion({ value, onUse }: { value: string; onUse: () => void }) {
  return (
    <span className="suggestion">
      <span className="suggestion-text">
        Open Library: <q>{value}</q>
      </span>
      <button type="button" className="link-button" onClick={onUse}>
        Use this
      </button>
    </span>
  );
}

function Field({
  label,
  optional,
  className,
  after,
  children,
}: {
  label: string;
  optional?: boolean;
  className?: string;
  /** Shown under the input, outside its label. */
  after?: ReactNode;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className={["field", className].filter(Boolean).join(" ")}>
      <label htmlFor={id}>
        {label}
        {optional && <small>optional</small>}
      </label>
      {children(id)}
      {after}
    </div>
  );
}

"use client";

import { Fragment, type ReactNode, useEffect, useMemo, useState } from "react";
import type { LogEntry, Tally } from "@/lib/queries";
import { formatDate, NEUTRAL_HUE, NO_GENRE, today } from "@/lib/palette";
import { addBook, type BookFormState, type FormValues } from "./actions";
import { BookForm } from "./BookForm";
import { Dialog } from "./Dialog";
import { OpenBook } from "./OpenBook";
import { QuickAdd } from "./QuickAdd";
import { Shelf } from "./Shelf";

type Props = {
  /** Every read, oldest first. A reread is its own entry. */
  entries: LogEntry[];
  colors: Map<string, string>;
  genres: string[];
  byGenre: Tally[];
  byFormat: Tally[];
  /** What the "Import, apps and account" popup holds. */
  settings: ReactNode;
};

type Popup = { kind: "add"; initial: FormValues; lookUpNow: boolean } | { kind: "settings" };

const blank = (date: string): FormValues => ({ date, title: "", author: "", genre: "", format: "Book" });

export function ReadingLog({ entries, colors, genres, byGenre, byFormat, settings }: Props) {
  const [openId, setOpenId] = useState<number | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<string | null>(null);
  const [draft, setDraft] = useState(() => blank(""));
  const [added, setAdded] = useState<BookFormState["saved"]>();

  // The server may be in another time zone, so today is only known here.
  useEffect(() => setDraft((d) => (d.date ? d : { ...d, date: today() })), []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (!genre || (e.genre ?? NO_GENRE) === genre) &&
        (!q || [e.title, e.author, e.genre].some((s) => s?.toLowerCase().includes(q))),
    );
  }, [entries, query, genre]);
  const found = useMemo(() => new Set(shown.map((e) => e.id)), [shown]);
  const years = useMemo(() => [...Map.groupBy([...shown].reverse(), (e) => e.dateFinished.slice(0, 4))], [shown]);

  const showAll = () => {
    setQuery("");
    setGenre(null);
  };
  /** Opens a read in the log, or closes it if it's the open one. */
  const toggle = (id: number) => {
    if (!found.has(id)) showAll();
    setOpenId(id === openId ? null : id);
  };
  const add = (initial: FormValues, lookUpNow = false) => setPopup({ kind: "add", initial, lookUpNow });
  // The full form shows the book it made. The quick one stays put, ready for the next.
  const onAdded = (saved: NonNullable<BookFormState["saved"]>, open: boolean) => {
    setAdded(saved);
    setDraft(blank(today()));
    setPopup(null);
    showAll();
    setOpenId(open ? saved.readId : null);
  };

  const at = shown.findIndex((e) => e.id === openId);
  const goTo = (e: LogEntry | undefined) => e && (() => setOpenId(e.id));

  return (
    <>
      <Shelf
        books={entries}
        colors={colors}
        openId={openId}
        addedId={added?.readId}
        found={found}
        onOpen={toggle}
        onAdd={() => add(draft)}
      />

      <main className="desk">
        <header className="desk-top">
          <h1>NextRead</h1>
          <input
            type="search"
            className="find"
            aria-label="Find in the log"
            placeholder="Title, author or genre"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="text-button" onClick={() => setPopup({ kind: "settings" })}>
            Import, apps and account
          </button>
        </header>

        <aside className="tallies" aria-label="Reads by genre and format">
          {byGenre.length > 0 && (
            <>
              <section>
                <h2>Genre</h2>
                {byGenre.map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    className="tally"
                    aria-pressed={genre === g.name}
                    onClick={() => setGenre(genre === g.name ? null : g.name)}
                  >
                    <TallyRow tally={g} most={byGenre[0].value} color={colors.get(g.name) ?? NEUTRAL_HUE} />
                  </button>
                ))}
              </section>
              <section>
                <h2>Format</h2>
                {byFormat.map((f) => (
                  <div key={f.name} className="tally">
                    <TallyRow tally={f} most={byFormat[0].value} striped={f.name === "Audiobook"} />
                  </div>
                ))}
              </section>
            </>
          )}
        </aside>

        <div className="log">
          <QuickAdd
            values={draft}
            onChange={setDraft}
            genres={genres}
            // Not once that read has been deleted again.
            notice={entries.some((e) => e.id === added?.readId) ? added?.notice : undefined}
            onSaved={(saved) => onAdded(saved, false)}
            onLookUp={() => add(draft, Boolean(draft.title.trim()))}
          />

          {entries.length === 0 && <p className="hint">No books yet. Add one, or import a CSV.</p>}
          {entries.length > 0 && shown.length === 0 && (
            <p className="hint">
              Nothing in the log matches.{" "}
              <button type="button" className="link-button" onClick={showAll}>
                Show everything
              </button>
            </p>
          )}

          {years.map(([year, reads]) => (
            <section key={year} aria-label={year}>
              <h2 className="log-year">
                {year}{" "}
                <span className="count">
                  {reads.length} read{reads.length === 1 ? "" : "s"}
                </span>
              </h2>
              <table className="books">
                <colgroup>
                  <col className="date" />
                  <col />
                  <col className="author" />
                  <col className="genre" />
                  <col className="format" />
                </colgroup>
                <thead className="visually-hidden">
                  <tr>
                    <th>Date finished</th>
                    <th>Title</th>
                    <th>Author</th>
                    <th>Genre</th>
                    <th>Format</th>
                  </tr>
                </thead>
                <tbody>
                  {reads.map((e) => (
                    <Fragment key={e.id}>
                      {/* The title is the real button; the rest of the row is a bigger target for it. */}
                      <tr className={e.id === openId ? "book-row open" : "book-row"} onClick={() => toggle(e.id)}>
                        <td className="col-date">{formatDate(e.dateFinished)}</td>
                        <td className="col-title">
                          <button type="button" aria-expanded={e.id === openId}>
                            {e.title}
                          </button>
                        </td>
                        <td className="col-author">{e.author}</td>
                        <td className="col-genre">
                          {e.genre && (
                            <>
                              <span className="swatch" style={{ backgroundColor: colors.get(e.genre) }} />
                              {e.genre}
                            </>
                          )}
                        </td>
                        <td className="col-format">{e.format}</td>
                      </tr>
                      {e.id === openId && (
                        <tr className="book-spread">
                          <td colSpan={5}>
                            <OpenBook
                              entry={e}
                              history={entries.filter((r) => r.bookId === e.bookId).reverse()}
                              colors={colors}
                              genres={genres}
                              onReadAgain={() =>
                                add({
                                  date: today(),
                                  title: e.title,
                                  author: e.author ?? "",
                                  genre: e.genre ?? "",
                                  format: e.format,
                                })
                              }
                              onClose={() => setOpenId(null)}
                              onEarlier={goTo(shown[at - 1])}
                              onLater={goTo(shown[at + 1])}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      </main>

      {popup?.kind === "add" && (
        <Dialog title="Add a book" onClose={() => setPopup(null)}>
          <BookForm
            action={addBook}
            genres={genres}
            initial={popup.initial}
            lookUpNow={popup.lookUpNow}
            submitLabel="Add book"
            onSaved={(saved) => onAdded(saved, true)}
          />
        </Dialog>
      )}
      {popup?.kind === "settings" && (
        <Dialog title="Import, apps and account" onClose={() => setPopup(null)}>
          {settings}
        </Dialog>
      )}
    </>
  );
}

function TallyRow({
  tally,
  most,
  color,
  striped,
}: {
  tally: Tally;
  most: number;
  color?: string;
  striped?: boolean;
}) {
  return (
    <>
      <span className="tally-name">
        <span>{tally.name}</span>
        <span>{tally.value}</span>
      </span>
      <span
        className={striped ? "tally-bar striped" : "tally-bar"}
        style={{ width: `${(tally.value / most) * 100}%`, backgroundColor: color }}
      />
    </>
  );
}

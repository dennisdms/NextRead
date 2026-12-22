"use client";

import { Fragment, type ReactNode, useMemo, useState } from "react";
import type { LogEntry, Tally } from "@/lib/queries";
import { formatDate, NEUTRAL_HUE, NO_GENRE, today } from "@/lib/palette";
import { addBook, type BookFormState, type FormValues } from "./actions";
import { BookForm } from "./BookForm";
import { Dialog } from "./Dialog";
import { AccountIcon, AddIcon, ImportIcon, McpIcon } from "./Icons";
import { ImportForm } from "./ImportForm";
import { OpenBook } from "./OpenBook";
import { Shelf } from "./Shelf";

type Props = {
  username: string;
  /** Every read, oldest first. A reread is its own entry. */
  entries: LogEntry[];
  colors: Map<string, string>;
  genres: string[];
  byGenre: Tally[];
  byFormat: Tally[];
  /** What the connected apps and account popups hold. */
  apps: ReactNode;
  account: ReactNode;
};

type Popup = { kind: "add"; initial: FormValues } | { kind: "import" | "apps" | "account" };

export function ReadingLog({ username, entries, colors, genres, byGenre, byFormat, apps, account }: Props) {
  const [openId, setOpenId] = useState<number | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<string | null>(null);
  const [added, setAdded] = useState<BookFormState["saved"]>();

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
  const add = (book?: Partial<FormValues>) =>
    setPopup({
      kind: "add",
      initial: { date: today(), title: "", author: "", genre: "", format: "Book", ...book },
    });
  const close = () => setPopup(null);
  // Shows the book that was made, in its place in the log.
  const onAdded = (saved: NonNullable<BookFormState["saved"]>) => {
    setAdded(saved);
    close();
    showAll();
    setOpenId(saved.readId);
  };

  const at = shown.findIndex((e) => e.id === openId);
  const goTo = (e: LogEntry | undefined) => e && (() => setOpenId(e.id));

  return (
    <>
      <h1 className="bookshelf-title">{username}&rsquo;s Bookshelf</h1>

      <Shelf
        books={entries}
        colors={colors}
        openId={openId}
        addedId={added?.readId}
        found={found}
        onOpen={toggle}
      />

      <main className="desk">
        <div className="desk-top">
          <input
            type="search"
            className="find"
            aria-label="Find a book by title, author or genre"
            placeholder="Find a book"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="tools">
            <Tool name="Add a book" primary onClick={() => add()}>
              <AddIcon />
            </Tool>
            <Tool name="Import a CSV" onClick={() => setPopup({ kind: "import" })}>
              <ImportIcon />
            </Tool>
            <Tool name="Connected apps" onClick={() => setPopup({ kind: "apps" })}>
              <McpIcon />
            </Tool>
            <Tool name="Account" onClick={() => setPopup({ kind: "account" })}>
              <AccountIcon />
            </Tool>
          </div>
        </div>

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
          {/* The book opening in the log says it on screen. */}
          <p role="status" className="visually-hidden">
            {added?.notice}
          </p>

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
        <Dialog title="Add a book" onClose={close}>
          <BookForm
            action={addBook}
            genres={genres}
            initial={popup.initial}
            submitLabel="Add book"
            onSaved={onAdded}
          />
        </Dialog>
      )}
      {popup?.kind === "import" && (
        <Dialog title="Import a CSV" onClose={close}>
          <ImportForm />
        </Dialog>
      )}
      {popup?.kind === "apps" && (
        <Dialog title="Connected apps" onClose={close}>
          {apps}
        </Dialog>
      )}
      {popup?.kind === "account" && (
        <Dialog title="Account" onClose={close}>
          {account}
        </Dialog>
      )}
    </>
  );
}

/** A button that is only an icon; its name shows on hover and is read out. */
function Tool({
  name,
  primary,
  onClick,
  children,
}: {
  name: string;
  primary?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={primary ? "button tool" : "button quiet tool"}
      aria-label={name}
      title={name}
      onClick={onClick}
    >
      {children}
    </button>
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

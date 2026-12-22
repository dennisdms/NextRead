"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import type { LogEntry } from "@/lib/queries";
import { formatDate, NEUTRAL_HUE, NO_GENRE, sinceDate, textOn } from "@/lib/palette";
import { updateBookRead } from "./actions";
import { BookForm } from "./BookForm";
import { DeleteButton } from "./DeleteButton";
import { shortTitle } from "./Shelf";

type Props = {
  entry: LogEntry;
  /** Every read of this book, newest first. */
  history: LogEntry[];
  colors: Map<string, string>;
  genres: string[];
  onReadAgain: () => void;
  onClose: () => void;
  /** Open the read before or after this one, if there is one. */
  onEarlier?: () => void;
  onLater?: () => void;
};

/** A book opened inside the log: what it is on the left page, when it was read on the right. */
export function OpenBook({ entry, history, colors, genres, onReadAgain, onClose, onEarlier, onLater }: Props) {
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const color = colors.get(entry.genre ?? NO_GENRE) ?? NEUTRAL_HUE;
  const coverUrl =
    entry.coverSize === null ? undefined : `/covers/${entry.bookId}?v=${entry.coverSize}`;

  // Opened from the shelf it can be anywhere in the log. The CSS scroll margin keeps it clear of the shelf.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
  }, [editing]);

  if (editing) {
    return (
      <div className="open-book" ref={ref}>
        <div className="book-page editing">
          <header className="dialog-head">
            <h3>Edit this read</h3>
            <button type="button" className="text-button" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </header>
          <BookForm
            action={updateBookRead.bind(null, entry.id)}
            genres={genres}
            submitLabel="Save changes"
            coverUrl={coverUrl}
            onSaved={() => setEditing(false)}
            initial={{
              date: entry.dateFinished,
              title: entry.title,
              author: entry.author ?? "",
              genre: entry.genre ?? "",
              format: entry.format,
              isbn: entry.isbn ?? "",
              pageCount: entry.pageCount?.toString() ?? "",
              publishedYear: entry.publishedYear?.toString() ?? "",
              description: entry.description ?? "",
              openLibraryKey: entry.openLibraryKey ?? "",
            }}
          />
        </div>
      </div>
    );
  }

  const facts = [
    entry.pageCount && `${entry.pageCount} pages`,
    entry.publishedYear !== null && `published ${entry.publishedYear}`,
    entry.isbn && `ISBN\u00a0${entry.isbn}`,
  ].filter(Boolean);

  return (
    <div className="open-book" ref={ref}>
      <div className="book-page left">
        <div className="book-about">
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverUrl} alt="" className="book-cover" />
          ) : (
            <div
              aria-hidden="true"
              className="book-cover drawn"
              style={{ "--spine-color": color, "--spine-text": textOn(color) } as CSSProperties}
            >
              <span>{shortTitle(entry.title)}</span>
              <small>{entry.author}</small>
            </div>
          )}
          <div className="book-names">
            <h3>{entry.title}</h3>
            {entry.author && <p>{entry.author}</p>}
            <p>
              <span className="swatch" style={{ backgroundColor: color }} />
              {entry.genre ?? "No genre"}
            </p>
            {facts.length > 0 && <p className="hint">{facts.join(", ")}</p>}
          </div>
        </div>
        {entry.description && <p className="book-description">{entry.description}</p>}
      </div>

      <div className="book-page right">
        <h3>When you read it</h3>
        <ul className="book-reads">
          {history.map((r) => (
            <li key={r.id} aria-current={history.length > 1 && r.id === entry.id ? "true" : undefined}>
              <span>
                {formatDate(r.dateFinished)}, {sinceDate(r.dateFinished)}
              </span>
              <span className="hint">{r.format}</span>
            </li>
          ))}
        </ul>
        <div className="book-actions">
          <button type="button" className="button" onClick={onReadAgain}>
            Read it again
          </button>
          <button type="button" className="button quiet" onClick={() => setEditing(true)}>
            Edit
          </button>
          <DeleteButton id={entry.id} title={entry.title} />
        </div>
        <div className="book-turn">
          <button type="button" className="text-button" onClick={onEarlier} disabled={!onEarlier}>
            Previous read
          </button>
          <button type="button" className="text-button" onClick={onLater} disabled={!onLater}>
            Next read
          </button>
          <button type="button" className="text-button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

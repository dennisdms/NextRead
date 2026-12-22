"use client";

import { type CSSProperties, type KeyboardEvent, useEffect, useLayoutEffect, useRef } from "react";
import type { LogEntry } from "@/lib/queries";
import { formatDate, NEUTRAL_HUE, NO_GENRE, textOn } from "@/lib/palette";

// A stable number per book, so a spine keeps its size between renders.
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The title without its subtitle, for spines and drawn covers. */
export function shortTitle(title: string): string {
  return title.split(":")[0].trim() || title;
}

const MAX_HEIGHT = 172;
const LETTER = 6.9; // widest a letter of the spine's 14px Barlow averages, in px
const LINE = 16;

/**
 * A spine big enough for its whole title: long titles get a wider book and run
 * over more lines. Otherwise sizes vary from book to book, as on a real shelf.
 */
function spineSize(book: LogEntry, title: string) {
  const h = hash(`${book.title}|${book.author ?? ""}`);
  const n = title.length;
  const lines = n <= 22 ? 1 : Math.max(2, Math.ceil(n / 20));
  const needed = (lines === 1 ? n : n / lines + 5) * LETTER + 18;
  return {
    width: lines === 1 ? 26 + (h % 7) : lines * LINE + 10,
    height: Math.round(Math.min(MAX_HEIGHT, Math.max(114 + ((h >>> 5) % 46), needed))),
  };
}

type Props = {
  books: LogEntry[];
  colors: Map<string, string>;
  openId: number | null;
  /** The read added last, if any since the page loaded. */
  addedId?: number;
  /** Reads the find box and genre leave on the shelf; the rest fade. */
  found: Set<number>;
  onOpen: (id: number) => void;
  onAdd: () => void;
};

/** Every read as a spine, oldest on the left, on one board that scrolls sideways. */
export function Shelf({ books, colors, openId, addedId, found, onOpen, onAdd }: Props) {
  const ref = useRef<HTMLElement>(null);

  // Start at the newest books.
  useLayoutEffect(() => {
    ref.current?.scrollTo({ left: ref.current.scrollWidth, behavior: "instant" });
  }, []);

  const reveal = (id: number | null | undefined) => {
    const shelf = ref.current;
    const spine = shelf?.querySelector<HTMLElement>(`[data-read="${id}"]`);
    if (!shelf || !spine) return;
    const s = spine.getBoundingClientRect();
    const box = shelf.getBoundingClientRect();
    if (s.left >= box.left && s.right <= box.right) return;
    shelf.scrollBy({ left: s.left - box.left - (box.width - s.width) / 2 });
  };
  // A book opened from the log, or just added, comes into view.
  useEffect(() => reveal(openId), [openId]);
  useEffect(() => reveal(addedId), [addedId, books]);

  // One tab stop for the shelf; the arrow keys walk along it.
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    const spines = [...e.currentTarget.querySelectorAll<HTMLElement>(".spine")];
    const next = spines[spines.indexOf(document.activeElement as HTMLElement) + step];
    if (!next) return;
    e.preventDefault();
    next.focus();
  };
  const tabStop = books.some((b) => b.id === openId) ? openId : books.at(-1)?.id;

  return (
    <section
      className="shelf"
      aria-label={`Shelf, ${books.length} read${books.length === 1 ? "" : "s"}, oldest on the left`}
      ref={ref}
      onKeyDown={onKeyDown}
    >
      <div className="shelf-board">
        {books.map((b, i) => {
          const year = b.dateFinished.slice(0, 4);
          const color = colors.get(b.genre ?? NO_GENRE) ?? NEUTRAL_HUE;
          const title = shortTitle(b.title);
          const { width, height } = spineSize(b, title);
          const classes = ["spine", b.format === "Audiobook" && "striped", !found.has(b.id) && "faded"];
          return [
            year !== books[i - 1]?.dateFinished.slice(0, 4) && (
              <span key={`year-${year}`} className="shelf-year">
                {year}
              </span>
            ),
            <button
              key={b.id}
              type="button"
              data-read={b.id}
              className={classes.filter(Boolean).join(" ")}
              tabIndex={b.id === tabStop ? 0 : -1}
              aria-expanded={b.id === openId}
              aria-label={`${b.title}${b.author ? ` by ${b.author}` : ""}, finished ${formatDate(b.dateFinished)}`}
              style={
                {
                  width,
                  height,
                  "--spine-color": color,
                  "--spine-text": textOn(color),
                  // Only the newest are in view when the page loads.
                  "--i": Math.max(0, i - books.length + 24),
                } as CSSProperties
              }
              onClick={() => onOpen(b.id)}
            >
              <span className="spine-title">{title}</span>
            </button>,
          ];
        })}
        <button type="button" className="shelf-add" aria-label="Add a book" onClick={onAdd}>
          +
        </button>
      </div>
    </section>
  );
}

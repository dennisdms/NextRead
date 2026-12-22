"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { LogEntry } from "@/lib/queries";
import { formatDate, NEUTRAL_HUE, NO_GENRE, sinceDate, textOn } from "@/lib/palette";

// A stable number per book, so a spine keeps its size between renders.
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Spines are narrow: drop the subtitle and let CSS cut the rest with an ellipsis.
function spineTitle(title: string): string {
  return title.split(":")[0].trim() || title;
}

// Keep in step with .spine.lifted in globals.css.
const LIFT = 12;
const GAP = 8;
const EDGE = 8;

type Active = { book: LogEntry; spine: HTMLElement };
type Position = { left: number; top: number; caret: number; below: boolean };

export function Shelf({ books, colors }: { books: LogEntry[]; colors: Map<string, string> }) {
  const [active, setActive] = useState<Active | null>(null);
  const [pos, setPos] = useState<Position | null>(null);
  const blockRef = useRef<HTMLElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number>(undefined);
  const lastPointer = useRef("mouse");

  const show = (book: LogEntry, spine: HTMLElement) => {
    window.clearTimeout(hideTimer.current);
    setActive({ book, spine });
  };
  // A short delay, so crossing the 2px gap between spines doesn't flicker.
  const hideSoon = () => {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setActive(null), 90);
  };

  // Place the card above the lifted spine, or below the board when there's no
  // room above, and keep it inside the shelf's width.
  useLayoutEffect(() => {
    if (!active) return setPos(null);
    const place = () => {
      const block = blockRef.current;
      const pop = popRef.current;
      if (!block || !pop) return;
      const b = block.getBoundingClientRect();
      const s = active.spine.getBoundingClientRect();
      const faceHeight = (active.spine.firstElementChild as HTMLElement).offsetHeight;
      const faceTop = s.bottom - faceHeight - LIFT;
      const below = faceTop - GAP - pop.offsetHeight < EDGE;
      const center = s.left + s.width / 2 - b.left;
      const left = Math.max(0, Math.min(center - pop.offsetWidth / 2, b.width - pop.offsetWidth));
      setPos({
        left,
        top: below ? s.bottom - b.top + GAP + 4 : faceTop - b.top - GAP - pop.offsetHeight,
        caret: Math.max(12, Math.min(center - left, pop.offsetWidth - 12)),
        below,
      });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [active]);

  // Tapping elsewhere or pressing Escape puts the book back.
  useEffect(() => {
    if (!active) return;
    const onDown = (e: PointerEvent) => {
      if (!active.spine.contains(e.target as Node)) setActive(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActive(null);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [active]);

  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  const card = active?.book;
  const cardGenre = card?.genre ?? NO_GENRE;

  return (
    <section className="shelf-block" aria-label="Shelf" ref={blockRef}>
      <div
        className="shelf"
        role="img"
        aria-label={`${books.length} book${books.length === 1 ? "" : "s"} on the shelf, oldest on the left`}
      >
        {books.map((b, i) => {
          const h = hash(`${b.title}|${b.author ?? ""}`);
          const color = colors.get(b.genre ?? NO_GENRE) ?? NEUTRAL_HUE;
          const style = {
            "--spine-color": color,
            "--spine-text": textOn(color),
            "--spine-height": `${66 + (h % 35)}%`,
            "--spine-width": `${22 + ((h >>> 8) % 11)}px`,
            "--i": Math.min(i, 60),
          } as CSSProperties;
          const classes = [
            "spine",
            b.format === "Audiobook" && "striped",
            card?.id === b.id && "lifted",
          ];
          return (
            <span
              key={b.id}
              className={classes.filter(Boolean).join(" ")}
              style={style}
              // Mouse and pen open on hover; touch opens and closes on tap.
              onPointerEnter={(e) => e.pointerType !== "touch" && show(b, e.currentTarget)}
              onPointerLeave={(e) => e.pointerType !== "touch" && hideSoon()}
              onPointerDown={(e) => (lastPointer.current = e.pointerType)}
              onClick={(e) => {
                // A mouse click lands on a book hover already opened: keep it open.
                if (card?.id === b.id && lastPointer.current === "touch") setActive(null);
                else show(b, e.currentTarget);
              }}
            >
              <span className="spine-face">
                <span className="spine-title">{spineTitle(b.title)}</span>
              </span>
            </span>
          );
        })}
      </div>

      {/* The reading log below carries the same details for screen readers. */}
      {card && (
        <div
          ref={popRef}
          className={pos?.below ? "book-card below" : "book-card"}
          aria-hidden="true"
          style={
            {
              left: pos?.left,
              top: pos?.top,
              visibility: pos ? "visible" : "hidden",
              "--caret": `${pos?.caret ?? 0}px`,
            } as CSSProperties
          }
          onPointerEnter={() => window.clearTimeout(hideTimer.current)}
          onPointerLeave={hideSoon}
        >
          <p className="book-card-title">{card.title}</p>
          {card.author && <p className="book-card-author">{card.author}</p>}
          <dl>
            <dt>Finished</dt>
            <dd>
              {formatDate(card.dateFinished)}
              <span className="book-card-since"> · {sinceDate(card.dateFinished)}</span>
            </dd>
            <dt>Genre</dt>
            <dd>
              <span
                className="swatch"
                style={{ backgroundColor: colors.get(cardGenre) ?? NEUTRAL_HUE }}
              />
              {card.genre ?? "No genre"}
            </dd>
            <dt>Format</dt>
            <dd>{card.format}</dd>
          </dl>
        </div>
      )}
    </section>
  );
}

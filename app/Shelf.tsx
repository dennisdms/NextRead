import type { CSSProperties } from "react";
import type { Book } from "@/db/schema";
import { formatDate, NEUTRAL_HUE, NO_GENRE, textOn } from "@/lib/palette";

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

export function Shelf({ books, colors }: { books: Book[]; colors: Map<string, string> }) {
  return (
    <section className="shelf-block" aria-label="Shelf">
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
          return (
            <span
              key={b.id}
              className={b.format === "Audiobook" ? "spine striped" : "spine"}
              style={style}
              title={`${b.title}${b.author ? `, ${b.author}` : ""} (${formatDate(b.dateFinished)})`}
            >
              <span className="spine-face">
                <span className="spine-title">{spineTitle(b.title)}</span>
              </span>
            </span>
          );
        })}
      </div>
    </section>
  );
}

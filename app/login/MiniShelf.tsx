import { GENRE_HUES } from "@/lib/palette";

// Width and height of each book, one per genre colour. The last one leans on its neighbour.
const BOOKS = [
  [12, 42],
  [9, 34],
  [14, 46],
  [10, 38],
  [12, 49],
  [9, 36],
  [13, 44],
  [10, 38],
];
const FLOOR = 54;
const LEAN = 12; // degrees
const STRIPED = 3;

/** A small shelf of books in the genre colours, to brighten the login page. Decorative. */
export function MiniShelf() {
  let x = 6;
  return (
    <svg className="mini-shelf" viewBox="0 0 124 58" aria-hidden="true">
      <defs>
        <pattern
          id="mini-shelf-stripes"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="1.8" height="5" fill="var(--paper)" opacity="0.45" />
        </pattern>
      </defs>
      {BOOKS.map(([width, height], i) => {
        const leans = i === BOOKS.length - 1;
        // Far enough along that its top corner just touches the book beside it.
        const left = leans ? x + height * Math.sin((LEAN * Math.PI) / 180) : x;
        x = left + width + 1;
        const box = { x: left.toFixed(2), y: FLOOR - height, width, height, rx: 1.2 };
        return (
          <g key={GENRE_HUES[i]} transform={leans ? `rotate(${-LEAN} ${left.toFixed(2)} ${FLOOR})` : undefined}>
            <rect {...box} fill={GENRE_HUES[i]} />
            {i === STRIPED && <rect {...box} fill="url(#mini-shelf-stripes)" />}
          </g>
        );
      })}
      <rect y={FLOOR} width="124" height="3" fill="var(--ink)" />
    </svg>
  );
}

import { GENRE_HUES } from "@/lib/palette";

// Width and height of each book; the genre colours repeat along the shelf.
const BOOKS = [
  [20, 66], [15, 54], [22, 74], [16, 60], [19, 78], [14, 57], [21, 70], [17, 62],
  [15, 72], [21, 58], [18, 68], [22, 77], [14, 61], [19, 55], [16, 73], [20, 64],
  [17, 78], [22, 59], [15, 67], [18, 75], [21, 56], [14, 69], [19, 63], [17, 72],
  [16, 60],
];
const WIDTH = 512;
const FLOOR = 86;
const LEAN = 12; // degrees, for the last book
// Audiobooks, as on the real shelf.
const STRIPED = [3, 9, 14, 20];

/** A shelf of books in the genre colours, as wide as the login box, to brighten the page. Decorative. */
export function MiniShelf() {
  let x = 10;
  return (
    <svg className="mini-shelf" viewBox={`0 0 ${WIDTH} ${FLOOR + 4}`} aria-hidden="true">
      <defs>
        <pattern
          id="mini-shelf-stripes"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="2" height="6" fill="var(--paper)" opacity="0.45" />
        </pattern>
      </defs>
      {BOOKS.map(([width, height], i) => {
        const leans = i === BOOKS.length - 1;
        // Far enough along that its top corner just touches the book beside it.
        const left = leans ? x + height * Math.sin((LEAN * Math.PI) / 180) : x;
        x = left + width + 1.5;
        const box = { x: left.toFixed(2), y: FLOOR - height, width, height, rx: 2 };
        return (
          <g key={i} transform={leans ? `rotate(${-LEAN} ${left.toFixed(2)} ${FLOOR})` : undefined}>
            <rect {...box} fill={GENRE_HUES[i % GENRE_HUES.length]} />
            {STRIPED.includes(i) && <rect {...box} fill="url(#mini-shelf-stripes)" />}
          </g>
        );
      })}
      <rect y={FLOOR} width={WIDTH} height="4" fill="var(--ink)" />
    </svg>
  );
}

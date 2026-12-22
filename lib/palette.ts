export const NO_GENRE = "(no genre)";

// Book-cloth hues, in a fixed order checked for colour-blind separation between
// neighbours on the paper background. See DESIGN.md before changing them.
export const GENRE_HUES = [
  "#2B5FB3",
  "#D9961A",
  "#A3283F",
  "#3FAE86",
  "#5B3FA8",
  "#E27A45",
  "#08628C",
  "#D46AA3",
];

/** For a missing genre, and for any genre past the eighth. */
export const NEUTRAL_HUE = "#8A8F98";

/**
 * Gives each genre a colour in the order genres were first entered (by book id,
 * not by date finished), so logging an older book later doesn't repaint the rest.
 */
export function genreColors(books: { id: number; genre: string | null }[]): Map<string, string> {
  const colors = new Map<string, string>([[NO_GENRE, NEUTRAL_HUE]]);
  let next = 0;
  for (const { genre } of [...books].sort((a, b) => a.id - b.id)) {
    if (!genre || colors.has(genre)) continue;
    colors.set(genre, GENRE_HUES[next++] ?? NEUTRAL_HUE);
  }
  return colors;
}

const INK = "#1E2340";
const PAPER = "#EEF1EA";

// WCAG relative luminance of a #RRGGBB colour.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Ink or paper, whichever reads better as text on the given hue. */
export function textOn(hue: string): string {
  return contrast(hue, INK) >= contrast(hue, PAPER) ? INK : PAPER;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2024-03-31" to "31 Mar 2024", without going through a time zone. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** How long ago an ISO date was, roughly: "yesterday", "3 weeks ago", "2 years ago". */
export function sinceDate(iso: string, now = new Date()): string {
  const [y, m, d] = iso.split("-").map(Number);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((today - Date.UTC(y, m - 1, d)) / 86_400_000);
  if (days < 14) return relative.format(-Math.max(days, 0), "day");
  if (days < 60) return relative.format(-Math.round(days / 7), "week");
  if (days < 730) return relative.format(-Math.floor(days / 30.44), "month");
  return relative.format(-Math.floor(days / 365.25), "year");
}

/** Today as an ISO date, where the reader is. */
export function today(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

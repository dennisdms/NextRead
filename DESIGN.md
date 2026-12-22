# NextRead's look and feel

## The idea

A reading log is a record of books, so the page is a shelf with the log under
it. Every read is a spine with its title on it, oldest on the left, coloured by
genre. Pick a book, from the shelf or the log, and it opens where it stands in
the log. The shelf is the one loud thing on the page; everything else stays
quiet so it reads as a calm place to note down a book, not a dashboard.

It is one page. Nothing navigates away: a book opens and is edited in the log,
and what is needed only now and then is in a popup.

Two rules follow from that:

- **The books bring the colour.** The interface itself is ink on paper:
  one dark blue-black and one pale green-grey. Hue is used only for genre,
  and always means genre. Buttons, links, and headings never borrow it.
- **A genre looks the same everywhere.** Its colour on the shelf is its
  colour in the genre bars and beside its name in the log. Audiobooks are
  striped on the shelf and striped in the format bars.

## Colour

| Name | Value | Used for |
|---|---|---|
| Paper | `#EEF1EA` | Page background |
| Raised paper | `#F9FAF6` | An open book's pages, popups, the login panel |
| Shaded paper | `#DDE3D8` | The log row of the open book |
| Ink | `#1E2340` | Text, the shelf board, an open book's cover, buttons, the format bars |
| Soft ink | `#565B76` | Dates, hints, column headings |
| Error | `#9C1F2E` | Validation and import errors, and Delete |

Paper is a cool green-grey rather than a warm cream, and ink is blue-black
rather than black, like fountain-pen ink in a notebook. It keeps the page from
looking like either a spreadsheet or a generic "bookish" site.

Genre colours are eight book-cloth hues, in this fixed order:

`#2B5FB3` `#D9961A` `#A3283F` `#3FAE86` `#5B3FA8` `#E27A45` `#08628C` `#D46AA3`

- A genre gets the next colour the first time a book in it is entered, and
  keeps it. Colour follows the genre, not its rank or its dates, so adding
  books (including older ones) never repaints the rest. Colours only shift
  if every book in an earlier genre is deleted.
- The order was checked so neighbouring colours stay distinguishable with
  colour-blindness. If you change a value, re-check it; don't eyeball it.
- Books with no genre, and any genre past the eighth, use a neutral grey
  (`#8A8F98`). Eight is as many hues as stay tellable apart; names
  beside the bars and in the log carry the rest.
- Four of the hues are below 3:1 contrast against paper. That is acceptable
  only because colour is never the sole signal: every swatch sits beside the
  genre's name.

## Typography

- **Literata** for the page title, headings, book titles, and what you type into
  a field. It was designed for reading books on screens, so book titles are
  set in a book face. The one exception is the title on a spine: spines are
  narrow, so it's in Barlow, without the subtitle, in ink or paper, whichever
  reads better on the genre's colour. It is never cut: a long title gets a
  wider book and runs over more lines (`spineSize` in `app/Shelf.tsx`).
- **Barlow Semi Condensed** for everything that describes a book rather than
  names it: dates, authors, genres, labels, buttons, counts. Its narrow
  width keeps the log's columns compact, and it is plainly different from
  Literata, so titles stand out without needing colour.

Sentence case throughout. No all-caps labels. Numbers that line up in a column
use tabular figures.

## Layout

- **Title.** "<username>'s Bookshelf" at the very top, above the shelf. It
  scrolls away and leaves the shelf pinned. The login and connect pages, where
  there is no bookshelf yet, say "NextRead" instead.
- **Shelf.** One board across the page under the title, pinned while the log
  scrolls under it. It scrolls sideways and starts at the newest books, so it never
  grows down and pushes the log away. Each year's number stands before its
  books. It only holds books: adding one is the plus button's job.
- **Log.** Under the shelf, newest first, grouped by year, and on screen as
  soon as the page loads.
- **Open book.** Two pages in an ink cover, directly under its row: what the
  book is on the left, when you read it on the right. Editing replaces the
  pages with the form. One book is open at a time, and nothing is open when the
  page loads.
- **Side column.** Find box, a row of icon buttons, then a bar per genre and
  per format.
  Finding or picking a genre narrows the log and fades the other spines rather
  than removing them, so the shelf keeps its shape.
- **Popups.** One per icon button: add a book, import a CSV, connected apps (the
  MCP logo), and account. Adding is the filled button; the rest are outlined.
  The buttons carry no words, so each has a tooltip and a name for screen
  readers. Icons are drawn in `app/Icons.tsx`, in the button's text colour.
- Narrow screens: one column, with the genre and format bars under the log.
  Each row of the log becomes a small stacked entry (title, author, then date,
  genre, and format), and an open book's pages stack.

## Login

"NextRead", a drawn shelf of books in the genre colours, as wide as the login
box under it. The shelf is only decoration (`app/login/MiniShelf.tsx`).

## Icon

Four books on a board, the last one leaning, in the first four genre colours on
a paper tile so it shows on dark browser tabs too. `app/icon.svg` is the
original; `app/apple-icon.png` is the same drawing for phone home screens.

## Bars

A bar's length is its share of the longest one, with the count at the end of
its label. The label carries the name, so there is no legend.

## Motion

- When the page loads, spines drop onto the shelf in order. A book you add
  drops in the same way.
- Hovering a spine pulls it up off the board. It stays up while its book is
  open.
- Opening a book scrolls the log, and the shelf, only as far as needed to show
  it.

Nothing else animates. For anyone who has asked their system for reduced
motion, all of these happen instantly.

## Tone

Plain and short. Buttons say what they do ("Add book", "Save changes",
"Import"). Empty states say what to do next. Errors say what was wrong with
which field or line, without apology.

## Not designed yet

There is no dark theme. The genre hues were only checked against the light
paper, so a dark theme needs its own set, not an inversion.

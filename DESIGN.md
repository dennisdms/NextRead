# NextRead's look and feel

## The idea

A reading log is a record of books, so the page is built around a shelf. Every
finished book is a spine on it, oldest on the left, coloured by genre. The
shelf is the one loud thing on the page; everything else stays quiet so it
reads as a calm place to note down a book, not a dashboard.

Two rules follow from that:

- **The books bring the colour.** The interface itself is ink on paper:
  one dark blue-black and one pale green-grey. Hue is used only for genre,
  and always means genre. Buttons, links, and headings never borrow it.
- **A genre looks the same everywhere.** Its colour on the shelf is its
  colour in the pie chart and beside its name in the log. Audiobooks are
  striped on the shelf and striped in the format chart.

## Colour

| Name | Value | Used for |
|---|---|---|
| Paper | `#EEF1EA` | Page background |
| Raised paper | `#F9FAF6` | The add and import panels |
| Ink | `#1E2340` | Text, the shelf board, buttons, the format chart |
| Soft ink | `#565B76` | Dates, hints, column headings |
| Error | `#9C1F2E` | Validation and import errors only |

Paper is a cool green-grey rather than a warm cream, and ink is blue-black
rather than black, like fountain-pen ink in a notebook. It keeps the page from
looking like either a spreadsheet or a generic "bookish" site.

Genre colours are eight book-cloth hues, in this fixed order:

`#2B5FB3` `#D9961A` `#A3283F` `#3FAE86` `#5B3FA8` `#E27A45` `#08628C` `#D46AA3`

- A genre gets the next colour the first time a book in it is entered, and
  keeps it. Colour follows the genre, not its rank or its dates, so adding
  books (including older ones) never repaints the chart. Colours only shift
  if every book in an earlier genre is deleted.
- The order was checked so neighbouring colours stay distinguishable with
  colour-blindness. If you change a value, re-check it; don't eyeball it.
- Books with no genre, and any genre past the eighth, use a neutral grey
  (`#8A8F98`). Eight is as many hues as stay tellable apart; names in the
  legend and the log carry the rest.
- Four of the hues are below 3:1 contrast against paper. That is acceptable
  only because colour is never the sole signal: every swatch sits beside the
  genre's name.

## Typography

- **Literata** for the wordmark, headings, book titles, and what you type into
  a field. It was designed for reading books on screens, so book titles are
  set in a book face. The one exception is the title on a spine: spines are
  narrow, so it's in Barlow, without the subtitle, cut with an ellipsis, in ink
  or paper, whichever reads better on the genre's colour.
- **Barlow Semi Condensed** for everything that describes a book rather than
  names it: dates, authors, genres, labels, buttons, chart legends. Its narrow
  width keeps the log's columns compact, and it is plainly different from
  Literata, so titles stand out without needing colour.

Sentence case throughout. No all-caps labels. Numbers that line up in a column
use tabular figures.

## Layout

Left-aligned, in this order: wordmark, shelf, then the working area.

- Wide screens: charts and the reading log on the left, the add and import
  forms in a narrow column on the right, so adding a book is always in reach
  without pushing the log down.
- Narrow screens: one column, with "Add a book" directly under the shelf since
  it is the thing you open the app to do. Each row of the log becomes a small
  stacked entry (title, author, then date, genre, and format), so nothing
  scrolls sideways.
- The shelf wraps onto more boards as the log grows. Empty space on the last
  board is deliberate: it is where the next read goes.
- Only the two forms sit in panels. The shelf, charts, and log sit directly on
  the paper, separated by space and thin rules.

## Charts

Both pies sit on the paper with no frame, with a 2px paper gap between slices
and no labels drawn on the pie. Count and percentage are in a legend beside
each pie, in the same type as the log, and in a tooltip on hover.

## Motion

Two moments, both on the shelf:

- When the page loads, spines drop onto the shelf in order. A book you add
  drops in the same way.
- Hovering a spine (or tapping it on a touch screen) pulls it up off the
  board, and a small ink card grows out of it with the book's title, author,
  date finished, genre, and format. Moving along the shelf slides the card
  from book to book rather than reopening it.

Nothing else animates. For anyone who has asked their system for reduced
motion, the drop, the lift, and the card's growth all happen instantly.

## Tone

Plain and short. Buttons say what they do ("Add book", "Save changes",
"Import"). Empty states say what to do next. Errors say what was wrong with
which field or line, without apology.

## Not designed yet

There is no dark theme. The genre hues were only checked against the light
paper, so a dark theme needs its own set, not an inversion.

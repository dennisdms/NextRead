# NextRead

A reading log: record the books you finish, import them from a CSV, and see
them broken down by genre and format. Look a book up on Open Library to fill
in its author, ISBN, page count, year, description and cover.

Built with Next.js and SQLite (via Drizzle).

## Requirements

- Node.js 22+
- pnpm

## Install

```sh
pnpm install
```

`better-sqlite3` compiles a native module. It's already allowed to build in
`pnpm-workspace.yaml`. If you see an "ignored build scripts" warning, run
`pnpm approve-builds better-sqlite3`.

## Set up the database

```sh
pnpm db:migrate
```

This creates `data/nextread.db` and its tables. Run it again whenever new
migrations are added. To keep the database somewhere else, set
`DATABASE_PATH` (e.g. `DATABASE_PATH=/path/to/nextread.db`) for both this
command and the app.

## Run

Development:

```sh
pnpm dev
```

Production:

```sh
pnpm build
pnpm start
```

Then open http://localhost:3000 and log in (see below).

## Accounts

Everything needs a login. There are no admin screens: add users and reset
passwords with a script, run where the database is:

```sh
node scripts/users.mjs set <username>      # add a user, or reset their password
node scripts/users.mjs delete <username>   # also removes their MCP tokens
node scripts/users.mjs list
```

`set` asks for the password (or reads it from stdin) and logs that user out
everywhere. Every user sees and edits the same log. In the container:

```sh
docker exec -it <container> node scripts/users.mjs set <username>
```

The server must have started once first, so its migrations have made the
tables.

## Importing a CSV

Open **Import a CSV** (the arrow into a tray) and choose a file. It needs a header row with
the columns `Date, Title, Author, Genre, Format`:

```csv
Date,Title,Author,Genre,Format
3/14/2024,Dune,Frank Herbert,Sci-Fi,Book
11/30/2022,Project Hail Mary,,Sci-Fi,Audiobook
```

- `Date` is M/D/YYYY.
- `Format` is `Book` or `Audiobook` (case doesn't matter).
- `Author` and `Genre` may be blank.

Rows with a missing or invalid date, a missing title, or an unknown format are
skipped, and the import lists each skipped line and why it was skipped. Importing
the same file twice adds the rows twice.

Each row is one read. A row with the same title and author as a book already
logged (ignoring case) is added as another read of that book, which keeps its
genre unless it had none. Importing never looks anything up on Open Library.

## Looking books up

"Look up" in the add and edit forms searches Open Library by title and author,
or by ISBN if one is filled in. Picking a match fills only the fields that are
empty; where a field already has something different, the match's value is
offered next to it with "Use this". Genre is never filled in from Open Library:
its subjects are offered as chips, and one is picked for you only if it's a
genre you already use.

The cover is downloaded when you save and kept in the database, so a backup of
the database file includes every cover.

## Using it from Claude Code (MCP)

The app serves an MCP server at `/mcp`, so you can log books, edit them, ask
about your reading, and fill in details from Open Library by prompting Claude
Code. Add it once, using the address you reach the app at:

```sh
claude mcp add --transport http --scope user nextread http://<host>:3000/mcp
```

Then run `/mcp` in Claude Code and pick **Authenticate** for `nextread`. Your
browser opens NextRead: log in if asked, and click **Connect**. Claude Code
keeps the token it's given; do this once per machine.

This is OAuth as the MCP spec lays it out (`lib/oauth.ts`): clients register
themselves, and only clients running on your own machine can be connected
(their redirect address must be `localhost`). Tokens don't expire. See and
disconnect clients under **Connected apps** (the MCP logo).

Behind a proxy, set `PUBLIC_URL` (e.g. `https://reading.example.com`) so the
OAuth metadata gives the address clients reach the app at.

Then ask things like "log Piranesi by Susanna Clarke, finished yesterday, as an
audiobook" or "fill in details from Open Library for every book that hasn't
been matched yet". Matches only fill empty fields and never set genre, the
same as the form's Look up.

## Design

The visual direction, and the reasoning behind it, is in [DESIGN.md](DESIGN.md).
Read it before restyling a screen or adding one.

## Changing the schema

Edit `db/schema.ts`, then:

```sh
pnpm db:generate   # writes a new migration to db/migrations
pnpm db:migrate
```

## Deploying

Every push to `main` builds the Docker image and pushes it to
`ghcr.io/dennisdms/nextread:main-<commit time>-<sha>`
(`.github/workflows/build.yml`). Only the 5 newest images are kept.

The container serves on port 3000 and keeps its SQLite file at
`/data/nextread.db`, so mount a volume at `/data`. Pending migrations are
applied when the server starts (`instrumentation.ts`).

```sh
docker build -t nextread .
docker run -p 3000:3000 -v nextread-data:/data nextread
```

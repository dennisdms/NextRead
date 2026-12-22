# NextRead

A reading log: record the books you finish, import them from a CSV, and see
them broken down by genre and format.

Built with Next.js, SQLite (via Drizzle), and Recharts.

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

Then open http://localhost:3000.

## Importing a CSV

The file needs a header row with the columns `Date, Title, Author, Genre, Format`:

```csv
Date,Title,Author,Genre,Format
3/14/2024,Dune,Frank Herbert,Sci-Fi,Book
11/30/2022,Project Hail Mary,,Sci-Fi,Audiobook
```

- `Date` is M/D/YYYY.
- `Format` is `Book` or `Audiobook` (case doesn't matter).
- `Author` and `Genre` may be blank.

Rows with a missing or invalid date, a missing title, or an unknown format are
skipped, and the page lists each skipped line and why it was skipped. Importing
the same file twice adds the rows twice.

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

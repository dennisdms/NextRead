import Link from "next/link";
import { listApiTokens, requireUser } from "@/lib/auth";
import { allReads, countBy, usedGenres } from "@/lib/queries";
import { FORMAT_HUE, formatDate, genreColors, NO_GENRE } from "@/lib/palette";
import { Account } from "./Account";
import { addBook } from "./actions";
import { BookForm } from "./BookForm";
import { PieByCount } from "./Charts";
import { DeleteButton } from "./DeleteButton";
import { ImportForm } from "./ImportForm";
import { Shelf } from "./Shelf";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireUser();
  // One entry per read, so a reread counts twice in the charts and the log.
  const entries = allReads();
  const genres = usedGenres();
  const colors = genreColors(entries.map((e) => ({ id: e.bookId, genre: e.genre })));

  const byGenre = countBy(entries, (b) => b.genre ?? NO_GENRE).map((s) => ({
    ...s,
    fill: colors.get(s.name),
  }));
  const byFormat = countBy(entries, (b) => b.format).map((s) => ({
    ...s,
    fill: FORMAT_HUE,
    striped: s.name === "Audiobook",
  }));

  return (
    <main className="page">
      <header className="masthead">
        <h1>NextRead</h1>
        <Account user={user} apps={listApiTokens(user.id)} />
      </header>

      <Shelf books={entries} colors={colors} />

      <div className="layout">
        <section className="add panel">
          <h2>Add a book</h2>
          <BookForm action={addBook} genres={genres} submitLabel="Add book" />
        </section>

        <div className="charts">
          <PieByCount title="Reads by genre" data={byGenre} />
          <PieByCount title="Reads by format" data={byFormat} />
        </div>

        <section className="log">
          <h2>
            Reading log <span className="count">{entries.length}</span>
          </h2>
          {entries.length === 0 ? (
            <p className="empty">No books yet. Add one, or import a CSV.</p>
          ) : (
            <table className="books">
              <thead>
                <tr>
                  <th>Date finished</th>
                  <th>Title</th>
                  <th>Author</th>
                  <th>Genre</th>
                  <th>Format</th>
                  <th>
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map((b) => (
                  <tr key={b.id}>
                    <td className="col-date">{formatDate(b.dateFinished)}</td>
                    <td className="col-title">{b.title}</td>
                    <td className="col-author">{b.author}</td>
                    <td className="col-genre">
                      {b.genre && (
                        <>
                          <span className="swatch" style={{ backgroundColor: colors.get(b.genre) }} />
                          {b.genre}
                        </>
                      )}
                    </td>
                    <td className="col-format">{b.format}</td>
                    <td className="col-actions">
                      <Link href={`/reads/${b.id}/edit`}>Edit</Link>
                      <DeleteButton id={b.id} title={b.title} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="import panel">
          <h2>Import a CSV</h2>
          <ImportForm />
        </section>
      </div>
    </main>
  );
}

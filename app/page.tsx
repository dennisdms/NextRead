import Link from "next/link";
import { allBooks, countBy, usedGenres } from "@/lib/queries";
import { FORMAT_HUE, formatDate, genreColors, NO_GENRE } from "@/lib/palette";
import { addBook } from "./actions";
import { BookForm } from "./BookForm";
import { PieByCount } from "./Charts";
import { DeleteButton } from "./DeleteButton";
import { ImportForm } from "./ImportForm";
import { Shelf } from "./Shelf";

export const dynamic = "force-dynamic";

export default function Home() {
  const books = allBooks();
  const genres = usedGenres();
  const colors = genreColors(books);

  const byGenre = countBy(books, (b) => b.genre ?? NO_GENRE).map((s) => ({
    ...s,
    fill: colors.get(s.name),
  }));
  const byFormat = countBy(books, (b) => b.format).map((s) => ({
    ...s,
    fill: FORMAT_HUE,
    striped: s.name === "Audiobook",
  }));

  return (
    <main className="page">
      <header className="masthead">
        <h1>NextRead</h1>
      </header>

      <Shelf books={books} colors={colors} />

      <div className="layout">
        <section className="add panel">
          <h2>Add a book</h2>
          <BookForm action={addBook} genres={genres} submitLabel="Add book" />
        </section>

        <div className="charts">
          <PieByCount title="Books by genre" data={byGenre} />
          <PieByCount title="Books by format" data={byFormat} />
        </div>

        <section className="log">
          <h2>
            Reading log <span className="count">{books.length}</span>
          </h2>
          {books.length === 0 ? (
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
                {books.map((b) => (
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
                      <Link href={`/books/${b.id}/edit`}>Edit</Link>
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

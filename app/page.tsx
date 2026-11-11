import Link from "next/link";
import { allBooks, countBy, usedGenres } from "@/lib/queries";
import { addBook } from "./actions";
import { BookForm } from "./BookForm";
import { PieByCount } from "./Charts";
import { DeleteButton } from "./DeleteButton";
import { ImportForm } from "./ImportForm";

export const dynamic = "force-dynamic";

export default function Home() {
  const books = allBooks();
  const genres = usedGenres();

  return (
    <main>
      <h1>NextRead</h1>

      <PieByCount title="Books by Genre" data={countBy(books, (b) => b.genre ?? "(no genre)")} />
      <PieByCount title="Books by Format" data={countBy(books, (b) => b.format)} />

      <h2>Add a book</h2>
      <BookForm action={addBook} genres={genres} submitLabel="Add book" />

      <h2>Import CSV</h2>
      <ImportForm />

      <h2>Books ({books.length})</h2>
      <table>
        <thead>
          <tr>
            <th>Date finished</th>
            <th>Title</th>
            <th>Author</th>
            <th>Genre</th>
            <th>Format</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {books.map((b) => (
            <tr key={b.id}>
              <td>{b.dateFinished}</td>
              <td>{b.title}</td>
              <td>{b.author}</td>
              <td>{b.genre}</td>
              <td>{b.format}</td>
              <td>
                <Link href={`/books/${b.id}/edit`}>Edit</Link>
                <DeleteButton id={b.id} title={b.title} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}

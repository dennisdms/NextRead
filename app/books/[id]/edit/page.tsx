import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { books } from "@/db/schema";
import { usedGenres } from "@/lib/queries";
import { updateBook } from "../../../actions";
import { BookForm } from "../../../BookForm";

export const dynamic = "force-dynamic";

export default async function EditBook({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const book = Number.isInteger(id) ? db.select().from(books).where(eq(books.id, id)).get() : undefined;
  if (!book) notFound();

  return (
    <main className="page narrow">
      <header className="masthead">
        <Link href="/" className="wordmark">
          NextRead
        </Link>
      </header>
      <p className="back">
        <Link href="/">Back to the reading log</Link>
      </p>
      <h1 className="edit-title">
        Edit <cite>{book.title}</cite>
      </h1>
      <BookForm
        action={updateBook.bind(null, book.id)}
        genres={usedGenres()}
        submitLabel="Save changes"
        initial={{
          date: book.dateFinished,
          title: book.title,
          author: book.author ?? "",
          genre: book.genre ?? "",
          format: book.format,
        }}
      />
    </main>
  );
}

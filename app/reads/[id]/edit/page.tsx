import Link from "next/link";
import { notFound } from "next/navigation";
import { listApiTokens, requireUser } from "@/lib/auth";
import { readById, usedGenres } from "@/lib/queries";
import { Account } from "../../../Account";
import { updateBookRead } from "../../../actions";
import { BookForm } from "../../../BookForm";

export const dynamic = "force-dynamic";

export default async function EditRead({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const entry = Number.isInteger(id) ? readById(id) : undefined;
  if (!entry) notFound();

  return (
    <main className="page narrow">
      <header className="masthead">
        <Link href="/" className="wordmark">
          NextRead
        </Link>
        <Account user={user} apps={listApiTokens(user.id)} />
      </header>
      <p className="back">
        <Link href="/">Back to the reading log</Link>
      </p>
      <h1 className="edit-title">
        Edit <cite>{entry.title}</cite>
      </h1>
      <BookForm
        action={updateBookRead.bind(null, entry.id)}
        genres={usedGenres()}
        submitLabel="Save changes"
        coverUrl={entry.hasCover ? `/covers/${entry.bookId}` : undefined}
        initial={{
          date: entry.dateFinished,
          title: entry.title,
          author: entry.author ?? "",
          genre: entry.genre ?? "",
          format: entry.format,
          isbn: entry.isbn ?? "",
          pageCount: entry.pageCount?.toString() ?? "",
          publishedYear: entry.publishedYear?.toString() ?? "",
          description: entry.description ?? "",
          openLibraryKey: entry.openLibraryKey ?? "",
        }}
      />
    </main>
  );
}

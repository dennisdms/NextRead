"use client";

import { deleteBook } from "./actions";

export function DeleteButton({ id, title }: { id: number; title: string }) {
  return (
    <form
      action={deleteBook.bind(null, id)}
      onSubmit={(e) => {
        if (!confirm(`Delete "${title}"?`)) e.preventDefault();
      }}
    >
      <button type="submit" className="link-button">
        Delete
      </button>
    </form>
  );
}

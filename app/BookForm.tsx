"use client";

import { useActionState } from "react";
import { FORMATS } from "@/db/schema";
import type { BookFormState } from "./actions";
import type { BookInput } from "@/lib/books";

type Props = {
  action: (prev: BookFormState, formData: FormData) => Promise<BookFormState>;
  genres: string[];
  initial?: BookInput;
  submitLabel: string;
};

const EMPTY: BookInput = { date: "", title: "", author: "", genre: "", format: "Book" };

export function BookForm({ action, genres, initial = EMPTY, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, { errors: [] });
  // React resets the form after each submit; refill it from the submitted
  // values when there were errors, otherwise from the initial values.
  const values = state.values ?? initial;
  const formKey = `${state.saved ?? 0}-${state.values ? JSON.stringify(state.values) : ""}`;

  return (
    <form action={formAction} key={formKey} className="book-form">
      {state.errors.length > 0 && (
        <ul role="alert" className="message error">
          {state.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <label className="field field-title">
        <span>Title</span>
        <input name="title" required defaultValue={values.title} />
      </label>
      <label className="field field-author">
        <span>
          Author <small>optional</small>
        </span>
        <input name="author" defaultValue={values.author} />
      </label>
      <label className="field field-date">
        <span>Date finished</span>
        <input type="date" name="date" required defaultValue={values.date} />
      </label>
      <label className="field field-format">
        <span>Format</span>
        <select name="format" defaultValue={values.format}>
          {FORMATS.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <label className="field field-genre">
        <span>
          Genre <small>pick one or type a new one</small>
        </span>
        <input name="genre" list="genre-options" defaultValue={values.genre} />
        <datalist id="genre-options">
          {genres.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
      </label>
      <button type="submit" className="button" disabled={pending}>
        {submitLabel}
      </button>
    </form>
  );
}

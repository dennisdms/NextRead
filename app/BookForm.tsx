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
    <form action={formAction} key={formKey}>
      {state.errors.length > 0 && (
        <ul role="alert">
          {state.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <p>
        <label>
          Date finished <input type="date" name="date" required defaultValue={values.date} />
        </label>
      </p>
      <p>
        <label>
          Title <input name="title" required defaultValue={values.title} />
        </label>
      </p>
      <p>
        <label>
          Author <input name="author" defaultValue={values.author} />
        </label>
      </p>
      <p>
        <label>
          Genre <input name="genre" list="genre-options" defaultValue={values.genre} />
        </label>
        <datalist id="genre-options">
          {genres.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
      </p>
      <p>
        <label>
          Format{" "}
          <select name="format" defaultValue={values.format}>
            {FORMATS.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
      </p>
      <button type="submit" disabled={pending}>
        {submitLabel}
      </button>
    </form>
  );
}

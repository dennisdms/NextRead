"use client";

import { useActionState, useId, useRef, startTransition } from "react";
import { FORMATS } from "@/db/schema";
import { addBook, type BookFormState, type FormValues } from "./actions";

type Props = {
  values: FormValues;
  onChange: (values: FormValues) => void;
  genres: string[];
  notice?: string;
  onSaved: (saved: NonNullable<BookFormState["saved"]>) => void;
  /** Carry what's typed over to the full form and look it up. */
  onLookUp: () => void;
};

/** The add form above the log: only what a read needs. Look-up and details are in the full form. */
export function QuickAdd({ values, onChange, genres, notice, onSaved, onLookUp }: Props) {
  const titleRef = useRef<HTMLInputElement>(null);
  const genresId = useId();
  const [state, submit, pending] = useActionState(
    async (prev: BookFormState, formData: FormData) => {
      const next = await addBook(prev, formData);
      if (next.saved) {
        onSaved(next.saved);
        titleRef.current?.focus({ preventScroll: true });
      }
      return next;
    },
    { errors: [] },
  );
  const field = (k: "title" | "author" | "genre" | "date" | "format") => ({
    name: k,
    value: values[k],
    onChange: (e: { target: { value: string } }) => onChange({ ...values, [k]: e.target.value }),
  });

  return (
    <form
      className="quick-add panel"
      aria-label="Add a book"
      // Not `action`, which would reset the format to Book after an error.
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => submit(formData));
      }}
    >
      <label className="field quick-title">
        <span>Title</span>
        <input ref={titleRef} required {...field("title")} />
      </label>
      <label className="field quick-author">
        <span>Author</span>
        <input {...field("author")} />
      </label>
      <label className="field quick-genre">
        <span>Genre</span>
        <input list={genresId} {...field("genre")} />
      </label>
      <datalist id={genresId}>
        {genres.map((g) => (
          <option key={g} value={g} />
        ))}
      </datalist>
      <label className="field quick-date">
        <span>Date finished</span>
        <input type="date" required {...field("date")} />
      </label>
      <label className="field quick-format">
        <span>Format</span>
        <select {...field("format")}>
          {FORMATS.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <div className="quick-actions">
        <button type="submit" className="button" disabled={pending}>
          Add book
        </button>
        <button type="button" className="text-button" onClick={onLookUp}>
          Look up
        </button>
      </div>
      {state.errors.length > 0 ? (
        <ul role="alert" className="message error">
          {state.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : (
        notice && (
          <p role="status" className="message">
            {notice}
          </p>
        )
      )}
    </form>
  );
}

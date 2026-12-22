"use client";

import { useActionState } from "react";
import { importCsv, type ImportState } from "./actions";

export function ImportForm() {
  const [state, formAction, pending] = useActionState<ImportState, FormData>(importCsv, {
    status: "idle",
  });

  return (
    <form action={formAction} className="import-form">
      <p className="hint">Columns: Date, Title, Author, Genre, Format. Dates as M/D/YYYY.</p>
      <input type="file" name="file" accept=".csv,text/csv" required aria-label="CSV file" />
      <button type="submit" className="button quiet" disabled={pending}>
        Import
      </button>
      {state.status === "error" && (
        <p role="alert" className="message error">
          {state.error}
        </p>
      )}
      {state.status === "done" && (
        <div role="status" className="message">
          <p>
            Added {state.added} read{state.added === 1 ? "" : "s"}.
            {state.skipped.length > 0 &&
              ` Skipped ${state.skipped.length} row${state.skipped.length === 1 ? "" : "s"}:`}
          </p>
          {state.skipped.length > 0 && (
            <ul>
              {state.skipped.map((s) => (
                <li key={s.line}>
                  Line {s.line}: {s.reasons.join("; ")}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}

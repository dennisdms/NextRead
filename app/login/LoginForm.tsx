"use client";

import { useActionState } from "react";
import { type LoginState, logIn } from "../actions";

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(logIn, {});

  return (
    <form action={formAction} className="stack-form">
      <input type="hidden" name="next" value={next} />
      <label className="field" htmlFor="username">
        Username
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={state.username}
          required
        />
      </label>
      <label className="field" htmlFor="password">
        Password
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && (
        <p role="alert" className="message error">
          {state.error}
        </p>
      )}
      <button type="submit" className="button" disabled={pending}>
        Log in
      </button>
    </form>
  );
}

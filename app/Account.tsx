import type { User } from "@/lib/auth";
import { logOut } from "./actions";

/** Who's logged in, beside the wordmark. */
export function Account({ user }: { user: User }) {
  return (
    <nav className="account" aria-label="Account">
      <span>{user.username}</span>
      <form action={logOut}>
        <button type="submit" className="link-button">
          Log out
        </button>
      </form>
    </nav>
  );
}

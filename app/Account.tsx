import Link from "next/link";
import type { User } from "@/lib/auth";
import { logOut } from "./actions";

/** Who's logged in, beside the wordmark. */
export function Account({ user }: { user: User }) {
  return (
    <nav className="account" aria-label="Account">
      <span>{user.username}</span>
      <Link href="/apps">Connected apps</Link>
      <form action={logOut}>
        <button type="submit">Log out</button>
      </form>
    </nav>
  );
}

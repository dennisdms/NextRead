import type { User } from "@/lib/auth";
import { formatDate } from "@/lib/palette";
import { logOut } from "./actions";
import { DisconnectButton } from "./DisconnectButton";

type App = {
  id: number;
  name: string;
  createdAt: number;
  lastUsedAt: number | null;
};

const day = (ms: number) => formatDate(new Date(ms).toISOString().slice(0, 10));

/** Who's logged in, beside the wordmark, with the MCP clients they've connected if given. */
export function Account({ user, apps }: { user: User; apps?: App[] }) {
  return (
    <nav className="account" aria-label="Account">
      <span>{user.username}</span>
      {apps && (
        <details className="apps">
          <summary>Apps ({apps.length})</summary>
          <div className="apps-menu">
            {apps.length === 0 ? (
              <p className="empty">
                Nothing connected. Add <code>/mcp</code> to an MCP client such as Claude Code to connect it.
              </p>
            ) : (
              <ul>
                {apps.map((a) => (
                  <li key={a.id}>
                    <span className="app-name">{a.name}</span>
                    <span className="app-meta">
                      Connected {day(a.createdAt)} ·{" "}
                      {a.lastUsedAt ? `last used ${day(a.lastUsedAt)}` : "never used"}
                    </span>
                    <DisconnectButton id={a.id} name={a.name} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      )}
      <form action={logOut}>
        <button type="submit">Log out</button>
      </form>
    </nav>
  );
}

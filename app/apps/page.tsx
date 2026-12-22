import Link from "next/link";
import { listApiTokens, requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/palette";
import { Account } from "../Account";
import { DisconnectButton } from "./DisconnectButton";

export const dynamic = "force-dynamic";

const day = (ms: number) => formatDate(new Date(ms).toISOString().slice(0, 10));

export default async function ConnectedApps() {
  const user = await requireUser();
  const apps = listApiTokens(user.id);

  return (
    <main className="page narrow">
      <header className="masthead">
        <Link href="/" className="wordmark">
          NextRead
        </Link>
        <Account user={user} />
      </header>
      <p className="back">
        <Link href="/">Back to the reading log</Link>
      </p>
      <h1 className="edit-title">Connected apps</h1>
      <p className="hint">
        MCP clients such as Claude Code that you&apos;ve allowed to use the log. To connect one, add{" "}
        <code>/mcp</code> to it as an MCP server; it will send you here to log in and allow it.
      </p>

      <section className="apps-list">
        {apps.length === 0 ? (
          <p className="empty">Nothing connected yet.</p>
        ) : (
          <ul>
            {apps.map((a) => (
              <li key={a.id}>
                <span className="app-name">{a.name}</span>
                <span className="app-meta">
                  Connected {day(a.createdAt)} · {a.lastUsedAt ? `last used ${day(a.lastUsedAt)}` : "never used"}
                </span>
                <DisconnectButton id={a.id} name={a.name} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

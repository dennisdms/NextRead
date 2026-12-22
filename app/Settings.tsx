import type { User } from "@/lib/auth";
import { formatDate } from "@/lib/palette";
import { Account } from "./Account";
import { DisconnectButton } from "./DisconnectButton";
import { ImportForm } from "./ImportForm";

type App = {
  id: number;
  name: string;
  createdAt: number;
  lastUsedAt: number | null;
};

const day = (ms: number) => formatDate(new Date(ms).toISOString().slice(0, 10));

/** What's needed only now and then: the CSV import, connected MCP clients, and logging out. */
export function Settings({ user, apps }: { user: User; apps: App[] }) {
  return (
    <div className="settings">
      <section>
        <h3>Import a CSV</h3>
        <ImportForm />
      </section>
      <section>
        <h3>Connected apps</h3>
        {apps.length === 0 ? (
          <p className="hint">
            Nothing connected. Add <code>/mcp</code> to an MCP client such as Claude Code to connect it.
          </p>
        ) : (
          <ul className="apps">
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
      <Account user={user} />
    </div>
  );
}

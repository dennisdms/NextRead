import { formatDate } from "@/lib/palette";
import { DisconnectButton } from "./DisconnectButton";

type App = {
  id: number;
  name: string;
  createdAt: number;
  lastUsedAt: number | null;
};

const day = (ms: number) => formatDate(new Date(ms).toISOString().slice(0, 10));

/** The MCP clients connected to the log. */
export function Apps({ apps }: { apps: App[] }) {
  if (apps.length === 0) {
    return (
      <p className="hint">
        Nothing connected. Add <code>/mcp</code> to an MCP client such as Claude Code to connect it.
      </p>
    );
  }
  return (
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
  );
}

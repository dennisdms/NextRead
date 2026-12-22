import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { findClient } from "@/lib/oauth";
import { Account } from "../Account";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;

/** Where an MCP client sends the owner to allow it to use the log. */
export default async function Authorize({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const param = (k: string) => (typeof params[k] === "string" ? params[k] : "");

  const user = await currentUser();
  if (!user) {
    const query = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => typeof e[1] === "string"));
    redirect(`/login?next=${encodeURIComponent(`/authorize?${query}`)}`);
  }

  const redirectUri = param("redirect_uri");
  const client = findClient(param("client_id"), redirectUri);
  const problem = !client
    ? "This app isn't registered, or asked to be sent back somewhere it didn't register."
    : param("response_type") !== "code" || param("code_challenge_method") !== "S256" || !param("code_challenge")
      ? "This app sent a request NextRead doesn't support."
      : null;

  return (
    <main className="page">
      <header className="masthead">
        <h1>NextRead</h1>
        <Account user={user} />
      </header>
      <section className="login panel">
        {problem || !client ? (
          <>
            <h2>Can&apos;t connect</h2>
            <p role="alert" className="message error">
              {problem}
            </p>
          </>
        ) : (
          <>
            <h2>Connect {client.name}?</h2>
            <p className="consent">
              <strong>{client.name}</strong> will be able to read and change your reading log until you
              disconnect it under “Import, apps and account” on the main page.
            </p>
            <form method="post" action="/authorize/decision" className="consent-actions">
              <input type="hidden" name="client_id" value={client.clientId} />
              <input type="hidden" name="redirect_uri" value={redirectUri} />
              <input type="hidden" name="code_challenge" value={param("code_challenge")} />
              <input type="hidden" name="state" value={param("state")} />
              <button type="submit" name="decision" value="allow" className="button">
                Connect
              </button>
              <button type="submit" name="decision" value="deny" className="button quiet">
                Cancel
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}

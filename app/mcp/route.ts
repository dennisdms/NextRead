import { createMcpHandler } from "@modelcontextprotocol/server";
import { hasValidApiToken } from "@/lib/auth";
import { publicOrigin } from "@/lib/oauth";
import { createNextReadServer } from "@/lib/mcp";

// Needs a bearer token from the OAuth flow (lib/oauth.ts). See README.
const handler = createMcpHandler(() => createNextReadServer());

async function serve(request: Request): Promise<Response> {
  // MCP clients like Claude Code send no Origin. A browser does, so refuse one
  // from another site, which keeps web pages from driving the log.
  const origin = request.headers.get("origin");
  if (origin && originHost(origin) !== request.headers.get("host")) {
    return new Response("Cross-origin requests are not allowed", { status: 403 });
  }
  if (!hasValidApiToken(request)) {
    // Points the client at the OAuth metadata, so it can send the owner to log in and allow it.
    const metadata = `${publicOrigin(request)}/.well-known/oauth-protected-resource`;
    return new Response("Connect this client to NextRead first", {
      status: 401,
      headers: { "WWW-Authenticate": `Bearer resource_metadata="${metadata}"` },
    });
  }
  return handler.fetch(request);
}

function originHost(origin: string): string | null {
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
}

export { serve as DELETE, serve as GET, serve as POST };

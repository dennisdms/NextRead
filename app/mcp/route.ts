import { createMcpHandler } from "@modelcontextprotocol/server";
import { createNextReadServer } from "@/lib/mcp";

// No auth: the app is only reachable over Tailscale. See README.
const handler = createMcpHandler(() => createNextReadServer());

async function serve(request: Request): Promise<Response> {
  // MCP clients like Claude Code send no Origin. A browser does, so refuse one
  // from another site, which keeps web pages from driving the log.
  const origin = request.headers.get("origin");
  if (origin && originHost(origin) !== request.headers.get("host")) {
    return new Response("Cross-origin requests are not allowed", { status: 403 });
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

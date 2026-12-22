import { publicOrigin } from "@/lib/oauth";

/** Tells MCP clients that /mcp's tokens come from this app's own OAuth endpoints (RFC 9728). */
export function GET(request: Request) {
  const origin = publicOrigin(request);
  return Response.json({
    resource: `${origin}/mcp`,
    authorization_servers: [origin],
    bearer_methods_supported: ["header"],
  });
}

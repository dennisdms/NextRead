import { registerClient } from "@/lib/oauth";

/** OAuth dynamic client registration (RFC 7591), for public clients on the owner's machine. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const redirectUris: unknown = body?.redirect_uris;
  if (!Array.isArray(redirectUris) || !redirectUris.every((u) => typeof u === "string")) {
    return Response.json({ error: "invalid_redirect_uri", error_description: "redirect_uris is required" }, { status: 400 });
  }
  const name = typeof body.client_name === "string" && body.client_name.trim() ? body.client_name.trim() : "MCP client";
  const client = registerClient(name.slice(0, 100), redirectUris);
  if ("error" in client) {
    return Response.json({ error: "invalid_redirect_uri", error_description: client.error }, { status: 400 });
  }
  return Response.json(
    {
      client_id: client.clientId,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: client.name,
      redirect_uris: client.redirectUris,
      grant_types: ["authorization_code"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    { status: 201 },
  );
}

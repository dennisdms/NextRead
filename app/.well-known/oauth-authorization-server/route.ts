import { publicOrigin } from "@/lib/oauth";

/** Where MCP clients register, send the owner to allow them, and get a token (RFC 8414). */
export function GET(request: Request) {
  const origin = publicOrigin(request);
  return Response.json({
    issuer: origin,
    authorization_endpoint: `${origin}/authorize`,
    token_endpoint: `${origin}/token`,
    registration_endpoint: `${origin}/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
  });
}

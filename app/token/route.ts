import { exchangeCode } from "@/lib/oauth";

/** Swaps an authorization code for a bearer token for /mcp. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const field = (k: string) => {
    const v = form?.get(k);
    return typeof v === "string" ? v : "";
  };
  if (field("grant_type") !== "authorization_code") {
    return Response.json({ error: "unsupported_grant_type" }, { status: 400 });
  }
  const token = exchangeCode(field("code"), field("client_id"), field("redirect_uri"), field("code_verifier"));
  if (!token) return Response.json({ error: "invalid_grant" }, { status: 400 });
  return Response.json({ access_token: token, token_type: "Bearer" }, { headers: { "Cache-Control": "no-store" } });
}

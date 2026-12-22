import { createHash, randomBytes } from "node:crypto";
import { eq, lt } from "drizzle-orm";
import { db } from "@/db";
import { oauthClients, oauthCodes } from "@/db/schema";
import { createApiToken } from "./auth";

// OAuth for MCP clients, as the MCP spec lays out: a client registers itself
// (/register), the owner logs in and allows it (/authorize), and the client
// swaps the code it's sent for a bearer token (/token). Only clients that run
// on the owner's machine are allowed: redirect URIs must be loopback. Tokens
// don't expire; they're revoked on the connected apps page.

const CODE_MINUTES = 5;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * The address the app is reached at, for URLs in OAuth metadata. PUBLIC_URL
 * when set (behind a proxy), otherwise worked out from the request.
 */
export function publicOrigin(request: Request): string {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, "");
  const url = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  return `${proto}://${host}`;
}

function isLoopback(uri: string): boolean {
  try {
    const url = new URL(uri);
    return url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
}

/** Loopback redirects may use any port (RFC 8252 §7.3): the client picks a free one each time. */
function sameRedirect(registered: string, requested: string): boolean {
  if (registered === requested) return true;
  const a = new URL(registered);
  const b = new URL(requested);
  return a.hostname === b.hostname && a.pathname === b.pathname && a.search === b.search;
}

export type Client = { clientId: string; name: string; redirectUris: string[] };

export function registerClient(name: string, redirectUris: string[]): Client | { error: string } {
  if (redirectUris.length === 0) return { error: "redirect_uris is required" };
  if (!redirectUris.every(isLoopback)) {
    return { error: "Only loopback redirect URIs (http://localhost, http://127.0.0.1) are allowed" };
  }
  const client = { clientId: randomBytes(16).toString("base64url"), name, redirectUris };
  db.insert(oauthClients)
    .values({ ...client, redirectUris: JSON.stringify(redirectUris), createdAt: Date.now() })
    .run();
  return client;
}

/** The client, if it exists and registered this redirect URI. */
export function findClient(clientId: string, redirectUri: string): Client | null {
  const row = db.select().from(oauthClients).where(eq(oauthClients.clientId, clientId)).get();
  if (!row || !isLoopback(redirectUri)) return null;
  const redirectUris: string[] = JSON.parse(row.redirectUris);
  if (!redirectUris.some((r) => sameRedirect(r, redirectUri))) return null;
  return { clientId: row.clientId, name: row.name, redirectUris };
}

/** A one-time code for the client to swap for a token. */
export function createCode(userId: number, client: Client, redirectUri: string, codeChallenge: string): string {
  const code = randomBytes(32).toString("base64url");
  const now = Date.now();
  db.delete(oauthCodes).where(lt(oauthCodes.expiresAt, now)).run();
  db.insert(oauthCodes)
    .values({
      codeHash: sha256(code),
      clientId: client.clientId,
      userId,
      redirectUri,
      codeChallenge,
      expiresAt: now + CODE_MINUTES * 60 * 1000,
    })
    .run();
  return code;
}

/** Swaps a code for a new token, checking it against the authorize request. Null if anything is off. */
export function exchangeCode(code: string, clientId: string, redirectUri: string, codeVerifier: string): string | null {
  return db.transaction((tx) => {
    const row = tx.select().from(oauthCodes).where(eq(oauthCodes.codeHash, sha256(code))).get();
    if (!row) return null;
    // Single use, even if the rest doesn't check out.
    tx.delete(oauthCodes).where(eq(oauthCodes.codeHash, row.codeHash)).run();
    const challenge = createHash("sha256").update(codeVerifier).digest("base64url");
    if (
      row.expiresAt < Date.now() ||
      row.clientId !== clientId ||
      row.redirectUri !== redirectUri ||
      row.codeChallenge !== challenge
    ) {
      return null;
    }
    const client = tx.select().from(oauthClients).where(eq(oauthClients.clientId, clientId)).get();
    return createApiToken(row.userId, client?.name ?? "MCP client");
  });
}

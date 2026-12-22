import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, desc, eq, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { apiTokens, sessions, users } from "@/db/schema";

// Accounts are made and reset in the container with scripts/users.mjs, which
// writes passwords in the same "<salt hex>:<scrypt hex>" form checked here.

const SESSION_COOKIE = "nextread_session";
const SESSION_DAYS = 30;

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

const sha256 = (token: string) => createHash("sha256").update(token).digest("hex");
const newToken = () => randomBytes(32).toString("base64url");

// Checked when the username is unknown, so a wrong name takes as long as a wrong password.
const DUMMY_HASH = `${"0".repeat(32)}:${"0".repeat(128)}`;

async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = await scryptAsync(password, Buffer.from(salt, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

/** Checks the password and starts a session in a cookie. False if they don't match. */
export async function logIn(username: string, password: string): Promise<boolean> {
  const user = db.select().from(users).where(eq(users.username, username)).get();
  const matches = await passwordMatches(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !matches) return false;

  const now = Date.now();
  const token = newToken();
  const expiresAt = now + SESSION_DAYS * 24 * 60 * 60 * 1000;
  db.delete(sessions).where(lt(sessions.expiresAt, now)).run();
  db.insert(sessions).values({ tokenHash: sha256(token), userId: user.id, expiresAt }).run();
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    // Plain http in development; the deployed app is always https.
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
  return true;
}

export async function logOut(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) db.delete(sessions).where(eq(sessions.tokenHash, sha256(token))).run();
  store.delete(SESSION_COOKIE);
}

export type User = { id: number; username: string };

/** Who this browser is logged in as, or null. */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = db
    .select({ id: users.id, username: users.username, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, sha256(token)))
    .get();
  if (!row || row.expiresAt < Date.now()) return null;
  return { id: row.id, username: row.username };
}

/** The logged-in user; sends anyone else to the login page. Call it before reading or changing the log. */
export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

/** Where to go after logging in: a path on this site, or the log. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
    ? next
    : "/";
}

/** Makes an MCP token for the user, named after the client. Returns the token itself, which is never stored. */
export function createApiToken(userId: number, name: string): string {
  const token = `nr_${newToken()}`;
  db.insert(apiTokens).values({ userId, name, tokenHash: sha256(token), createdAt: Date.now() }).run();
  return token;
}

export function listApiTokens(userId: number) {
  return db
    .select({ id: apiTokens.id, name: apiTokens.name, createdAt: apiTokens.createdAt, lastUsedAt: apiTokens.lastUsedAt })
    .from(apiTokens)
    .where(eq(apiTokens.userId, userId))
    .orderBy(desc(apiTokens.createdAt))
    .all();
}

export function revokeApiToken(userId: number, id: number): void {
  db.delete(apiTokens).where(and(eq(apiTokens.id, id), eq(apiTokens.userId, userId))).run();
}

/** True if the request carries `Authorization: Bearer <token>` for a token that exists. */
export function hasValidApiToken(request: Request): boolean {
  const match = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization") ?? "");
  if (!match) return false;
  const tokenHash = sha256(match[1]);
  const row = db.select({ id: apiTokens.id }).from(apiTokens).where(eq(apiTokens.tokenHash, tokenHash)).get();
  if (!row) return false;
  db.update(apiTokens).set({ lastUsedAt: Date.now() }).where(eq(apiTokens.id, row.id)).run();
  return true;
}

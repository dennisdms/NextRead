import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { covers } from "@/db/schema";
import { currentUser } from "@/lib/auth";

/** Serves a book's stored cover. */
export async function GET(request: Request, ctx: RouteContext<"/covers/[bookId]">) {
  if (!(await currentUser())) return new Response("Log in first", { status: 401 });
  const bookId = Number((await ctx.params).bookId);
  const cover = Number.isInteger(bookId)
    ? db.select().from(covers).where(eq(covers.bookId, bookId)).get()
    : undefined;
  if (!cover) return new Response("No cover", { status: 404 });

  // A cover can be replaced under the same URL, so revalidate, cheaply, by ETag.
  const etag = `"${createHash("sha1").update(cover.bytes).digest("base64url")}"`;
  const headers = { ETag: etag, "Cache-Control": "private, no-cache" };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  return new Response(new Uint8Array(cover.bytes), {
    headers: { ...headers, "Content-Type": cover.mimeType },
  });
}

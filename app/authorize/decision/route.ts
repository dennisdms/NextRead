import { currentUser } from "@/lib/auth";
import { createCode, findClient } from "@/lib/oauth";

/** The consent form's answer: sends the browser back to the client with a code, or with access_denied. */
export async function POST(request: Request) {
  // Only this app's own consent page may answer.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) {
    return new Response("Cross-origin requests are not allowed", { status: 403 });
  }
  const user = await currentUser();
  if (!user) return new Response("Log in first", { status: 401 });

  const form = await request.formData();
  const field = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  const redirectUri = field("redirect_uri");
  const client = findClient(field("client_id"), redirectUri);
  if (!client || !field("code_challenge")) return new Response("Bad authorization request", { status: 400 });

  const back = new URL(redirectUri);
  if (field("decision") === "allow") {
    back.searchParams.set("code", createCode(user.id, client, redirectUri, field("code_challenge")));
  } else {
    back.searchParams.set("error", "access_denied");
  }
  if (field("state")) back.searchParams.set("state", field("state"));
  return new Response(null, { status: 303, headers: { Location: back.toString() } });
}

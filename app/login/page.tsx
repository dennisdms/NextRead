import { redirect } from "next/navigation";
import { currentUser, safeNext } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  return (
    <main className="page narrow">
      <header className="masthead">
        <h1>NextRead</h1>
      </header>
      <section className="login panel">
        <h2>Log in</h2>
        <LoginForm next={next} />
      </section>
    </main>
  );
}

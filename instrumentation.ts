/**
 * Runs once when the Next.js server starts, before it serves a request: applies
 * pending migrations from db/migrations, so a fresh container gets its tables
 * without a separate `pnpm db:migrate` step.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.DATABASE_PATH === ":memory:") return;
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const { db } = await import("./db");
  try {
    migrate(db, { migrationsFolder: "db/migrations" });
  } catch (error) {
    // Next logs a failed register() but keeps serving; exit so the container
    // restarts instead of serving a database it couldn't migrate.
    console.error("Migrating the database failed:", error);
    process.exit(1);
  }
}

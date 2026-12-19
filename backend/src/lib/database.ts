import { neon } from "@neondatabase/serverless";

/** Server-side HTTP SQL client. Resolve the environment lazily so builds need no credentials. */
export function getSql() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error("DATABASE_URL is not configured.");
  return neon(connectionString);
}

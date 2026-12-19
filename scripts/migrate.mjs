import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

try {
  const connection = process.env.DATABASE_URL_UNPOOLED?.trim() || process.env.DATABASE_URL?.trim();
  if (!connection) throw new Error("Missing DATABASE_URL");

  // For Neon, the direct host is the matching pooled host without the -pooler suffix.
  const url = new URL(connection);
  if (url.hostname.endsWith(".neon.tech")) {
    url.hostname = url.hostname.replace(/-pooler(?=\.)/, "");
  }
  if (url.hostname.includes("-pooler.")) throw new Error("Use a direct migration URL");

  const sql = neon(url.toString());
  // This versioned DDL file contains simple statements with no embedded semicolons.
  const migration = await readFile(new URL("../db/migrations/001_neon_leads.sql", import.meta.url), "utf8");
  const statements = migration.split(";").map((statement) => statement.trim()).filter(Boolean);
  await sql.transaction(statements.map((statement) => sql.query(statement)));
  console.log("Neon migration 001 applied successfully (public_reports and leads).");
} catch (error) {
  // Avoid leaking URL/password or SQL parameter values in console output.
  const code = error && typeof error === "object" && typeof error.code === "string" ? ` (${error.code})` : "";
  console.error(`Database migration failed${code}. Check DATABASE_URL, the selected branch, and database permissions.`);
  process.exitCode = 1;
}

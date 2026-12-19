import { getSql } from "@/lib/database";
import { reportSnapshotSchema, type ReportSnapshot } from "@/lib/lead-schema";
import { isValidPublicReportId } from "@/lib/public-report-id";

export type PublicReport = {
  report: ReportSnapshot;
  createdAt: Date | null;
};

/** Queries only the public report table, never lead contact fields. */
export async function findPublicReport(id: string): Promise<PublicReport | null> {
  if (!isValidPublicReportId(id)) return null;

  const sql = getSql();
  const rows = await sql`SELECT report, created_at FROM public.public_reports
    WHERE public_report_id = ${id}`;
  const row = rows[0];
  if (!row) return null;
  const parsed = reportSnapshotSchema.safeParse(row.report);
  if (!parsed.success) return null;

  const createdAt = row.created_at instanceof Date
    ? row.created_at
    : typeof row.created_at === "string" ? new Date(row.created_at) : null;

  return {
    report: parsed.data,
    createdAt: createdAt && Number.isFinite(createdAt.getTime()) ? createdAt : null,
  };
}

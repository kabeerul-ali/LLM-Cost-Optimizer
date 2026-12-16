import { getDatabase } from "@/lib/mongodb";
import { reportSnapshotSchema, type ReportSnapshot } from "@/lib/lead-schema";
import { isValidPublicReportId } from "@/lib/public-report-id";

export type PublicReport = {
  report: ReportSnapshot;
  createdAt: Date | null;
};

/** Returns only the deliberately public report snapshot, never lead contact fields. */
export async function findPublicReport(id: string): Promise<PublicReport | null> {
  if (!isValidPublicReportId(id)) return null;

  const database = await getDatabase();
  const lead = await database.collection("leads").findOne(
    { publicReportId: id },
    { projection: { _id: 0, report: 1, createdAt: 1 } },
  );

  if (!lead || !lead.report) return null;
  const parsed = reportSnapshotSchema.safeParse(lead.report);
  if (!parsed.success) return null;

  return {
    report: parsed.data,
    createdAt: lead.createdAt instanceof Date ? lead.createdAt : null,
  };
}

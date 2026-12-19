import { createHash, randomUUID } from "node:crypto";
import { getSql } from "@/lib/database";
import type { LeadCaptureInput } from "@/lib/lead-schema";
import { createPublicReportId } from "@/lib/public-report-id";

type SavedLead = {
  duplicate: false;
  leadId: string;
  publicReportId: string;
} | {
  duplicate: true;
  publicReportId: string;
};

export async function saveLead(input: LeadCaptureInput): Promise<SavedLead> {
  const sql = getSql();
  const email = input.email.toLowerCase();
  const emailHash = createHash("sha256").update(email).digest("hex");
  const report = JSON.stringify(input.report);
  const reportFingerprint = createHash("sha256").update(report).digest("hex");
  const leadId = randomUUID();
  const publicReportId = createPublicReportId();

  try {
    // Both inserts commit or roll back together, including if a concurrent duplicate wins.
    await sql.transaction([
      sql`INSERT INTO public.public_reports (public_report_id, report)
          VALUES (${publicReportId}, ${report}::jsonb)`,
      sql`INSERT INTO public.leads (
            id, name, email, email_hash, report_fingerprint, company, role,
            monthly_spend_band, request_meterline_call, price_drop_alerts, public_report_id
          ) VALUES (
            ${leadId}, ${input.name}, ${email}, ${emailHash}, ${reportFingerprint},
            ${input.company}, ${input.role}, ${input.monthlySpendBand},
            ${input.requestMeterlineCall}, ${input.priceDropAlerts}, ${publicReportId}
          )`,
    ]);
    return { duplicate: false, leadId, publicReportId };
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      const existing = await sql`SELECT public_report_id FROM public.leads
        WHERE email_hash = ${emailHash} AND report_fingerprint = ${reportFingerprint}`;
      const existingId = existing[0]?.public_report_id;
      if (typeof existingId === "string") return { duplicate: true, publicReportId: existingId };
    }
    // An unrelated constraint violation or connection failure is not a successful submission.
    throw error;
  }
}

export async function updateLeadEmailStatus(
  leadId: string,
  status: "sent" | "not_configured" | "failed" | "unknown",
  providerMessageId?: string,
): Promise<void> {
  const sql = getSql();
  await sql`UPDATE public.leads
    SET email_status = ${status}, email_message_id = ${providerMessageId ?? null}, updated_at = now()
    WHERE id = ${leadId}`;
}

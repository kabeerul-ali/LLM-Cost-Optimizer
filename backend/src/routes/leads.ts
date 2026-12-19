import { leadCaptureSchema } from "@/lib/lead-schema";
import { saveLead, updateLeadEmailStatus } from "@/lib/lead-store";
import { checkLeadRateLimit } from "@/lib/lead-rate-limit";
import { sendLeadConfirmationEmail } from "@/lib/resend-email";


function makeReportUrl(request: Request, publicReportId: string): string {
  const configuredBase = process.env.APP_URL?.trim();
  const base = configuredBase || new URL(request.url).origin;
  try {
    const url = new URL(`/report/${publicReportId}`, base);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Unsupported report URL protocol");
    return url.toString();
  } catch {
    return new URL(`/report/${publicReportId}`, new URL(request.url).origin).toString();
  }
}

export async function handleLeads(request: Request, ip: string) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 32_000) {
    return Response.json({ error: "Submission is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 32_000) return Response.json({ error: "Submission is too large." }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = leadCaptureSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Please check your contact details and report." },
      { status: 400 },
    );
  }

  // Quietly accept honeypot submissions without storing them or revealing the check.
  if (parsed.data.fax_number) return Response.json({ success: true, discarded: true });

  try {
    const limit = await checkLeadRateLimit(ip);
    if (!limit.allowed) {
      return Response.json(
        { error: "Too many submissions. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
      );
    }

    const saved = await saveLead(parsed.data);
    const reportUrl = makeReportUrl(request, saved.publicReportId);
    if (saved.duplicate) {
      return Response.json({
        success: true,
        duplicate: true,
        emailStatus: "duplicate",
        reportUrl,
      });
    }

    let emailStatus: "sent" | "not_configured" | "failed" | "unknown" = "unknown";
    try {
      const delivery = await sendLeadConfirmationEmail(
        parsed.data,
        process.env,
        fetch,
        `lead-confirmation/${saved.leadId}`,
        reportUrl,
      );
      emailStatus = delivery.status;
      await updateLeadEmailStatus(saved.leadId, emailStatus, delivery.providerMessageId);
    } catch {
      // The lead is already safely stored. Email bookkeeping must not turn a saved lead into an API failure.
      console.error("Lead email status could not be persisted.");
    }

    return Response.json(
      { success: true, leadId: saved.leadId, emailStatus, reportUrl },
      { status: 201 },
    );
  } catch {
    return Response.json(
      { error: "Lead capture is temporarily unavailable. Your results are still available; please try again later." },
      { status: 503 },
    );
  }
}

import type { LeadCaptureInput } from "./lead-schema";

export type EmailDeliveryStatus = "sent" | "not_configured" | "failed";

type ResendResponse = { id?: string; message?: string; name?: string };
type ResendEnvironment = Record<string, string | undefined> & {
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function money(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

export async function sendLeadConfirmationEmail(
  lead: Pick<LeadCaptureInput, "name" | "email" | "report">,
  env: ResendEnvironment = process.env,
  fetcher: typeof fetch = fetch,
  idempotencyKey?: string,
  reportUrl?: string,
): Promise<{ status: EmailDeliveryStatus; providerMessageId?: string }> {
  const apiKey = env.RESEND_API_KEY;
  const from = env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) return { status: "not_configured" };

  const name = escapeHtml(lead.name);
  const current = money(lead.report.currentMonthlySpend);
  const optimized = money(lead.report.optimizedMonthlySpend);
  const monthly = money(lead.report.monthlySavings);
  const annual = money(lead.report.annualSavings);
  const subject = "Your LLM cost optimization summary";
  const text = [
    `Hi ${lead.name},`,
    "",
    "Thanks for using Meterwise. Your optimization report has been saved.",
    "",
    `Current estimated monthly spend: ${current}`,
    `Optimized estimated monthly spend: ${optimized}`,
    `Estimated monthly savings: ${monthly}`,
    `Estimated annual savings: ${annual}`,
    "",
    "These figures are estimates based on the workload details and assumptions you provided.",
    ...(reportUrl ? [`View your shareable report: ${reportUrl}`] : []),
    "",
    "— Meterwise",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px 16px;background:#f6f8f5;font-family:Arial,sans-serif;color:#17211d">
    <main style="max-width:560px;margin:0 auto;padding:28px;background:#fff;border:1px solid #e6ebe7;border-radius:12px">
      <p style="margin:0 0 18px;color:#56853d;font-size:12px;font-weight:700;letter-spacing:1px">METERWISE · LLM SPEND INTELLIGENCE</p>
      <h1 style="margin:0 0 12px;font-size:24px">Your report is saved.</h1>
      <p style="color:#5f6d63;line-height:1.6">Hi ${name}, thanks for using Meterwise. Here is a summary of your estimated LLM costs.</p>
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:22px 0">
        <tr><td style="padding:10px 0;color:#68766d;border-bottom:1px solid #e6ebe7">Current monthly spend</td><td style="padding:10px 0;text-align:right;font-weight:700;border-bottom:1px solid #e6ebe7">${current}</td></tr>
        <tr><td style="padding:10px 0;color:#68766d;border-bottom:1px solid #e6ebe7">Optimized monthly spend</td><td style="padding:10px 0;text-align:right;font-weight:700;border-bottom:1px solid #e6ebe7">${optimized}</td></tr>
        <tr><td style="padding:10px 0;color:#68766d;border-bottom:1px solid #e6ebe7">Estimated monthly savings</td><td style="padding:10px 0;text-align:right;font-weight:700;color:#56853d;border-bottom:1px solid #e6ebe7">${monthly}</td></tr>
        <tr><td style="padding:10px 0;color:#68766d">Estimated annual savings</td><td style="padding:10px 0;text-align:right;font-weight:700;color:#56853d">${annual}</td></tr>
      </table>
      <p style="color:#7b877e;font-size:12px;line-height:1.6">These are estimates based on the workload details and assumptions you provided, not guaranteed savings.</p>
      ${reportUrl ? `<p style="margin:22px 0"><a href="${escapeHtml(reportUrl)}" style="display:inline-block;padding:12px 18px;border-radius:6px;background:#173d2c;color:#fff;text-decoration:none;font-weight:700">View your shareable report</a></p>` : ""}
      <p style="margin:24px 0 0;color:#7b877e;font-size:12px">— The Meterwise team</p>
    </main>
  </body>
</html>`;

  try {
    const response = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "User-Agent": "meterwise/1.0",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify({ from, to: [lead.email], subject, html, text }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const payload = await response.json().catch(() => ({})) as ResendResponse;
    if (!response.ok || !payload.id) return { status: "failed" };
    return { status: "sent", providerMessageId: payload.id };
  } catch {
    return { status: "failed" };
  }
}

import { describe, expect, it, vi } from "vitest";
import { sendLeadConfirmationEmail } from "./resend-email";

const lead = {
  name: "<Alex & Co>",
  email: "alex@example.com",
  report: {
    currentMonthlySpend: 400,
    optimizedMonthlySpend: 104.28,
    monthlySavings: 295.72,
    annualSavings: 3548.64,
    workloads: [],
    optimizationWorkloads: [],
  },
};

describe("sendLeadConfirmationEmail", () => {
  it("skips delivery when Resend credentials are not configured", async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(sendLeadConfirmationEmail(lead, {}, fetcher)).resolves.toEqual({ status: "not_configured" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("sends a text and HTML summary through Resend", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ id: "email_123" }), { status: 200 }));
    const result = await sendLeadConfirmationEmail(
      lead,
      { RESEND_API_KEY: "re_test", RESEND_FROM_EMAIL: "Meterwise <reports@example.com>" },
      fetcher,
      "lead-confirmation/test-1",
      "https://meterwise.example/report/Abcdefghijklmnopqrstuvwxyz123456",
    );
    expect(result).toEqual({ status: "sent", providerMessageId: "email_123" });
    const [, request] = fetcher.mock.calls[0];
    const body = JSON.parse(String(request?.body));
    expect(body.to).toEqual(["alex@example.com"]);
    expect(request?.headers).toMatchObject({ "Idempotency-Key": "lead-confirmation/test-1" });
    expect(body.html).toContain("&lt;Alex &amp; Co&gt;");
    expect(body.text).toContain("Estimated monthly savings: $295.72");
    expect(body.text).toContain("https://meterwise.example/report/Abcdefghijklmnopqrstuvwxyz123456");
    expect(body.html).toContain('href="https://meterwise.example/report/Abcdefghijklmnopqrstuvwxyz123456"');
    expect(body.html).toContain("copy this link into your browser");
    expect(body.html).toContain("Anyone with this link");
  });

  it("rejects unsafe email links without sending mail", async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(sendLeadConfirmationEmail(lead, { RESEND_API_KEY: "re_test", RESEND_FROM_EMAIL: "reports@example.com" }, fetcher, "test", "javascript:alert(1)")).resolves.toEqual({ status: "failed" });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("reports provider failures without throwing", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ message: "Invalid API key" }), { status: 401 }));
    await expect(sendLeadConfirmationEmail(
      lead,
      { RESEND_API_KEY: "re_test", RESEND_FROM_EMAIL: "Meterwise <reports@example.com>" },
      fetcher,
    )).resolves.toEqual({ status: "failed" });
  });

  it("treats a successful response without an email id as failed", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("{}", { status: 200 }));
    await expect(sendLeadConfirmationEmail(
      lead,
      { RESEND_API_KEY: "re_test", RESEND_FROM_EMAIL: "Meterwise <reports@example.com>" },
      fetcher,
    )).resolves.toEqual({ status: "failed" });
  });
});

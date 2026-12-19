import { describe, expect, it, vi } from "vitest";
import { sendLeadConfirmationEmail } from "./brevo-email";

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
const env = { BREVO_API_KEY: "test-brevo-key", BREVO_FROM_EMAIL: "reports@example.com", BREVO_FROM_NAME: "Meterwise Reports" };
const leadId = "c234d02f-1faf-42d7-8c7b-ddf0587383a1";
const reportUrl = "https://meterwise.example/report/Abcdefghijklmnopqrstuvwxyz123456";

describe("sendLeadConfirmationEmail", () => {
  it.each([{}, { BREVO_API_KEY: "test" }, { BREVO_FROM_EMAIL: "reports@example.com" }])(
    "skips delivery when Brevo credentials are incomplete",
    async (environment) => {
      const fetcher = vi.fn<typeof fetch>();
      await expect(sendLeadConfirmationEmail(lead, environment, fetcher)).resolves.toEqual({ status: "not_configured" });
      expect(fetcher).not.toHaveBeenCalled();
    },
  );

  it("sends a text and HTML summary through the Brevo HTTPS API", async () => {
    const messageId = "<123456789@relay.example>";
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ messageId }), { status: 201 }));
    const result = await sendLeadConfirmationEmail(lead, env, fetcher, leadId, reportUrl);
    expect(result).toEqual({ status: "sent", providerMessageId: messageId });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, request] = fetcher.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(request?.method).toBe("POST");
    expect(request?.headers).toMatchObject({ "api-key": env.BREVO_API_KEY, "Content-Type": "application/json" });
    expect(request?.headers).not.toHaveProperty("Authorization");
    expect(request?.headers).not.toHaveProperty("Idempotency-Key");
    const body = JSON.parse(String(request?.body));
    expect(body.sender).toEqual({ name: "Meterwise Reports", email: "reports@example.com" });
    expect(body.to).toEqual([{ email: "alex@example.com" }]);
    expect(body.headers).toEqual({ IdempotencyKey: leadId });
    expect(body.subject).toBe("Your LLM cost optimization summary");
    expect(body.htmlContent).toContain("&lt;Alex &amp; Co&gt;");
    expect(body.textContent).toContain("Estimated monthly savings: $295.72");
    expect(body.textContent).toContain(reportUrl);
    expect(body.htmlContent).toContain('href="' + reportUrl + '"');
    expect(body.htmlContent).toContain("copy this link into your browser");
    expect(body.htmlContent).toContain("Anyone with this link");
  });

  it("uses the default Meterwise sender name when none is configured", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ messageId: "email-id" }), { status: 201 }));
    await expect(sendLeadConfirmationEmail(lead, { ...env, BREVO_FROM_NAME: " " }, fetcher)).resolves.toEqual({ status: "sent", providerMessageId: "email-id" });
    const body = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(body.sender.name).toBe("Meterwise");
    expect(body.headers).toBeUndefined();
  });

  it.each(['"reports@example.com"', "Meterwise <reports@example.com>", "not-an-email"])("rejects malformed sender addresses without a network request", async (sender) => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(sendLeadConfirmationEmail(lead, { ...env, BREVO_FROM_EMAIL: sender }, fetcher)).resolves.toEqual({ status: "failed" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects unsafe email links without sending mail", async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(sendLeadConfirmationEmail(lead, env, fetcher, leadId, "javascript:alert(1)")).resolves.toEqual({ status: "failed" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([401, 403, 429, 503])("reports provider error %s without throwing or retrying", async (status) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ code: "unauthorized", message: "Provider details" }), { status }));
    await expect(sendLeadConfirmationEmail(lead, env, fetcher)).resolves.toEqual({ status: "failed" });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it.each(["{}", "null", '{"messageId":123}', '{"messageId":""}', "not-json"])("treats a response without a valid message ID as failed", async (body) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(body, { status: 201 }));
    await expect(sendLeadConfirmationEmail(lead, env, fetcher)).resolves.toEqual({ status: "failed" });
  });

  it("handles a network failure without exposing exception text", async () => {
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error("Network failure"));
    const logger = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await expect(sendLeadConfirmationEmail(lead, env, fetcher)).resolves.toEqual({ status: "failed" });
      expect(logger).toHaveBeenCalledWith("Brevo email request failed before a valid response was received.");
    } finally { logger.mockRestore(); }
  });
});

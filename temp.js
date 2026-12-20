// Temporary local Brevo diagnostic. Run from the repository root: node temp.js
// Requires Node.js 22+; never hard-code or print your API key.
const { existsSync, readFileSync } = require("node:fs");
const { join, relative } = require("node:path");
const { parseEnv } = require("node:util");

async function main() {
  const candidates = [join(__dirname, "backend", ".env"), join(__dirname, ".env")];
  const envPath = candidates.find(existsSync);
  const fileEnv = envPath ? parseEnv(readFileSync(envPath, "utf8")) : {};
  const env = (name) => (process.env[name] ?? fileEnv[name] ?? "").trim();
  const apiKey = env("BREVO_API_KEY");
  const senderEmail = env("BREVO_FROM_EMAIL");
  const senderName = env("BREVO_FROM_NAME") || "Meterwise";

  console.log("Meterwise Brevo diagnostic");
  console.log("Environment file:", envPath ? relative(__dirname, envPath) : "none (using process environment)");
  console.log("API key source:", process.env.BREVO_API_KEY !== undefined ? "process environment" : envPath ? "environment file" : "not configured");
  console.log("API key length:", apiKey.length);

  if (!apiKey || !senderEmail) {
    throw new Error("Set BREVO_API_KEY and BREVO_FROM_EMAIL in backend/.env.");
  }
  if (/[^\x21-\x7E]/.test(apiKey) || /["']/.test(apiKey)) {
    throw new Error("BREVO_API_KEY contains spaces, control characters or quotes. Copy the complete API key again.");
  }
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(senderEmail)) {
    throw new Error("BREVO_FROM_EMAIL must be a plain verified sender email address.");
  }

  const safeText = (value) => typeof value === "string"
    ? value.split(apiKey).join("[REDACTED]").replace(/[\x00-\x1F\x7F]/g, " ").slice(0, 500)
    : "";
  async function request(path, body) {
    const response = await fetch("https://api.brevo.com/v3/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        "api-key": apiKey,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    });
    const data = await response.json().catch(() => null);
    console.log(path + ": HTTP " + response.status);
    if (!response.ok) {
      console.error("Brevo code:", safeText(data?.code) || "(none)");
      console.error("Brevo message:", safeText(data?.message) || "(no JSON error message)");
      throw new Error("Brevo rejected the request.");
    }
    return data;
  }

  console.log("\n1. Checking API authentication...");
  await request("account");
  console.log("API authentication successful.");

  console.log("\n2. Sending one test email to the configured sender address...");
  const result = await request("smtp/email", {
    sender: { name: senderName, email: senderEmail },
    to: [{ email: senderEmail }],
    subject: "Meterwise Brevo diagnostic",
    htmlContent: "<h1>Meterwise email integration test</h1><p>Brevo accepted this test email.</p>",
    textContent: "Meterwise email integration test.",
  });
  if (typeof result?.messageId !== "string" || !result.messageId.trim()) {
    throw new Error("Brevo returned success without a messageId. Check transactional logs.");
  }
  console.log("Email accepted. Message ID:", safeText(result.messageId));
  console.log("Check your sender inbox, spam folder and Brevo transactional logs for delivery.");
}

main().catch((error) => {
  // Do not print raw fetch errors: an invalid header can echo the API key.
  const safeErrors = [
    "Set BREVO_API_KEY and BREVO_FROM_EMAIL in backend/.env.",
    "BREVO_API_KEY contains spaces, control characters or quotes. Copy the complete API key again.",
    "BREVO_FROM_EMAIL must be a plain verified sender email address.",
    "Brevo rejected the request.",
    "Brevo returned success without a messageId. Check transactional logs.",
  ];
  console.error("Diagnostic failed:", safeErrors.includes(error?.message)
    ? error.message
    : "Unable to read configuration or reach Brevo. Check your network and .env file.");
  process.exitCode = 1;
});

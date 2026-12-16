import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { leadCaptureSchema } from "@/lib/lead-schema";
import { getDatabase } from "@/lib/mongodb";
import { checkLeadRateLimit } from "@/lib/lead-rate-limit";
import { sendLeadConfirmationEmail } from "@/lib/resend-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 32_000) {
    return NextResponse.json({ error: "Submission is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 32_000) return NextResponse.json({ error: "Submission is too large." }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = leadCaptureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check your contact details and report." },
      { status: 400 },
    );
  }

  // Quietly accept honeypot submissions without storing them or revealing the check.
  if (parsed.data.fax_number) return NextResponse.json({ success: true, discarded: true });

  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";
  try {
    const limit = await checkLeadRateLimit(ip);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
      );
    }

    const database = await getDatabase();
    const email = parsed.data.email.toLowerCase();
    const emailHash = createHash("sha256").update(email).digest("hex");
    const now = new Date();
    const reportFingerprint = createHash("sha256").update(JSON.stringify(parsed.data.report)).digest("hex");
    const collection = database.collection("leads");
    await collection.createIndex({ emailHash: 1, reportFingerprint: 1 }, { unique: true });
    const result = await collection.insertOne({
      name: parsed.data.name,
      email,
      emailHash,
      reportFingerprint,
      company: parsed.data.company,
      report: parsed.data.report,
      status: "captured",
      emailStatus: "pending",
      createdAt: now,
      updatedAt: now,
      source: "cost-optimizer",
    });

    let emailStatus: "sent" | "not_configured" | "failed" | "unknown" = "unknown";
    try {
      const delivery = await sendLeadConfirmationEmail(
        parsed.data,
        process.env,
        fetch,
        `lead-confirmation/${result.insertedId.toString()}`,
      );
      emailStatus = delivery.status;
      await collection.updateOne(
        { _id: result.insertedId },
        {
          $set: {
            emailStatus,
            ...(delivery.providerMessageId ? { emailMessageId: delivery.providerMessageId } : {}),
            updatedAt: new Date(),
          },
        },
      );
    } catch {
      // The lead is already safely stored. Email bookkeeping must not turn a saved lead into an API failure.
      console.error("Lead email status could not be persisted.");
    }

    return NextResponse.json(
      { success: true, leadId: result.insertedId.toString(), emailStatus },
      { status: 201 },
    );
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json({ success: true, duplicate: true, emailStatus: "duplicate" });
    }
    return NextResponse.json(
      { error: "Lead capture is temporarily unavailable. Your results are still available; please try again later." },
      { status: 503 },
    );
  }
}

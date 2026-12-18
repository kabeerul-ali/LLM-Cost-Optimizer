import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { leadCaptureSchema } from "@/lib/lead-schema";
import { getDatabase } from "@/lib/mongodb";
import { checkLeadRateLimit } from "@/lib/lead-rate-limit";
import { sendLeadConfirmationEmail } from "@/lib/resend-email";
import { createPublicReportId } from "@/lib/public-report-id";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function makeReportUrl(request: NextRequest, publicReportId: string): string {
  const configuredBase = process.env.APP_URL?.trim();
  const base = configuredBase || request.nextUrl.origin;
  try {
    const url = new URL(`/report/${publicReportId}`, base);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Unsupported report URL protocol");
    return url.toString();
  } catch {
    return new URL(`/report/${publicReportId}`, request.nextUrl.origin).toString();
  }
}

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
    await collection.createIndex({ publicReportId: 1 }, { unique: true, sparse: true });

    const publicReportId = createPublicReportId();
    const result = await collection.insertOne({
      name: parsed.data.name,
      email,
      emailHash,
      reportFingerprint,
      company: parsed.data.company,
      role: parsed.data.role,
      monthlySpendBand: parsed.data.monthlySpendBand,
      requestMeterlineCall: parsed.data.requestMeterlineCall,
      priceDropAlerts: parsed.data.priceDropAlerts,
      report: parsed.data.report,
      publicReportId,
      status: "captured",
      emailStatus: "pending",
      createdAt: now,
      updatedAt: now,
      source: "cost-optimizer",
    });

    const reportUrl = makeReportUrl(request, publicReportId);
    let emailStatus: "sent" | "not_configured" | "failed" | "unknown" = "unknown";
    try {
      const delivery = await sendLeadConfirmationEmail(
        parsed.data,
        process.env,
        fetch,
        `lead-confirmation/${result.insertedId.toString()}`,
        reportUrl,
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
      { success: true, leadId: result.insertedId.toString(), emailStatus, reportUrl },
      { status: 201 },
    );
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      try {
        const email = parsed.data.email.toLowerCase();
        const emailHash = createHash("sha256").update(email).digest("hex");
        const reportFingerprint = createHash("sha256").update(JSON.stringify(parsed.data.report)).digest("hex");
        const collection = (await getDatabase()).collection("leads");
        const existing = await collection.findOne({ emailHash, reportFingerprint });
        if (existing) {
          let publicReportId = typeof existing.publicReportId === "string" ? existing.publicReportId : "";
          if (!publicReportId) {
            const candidate = createPublicReportId();
            await collection.updateOne(
              { _id: existing._id, publicReportId: { $exists: false } },
              { $set: { publicReportId: candidate, updatedAt: new Date() } },
            );
            const refreshed = await collection.findOne({ _id: existing._id });
            publicReportId = typeof refreshed?.publicReportId === "string" ? refreshed.publicReportId : "";
          }
          if (publicReportId) {
            return NextResponse.json({
              success: true,
              duplicate: true,
              emailStatus: "duplicate",
              reportUrl: makeReportUrl(request, publicReportId),
            });
          }
        }
      } catch {
        // Fall through to the duplicate response without exposing database details.
      }
      return NextResponse.json({ success: true, duplicate: true, emailStatus: "duplicate" });
    }
    return NextResponse.json(
      { error: "Lead capture is temporarily unavailable. Your results are still available; please try again later." },
      { status: 503 },
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import {
  buildGeminiIntakePrompt,
  geminiIntakeResponseSchema,
  GEMINI_INTAKE_JSON_SCHEMA,
  intakeRequestSchema,
} from "@/lib/gemini-intake";
import { reserveGeminiBudget } from "@/lib/gemini-budget";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GEMINI_MODEL = "gemini-3.8-flash";
const MAX_OUTPUT_TOKENS = 768;

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI intake is not configured. Add GEMINI_API_KEY or use manual entry." },
      { status: 503 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 12_000) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  }

  if (process.env.GEMINI_MODEL && process.env.GEMINI_MODEL !== GEMINI_MODEL) {
    return NextResponse.json(
      { error: "This deployment is configured for an unapproved Gemini model. Use gemini-3.8-flash or leave GEMINI_MODEL at its default." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 12_000) {
      return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
    }
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const input = intakeRequestSchema.safeParse(body);
  if (!input.success) {
    return NextResponse.json(
      { error: input.error.issues[0]?.message ?? "Please check your workload description." },
      { status: 400 },
    );
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";

  let budget: Awaited<ReturnType<typeof reserveGeminiBudget>>;
  try {
    budget = await reserveGeminiBudget(ip);
  } catch {
    return NextResponse.json(
      { error: "AI intake is temporarily disabled because the shared budget guard is unavailable. Manual entry still works." },
      { status: 503 },
    );
  }

  if (!budget.allowed) {
    const message = budget.reason === "ip-limit"
      ? "Daily AI request limit reached for this network. Please use manual entry or try tomorrow."
      : "The shared $5 daily AI budget has been reserved. Please use manual entry or try tomorrow.";
    return NextResponse.json({ error: message }, { status: 429 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: buildGeminiIntakePrompt(input.data.text) }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseJsonSchema: GEMINI_INTAKE_JSON_SCHEMA,
            maxOutputTokens: MAX_OUTPUT_TOKENS,
            thinkingConfig: { thinkingLevel: "LOW" },
          },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(60_000),
      },
    );
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json(
      { error: timedOut
        ? "Gemini took longer than 60 seconds to respond. Please retry once or use manual entry."
        : "Could not connect to Gemini. Check your internet connection and try again." },
      { status: timedOut ? 504 : 502 },
    );
  }

  if (!upstream.ok) {
    let providerMessage = "";
    try {
      const errorPayload = await upstream.json() as {
        error?: { message?: string; status?: string };
      };
      providerMessage = errorPayload.error?.message?.replace(/\\s+/g, " ").slice(0, 280) ?? "";
    } catch {
      // Keep the safe generic message if Gemini does not return JSON.
    }

    const status = upstream.status === 429 ? 429 : 502;
    const category = upstream.status === 400
      ? "Gemini rejected the request (400)."
      : upstream.status === 401 || upstream.status === 403
        ? "Gemini API key or API access was rejected."
        : upstream.status === 404
          ? "Gemini model was not found for this API key or API."
          : upstream.status === 429
            ? "Gemini rate limit or quota reached."
            : `Gemini API returned HTTP ${upstream.status}.`;
    return NextResponse.json(
      { error: providerMessage ? `${category} Details: ${providerMessage}` : category },
      { status },
    );
  }

  let providerPayload: {
    candidates?: Array<{
      finishReason?: string;
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  try {
    providerPayload = await upstream.json();
  } catch {
    return NextResponse.json({ error: "Gemini returned an unreadable response. Please use manual entry." }, { status: 502 });
  }

  const candidate = providerPayload.candidates?.[0];
  if (!candidate || candidate.finishReason === "MAX_TOKENS") {
    return NextResponse.json({ error: "Gemini returned an incomplete extraction. Please shorten the description or use manual entry." }, { status: 502 });
  }

  const responseText = candidate.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!responseText) {
    return NextResponse.json({ error: "Gemini returned no workload data. Please use manual entry." }, { status: 502 });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(responseText);
  } catch {
    return NextResponse.json({ error: "Gemini returned invalid structured data. Please use manual entry." }, { status: 502 });
  }

  const validated = geminiIntakeResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    return NextResponse.json({ error: "Gemini's extracted fields did not pass validation. Please use manual entry." }, { status: 502 });
  }

  return NextResponse.json({
    ...validated.data,
    budget: { remainingUsd: budget.remainingUsd, dailyLimitUsd: 5 },
  });
}

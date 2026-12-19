import { createElement } from "react";
import { ImageResponse } from "next/og";

export const runtime = "edge";
export const dynamic = "force-dynamic";

function money(value: string | null): string {
  const amount = Number(value);
  if (!value || !Number.isFinite(amount) || Math.abs(amount) > 1_000_000_000) return "See full report";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const monthly = money(url.searchParams.get("monthly"));
  const annual = money(url.searchParams.get("annual"));

  const element = createElement(
    "div",
    {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "62px 72px",
        background: "#f8faf7",
        color: "#17211d",
        fontFamily: "Arial, sans-serif",
      },
    },
    createElement("div", { style: { display: "flex", alignItems: "center", gap: 14 } },
      createElement("div", { style: { width: 42, height: 42, borderRadius: 12, background: "#173d2c", color: "#b8f36b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 25, fontWeight: 700 } }, "M"),
      createElement("div", { style: { fontSize: 30, fontWeight: 800, letterSpacing: -1 } }, "meterwise."),
    ),
    createElement("div", { style: { display: "flex", flexDirection: "column", gap: 18 } },
      createElement("div", { style: { fontSize: 18, letterSpacing: 4, color: "#6d8a70", fontWeight: 700 } }, "SHARED LLM COST ANALYSIS"),
      createElement("div", { style: { fontSize: 62, lineHeight: 1.05, fontWeight: 800, letterSpacing: -3 } }, "Your AI spend,\noptimized."),
      createElement("div", { style: { display: "flex", alignItems: "center", gap: 18, marginTop: 8 } },
        createElement("div", { style: { display: "flex", flexDirection: "column", gap: 7, padding: "17px 22px", background: "#edf5e8", borderRadius: 10 } },
          createElement("div", { style: { fontSize: 15, color: "#6d8a70" } }, "EST. MONTHLY SAVINGS"),
          createElement("div", { style: { fontSize: 42, fontWeight: 800, color: "#56853d" } }, monthly),
        ),
        createElement("div", { style: { display: "flex", flexDirection: "column", gap: 7, padding: "17px 22px", background: "#ffffff", border: "1px solid #e6ebe7", borderRadius: 10 } },
          createElement("div", { style: { fontSize: 15, color: "#6d8a70" } }, "EST. ANNUAL SAVINGS"),
          createElement("div", { style: { fontSize: 42, fontWeight: 800 } }, annual),
        ),
      ),
    ),
    createElement("div", { style: { borderTop: "1px solid #dce5dc", paddingTop: 20, fontSize: 17, color: "#738078" } }, "A shareable report by Meterwise · Clear numbers. Smarter AI spend."),
  );

  return new ImageResponse(element, { width: 1200, height: 630 });
}

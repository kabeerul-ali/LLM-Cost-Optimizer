import { createElement } from "react";
import { ImageResponse } from "@vercel/og";


function money(value: string | null): string {
  const amount = Number(value);
  if (!value || !Number.isFinite(amount) || Math.abs(amount) > 1_000_000_000) return "See full report";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function renderReportImage(monthlySavings: string | null, annualSavings: string | null) {
  const monthlyIncrease = Number(monthlySavings) < 0;
  const annualIncrease = Number(annualSavings) < 0;
  const monthly = money(monthlyIncrease ? String(Math.abs(Number(monthlySavings))) : monthlySavings);
  const annual = money(annualIncrease ? String(Math.abs(Number(annualSavings))) : annualSavings);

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
        background: "#f5f7fb",
        color: "#182435",
        fontFamily: "Arial, sans-serif",
      },
    },
    createElement("div", { style: { display: "flex", alignItems: "center", gap: 14 } },
      createElement("div", { style: { width: 42, height: 42, borderRadius: 12, background: "#153e51", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 25, fontWeight: 700 } }, "M"),
      createElement("div", { style: { fontSize: 30, fontWeight: 800, letterSpacing: -1 } }, "meterwise."),
    ),
    createElement("div", { style: { display: "flex", flexDirection: "column", gap: 18 } },
      createElement("div", { style: { fontSize: 18, letterSpacing: 4, color: "#5b6b7b", fontWeight: 700 } }, "SHARED LLM COST ANALYSIS"),
      createElement("div", { style: { fontSize: 62, lineHeight: 1.05, fontWeight: 800, letterSpacing: -3 } }, "Your AI spend,\noptimized."),
      createElement("div", { style: { display: "flex", alignItems: "center", gap: 18, marginTop: 8 } },
        createElement("div", { style: { display: "flex", flexDirection: "column", gap: 7, padding: "17px 22px", background: "#e2f3ee", borderRadius: 10 } },
          createElement("div", { style: { fontSize: 15, color: "#5b6b7b" } }, monthlyIncrease ? "EST. MONTHLY COST INCREASE" : "EST. MONTHLY SAVINGS"),
          createElement("div", { style: { fontSize: 42, fontWeight: 800, color: monthlyIncrease ? "#9a3412" : "#136e56" } }, monthly),
        ),
        createElement("div", { style: { display: "flex", flexDirection: "column", gap: 7, padding: "17px 22px", background: "#ffffff", border: "1px solid #dce3eb", borderRadius: 10 } },
          createElement("div", { style: { fontSize: 15, color: "#5b6b7b" } }, annualIncrease ? "EST. ANNUAL COST INCREASE" : "EST. ANNUAL SAVINGS"),
          createElement("div", { style: { fontSize: 42, fontWeight: 800 } }, annual),
        ),
      ),
    ),
    createElement("div", { style: { borderTop: "1px solid #dce3eb", paddingTop: 20, fontSize: 17, color: "#506174" } }, "A shareable report by Meterwise · Clear numbers. Smarter AI spend."),
  );

  const response = new ImageResponse(element, { width: 1200, height: 630 });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

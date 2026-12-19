import { createElement } from "react";
import { ImageResponse } from "@vercel/og";

function money(value: string | null): string {
  const amount = Number(value);
  if (!value?.trim() || !Number.isFinite(amount) || Math.abs(amount) > 12_000_000_000) return "See full report";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    ...(Math.abs(amount) >= 1_000_000
      ? { notation: "compact", maximumFractionDigits: 1 }
      : { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  }).format(Math.abs(amount));
}

function metric(label: string, value: string, increase: boolean) {
  return createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
    createElement("div", { style: { color: "#b6cdcc", fontSize: 19 } }, label),
    createElement("div", { style: { color: increase ? "#fbc49c" : "#83e6b7", fontSize: value.length > 13 ? 33 : 46, letterSpacing: -1.5, fontWeight: 700 } }, value),
  );
}

export function renderReportImage(monthlySavings: string | null, annualSavings: string | null) {
  const monthlyIncrease = Number(monthlySavings) < 0;
  const annualIncrease = Number(annualSavings) < 0;
  const monthly = money(monthlySavings);
  const annual = money(annualSavings);
  const element = createElement("div", {
    style: {
      width: "100%", height: "100%", display: "flex", position: "relative",
      background: "#f5f8f8", color: "#172e35", fontFamily: "Arial, sans-serif",
    },
  },
    createElement("div", { style: { position: "absolute", top: 44, left: 44, width: 1112, height: 542, display: "flex", background: "#ffffff", border: "2px solid #dbe5e5", borderRadius: 24 } }),
    createElement("div", { style: { position: "absolute", top: 86, left: 88, display: "flex", alignItems: "center", gap: 14 } },
      createElement("div", { style: { width: 60, height: 60, borderRadius: 13, background: "#153d43", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 12, gap: 4 } },
        createElement("div", { style: { width: 9, height: 17, borderRadius: 2, background: "#b8e7d5" } }),
        createElement("div", { style: { width: 9, height: 26, borderRadius: 2, background: "#eaf5f0" } }),
        createElement("div", { style: { width: 9, height: 36, borderRadius: 2, background: "#6bd8b1" } }),
      ),
      createElement("div", { style: { display: "flex", fontSize: 38, letterSpacing: -1.5, fontWeight: 700, color: "#153d43" } },
        "meterwise", createElement("span", { style: { color: "#16826c" } }, "."),
      ),
    ),
    createElement("div", { style: { position: "absolute", top: 200, left: 88, width: 560, display: "flex", flexDirection: "column", gap: 1 } },
      createElement("div", { style: { fontSize: 55, fontWeight: 700, letterSpacing: -2.5 } }, "LLM cost"),
      createElement("div", { style: { fontSize: 64, fontWeight: 700, color: "#16826c", letterSpacing: -2.5 } }, "optimization"),
      createElement("div", { style: { fontSize: 55, fontWeight: 700, letterSpacing: -2.5 } }, "report"),
    ),
    createElement("div", { style: { position: "absolute", left: 88, top: 446, width: 540, borderTop: "2px solid #dbe5e5", paddingTop: 19, color: "#52696e", fontSize: 22, display: "flex", flexDirection: "column", gap: 8 } },
      createElement("div", { style: { color: "#153d43", fontWeight: 700 } }, "Saved workload and model analysis"),
      createElement("div", { style: { fontSize: 18 } }, "Estimates, not guaranteed savings."),
    ),
    createElement("div", { style: { position: "absolute", top: 96, left: 672, width: 380, height: 378, display: "flex", flexDirection: "column", background: "#153d43", borderRadius: 22, padding: 30, gap: 20, color: "#f5f8f8" } },
      createElement("div", { style: { fontSize: 25, fontWeight: 700, borderBottom: "1px solid #35555a", paddingBottom: 19 } }, "Estimated cost impact"),
      metric(monthlyIncrease ? "Monthly cost increase" : "Monthly savings", monthly, monthlyIncrease),
      createElement("div", { style: { height: 1, background: "#35555a" } }),
      metric(annualIncrease ? "Annual cost increase" : "Annual savings", annual, annualIncrease),
      createElement("div", { style: { color: "#b6cdcc", fontSize: 16, borderTop: "1px solid #35555a", paddingTop: 16 } }, "See the full report for assumptions."),
    ),
  );

  const response = new ImageResponse(element, { width: 1200, height: 630 });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

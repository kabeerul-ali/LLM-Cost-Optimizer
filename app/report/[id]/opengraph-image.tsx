import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Meterwise LLM cost optimization report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reference = id.slice(-8).toUpperCase();

  return new ImageResponse(
    (
      <div style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: "#f8faf7",
        color: "#17211d",
        fontFamily: "Arial, sans-serif",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: "#173d2c", color: "#b8f36b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 25, fontWeight: 700 }}>M</div>
          <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: -1 }}>meterwise<span style={{ color: "#70ad44" }}>.</span></div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 19, letterSpacing: 4, color: "#6d8a70", fontWeight: 700 }}>SHARED COST ANALYSIS</div>
          <div style={{ fontSize: 68, lineHeight: 1.05, fontWeight: 800, letterSpacing: -3 }}>LLM cost<br />optimization report.</div>
          <div style={{ fontSize: 25, color: "#738078" }}>A clearer view of your AI spend and savings opportunities.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #dce5dc", paddingTop: 22, fontSize: 17, color: "#738078" }}>
          <span>Clear numbers. Smarter AI spend.</span>
          <span>REPORT · {reference}</span>
        </div>
      </div>
    ),
    { ...size },
  );
}

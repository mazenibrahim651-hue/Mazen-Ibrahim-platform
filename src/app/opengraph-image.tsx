import { ImageResponse } from "next/og";

export const alt = "Mazen Ibrahim — Business Growth Strategist";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#14283E", color: "#F5F2EB" }}>
        <div style={{ fontSize: 28, color: "#B99A61", letterSpacing: 2 }}>BUSINESS GROWTH STRATEGIST</div>
        <div style={{ fontSize: 76, fontWeight: 700, marginTop: 20 }}>Mazen Ibrahim</div>
        <div style={{ fontSize: 34, marginTop: 24, maxWidth: 900, opacity: 0.85 }}>Business Growth Strategist & Sales System Builder</div>
        <div style={{ display: "flex", gap: 40, marginTop: 60, fontSize: 28, color: "#B99A61" }}>
          <span>15+ years in sales</span>
          <span>10,500+ client meetings</span>
        </div>
      </div>
    ),
    size,
  );
}

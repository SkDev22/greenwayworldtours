import { ImageResponse } from "next/og";

/**
 * Default social-share image (1200×630), used until a real photo is added at
 * public/images/og/default.jpg.
 */
export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "radial-gradient(80% 70% at 72% 42%, #1F4537 0%, #10281F 48%, #0B1A15 100%)",
          color: "#F7F7F2",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: 4 }}>GREENWAY</div>
          <div style={{ fontSize: 16, letterSpacing: 10, color: "#B7DF62", marginTop: 6 }}>WORLD TOURS</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 22, letterSpacing: 6, color: "#B7DF62" }}>NOW DEPARTING · CMB → THE WORLD</div>
          <div style={{ fontSize: 96, lineHeight: 1, display: "flex" }}>
            Travel beyond the&nbsp;<span style={{ color: "#B7DF62", fontStyle: "italic" }}>ordinary.</span>
          </div>
        </div>
        <svg width="1056" height="60" viewBox="0 0 1056 60">
          <path d="M0 55 C 300 55, 600 20, 1056 5" fill="none" stroke="#B7DF62" strokeWidth="2" strokeDasharray="6 10" />
        </svg>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, immutable" } },
  );
}

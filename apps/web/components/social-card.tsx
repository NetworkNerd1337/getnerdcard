import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function socialCard() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#04101f",
          color: "#e7f2fb",
          padding: "80px",
        }}
      >
        <div style={{ display: "flex", fontSize: 24, letterSpacing: 6, color: "#22d3ee" }}>CONNECT. SHARE. NETWORK.</div>
        <div style={{ display: "flex", fontSize: 92, fontWeight: 700, marginTop: 20 }}>NerdCard</div>
        <div style={{ display: "flex", fontSize: 36, color: "#9aafc6", marginTop: 16 }}>Your network, on one card.</div>
      </div>
    ),
    size,
  );
}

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
        <div style={{ display: "flex", fontSize: 24, letterSpacing: 6, color: "#22d3ee" }}>NERDCARD</div>
        <div style={{ display: "flex", fontSize: 72, fontWeight: 700, marginTop: 20 }}>Log in or create your card</div>
      </div>
    ),
    size,
  );
}

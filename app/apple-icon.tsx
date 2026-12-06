import { ImageResponse } from "next/og";

/* ── Apple touch icon · the glyph, carried in the pocket ──────────────
   Same art direction as app/icon.svg and the OG card: obsidian tile,
   violet hairline frame, the receipt glyph in the violet→gold ink.     */

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #12121a 0%, #050505 100%)",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 4,
            left: 4,
            right: 4,
            bottom: 4,
            display: "flex",
            borderRadius: 38,
            border: "1px solid rgba(167,139,250,0.35)",
          }}
        />
        <svg
          width={104}
          height={104}
          viewBox="0 0 24 24"
          style={{ display: "flex" }}
        >
          <defs>
            <linearGradient id="ink" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#c9baff" />
              <stop offset="0.55" stop-color="#a78bfa" />
              <stop offset="1" stop-color="#efc98a" />
            </linearGradient>
          </defs>
          <path
            d="M6 3.5h12v16.2l-2.4-1.8-2.4 1.8-2.4-1.8-2.4 1.8L6 19.7V3.5Z"
            fill="none"
            stroke="url(#ink)"
            stroke-width="1.6"
            stroke-linejoin="round"
          />
          <path
            d="M9 8h6M9 11.4h6M9 14.8h3.4"
            stroke="url(#ink)"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}

import { ImageResponse } from "next/og";

/* ── The share card · every link lands as the product ────────────────
   When a receipt is shared on X / Telegram / Discord, this is the
   preview the internet sees. Rendered at build time by Next — no
   runtime cost, no external service.                                   */

export const alt = "Receipts — Every argument leaves a receipt.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#050505",
          position: "relative",
        }}
      >
        {/* ambient energy — the room's violet breath */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background:
              "radial-gradient(52% 60% at 24% 12%, rgba(124,92,255,0.22), transparent 62%), radial-gradient(46% 52% at 84% 90%, rgba(124,92,255,0.14), transparent 62%), radial-gradient(28% 26% at 80% 12%, rgba(239,201,138,0.10), transparent 65%)",
          }}
        />
        {/* hairline frame */}
        <div
          style={{
            position: "absolute",
            top: 28,
            left: 28,
            right: 28,
            bottom: 28,
            display: "flex",
            borderRadius: 24,
            border: "1px solid rgba(255,255,255,0.10)",
          }}
        />

        {/* receipt glyph */}
        <svg
          width={96}
          height={96}
          viewBox="0 0 24 24"
          style={{ display: "flex", opacity: 0.95 }}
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
            stroke-width="1.2"
            stroke-linejoin="round"
          />
          <path
            d="M9 8h6M9 11.4h6M9 14.8h3.4"
            stroke="url(#ink)"
            stroke-width="1.2"
            stroke-linecap="round"
          />
        </svg>

        <div
          style={{
            display: "flex",
            fontSize: 84,
            fontWeight: 700,
            letterSpacing: -2,
            color: "#ffffff",
            marginTop: 36,
          }}
        >
          Every argument leaves a
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 84,
            fontWeight: 700,
            letterSpacing: -2,
            marginTop: 4,
            background: "linear-gradient(115deg, #f7dcab 10%, #efc98a 45%, #c9baff 90%)",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          receipt.
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginTop: 44,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "12px 26px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.14)",
              background: "rgba(255,255,255,0.05)",
              color: "rgba(255,255,255,0.72)",
              fontSize: 24,
              letterSpacing: 6,
            }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 999,
                background: "#a78bfa",
                boxShadow: "0 0 14px 3px rgba(167,139,250,0.7)",
              }}
            />
            THE TRUTH ENGINE · BUILT ON SOLANA
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}

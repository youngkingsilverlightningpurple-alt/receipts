"use client";

/* ── Global error boundary · last light in the room ───────────────────
   Only rendered when the root layout itself fails — it owns its own
   <html>/<body>, so it styles itself inline: same obsidian, same voice,
   nothing else to depend on.                                            */

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#050505",
          color: "#f5f5f7",
          fontFamily:
            "ui-sans-serif, -apple-system, 'Segoe UI', Inter, Helvetica, Arial, sans-serif",
        }}
      >
        <div
          style={{
            maxWidth: "34rem",
            margin: "0 1.5rem",
            padding: "3.5rem 3rem",
            textAlign: "center",
            borderRadius: 28,
            border: "1px solid rgba(255,255,255,0.09)",
            background:
              "linear-gradient(160deg, rgba(255,255,255,0.045), rgba(255,255,255,0.012) 60%, rgba(255,255,255,0.025))",
          }}
        >
          <p
            style={{
              margin: 0,
              fontFamily: "ui-monospace, 'IBM Plex Mono', monospace",
              fontSize: 10,
              letterSpacing: "0.3em",
              color: "rgba(255,255,255,0.45)",
            }}
          >
            GLITCH · CONTAINED
          </p>
          <h1 style={{ margin: "1.25rem 0 0", fontSize: "clamp(1.5rem, 4vw, 2.2rem)", fontWeight: 600, letterSpacing: "-0.02em" }}>
            Something here argued with itself.
          </h1>
          <p style={{ margin: "1rem auto 0", maxWidth: "28rem", fontSize: 13.5, lineHeight: 1.7, color: "rgba(255,255,255,0.55)" }}>
            The room hit an unexpected state — nothing was lost. Reload to
            rejoin the floor; the ledger persists.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "2.25rem",
              cursor: "pointer",
              borderRadius: 999,
              border: "none",
              padding: "0.9rem 2rem",
              fontSize: 14,
              fontWeight: 600,
              color: "#0a0a0f",
              background: "linear-gradient(160deg, #a78bfa, #7c5cff)",
            }}
          >
            Try again
          </button>
          <p
            style={{
              marginTop: "2rem",
              fontFamily: "ui-monospace, 'IBM Plex Mono', monospace",
              fontSize: 9.5,
              letterSpacing: "0.3em",
              color: "rgba(255,255,255,0.45)",
            }}
          >
            EVERY ARGUMENT LEAVES A RECEIPT
          </p>
        </div>
      </body>
    </html>
  );
}

import type { MetadataRoute } from "next";

/* ── Web app manifest · installable, on-brand ─────────────────────────
   The truth engine in a pocket: OLED black, violet ink, no build-up.  */

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Receipts — Every argument leaves a receipt.",
    short_name: "Receipts",
    description:
      "Turn disagreements into markets. Prove who was right. The truth engine where internet arguments become undeniable moments.",
    start_url: "/",
    display: "standalone",
    background_color: "#050505",
    theme_color: "#050505",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}

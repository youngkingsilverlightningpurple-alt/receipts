import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk, IBM_Plex_Mono } from "next/font/google";
import AnimatedBackground from "@/components/AnimatedBackground";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { WalletProvider } from "@/lib/wallet/wallet";
import { MarketProvider } from "@/lib/engine/store";
import { SocialProvider } from "@/lib/social/store";
import { MotionProvider } from "@/lib/motion-intel/engine";
import BreathRoot from "@/components/motion-intel/BreathRoot";
import MotionDebugPanel from "@/components/motion-intel/MotionDebugPanel";
import ActivityToasts from "@/components/social/ActivityToasts";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Receipts — Every argument leaves a receipt.",
    template: "%s — Receipts",
  },
  description:
    "Turn disagreements into markets. Prove who was right. The truth engine where internet arguments become undeniable moments.",
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/" },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Receipts",
  },
  openGraph: {
    title: "Receipts — Every argument leaves a receipt.",
    description:
      "Turn disagreements into markets. Prove who was right. The truth engine where internet arguments become undeniable moments.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Receipts — Every argument leaves a receipt.",
    description:
      "Turn disagreements into markets. Prove who was right. The truth engine where internet arguments become undeniable moments.",
  },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} ${plexMono.variable}`}>
      <body className="min-h-screen bg-obsidian font-sans text-white antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <WalletProvider>
          <MarketProvider>
            <SocialProvider>
              {/* the intelligence layer — observes, never mutates */}
              <MotionProvider>
                <AnimatedBackground />
                {/* the breath + attention light — one quiet layer */}
                <BreathRoot />
                <SiteHeader />
                <main id="main" className="relative z-10">{children}</main>
                <SiteFooter />
                {/* the living floor — floating notifications, never blocking */}
                <ActivityToasts />
                {/* developer-only · never visible in production */}
                <MotionDebugPanel />
              </MotionProvider>
            </SocialProvider>
          </MarketProvider>
        </WalletProvider>
      </body>
    </html>
  );
}

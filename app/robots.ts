import type { MetadataRoute } from "next";

/* Robots: the public surfaces are the floor, the wall, the discovery desk.
   Negotiation and settlement rooms are per-session states — not for crawls. */

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/wall", "/discover", "/receipt", "/market/"],
      disallow: ["/create", "/negotiate", "/resolve", "/profile/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}

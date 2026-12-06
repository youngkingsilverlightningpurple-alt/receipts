import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: siteUrl, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/wall`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${siteUrl}/discover`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${siteUrl}/receipt`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
  ];
}

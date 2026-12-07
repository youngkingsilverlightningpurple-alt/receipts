import type { Metadata } from "next";
import { profileFor } from "@/lib/social/roster";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const profile = profileFor(decodeURIComponent(handle));
  return {
    title: profile ? `${profile.name} (${profile.handle})` : "Unknown trader",
  };
}

export default function ProfileLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

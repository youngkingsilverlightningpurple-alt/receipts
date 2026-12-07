import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Discover markets",
};

export default function DiscoverLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

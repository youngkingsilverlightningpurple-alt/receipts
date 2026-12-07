import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "The resolution chamber",
};

export default function ResolveLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

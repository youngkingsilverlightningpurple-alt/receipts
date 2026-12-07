import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forge a market",
};

export default function CreateLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

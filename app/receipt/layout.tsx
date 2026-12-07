import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your receipt",
};

export default function ReceiptLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

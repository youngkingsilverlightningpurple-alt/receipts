import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "The Arena",
};

export default function NegotiateLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

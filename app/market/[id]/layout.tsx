import type { Metadata } from "next";
import { seedWorld } from "@/lib/social/world";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const market = seedWorld(Date.now()).markets.find((m) => m.id === id);
  return { title: market ? market.argument : "Market not found" };
}

export default function MarketLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

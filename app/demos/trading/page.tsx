import type { Metadata } from "next";
import { TradingDemo } from "@/docs/demos/trading";

export const metadata: Metadata = { title: "Strategy run review", description: "A live, fictional demo: a simulated strategy run with an outage, a rejected step explained, a pre-flight with one-click fixes, and a seeded live run." };

export default function TradingDemoPage() {
  return <TradingDemo />;
}

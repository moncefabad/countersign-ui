import type { Metadata } from "next";
import { DeskDemo } from "@/docs/demos/desk";

export const metadata: Metadata = { title: "Review desk", description: "A live, fictional review desk: a two-person payment, a group of refunds, a permanent database change and a deploy." };

export default function DeskDemoPage() {
  return <DeskDemo />;
}

import type { Metadata } from "next";
import { PermissionDemo } from "@/docs/demos/permission";

export const metadata: Metadata = { title: "Should the agent stop asking?", description: "A live, fictional demo: write a standing permission for late refunds, see what it would have done in the last 30 days, watch it work, then undo a refund and open its receipt." };

export default function PermissionDemoPage() {
  return <PermissionDemo />;
}

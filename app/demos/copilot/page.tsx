import type { Metadata } from "next";
import { CopilotDemo } from "@/docs/demos/copilot";

export const metadata: Metadata = { title: "Copilot review queue", description: "A live, fictional demo: approve with a countdown and a countersign, edit before running, reject with a reason, and override with a written reason." };

export default function CopilotDemoPage() {
  return <CopilotDemo />;
}

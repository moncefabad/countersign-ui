import type { Metadata } from "next";
import { RefundsDemo } from "@/docs/demos/refunds";

export const metadata: Metadata = { title: "14 refunds", description: "A live, fictional demo: 11 refunds passed the same rule. Open 3 picked at random. Would you notice that the rule is wrong?" };

export default function RefundsDemoPage() {
  return <RefundsDemo />;
}

import type { Metadata } from "next";
import { PaymentDemo } from "@/docs/demos/payment";
import { newPayment } from "@/docs/demos/payment-data";

export const metadata: Metadata = { title: "Supplier payment", description: "A live, fictional demo: sign a $48,000 payment, change the bank account, and see why the first signature stops counting." };

export default async function PaymentDemoPage() {
  return <PaymentDemo initial={await newPayment()} />;
}

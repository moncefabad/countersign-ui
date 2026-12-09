"use client";

import type { Receipt as ReceiptData } from "@/registry/countersign/lib/review-receipt";
import { Receipt } from "@/registry/countersign/ui/receipt";
import { Example } from "@/docs/site/doc-page";
import data from "@/docs/examples/stage-d-data.json";

// Made by receiptOf() from the real core (tests/unit/stage-d-data.test.ts checks it).
export default function Examples() {
  return (
    <>
      <Example title="Approved by a permission, then undone" description="No person signed the refund: the receipt names the permission, its terms then, and who signed it."><Receipt titleAs="h2" receipt={data.refund as ReceiptData} /></Example>
      <Example title="Two people, and a change" description="The signature on the old version and the withdrawn one stay in the record, marked."><Receipt titleAs="h2" receipt={data.payment as ReceiptData} /></Example>
    </>
  );
}

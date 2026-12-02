"use client";
import { Button } from "@/registry/countersign/ui/button";
import { SideDrawer, SideDrawerClose } from "@/registry/countersign/ui/side-drawer";
import { Example } from "@/docs/site/doc-page";

export default function SideDrawerExamples() {
  return (
    <>
      <Example title="Non-modal (default)" description="The page stays usable while it's open. Focus moves to the title on open; Esc closes and returns focus to the trigger.">
        <SideDrawer
          trigger={<Button variant="secondary" label="Explain step 177" />}
          title="Step 177 · Rejected"
          subtitle="run_7f2e · 14:05:12"
          footer={<><Button variant="ghost" label="Open raw call" /><SideDrawerClose asChild><Button variant="secondary" label="Close" /></SideDrawerClose></>}
        >
          <p className="text-body-m text-text-secondary">Rejected by Risk check · Max trade size. $10,469 against a $10,000 limit, over by $469 (4.7%).</p>
          <p className="text-body-m text-text-secondary">This SELL would have closed the position. The size cap applies to exits too, so the position stays open.</p>
        </SideDrawer>
      </Example>
      <Example title="Modal" description="Traps focus, for drawers that must be finished before going back.">
        <SideDrawer modal trigger={<Button variant="secondary" label="Open tool call (modal)" />} title="refunds.issue" subtitle="order 4815 · 14:05:05.180">
          <p className="text-body-m text-text-secondary">Executed in 840 ms. Refund rf_3M2X of $180.00 succeeded.</p>
        </SideDrawer>
      </Example>
    </>
  );
}

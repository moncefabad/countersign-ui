"use client";
import * as React from "react";
import { Toast as ToastPrimitive } from "radix-ui";
import { Button } from "@/registry/countersign/ui/button";
import { Toast, ToastProvider, type ToastKind } from "@/registry/countersign/ui/toast";
import { Example } from "@/docs/site/doc-page";

const KINDS: ToastKind[] = ["info", "executed", "not-executed", "needs-review"];
const SAMPLES: Record<ToastKind, { title: string; body: string; action?: string }> = {
  info: { title: "Copied", body: "Raw JSON for step 177 is on your clipboard." },
  executed: { title: "Executed · refunds.issue", body: "Refund of $240.00 on order #4821. 790 ms.", action: "View" },
  "not-executed": { title: "Approved, not executed", body: "refunds.issue returned 402 card_expired.", action: "Retry" },
  "needs-review": { title: "Needs review · orders.cancel", body: "Order 4830 · $1,180.00 over the $500 limit.", action: "Review" },
};
const act = (k: ToastKind) => (SAMPLES[k].action ? { label: SAMPLES[k].action!, onClick: () => {} } : undefined);

export default function ToastExamples() {
  const [shown, setShown] = React.useState<{ id: number; kind: ToastKind }[]>([]);
  return (
    <>
      <ToastProvider>
        <Example title="Kinds" description="info and executed dismiss after 6 s; not-executed and needs-review stay until dismissed. Toasts never take focus; F6 moves to the region.">
          {KINDS.map((k) => <Button key={k} variant="secondary" size="sm" label={`Show ${k}`} onClick={() => setShown((s) => [...s, { id: Date.now(), kind: k }])} />)}
        </Example>
        {shown.map((t) => (
          <Toast key={t.id} kind={t.kind} title={SAMPLES[t.kind].title} body={SAMPLES[t.kind].body} action={act(t.kind)} onOpenChange={(o) => { if (!o) setShown((s) => s.filter((x) => x.id !== t.id)); }} />
        ))}
      </ToastProvider>
      <Example title="Static preview" description="The four kinds as they render in the region (kept open here)." className="block">
        <ToastPrimitive.Provider label="Toast previews">
          {KINDS.map((k) => <Toast key={k} kind={k} title={SAMPLES[k].title} body={SAMPLES[k].body} action={act(k)} duration={Infinity} />)}
          <ToastPrimitive.Viewport hotkey={[]} label="Toast previews" className="m-0 flex list-none flex-col gap-cs-2 p-0 outline-none" />
        </ToastPrimitive.Provider>
      </Example>
    </>
  );
}

"use client";
/* The home page stage: one live panel at a time, with room around it. Fictional data; nothing leaves the tab. */
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ITEMS, SAM } from "@/docs/demos/copilot-data";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { Button } from "@/registry/countersign/ui/button";
import { OutageState } from "@/registry/countersign/ui/outage-state";
import { ReviewPanel, type ReviewState } from "@/registry/countersign/ui/review-panel";
import { Tab, Tabs, TabsList, TabsPanel } from "@/registry/countersign/ui/tabs";

function Live({ id }: { id: string }) {
  const item = ITEMS.find((i) => i.id === id)!;
  const { panel } = item;
  const router = useRouter();
  const [state, setState] = React.useState<ReviewState>(panel.initial);
  const [reason, setReason] = React.useState("");
  return (
    <ReviewPanel
      className="max-w-[440px]" state={state} actor={panel.actor} time={item.time} expiry={panel.expiry} title={panel.title}
      explanation={state === "overridden" ? "Approved by Sam Reyes, overriding Refund policy. $620.00 against a $500.00 limit." : panel.explanation}
      details={panel.details} consequence={panel.consequence || undefined} signedBy={SAM} signedAt="14:05:14" countdown={3} result="Ran once. Recorded in the timeline."
      rejectedBy="Sam Reyes" rejectedAt="14:05:14" rejectReason={reason || undefined} overrideReason={reason} allowOverride={panel.allowOverride}
      original="Original: Rejected by Refund policy, kept on the record"
      onApprove={() => setState("approved")} onEdit={() => router.push("/demos/copilot") /* editing needs the full demo; it never approves from here */} onReject={(r) => { setReason(r); setState("rejected"); }}
      onCancel={() => setState("needs-review")} onRun={() => setState("executed")} onOverride={(r) => { setReason(r); setState("overridden"); }}
    />
  );
}

const VIEWS = [
  { value: "approve", label: "Approve", href: "/demos/copilot", demo: "Open the copilot demo", panel: <Live id="4821" /> },
  { value: "override", label: "Override", href: "/demos/copilot", demo: "Open the copilot demo", panel: <Live id="4790" /> },
  { value: "outage", label: "Outage", href: "/demos/trading", demo: "Open the trading demo", panel: <OutageState className="max-w-[560px] px-cs-10 py-cs-12 max-md:px-cs-5" body="Risk check didn’t respond from step 88 to step 96. 9 proposals had no risk review: none were rejected and nothing ran." actions={<Button variant="secondary" label="Re-run steps 88–96" />} /> },
];

export function Stage() {
  return (
    <Tabs defaultValue="approve" className="flex flex-col gap-cs-4">
      <TabsList aria-label="Live panels">{VIEWS.map((v) => <Tab key={v.value} value={v.value} label={v.label} />)}</TabsList>
      {VIEWS.map((v) => (
        <TabsPanel key={v.value} value={v.value} className="flex min-h-[580px] flex-col items-center gap-cs-8 rounded-md bg-surface-inset px-cs-6 pt-cs-16 pb-cs-6 data-[state=inactive]:hidden max-md:min-h-[500px] max-md:px-cs-3 max-md:pt-cs-3">
          <div className="flex w-full flex-1 items-center justify-center">{v.panel}</div>
          <Link href={v.href} className={cn("inline-flex min-h-6 items-center rounded-sm text-label-m text-text-secondary hover:text-text-primary md:self-end", focusRing)}>{v.demo}</Link>
        </TabsPanel>
      ))}
    </Tabs>
  );
}

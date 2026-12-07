"use client";
/* The home page stage: one live panel with its decision timeline beside it. Fictional data; nothing leaves the tab. */
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { INITIAL_TIMELINE, ITEMS, SAM } from "@/docs/demos/copilot-data";
import { reviewExplanation } from "@/docs/fixtures";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { Button } from "@/registry/countersign/ui/button";
import { DecisionTimeline, type TimelineEntry } from "@/registry/countersign/ui/decision-timeline";
import { OutageState } from "@/registry/countersign/ui/outage-state";
import { ReviewPanel, type ReviewState } from "@/registry/countersign/ui/review-panel";
import { Tab, Tabs, TabsList, TabsPanel } from "@/registry/countersign/ui/tabs";

const AT = "14:05:14";
/** Phones show the two newest entries. */
const SHORT = "max-md:[&_li:nth-child(n+3)]:hidden";

function Split({ panel, timeline }: { panel: React.ReactNode; timeline: React.ReactNode }) {
  return <div className="grid w-full max-w-[880px] items-start gap-cs-4 lg:grid-cols-[minmax(0,1fr)_400px]">{panel}{timeline}</div>;
}

function Live({ id, older }: { id: string; older: TimelineEntry[] }) {
  const item = ITEMS.find((i) => i.id === id)!;
  const { panel } = item;
  const router = useRouter();
  const [state, setState] = React.useState<ReviewState>(panel.initial);
  const [reason, setReason] = React.useState("");
  const [added, setAdded] = React.useState<TimelineEntry[]>([]);
  const [draw, setDraw] = React.useState<string>();
  const add = (next: ReviewState, entry: TimelineEntry) => { setState(next); setAdded((a) => [entry, ...a]); setDraw(entry.kind ? entry.id : undefined); };
  return (
    <Split
      panel={
        <ReviewPanel
          className="max-w-none" state={state} actor={panel.actor} time={item.time} expiry={panel.expiry} title={panel.title}
          explanation={state === "overridden" ? "Approved by Sam Reyes, overriding Refund policy. $620.00 against a $500.00 limit." : reviewExplanation(panel.explanation, state)}
          details={panel.details} consequence={panel.consequence || undefined} signedBy={SAM} signedAt={AT} countdown={3} result="Ran once. Recorded in the timeline."
          rejectedBy={SAM.name} rejectedAt={AT} rejectReason={reason || undefined} overrideReason={reason} allowOverride={panel.allowOverride}
          original="Original: Rejected by Refund policy, kept on the record"
          onApprove={() => add("approved", { id: "signed", kind: "countersigned", state: "approved", signedBy: SAM, time: `${AT} · order ${id}`, amount: item.amount })}
          onCancel={() => { setState("needs-review"); setAdded([]); setDraw(undefined); }}
          onRun={() => add("executed", { id: "ran", state: "executed", summary: `${item.tool} · succeeded in 790 ms`, meta: "ran 14:05:17", amount: item.amount })}
          onReject={(r) => { setReason(r); add("rejected", { id: "rejected", state: "rejected", summary: r ? `reason: ${r}` : "no reason given", actor: SAM.name, time: AT, amount: item.amount }); }}
          onOverride={(r) => { setReason(r); add("overridden", { id: "override", kind: "override", signedBy: SAM, overriddenActor: "Refund policy", original: "Rejected by Refund policy · refund over $500", reason: r, time: `${AT} · order ${id}`, amount: item.amount }); }}
          onEdit={() => router.push("/demos/copilot") /* editing needs the full demo; it never approves from here */}
        />
      }
      timeline={<DecisionTimeline className={SHORT} entries={[...added, ...older].slice(0, 4)} drawSignatureFor={draw} />}
    />
  );
}

const pick = (...ids: string[]) => INITIAL_TIMELINE.filter((e) => ids.includes(e.id));
const RUN: TimelineEntry[] = [
  { id: "s124", state: "executed", trade: "buy", summary: "100 ORBT at $98.24", meta: "step 124 · Risk check approved" },
  { id: "g88", state: "unavailable", summary: "Risk check didn’t respond. Nothing ran.", meta: "steps 88–96 · 9 proposals" },
  { id: "s51", state: "executed", trade: "sell", summary: "100 ORBT at $94.19", meta: "step 51 · Risk check approved" },
];

const VIEWS = [
  { value: "approve", label: "Approve", href: "/demos/copilot", demo: "Open the copilot demo", panel: <Live id="4821" older={pick("tl-4821", "tl-4815x", "tl-4815c")} /> },
  { value: "override", label: "Override", href: "/demos/copilot", demo: "Open the copilot demo", panel: <Live id="4790" older={pick("tl-4790", "tl-4822", "tl-held")} /> },
  { value: "outage", label: "Outage", href: "/demos/trading", demo: "Open the trading demo", panel: <Split panel={<OutageState className="h-full justify-center bg-surface-base max-md:p-cs-6" body="Risk check didn’t respond from step 88 to step 96. 9 proposals had no risk review: none were rejected and nothing ran." actions={<Button variant="secondary" label="Re-run steps 88–96" />} />} timeline={<DecisionTimeline className={SHORT} entries={RUN} />} /> },
];

export function Stage() {
  return (
    <Tabs defaultValue="approve" className="flex flex-col gap-cs-4">
      <TabsList aria-label="Live panels">{VIEWS.map((v) => <Tab key={v.value} value={v.value} label={v.label} />)}</TabsList>
      {VIEWS.map((v) => (
        // Phones drop the stage fill, so the panel gets the full width and its three actions fit on one line.
        <TabsPanel key={v.value} value={v.value} className="flex flex-col items-center gap-cs-6 rounded-md pt-cs-10 pb-cs-6 data-[state=inactive]:hidden max-md:gap-cs-4 max-md:py-0 md:bg-surface-inset md:px-cs-6">
          {v.panel}
          <Link href={v.href} className={cn("inline-flex min-h-6 items-center rounded-sm text-label-m text-text-secondary hover:text-text-primary", focusRing)}>{v.demo}</Link>
        </TabsPanel>
      ))}
    </Tabs>
  );
}

"use client";
/*
 * Product previews for the home page: real registry components with the demos' fictional data, drawn still and
 * without their own card, so they join the surface they sit on. The page wraps them in inert, aria-hidden frames.
 */
import * as React from "react";
import { INITIAL_TIMELINE, ITEMS, SAM } from "@/docs/demos/copilot-data";
import { QueueList, type QueueRow } from "@/docs/demos/queue-list";
import { json } from "@/docs/fixtures";
import { DecisionTimeline } from "@/registry/countersign/ui/decision-timeline";
import { ExplanationCard } from "@/registry/countersign/ui/explanation-card";
import { OutageState } from "@/registry/countersign/ui/outage-state";
import { ReviewPanel } from "@/registry/countersign/ui/review-panel";

const FLAT = "max-w-none rounded-none bg-transparent inset-ring-0";
const first = ITEMS[0];

// The demo's queue, plus two of its older timeline entries.
const QUEUE: QueueRow[] = [...ITEMS.slice(0, 5).map((i) => ({ ...i, decision: i.state })), { id: "4822", what: "Refund · order 4822", decision: "rejected", amount: "$240.00" }, { id: "api", what: "Payments API", decision: "unavailable" }, { ...ITEMS[5], decision: ITEMS[5].state }];

function Panel() {
  const { panel } = first;
  return <ReviewPanel className={FLAT} state="needs-review" actor={panel.actor} time={first.time} expiry={panel.expiry} title={panel.title} explanation={panel.explanation} details={panel.details} toolCall={{ name: first.tool, input: json(panel.input) }} consequence={panel.consequence} />;
}

/** One app: a queue, the timeline in the middle and the review on the right, joined edge to edge. Phones get the review. */
export function CopilotPreview() {
  return (
    <div className="grid md:grid-cols-[272px_minmax(0,1fr)] lg:h-[576px] lg:grid-cols-[272px_minmax(0,1fr)_448px]">
      <div className="overflow-hidden bg-surface-sidebar p-cs-3 max-md:hidden">
        <p className="px-cs-3 pt-cs-2 pb-cs-3 text-label-s text-text-tertiary">Today</p>
        <QueueList rows={QUEUE} selected="4821" className="gap-cs-1-5" />
      </div>
      <div className="overflow-hidden border-r border-border-subtle max-lg:hidden"><DecisionTimeline className={FLAT} entries={INITIAL_TIMELINE} selectedId="tl-4821" count="7 of 19" /></div>
      <Panel />
    </div>
  );
}

// Feature previews: the least that still shows the idea. The card fades the rest out. The review panel shows two whole
// buttons: the third (Reject) is hidden, not clipped, so they stay whole at any density and text size.
const PREVIEWS: Record<string, React.ReactNode> = {
  "review-panel": <ReviewPanel className={`${FLAT} p-0 max-md:p-0 [&>div:last-of-type>button:nth-of-type(3)]:hidden`} state="needs-review" actor="Ops copilot" time="14:05" title="Send refund of $240" explanation="$240.00 against a $100.00 limit." details={[{ key: "Order", value: "#4821 · 2 items" }]} consequence="A sent refund can’t be recalled." />,
  "decision-timeline": (
    <DecisionTimeline className={`${FLAT} -mx-cs-4 -mt-cs-4`} title="Order 4815" entries={[
      { id: "1", state: "executed", summary: "Refund sent", meta: "14:05:06" },
      { id: "2", kind: "countersigned", state: "edited", signedBy: SAM, label: "Edited and approved by Sam Reyes", time: "14:05:02" },
      { id: "3", state: "needs-review", summary: "Over the limit", meta: "14:04:40" },
    ]} />
  ),
  "explanation-card": (
    <ExplanationCard className={`${FLAT} p-0 [&_dl]:-mx-cs-4 [&_dl]:bg-transparent`} outcome="rejected" subject="" time="14:05:12" title="Over by $469"
      cells={{ rule: { value: "max_size" }, limit: { value: "$10,000" }, actual: { value: "$10,469" }, margin: { value: "+$469", tone: "over" } }}
      checks={[{ name: "Enough shares", detail: "holds 100", result: "passed" }]} />
  ),
  "outage-state": <OutageState className="px-cs-4 py-cs-10" body="Nothing was rejected and nothing ran." />,
};

export function Preview({ slug }: { slug: string }) {
  return PREVIEWS[slug];
}

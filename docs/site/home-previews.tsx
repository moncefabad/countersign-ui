"use client";
/*
 * Product previews for the home page: real registry components with the demos' fictional data, drawn still and
 * without their own card, so they join the surface they sit on. The page wraps them in inert, aria-hidden frames.
 */
import * as React from "react";
import { COLUMNS, INITIAL_TIMELINE, ITEMS, SAM } from "@/docs/demos/copilot-data";
import { json } from "@/docs/fixtures";
import type { DecisionState } from "@/registry/countersign/lib/decision";
import { DataTable } from "@/registry/countersign/ui/data-table";
import { DecisionTimeline } from "@/registry/countersign/ui/decision-timeline";
import { ExplanationCard } from "@/registry/countersign/ui/explanation-card";
import { OutageState } from "@/registry/countersign/ui/outage-state";
import { ReviewPanel } from "@/registry/countersign/ui/review-panel";
import { ToolCallCard } from "@/registry/countersign/ui/tool-call-card";

const FLAT = "max-w-none rounded-none bg-transparent inset-ring-0";
const first = ITEMS[0];

// The queue, with the rest of the day's actions from the demo's "14 actions today".
const row = (id: string, time: string, decision: DecisionState, amount: string) => ({ ...first, id, time, decision, amount });
const QUEUE = [...ITEMS.map((i) => ({ ...i, decision: i.state })), row("a", "13:31:40", "executed", "$42.00"), row("b", "13:28:05", "executed", "$18.50"), row("c", "13:20:52", "held", "$0.00"), row("d", "13:14:19", "executed", "$64.00"), row("e", "13:09:33", "rejected", "$710.00"), row("f", "13:02:48", "executed", "$27.90"), row("g", "12:58:10", "executed", "$35.00")];
const LABELS: Partial<Record<DecisionState, string>> = { edited: "Edited", held: "Held" };
const LIST = [{ ...COLUMNS[1], width: undefined, value: (r: (typeof QUEUE)[number]) => { const v = COLUMNS[1].value(r) as { state: DecisionState; label: string }; return { ...v, label: LABELS[r.decision] ?? v.label }; } }, { ...COLUMNS[3], width: 96 }];

function Panel() {
  const { panel } = first;
  return <ReviewPanel className={FLAT} state="needs-review" actor={panel.actor} time={first.time} expiry={panel.expiry} title={panel.title} explanation={panel.explanation} details={panel.details} toolCall={{ name: first.tool, input: json(panel.input) }} consequence={panel.consequence} />;
}

/** One app: a queue, the record in the middle and the review on the right, joined edge to edge. Phones get the review. */
export function CopilotPreview() {
  return (
    <div className="grid md:grid-cols-[272px_minmax(0,1fr)] lg:h-[600px] lg:grid-cols-[272px_minmax(0,1fr)_448px]">
      <div data-density="comfortable" className="overflow-hidden bg-surface-sidebar p-cs-2 max-md:hidden">
        <p className="px-cs-5 pt-cs-3 pb-cs-2 text-label-s text-text-tertiary">Today</p>
        {/* A list, not a grid: no header row or dividers. */}
        <DataTable className={`${FLAT} [&_thead]:hidden [&_tr]:shadow-none`} label="Review queue" width="fill" columns={LIST} rows={QUEUE} rowKey={(r) => r.id} selectedKey="4821" onSelect={() => {}} />
      </div>
      <div className="flex flex-col overflow-hidden border-r border-border-subtle max-lg:hidden">
        <ToolCallCard className={FLAT} tool="refunds.issue" status="executed" timing="840 ms" defaultExpanded input={json({ order_id: 4815, amount: 180.0, currency: "USD" })} />
        <DecisionTimeline className={FLAT} entries={INITIAL_TIMELINE.slice(1)} count="6 of 19" />
      </div>
      <Panel />
    </div>
  );
}

// Feature previews: the least that still shows the idea. The card fades the rest out.
const PREVIEWS: Record<string, React.ReactNode> = {
  "review-panel": <ReviewPanel className={`${FLAT} w-[330px] p-0 max-md:p-0`} state="needs-review" actor="Ops copilot" time="14:05" title="Send refund of $240" explanation="$240.00 against a $100.00 limit." details={[{ key: "Order", value: "#4821 · 2 items" }]} consequence="A sent refund can’t be recalled." />,
  "decision-timeline": (
    <DecisionTimeline className={`${FLAT} -mx-cs-4 -mt-cs-4`} title="Order 4815" entries={[
      { id: "1", state: "executed", summary: "Refund sent", meta: "14:05:06" },
      { id: "2", kind: "countersigned", state: "edited", signedBy: SAM, label: "Approved by Sam Reyes", time: "14:05:02" },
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

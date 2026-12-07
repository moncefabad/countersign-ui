"use client";
/*
 * Product previews for the home page: real registry components with the demos' fictional data, drawn still.
 * The page wraps them in an inert, aria-hidden frame; the link beside each one carries the name.
 */
import * as React from "react";
import { COLUMNS, INITIAL_TIMELINE, ITEMS } from "@/docs/demos/copilot-data";
import { json } from "@/docs/fixtures";
import { ConfidenceIndicator } from "@/registry/countersign/ui/confidence-indicator";
import { DataFreshness } from "@/registry/countersign/ui/data-freshness";
import { DataTable } from "@/registry/countersign/ui/data-table";
import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";
import { DecisionTimeline } from "@/registry/countersign/ui/decision-timeline";
import { DiffView } from "@/registry/countersign/ui/diff-view";
import { ExplanationCard } from "@/registry/countersign/ui/explanation-card";
import { MetricTile } from "@/registry/countersign/ui/metric-tile";
import { OutageState } from "@/registry/countersign/ui/outage-state";
import { PreflightCheck } from "@/registry/countersign/ui/preflight-check";
import { ReviewPanel } from "@/registry/countersign/ui/review-panel";
import { RunStatusBanner } from "@/registry/countersign/ui/run-status-banner";
import { ToolCallCard } from "@/registry/countersign/ui/tool-call-card";

const first = ITEMS[0];
const rows = ITEMS.map((i) => ({ ...i, decision: i.state }));

function Panel({ className }: { className?: string }) {
  const { panel } = first;
  return <ReviewPanel className={className} state="needs-review" actor={panel.actor} time={first.time} expiry={panel.expiry} title={panel.title} explanation={panel.explanation} details={panel.details} toolCall={{ name: first.tool, input: json(panel.input) }} consequence={panel.consequence} />;
}

export function CopilotPreview() {
  return (
    <div className="grid items-start gap-cs-5 lg:grid-cols-[minmax(0,1fr)_440px]">
      <div className="flex min-w-0 flex-col gap-cs-5">
        <RunStatusBanner state="waiting" summary="3 actions need you, oldest waiting 3 min. 14 tool calls today." action={{ label: "Review now", variant: "secondary" }} />
        <DataTable className="max-md:hidden" label="Review queue" width="fill" columns={COLUMNS} rows={rows} rowKey={(r) => r.id} selectedKey="4821" onSelect={() => {}} footer="6 of 14 actions today · newest first" />
        <DecisionTimeline className="max-lg:hidden" entries={INITIAL_TIMELINE.slice(1, 4)} count="3 of 19" />
      </div>
      <Panel className="max-w-none" />
    </div>
  );
}

const PREVIEWS: Record<string, React.ReactNode> = {
  "review-panel": <Panel className="max-w-none" />,
  "decision-timeline": <DecisionTimeline className="w-full" entries={INITIAL_TIMELINE.slice(1, 6)} count="5 of 19" />,
  "decision-badge": (
    <div className="flex flex-wrap justify-center gap-cs-2">
      {(["needs-review", "approved", "edited", "rejected", "held", "not-executed", "unavailable"] as const).map((s) => <DecisionBadge key={s} state={s} />)}
    </div>
  ),
  "confidence-indicator": (
    <div className="flex flex-col items-start gap-cs-4">
      {[0.91, 0.64, 0.31].map((v) => <ConfidenceIndicator key={v} value={v} />)}
    </div>
  ),
  "data-freshness": (
    <div className="flex flex-col items-start gap-cs-4">
      <DataFreshness status="updated" label="Customer data updated" time="14:05:12" age="2 min ago" />
      <DataFreshness status="stale" age="14 min" time="13:51:20" />
    </div>
  ),
  "explanation-card": (
    <ExplanationCard className="w-full" outcome="rejected" subject="Step 177 · SELL 100 ORBT" time="14:05:12" title="Rejected by Risk check · Max trade size"
      cells={{ rule: { value: "max_trade_size", sub: "rule 2 of 3" }, limit: { value: "$10,000", sub: "per trade" }, actual: { value: "$10,469", sub: "100 × $104.69" }, margin: { value: "+$469", sub: "4.7% over the limit", tone: "over" } }}
      checks={[{ name: "1 · Enough shares", detail: "needs 100 · holds 100", result: "passed" }, { name: "2 · Max trade size", detail: "$10,469 against $10,000", result: "failed" }]} />
  ),
  "diff-view": <DiffView className="w-full" editedBy="Sam Reyes" editedAt="14:05:02" fields={[{ field: "amount", before: "240.00", after: "180.00" }, { field: "note", after: "\"One item kept\"" }, { field: "currency", before: "\"USD\"", after: "\"USD\"" }]} />,
  "metric-tile": <div className="grid w-full grid-cols-2 gap-cs-3"><MetricTile label="Rejected" value="2" delta="by Risk check" /><MetricTile label="Unavailable" value="9" delta="no decision" /></div>,
  "run-status-banner": <RunStatusBanner className="w-full" state="completed-errors" summary="500 steps · 6 executed, 2 rejected · 9 had no risk review." />,
  "outage-state": <OutageState className="w-full p-cs-5" body="Risk check didn’t respond. Nothing was rejected and nothing ran." />,
  "tool-call-card": <ToolCallCard className="w-full" tool="refunds.issue" status="executed" timing="840 ms" defaultExpanded input={json({ order_id: 4815, amount: 180.0, currency: "USD" })} output={json({ refund_id: "rf_3M2X", status: "succeeded" })} />,
  "preflight-check": (
    <PreflightCheck className="w-full" checkCount={4} items={[{ id: "exits", severity: "warning", title: "Exits will hit the max trade size.", detail: "With 100 shares and a $10,000 cap, any SELL above $100.00 is over the cap.", fixes: [{ id: "q", label: "Set quantity to 66", runLabel: "Run with quantity 66", appliedDetail: "" }, { id: "c", label: "Raise cap to $15,000", runLabel: "Run with cap $15,000", appliedDetail: "" }] }]} />
  ),
};

export function Preview({ slug }: { slug: string }) {
  return PREVIEWS[slug];
}

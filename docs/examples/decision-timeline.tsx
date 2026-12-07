"use client";

import * as React from "react";
import { DecisionTimeline, type TimelineEntry } from "@/registry/countersign/ui/decision-timeline";
import { Button } from "@/registry/countersign/ui/button";
import { Example } from "@/docs/site/doc-page";
import { OUTAGE_GROUP, SAM, TIMELINE } from "@/docs/fixtures";

const AUDIT: TimelineEntry[] = [
  { id: "a1", state: "proposed", summary: "refunds.issue · $240.00 on order 4821", actor: "Ops copilot", time: "14:02:11", amount: "$240.00" },
  { id: "a2", state: "needs-review", summary: "refund policy · $240.00 against a $100.00 limit", actor: "Refund policy", time: "14:02:11", amount: "$240.00" },
];

export default function DecisionTimelineExamples() {
  const [selected, setSelected] = React.useState("t3");
  const [audit, setAudit] = React.useState(AUDIT);
  const [draw, setDraw] = React.useState<string>();
  return (
    <>
      <Example title="Audit trail, selectable" description="Rows are one tab stop: ↑/↓ move, Home/End jump, Enter selects. Selection is a soft fill, a short marker and aria-current. The override row keeps the original rejection, ghosted, with the reason and the countersign." className="block">
        <DecisionTimeline className="max-w-[400px]" entries={TIMELINE} count="7 of 19" selectedId={selected} onSelect={(e) => setSelected(e.id)} showMore={{ label: "Show 12 more", meta: "older entries", onClick: () => {} }} />
      </Example>
      <Example title="Audit line drawing to a new entry" description="Signature motion 2: the connector draws down to the new entry (420 ms), then its glyph appears and its text fades in. A polite live region announces it. Reduced motion: it appears in place." className="flex-col flex-nowrap items-start">
        <DecisionTimeline className="w-full max-w-[400px]" title="Order 4821" entries={audit} drawSignatureFor={draw} />
        <div className="flex gap-cs-2">
          <Button variant="secondary" size="sm" label="Approve as Sam Reyes" disabled={audit.length > 2} onClick={() => { setAudit((a) => [...a, { id: "a3", kind: "countersigned", signedBy: SAM, time: "14:05:12" }]); setDraw("a3"); }} />
          <Button variant="ghost" size="sm" label="Reset" onClick={() => { setAudit(AUDIT); setDraw(undefined); }} />
        </div>
      </Example>
      <Example title="Grouped outage row" description="Consecutive entries in the same state collapse into one row with the step range and the count. The disclosure expands the steps below, indented." className="block">
        <DecisionTimeline className="max-w-[400px]" title="Steps 86–98" onSelect={() => {}} entries={[
          { id: "s86", state: "held", summary: "no crossover", actor: "Strategy agent", time: "13:58:22" },
          { id: "s87", state: "approved", summary: "3 of 3 rules passed", actor: "Risk check", time: "13:58:31", amount: "$9,072" },
          OUTAGE_GROUP,
          { id: "s97", state: "unavailable", summary: "Risk check didn’t respond in 10 s", time: "14:00:01" },
          { id: "s98", state: "rejected", summary: "max trade size · $10,469 against $10,000", actor: "Risk check", time: "14:00:10", amount: "$10,469" },
        ]} />
      </Example>
      <Example title="streaming=true" description="A live run: one pulse in the header, progress and Cancel. Hide them with showRunControls=false when a Run status banner is on screen. While focus or the pointer is inside, new rows queue behind an “n new decisions” button. See it live on the trading demo." className="flex flex-wrap items-start gap-cs-6">
        <DecisionTimeline className="w-full max-w-[400px]" streaming run={{ current: 143, total: 500, onCancel: () => {} }} entries={TIMELINE.slice(0, 4)} />
        <DecisionTimeline className="w-full max-w-[400px]" streaming showRunControls={false} title="Decisions" count="4 of 143" entries={TIMELINE.slice(0, 4)} />
      </Example>
    </>
  );
}

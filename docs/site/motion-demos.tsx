"use client";

import * as React from "react";
import { Button } from "@/registry/countersign/ui/button";
import { CountersignStroke } from "@/registry/countersign/ui/countersign-stroke";
import { DecisionTimeline, type TimelineEntry } from "@/registry/countersign/ui/decision-timeline";
import { RunStatusBanner } from "@/registry/countersign/ui/run-status-banner";
import { SAM } from "@/docs/fixtures";

const BASE: TimelineEntry[] = [
  { id: "m1", state: "proposed", summary: "refunds.issue · $240.00 on order 4821", actor: "Ops copilot", time: "14:02:11" },
  { id: "m2", state: "needs-review", summary: "refund policy · $240.00 against a $100.00 limit", actor: "Refund policy", time: "14:02:11" },
];

export function MotionDemos() {
  const [stroke, setStroke] = React.useState(0);
  const [audit, setAudit] = React.useState(BASE);
  const [stream, setStream] = React.useState<TimelineEntry[]>([{ id: "r1", state: "approved", summary: "3 of 3 rules passed", actor: "Risk check", time: "14:00:01" }]);
  const [live, setLive] = React.useState(true);
  return (
    <div className="grid gap-cs-4 md:grid-cols-2">
      <Demo title="1 · Countersign stroke" note="640 ms on easing/pen, then the signer line fades in. Only when a person signs.">
        <CountersignStroke key={stroke} signedBy={SAM} signedAt="14:05:12" draw={stroke > 0} />
        <Button variant="secondary" size="sm" label="Sign again" onClick={() => setStroke((n) => n + 1)} />
      </Demo>
      <Demo title="2 · Audit line to a new entry" note="The connector draws down (420 ms, easing/enter), then the entry appears.">
        <DecisionTimeline className="w-full" title="Order 4821" entries={audit} drawSignatureFor="m3" />
        <div className="flex gap-cs-2">
          <Button variant="secondary" size="sm" label="Add entry" disabled={audit.length > 2} onClick={() => setAudit([...BASE, { id: "m3", kind: "countersigned", signedBy: SAM, time: "14:05:12" }])} />
          <Button variant="ghost" size="sm" label="Reset" onClick={() => setAudit(BASE)} />
        </div>
      </Demo>
      <Demo title="3 · Streaming row arriving" note="Rises 8 px and fades in (240 ms), then a short accent wash fades out.">
        <DecisionTimeline className="w-full" streaming showRunControls={false} title="Decisions" entries={stream} />
        <Button variant="secondary" size="sm" label="Add a row" onClick={() => setStream((s) => [{ id: `r${s.length + 1}`, state: (s.length % 2 ? "held" : "approved") as "held" | "approved", summary: s.length % 2 ? "no crossover" : "3 of 3 rules passed", actor: s.length % 2 ? "Strategy agent" : "Risk check", time: `14:00:${String(s.length + 1).padStart(2, "0")}` }, ...s].slice(0, 5))} />
      </Demo>
      <Demo title="Status indicator · the live pulse" note="Loops only while live, one per run; stops on the static frame, pauses in a hidden tab, static under reduced motion.">
        <RunStatusBanner className="w-full" state={live ? "running" : "completed"} summary={live ? "step 143 of 500 · 6 executed, 2 rejected" : "500 steps · 6 executed, 2 rejected"} progress={{ current: 143, total: 500 }} />
        <Button variant="secondary" size="sm" label={live ? "Finish the run" : "Run again"} onClick={() => setLive((v) => !v)} />
      </Demo>
    </div>
  );
}

function Demo({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-cs-3 rounded-md bg-surface-base p-cs-5 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
      <h3 className="text-heading-4 text-text-primary">{title}</h3>
      <p className="text-body-s text-text-secondary">{note}</p>
      {children}
    </div>
  );
}

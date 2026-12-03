"use client";

import * as React from "react";
import { TriangleAlert } from "lucide-react";
import { person } from "@/lib/decision";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DiffView } from "@/components/ui/diff-view";
import { Glyph } from "@/components/ui/glyph";
import { Input } from "@/components/ui/input";
import { QualifierTag } from "@/components/ui/badge";
import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { Select } from "@/components/ui/select";
import { CodeBlock } from "@/components/ui/tool-call-card";

const ENGINEER = person("Dana Okafor", "oncall-db");
const MIGRATION = "0087_add_orders_status_index";
const SQL = `-- ${MIGRATION}
CREATE INDEX orders_status_idx
  ON orders (status);`;

const SCHEDULE_OPTIONS = [
  { value: "22:00 UTC today", label: "22:00 UTC today", detail: "in 7 h 50 min · window opens" },
  { value: "23:00 UTC today", label: "23:00 UTC today", detail: "in 8 h 50 min · inside window" },
  { value: "02:00 UTC tomorrow", label: "02:00 UTC tomorrow", detail: "in 11 h 50 min · inside window" },
];

type Phase = "review" | "approved" | "scheduled" | "executed" | "rejected";

const BASE_ENTRIES: TimelineEntry[] = [
  { id: "e6", state: "needs-review", actor: "Change policy", time: "14:03:20", summary: "Production migration needs an on-call approver. Outside the 22:00–06:00 UTC change window." },
  { id: "e5", state: "proposed", actor: "Deploy agent", time: "14:03:19", summary: `Requested approval to run ${MIGRATION} on orders-prod. Nothing has run on production.` },
  { id: "e4", state: "unavailable", actor: "Replication-lag check", time: "14:03:15", summary: "Metrics service didn't respond after 10 s, so lag wasn't measured." },
  { id: "e3", state: "approved", label: "Passed", actor: "Backup check", time: "14:03:12", summary: "Latest backup 12 h old against a 24 h limit." },
  { id: "e2", state: "executed", actor: "Deploy agent", time: "14:02:41", summary: `${MIGRATION} ran on orders-staging in 31 s.` },
  { id: "e1", state: "proposed", actor: "Deploy agent", time: "13:58:04", summary: `Picked up pending migration ${MIGRATION}.` },
];

export function MigrationReview() {
  const [phase, setPhase] = React.useState<Phase>("review");
  const [entries, setEntries] = React.useState<TimelineEntry[]>(BASE_ENTRIES);
  const [scheduledFor, setScheduledFor] = React.useState(SCHEDULE_OPTIONS[0].value);
  const [rejectReason, setRejectReason] = React.useState("");
  const [signedAt, setSignedAt] = React.useState("");
  const [ranAt, setRanAt] = React.useState("");
  const [approveOpen, setApproveOpen] = React.useState(false);
  const [scheduleOpen, setScheduleOpen] = React.useState(false);
  const [exceptionReason, setExceptionReason] = React.useState("");
  const [lagRetries, setLagRetries] = React.useState(0);
  const [drawFor, setDrawFor] = React.useState<string | undefined>();

  const clock = React.useRef<number | null>(null);
  const stamp = () => {
    if (clock.current === null) clock.current = Date.now();
    const s = 14 * 3600 + 10 * 60 + Math.floor((Date.now() - clock.current) / 1000);
    const p = (x: number) => String(x).padStart(2, "0");
    return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  };
  const counter = React.useRef(10);
  const log = (e: Record<string, unknown>) => {
    const id = `e${++counter.current}`;
    setEntries((prev) => [{ ...e, id } as unknown as TimelineEntry, ...prev]);
    return id;
  };

  const reviewRef = React.useRef<HTMLDivElement>(null);
  const goToReview = () => reviewRef.current?.querySelector<HTMLElement>("button:not([disabled])")?.focus();

  const approveNow = () => {
    const t = stamp();
    setSignedAt(t);
    setPhase("approved");
    setApproveOpen(false);
    setDrawFor(log({ kind: "countersigned", signedBy: ENGINEER, actor: ENGINEER.name, time: t, state: "approved", summary: `Approved to run now, outside the change window. Exception reason: ${exceptionReason.trim()}` }));
  };
  const schedule = () => {
    const t = stamp();
    setSignedAt(t);
    setPhase("scheduled");
    setScheduleOpen(false);
    setDrawFor(log({ kind: "countersigned", signedBy: ENGINEER, actor: ENGINEER.name, time: t, state: "edited", summary: `Run at: now → ${scheduledFor}. Nothing runs before then.` }));
  };
  const reject = (reason: string) => {
    const t = stamp();
    setSignedAt(t);
    setRejectReason(reason);
    setPhase("rejected");
    log({ state: "rejected", actor: ENGINEER.name, time: t, summary: reason ? `Reason: ${reason}. Nothing ran.` : "No reason given. Nothing ran." });
  };
  const cancel = () => {
    log({ state: "needs-review", actor: ENGINEER.name, time: stamp(), summary: "Cancelled before it ran. Back to review; nothing ran." });
    setPhase("review");
    setExceptionReason("");
  };
  const run = () => {
    const t = stamp();
    setRanAt(t);
    setPhase("executed");
    log({ state: "executed", actor: "Deploy agent", time: t, summary: `${MIGRATION} applied to orders-prod.` });
  };
  const retryLag = () => {
    setLagRetries((c) => c + 1);
    log({ state: "unavailable", actor: "Replication-lag check", time: stamp(), summary: "Retried. Metrics service still didn't respond; lag still not measured." });
  };

  const panelState: ReviewState =
    phase === "review" ? "needs-review" : phase === "approved" ? "approved" : phase === "scheduled" ? "approved-edited" : phase === "executed" ? "executed" : "rejected";

  const bannerCopy = {
    review: { state: "waiting", summary: "1 request needs an on-call decision. Nothing has run on orders-prod." },
    approved: { state: "ready", summary: `Approved by ${ENGINEER.name}. It runs in a few seconds; you can cancel until it runs.` },
    scheduled: { state: "ready", summary: `Scheduled for ${scheduledFor}. Nothing runs before then.` },
    executed: { state: "completed-errors", summary: "Ran on orders-prod. 1 pre-check had no result because the metrics service was unavailable." },
    rejected: { state: "cancelled", summary: `Rejected by ${ENGINEER.name}. Nothing ran on orders-prod.` },
  } as const;
  const b = bannerCopy[phase];

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-cs-6 px-cs-10 py-cs-8">
      <header className="flex flex-col gap-cs-1">
        <p className="text-overline uppercase text-text-tertiary">Deploy approvals · production</p>
        <h1 className="text-heading-2 text-text-primary">Review migration request</h1>
        <p className="font-mono text-data-s text-text-secondary">Deploy agent · request req_8841 · asked 14:03:19 UTC · now 14:10 UTC</p>
      </header>

      <RunStatusBanner
        state={b.state}
        summary={b.summary}
        action={phase === "review" ? { label: "Go to review", onClick: goToReview, variant: "secondary" } : undefined}
      />

      <div className="grid grid-cols-[minmax(0,1fr)_480px] items-start gap-cs-6">
        <div className="flex min-w-0 flex-col gap-cs-6">
          <Card region title="What will run" titleAs="h2" className="gap-cs-3">
            <dl className="grid grid-cols-4 gap-cs-4">
              <Fact label="Migration" value={MIGRATION} />
              <Fact label="Target database" value="orders-prod" note="production" />
              <Fact label="Table" value="orders" note="≈ 48,000,000 rows" />
              <Fact label="Expected table lock" value="≈ 40 s" tag={<QualifierTag qualifier="estimated" />} />
            </dl>
            <CodeBlock code={SQL} label={`SQL for ${MIGRATION}`} />
            <p className="flex items-start gap-cs-2 rounded-sm bg-surface-inset p-cs-3 text-body-s text-text-primary shadow-[inset_0_0_0_1px_var(--cs-border-strong)]">
              <TriangleAlert aria-hidden="true" className="mt-px size-4 shrink-0" strokeWidth={1.5} absoluteStrokeWidth />
              <span>
                This migration can&apos;t be rolled back automatically. Recovery means restoring the backup finished at <span className="font-mono">02:00 UTC</span>, which loses writes made after it.
              </span>
            </p>
          </Card>

          <div className="grid grid-cols-2 items-start gap-cs-6">
            <Card region title="Pre-checks" titleAs="h2">
              <ul className="flex flex-col">
                <CheckRow name="Staging run" result="passed" detail="Ran on orders-staging in 31 s, no errors." value="31 s" />
                <CheckRow name="Backup freshness" result="passed" detail="Latest production backup finished 02:00 UTC. Policy needs one under 24 h. Margin 12 h." value="12 h of 24 h" />
                <CheckRow
                  name="Replication lag"
                  result="unavailable"
                  detail={`Not checked: the metrics service didn't respond (timeout after 10 s), so lag wasn't measured. This isn't a pass or a fail.${lagRetries ? ` Retried ${lagRetries}×, still no response.` : ""}`}
                  value="Not checked"
                  action={phase === "review" ? <Button variant="ghost" size="sm" label="Retry replication-lag check" onClick={retryLag} /> : undefined}
                />
              </ul>
              <p className="text-caption text-text-tertiary">2 passed · 1 not checked · 0 failed</p>
            </Card>

            <Card region title="Policy" titleAs="h2">
              <dl className="flex flex-col">
                <PolicyRow term="Who must approve" value="On-call engineer" note={phase === "review" ? `Awaiting ${ENGINEER.name} (on call)` : `${ENGINEER.name} decided`} />
                <PolicyRow term="Change window" value="22:00–06:00 UTC" note="Production migrations only inside it" />
                <PolicyRow
                  term="Now"
                  value="14:10 UTC"
                  note={
                    <span className="inline-flex flex-wrap items-center gap-x-cs-1-5">
                      <Glyph state="needs-review" size={16} />
                      <span className="text-status-attention-fg">Outside the window</span>
                      <span className="text-text-tertiary">· opens in 7 h 50 min</span>
                    </span>
                  }
                />
                <PolicyRow term="Backup age" value="under 24 h" note="12 h · within policy" />
              </dl>
            </Card>
          </div>

          <DecisionTimeline
            title="What the deploy agent has done"
            count={`${entries.length} entries`}
            entries={entries}
            showRunControls={false}
            drawSignatureFor={drawFor}
            titleAs="h2"
          />
        </div>

        <div ref={reviewRef} className="sticky top-cs-6 flex flex-col gap-cs-4">
          <ReviewPanel
            titleAs="h2"
            state={panelState}
            actor="Deploy agent"
            time="14:03:19"
            title={`Run ${MIGRATION} on orders-prod?`}
            explanation="Needs review · production change policy. It's 14:10 UTC, outside the 22:00–06:00 UTC change window, and the replication-lag pre-check didn't run."
            details={[
              { key: "Database", value: "orders-prod" },
              { key: "Lock", value: "≈ 40 s (estimated)" },
              { key: "Rollback", value: "Not automatic" },
            ]}
            toolCall={{ name: "db.migrate", input: { migration: MIGRATION, database: "orders-prod", run_at: "now" } }}
            consequence={
              phase === "scheduled"
                ? `Scheduled for ${scheduledFor}. Nothing runs before then. You can cancel until it starts.`
                : "Approve runs it now, outside the window, and locks orders for about 40 s. It can't be rolled back automatically; recovery means restoring the 02:00 UTC backup. To stay inside policy, use Edit before running to schedule it."
            }
            signedBy={ENGINEER}
            signedAt={signedAt}
            countdown={phase === "approved" ? 8 : undefined}
            diff={
              phase === "scheduled" ? (
                <DiffView surface="flat" showBadge={false} editedBy={ENGINEER.name} editedAt={signedAt} fields={[{ field: "Run at", before: "Now (14:10 UTC)", after: scheduledFor }]} />
              ) : undefined
            }
            result={`Ran at ${ranAt} UTC. ${MIGRATION} applied to orders-prod. Recorded in the timeline.`}
            rejectedBy={ENGINEER.name}
            rejectedAt={signedAt}
            rejectReason={rejectReason}
            onApprove={() => setApproveOpen(true)}
            onEdit={() => setScheduleOpen(true)}
            onReject={reject}
            onCancel={cancel}
            onRun={run}
            drawSignature={phase === "approved" || phase === "scheduled" ? true : undefined}
          />
        </div>
      </div>

      <Dialog
        open={approveOpen}
        onOpenChange={setApproveOpen}
        title="Approve running it now, outside the change window?"
        body={
          <div className="flex flex-col gap-cs-3 text-body-m text-text-secondary">
            <p>Policy allows production migrations only from 22:00 to 06:00 UTC. It&apos;s 14:10 UTC. Approving now is an exception and is recorded with your name.</p>
            <ul className="list-disc pl-cs-5">
              <li>Locks <span className="font-mono">orders</span> (≈ 48M rows) for about <span className="font-mono">40 s</span>.</li>
              <li>Replication lag wasn&apos;t checked: the metrics service didn&apos;t respond.</li>
              <li>It can&apos;t be rolled back automatically. Recovery restores the <span className="font-mono">02:00 UTC</span> backup.</li>
            </ul>
            <Input label="Reason for the exception (required)" mono={false} value={exceptionReason} onChange={(e) => setExceptionReason(e.target.value)} />
          </div>
        }
        actions={
          <>
            <DialogClose asChild><Button data-autofocus variant="secondary" label="Go back" /></DialogClose>
            <Button
              variant="secondary"
              label="Approve and run now"
              aria-disabled={!exceptionReason.trim() || undefined}
              onClick={() => { if (exceptionReason.trim()) approveNow(); }}
            />
          </>
        }
      />

      <Dialog
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        title="Schedule it for the change window?"
        body={
          <div className="flex flex-col gap-cs-3 text-body-m text-text-secondary">
            <p>You approve the migration with one change: it runs at the time you pick instead of now. Nothing runs before then, and you can cancel until it starts.</p>
            <Select label="Run at" options={SCHEDULE_OPTIONS} value={scheduledFor} onValueChange={setScheduledFor} />
            <p className="text-caption text-text-tertiary">Replication lag is still not checked. Retry it before the window if the metrics service comes back.</p>
          </div>
        }
        actions={
          <>
            <DialogClose asChild><Button data-autofocus variant="secondary" label="Go back" /></DialogClose>
            <Button variant="secondary" label="Approve with this schedule" onClick={schedule} />
          </>
        }
      />
    </main>
  );
}

function Fact({ label, value, note, tag }: { label: string; value: string; note?: string; tag?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-cs-1">
      <dt className="text-body-s text-text-tertiary">{label}</dt>
      <dd className="flex flex-col gap-cs-1 font-mono text-data-m text-text-primary [overflow-wrap:anywhere]">
        {value}
        {note ? <span className="text-data-xs text-text-secondary">{note}</span> : null}
        {tag ? <span>{tag}</span> : null}
      </dd>
    </div>
  );
}

function CheckRow({ name, result, detail, value, action }: { name: string; result: "passed" | "unavailable"; detail: string; value: string; action?: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-cs-1-5 py-cs-3 shadow-[inset_0_-1px_0_var(--cs-border-subtle)] last:shadow-none">
      <div className="flex items-center justify-between gap-cs-2">
        <span className="text-label-m text-text-primary">{name}</span>
        {result === "passed" ? (
          <span className="inline-flex items-center gap-cs-1-5 text-label-s text-status-positive-fg"><Glyph state="approved" size={16} />Passed</span>
        ) : (
          <DecisionBadge state="unavailable" size="sm" />
        )}
      </div>
      <p className="text-body-s text-text-secondary">{detail}</p>
      <div className="flex items-center justify-between gap-cs-2">
        <span className="font-mono text-data-xs text-text-tertiary">{value}</span>
        {action}
      </div>
    </li>
  );
}

function PolicyRow({ term, value, note }: { term: string; value: string; note: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-cs-0-5 py-cs-2 shadow-[inset_0_-1px_0_var(--cs-border-subtle)] last:shadow-none">
      <dt className="text-body-s text-text-tertiary">{term}</dt>
      <dd className="flex flex-col gap-cs-0-5">
        <span className="font-mono text-data-s text-text-primary">{value}</span>
        <span className="text-body-s text-text-secondary">{note}</span>
      </dd>
    </div>
  );
}

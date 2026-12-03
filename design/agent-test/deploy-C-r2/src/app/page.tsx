"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge, QualifierTag } from "@/components/ui/badge";
import { CodeBlock } from "@/components/ui/tool-call-card";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DiffView } from "@/components/ui/diff-view";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
import { Select } from "@/components/ui/select";
import { person } from "@/lib/decision";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

const ENGINEER =person("Priya Nair");

const SQL = `-- 0087_add_orders_status_index
CREATE INDEX idx_orders_status
  ON orders (status);`;

const SCHEDULE_OPTIONS = [
  { value: "2026-12-03T22:00", label: "Tonight · 22:00 UTC", detail: "in 7 h 50 min" },
  { value: "2026-12-04T02:00", label: "Tomorrow · 02:00 UTC", detail: "in 11 h 50 min" },
];

const INITIAL_TRAIL: TimelineEntry[] = [
  { id: "t1", state: "proposed", summary: "Read change request CHG-5521 · add index on orders.status", actor: "Deploy agent", time: "14:06:48" },
  { id: "t2", state: "executed", summary: "staging.migrate 0087 · succeeded in 31 s", actor: "Deploy agent", time: "14:07:12" },
  { id: "t3", state: "executed", summary: "backups.latest orders-prod · finished 02:00 UTC, 12 h old", actor: "Deploy agent", time: "14:08:30" },
  { id: "t4", state: "unavailable", summary: "replication.lag orders-prod · metrics service didn't respond", actor: "Deploy agent", time: "14:09:41" },
  { id: "t5", state: "proposed", summary: "prod.migrate 0087_add_orders_status_index on orders-prod · not run", actor: "Deploy agent", time: "14:10:05" },
  { id: "t6", state: "needs-review", summary: "Production migration needs on-call approval · outside change window", actor: "Change policy", time: "14:10:05" },
];

type Check = { id: string; name: string; result: "passed" | "unavailable"; rule: string; actual: string; detail: string; time: string };
const CHECKS: Check[] = [
  { id: "staging", name: "Staging run", result: "passed", rule: "Migration succeeds on staging", actual: "Succeeded in 31 s", detail: "Staging lock time was not measured separately.", time: "14:07:12" },
  { id: "backup", name: "Production backup age", result: "passed", rule: "Backup younger than 24 h", actual: "12 h old · finished 02:00 UTC", detail: "Margin 12 h. This backup is the restore point.", time: "14:08:30" },
  { id: "lag", name: "Replication lag", result: "unavailable", rule: "Replica lag within limit", actual: "Not checked", detail: "The metrics service didn't respond, so nothing was measured. This is neither a pass nor a failure.", time: "14:09:41" },
];

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[160px_minmax(0,1fr)] items-baseline gap-cs-3 border-b border-border-subtle py-cs-1-5 last:border-b-0">
      <dt className="text-body-s text-text-tertiary">{k}</dt>
      <dd className="min-w-0 text-body-m text-text-primary">{children}</dd>
    </div>
  );
}

export default function Page() {
  const [state, setState] = React.useState<ReviewState>("needs-review");
  const [trail, setTrail] = React.useState<TimelineEntry[]>(INITIAL_TRAIL);
  const [editOpen, setEditOpen] = React.useState(false);
  const [slot, setSlot] = React.useState(SCHEDULE_OPTIONS[0].value);
  const [scheduled, setScheduled] = React.useState<string | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [retried, setRetried] = React.useState(0);
  const [editedAt, setEditedAt] = React.useState("");

  const labelOf = (v: string) => SCHEDULE_OPTIONS.find((o) => o.value === v)?.label ?? "";
  const slotLabel = scheduled ? labelOf(scheduled) : "";
  const stamp = () => new Date().toISOString().slice(11, 19);
  const add = (e: DistributiveOmit<TimelineEntry, "id">) => setTrail((t) => [...t, { ...e, id: `n${t.length}` } as TimelineEntry]);

  const confirmSchedule = () => {
    const time = stamp();
    setScheduled(slot);
    setEditedAt(time);
    setState("approved-edited");
    setEditOpen(false);
    add({ kind: "countersigned", state: "edited", signedBy: ENGINEER, time, label: `Edited and approved by ${ENGINEER.name} · run time now → ${labelOf(slot)}` });
  };

  const retryLag = () => {
    setRetried((n) => n + 1);
    add({ state: "unavailable", summary: "replication.lag orders-prod · metrics service didn't respond again", actor: ENGINEER.name, time: stamp() });
  };

  const scheduledView = state === "approved-edited";
  const rejected = state === "rejected";

  const banner = rejected
    ? { s: "cancelled" as const, t: "Request rejected. Nothing ran on orders-prod, and the agent was told why." }
    : scheduledView
      ? { s: "waiting" as const, t: `Scheduled for ${slotLabel}. Nothing runs before then, and you can cancel until it does.` }
      : { s: "waiting" as const, t: "1 request needs you. The agent is paused and nothing has run on orders-prod." };

  return (
    <main className="mx-auto flex max-w-content-max flex-col gap-cs-6 px-cs-8 py-cs-8">
      <header className="flex flex-col gap-cs-2">
        <p className="text-overline uppercase text-text-tertiary">Deploy agent · change request CHG-5521</p>
        <h1 className="text-heading-1 text-text-primary">Review migration 0087 on orders-prod</h1>
        <p className="max-w-content-prose text-body-m text-text-secondary">
          The deploy agent wants to add an index to a production table. Nothing has run. Approve, change or reject the request below.
        </p>
      </header>

      <RunStatusBanner state={banner.s} summary={banner.t} />

      <div className="flex flex-col gap-cs-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-cs-4">
          <Card region title="What will run" titleAs="h2">
            <dl className="flex flex-col">
              <Row k="Migration"><span className="font-mono text-data-m">0087_add_orders_status_index</span></Row>
              <Row k="Target database"><span className="font-mono text-data-m">orders-prod</span> <Badge size="sm" label="Production" /></Row>
              <Row k="Table"><span className="font-mono text-data-m">orders · ≈48,000,000 rows</span> <QualifierTag qualifier="estimated" /></Row>
              <Row k="Expected table lock">
                <span className="font-mono text-data-m">≈40 s</span> <QualifierTag qualifier="estimated" />
                <span className="block text-body-s text-text-secondary">Writes to orders wait while the lock is held.</span>
              </Row>
              <Row k="Run time">
                {scheduledView ? <span className="font-mono text-data-m">{slotLabel}</span> : <span className="font-mono text-data-m">Immediately on approval, as proposed</span>}
              </Row>
            </dl>
            <CodeBlock label="SQL for 0087_add_orders_status_index" code={SQL} />
            <div className="rounded-sm bg-surface-inset p-cs-3 inset-ring inset-ring-border-subtle">
              <p className="text-label-m text-text-primary">This migration can&apos;t be rolled back automatically.</p>
              <p className="text-body-s text-text-secondary">
                Restoring means using the production backup from <span className="font-mono text-data-s">02:00 UTC</span>, now <span className="font-mono text-data-s">12 h</span> old. Rows written to orders after that time would need separate recovery.
              </p>
            </div>
          </Card>

          <Card region title="Pre-checks" titleAs="h2">
            <p className="text-body-s text-text-secondary">
              <span className="font-mono text-data-s">2</span> passed · <span className="font-mono text-data-s">1</span> didn&apos;t run · <span className="font-mono text-data-s">0</span> failed
            </p>
            <ul className="flex flex-col">
              {CHECKS.map((c) => (
                <li key={c.id} className="flex flex-col gap-cs-1 border-b border-border-subtle py-cs-2 last:border-b-0">
                  <div className="flex flex-wrap items-center gap-cs-2">
                    <h3 className="text-label-m text-text-primary">{c.name}</h3>
                    {c.result === "passed" ? (
                      <Badge label={<span className="inline-flex items-center gap-cs-1"><Check aria-hidden="true" className="size-3" strokeWidth={1.5} absoluteStrokeWidth />Passed</span>} />
                    ) : (
                      <DecisionBadge state="unavailable" />
                    )}
                    <span className="ml-auto font-mono text-data-xs text-text-tertiary">{c.time} UTC</span>
                  </div>
                  <p className="text-body-s text-text-secondary">
                    {c.rule} · <span className="font-mono text-data-s text-text-primary">{c.actual}</span>
                  </p>
                  <p className="text-body-s text-text-tertiary">{c.detail}</p>
                  {c.id === "lag" ? (
                    <div className="flex flex-wrap items-center gap-cs-2 pt-cs-1">
                      <Button size="sm" variant="secondary" label="Retry replication-lag check" onClick={retryLag} />
                      {retried > 0 ? (
                        <span role="status" className="text-body-s text-text-secondary">
                          Retried <span className="font-mono text-data-s">{retried}×</span>. The metrics service still didn&apos;t respond. This isn&apos;t a rejection.
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </Card>

          <Card region title="Policy constraints" titleAs="h2">
            <dl className="flex flex-col">
              <Row k="Who must approve">An on-call engineer, for every production migration. You are reviewing as {ENGINEER.name}.</Row>
              <Row k="Change window"><span className="font-mono text-data-m">22:00 to 06:00 UTC</span> · production migrations only</Row>
              <Row k="Time now"><span className="font-mono text-data-m">14:10 UTC</span> <Badge size="sm" label="Outside the window" /></Row>
              <Row k="Next window opens"><span className="font-mono text-data-m">22:00 UTC</span> · in <span className="font-mono text-data-m">7 h 50 min</span></Row>
              <Row k="Backup age rule"><span className="font-mono text-data-m">&lt; 24 h</span> · actual <span className="font-mono text-data-m">12 h</span> · margin <span className="font-mono text-data-m">+12 h</span></Row>
            </dl>
            <p className="text-body-s text-text-secondary">
              Running now would break the change window, so Approve is unavailable. Use Edit before running to schedule it for the window.
            </p>
          </Card>
        </div>

        <div className="flex w-full min-w-0 flex-col gap-cs-4 lg:w-panel-review lg:shrink-0">
          <ReviewPanel
            titleAs="h2"
            state={state}
            actor="Deploy agent"
            time="14:10:05"
            title="Run 0087_add_orders_status_index on orders-prod"
            explanation="Needs review · change policy. 14:10 UTC is outside the 22:00 to 06:00 UTC change window."
            details={[
              { key: "Database", value: "orders-prod" },
              { key: "Lock", value: "≈40 s on 48M rows" },
              { key: "Staging", value: "passed in 31 s" },
              { key: "Replication lag", value: "not checked" },
            ]}
            toolCall={{ name: "prod.migrate", input: { database: "orders-prod", migration: "0087_add_orders_status_index", run_at: scheduled ? `${scheduled}Z` : "now" } }}
            consequence={
              scheduledView
                ? `Scheduled for ${slotLabel}. Nothing runs before then. Replication lag is checked again first; if it still can't be checked, the migration waits for you. This migration can't be rolled back automatically.`
                : "Nothing has run. This migration can't be rolled back automatically; the 02:00 UTC backup is the restore point."
            }
            approveUnavailable="policy allows production migrations only 22:00 to 06:00 UTC, and replication lag is unchecked. Use Edit before running to schedule it."
            signedBy={scheduledView ? ENGINEER : undefined}
            signedAt={scheduledView ? editedAt : undefined}
            edited={scheduledView}
            diff={
              scheduledView ? (
                <DiffView
                  editedBy={ENGINEER.name}
                  editedAt={editedAt}
                  fields={[{ field: "Run time", before: "Immediately on approval", after: slotLabel }]}
                  note="The original proposal is kept in the agent log. The agent runs the edited version."
                />
              ) : undefined
            }
            rejectedBy={ENGINEER.name}
            rejectedAt={stamp()}
            rejectReason={rejectReason || undefined}
            onEdit={() => setEditOpen(true)}
            onCancel={() => {
              setState("needs-review");
              setScheduled(null);
              add({ state: "held", summary: "Schedule cancelled by Priya Nair · back to Needs review", actor: ENGINEER.name, time: stamp() });
            }}
            onReject={(reason) => {
              setRejectReason(reason);
              setState("rejected");
              add({ state: "rejected", summary: `Request rejected by Priya Nair${reason ? ` · ${reason}` : ""}. Nothing ran.`, actor: ENGINEER.name, time: stamp() });
            }}
          />

          <DecisionTimeline
            titleAs="h2"
            title="Agent log"
            entries={trail}
            count={`${trail.length} entries`}
            drawSignatureFor={trail.find((e) => e.kind === "countersigned")?.id}
          />
        </div>
      </div>

      <Dialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Schedule migration 0087 for the change window?"
        body={
          <div className="flex flex-col gap-cs-3">
            <p>
              This changes the run time from now to the time you choose, then approves the edited request under your name. Nothing runs before that time.
            </p>
            <Select label="Run at" options={SCHEDULE_OPTIONS} value={slot} onValueChange={setSlot} hint="Both times are inside the 22:00 to 06:00 UTC change window." />
            <p className="text-body-s text-text-secondary">
              Replication lag is unchecked. It will be checked again at the start; if it still can&apos;t run, the migration waits for you. The migration can&apos;t be rolled back automatically.
            </p>
          </div>
        }
        actions={
          <>
            <DialogClose asChild><Button variant="ghost" label="Keep reviewing" /></DialogClose>
            <Button variant="primary" label="Schedule and approve" onClick={confirmSchedule} />
          </>
        }
      />
    </main>
  );
}

"use client";

import * as React from "react";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DiffView } from "@/components/ui/diff-view";
import { CodeBlock } from "@/components/ui/tool-call-card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Glyph } from "@/components/ui/glyph";
import { person } from "@/lib/decision";

const ENGINEER = person("Priya Nair");
const MIGRATION = "0087_add_orders_status_index";
const SQL = `-- ${MIGRATION}
-- Holds a lock on public.orders while the index builds.
CREATE INDEX idx_orders_status
  ON public.orders (status);`;

const SLOTS = [
  { value: "22:00", label: "Today 22:00 UTC", detail: "Window opens · in 7 h 50 min" },
  { value: "23:30", label: "Today 23:30 UTC", detail: "Inside the window · in 9 h 20 min" },
  { value: "04:00", label: "Tomorrow 04:00 UTC", detail: "Inside the window · closes 06:00" },
];

const INITIAL_LOG: TimelineEntry[] = [
  { id: "l1", state: "proposed", summary: `Prepared ${MIGRATION} for orders-prod`, actor: "Deploy agent", time: "13:48:02" },
  { id: "l2", state: "executed", summary: `Ran ${MIGRATION} on staging · succeeded in 31 s`, actor: "Deploy agent", time: "13:49:10" },
  { id: "l3", state: "executed", summary: "Checked the latest production backup · finished 02:00 UTC, 12 h old, under the 24 h limit", actor: "Deploy agent", time: "13:49:41" },
  { id: "l4", state: "unavailable", summary: "Replication-lag check · the metrics service didn't respond. Nothing was decided.", actor: "Deploy agent", time: "13:50:12" },
  { id: "l5", state: "needs-review", summary: "Asked for on-call approval · production migration outside the change window", actor: "Deploy agent", time: "14:10:05" },
];

function Section({ id, title, children, aside }: { id: string; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-5 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
      <div className="flex items-center justify-between gap-cs-3">
        <h2 id={id} className="text-heading-3 text-text-primary">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[160px_minmax(0,1fr)] items-baseline gap-cs-3 py-cs-2 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
      <dt className="text-body-s text-text-tertiary">{k}</dt>
      <dd className="text-data-s font-mono text-text-primary">{children}</dd>
    </div>
  );
}

type Check = { name: string; state: "approved" | "unavailable"; word: string; detail: string; note?: string };

const CHECKS: Check[] = [
  { name: "Staging run", state: "approved", word: "Passed", detail: `${MIGRATION} ran on staging in 31 s.` },
  { name: "Production backup age", state: "approved", word: "Passed", detail: "Latest backup finished 02:00 UTC, 12 h ago. Policy needs one under 24 h; margin 12 h." },
  {
    name: "Replication lag",
    state: "unavailable",
    word: "Unavailable · no decision",
    detail: "Didn't run: the metrics service didn't respond. This isn't a failure of the migration, and nothing was decided.",
    note: "If you approve, you're approving without knowing the replicas' lag.",
  },
];

export function DeployReview() {
  const [state, setState] = React.useState<ReviewState>("needs-review");
  const [log, setLog] = React.useState<TimelineEntry[]>(INITIAL_LOG);
  const [signId, setSignId] = React.useState<string | undefined>();
  const [scheduledFor, setScheduledFor] = React.useState<string | null>(null);
  const [rejectInfo, setRejectInfo] = React.useState<{ at: string; reason: string } | null>(null);
  const [editing, setEditing] = React.useState(false);
  const [slot, setSlot] = React.useState("22:00");
  const [blocked, setBlocked] = React.useState(false);
  const [lagTries, setLagTries] = React.useState(0);
  const clock = React.useRef(14 * 3600 + 10 * 60 + 40);
  const slotRef = React.useRef<HTMLDivElement>(null);
  const nextTime = () => {
    clock.current += 9;
    const c = clock.current;
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(Math.floor(c / 3600))}:${p(Math.floor((c % 3600) / 60))}:${p(c % 60)}`;
  };
  const push = (...e: TimelineEntry[]) => setLog((l) => [...l, ...e]);
  const decided = state !== "needs-review";
  const signedAt = log.find((e) => e.id === signId)?.time ?? "";

  React.useEffect(() => {
    if (editing) slotRef.current?.querySelector<HTMLElement>("button")?.focus();
  }, [editing]);

  const schedule = (value: string) => {
    const t = nextTime();
    const label = `${value} UTC`;
    const id = `sign-${t}`;
    setScheduledFor(label);
    setEditing(false);
    setBlocked(false);
    setState("approved");
    setSignId(id);
    push({ id, kind: "countersigned", state: "edited", signedBy: ENGINEER, time: t, summary: `Run time changed from now to ${label}. Nothing runs before then.` });
  };

  const reject = (reason: string) => {
    const t = nextTime();
    setRejectInfo({ at: t, reason });
    setEditing(false);
    setState("rejected");
    push({ id: `rej-${t}`, state: "rejected", summary: reason ? `Rejected by on-call · ${reason}` : "Rejected by on-call · no reason given", actor: ENGINEER.name, time: t });
  };

  const cancelSchedule = () => {
    const t = nextTime();
    setScheduledFor(null);
    setSignId(undefined);
    setState("needs-review");
    push({ id: `cancel-${t}`, state: "needs-review", summary: "Schedule cancelled by on-call · back in review, nothing ran", actor: ENGINEER.name, time: t });
  };

  const retryLag = () => {
    const t = nextTime();
    setLagTries((n) => n + 1);
    push({ id: `lag-${t}`, state: "unavailable", summary: "Replication-lag check retried · the metrics service still didn't respond", actor: ENGINEER.name, time: t });
  };

  const banner =
    state === "rejected"
      ? ({ state: "cancelled", summary: "Rejected by on-call. Nothing ran on orders-prod." } as const)
      : state === "approved"
        ? ({ state: "ready", summary: `Scheduled for ${scheduledFor}. Not started; nothing has run on orders-prod.` } as const)
        : ({ state: "waiting", summary: "The deploy agent is waiting for your decision. Nothing has run on orders-prod." } as const);

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-cs-6 px-cs-8 py-cs-6">
      <header className="flex flex-col gap-cs-3">
        <div className="flex flex-wrap items-center gap-cs-3">
          <h1 className="text-heading-1 text-text-primary">Production migration needs your approval</h1>
          <Badge label="Production" />
        </div>
        <p className="text-body-m text-text-secondary">
          The deploy agent wants to run <span className="font-mono text-text-primary">{MIGRATION}</span> on{" "}
          <span className="font-mono text-text-primary">orders-prod</span>. Nothing runs until you decide. It&apos;s{" "}
          <span className="font-mono text-text-primary">14:10 UTC</span> now.
        </p>
        <RunStatusBanner {...banner} />
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)_480px] items-start gap-cs-6">
        <div className="flex min-w-0 flex-col gap-cs-6">
          <Section id="what" title="What will run">
            <dl className="flex flex-col">
              <Row k="Migration">{MIGRATION}</Row>
              <Row k="Target database">orders-prod · production</Row>
              <Row k="Table">public.orders · about 48,000,000 rows</Row>
              <Row k="Expected lock">
                ~40 s table lock on orders <Badge size="sm" label="Estimated" className="ml-cs-2 font-sans" />
              </Row>
              <Row k="Rollback">None automatic. Restore from the 02:00 UTC backup.</Row>
            </dl>
            <p className="text-caption text-text-tertiary">Writes to orders wait while the lock is held.</p>
            <CodeBlock code={SQL} label={`${MIGRATION} SQL`} />
          </Section>

          <Section id="checks" title="Pre-checks" aside={<span className="text-data-xs font-mono text-text-secondary">2 passed · 1 didn&apos;t run</span>}>
            <ul className="flex flex-col">
              {CHECKS.map((c) => (
                <li key={c.name} className="grid grid-cols-[220px_minmax(0,1fr)] gap-cs-4 py-cs-3 shadow-[inset_0_-1px_0_var(--cs-border-subtle)] last:shadow-none">
                  <div className="flex flex-col gap-cs-1">
                    <span className="text-label-m text-text-primary">{c.name}</span>
                    <span className={`inline-flex items-center gap-cs-1-5 text-label-s ${c.state === "unavailable" ? "text-status-unavailable-fg" : "text-status-positive-fg"}`}>
                      <Glyph state={c.state} size={16} />
                      {c.word}
                    </span>
                  </div>
                  <div className="flex flex-col items-start gap-cs-2">
                    <p className="text-body-s text-text-secondary">{c.detail}</p>
                    {c.note ? <p className="text-body-s text-text-primary">{c.note}</p> : null}
                    {c.state === "unavailable" ? (
                      <div className="flex flex-col items-start gap-cs-1">
                        <Button variant="secondary" size="sm" label="Retry check" onClick={retryLag} disabled={decided} />
                        {lagTries > 0 ? (
                          <p role="status" className="text-caption text-text-tertiary">
                            Retried {lagTries === 1 ? "once" : `${lagTries} times`}; the metrics service still didn&apos;t respond.
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="policy" title="Policy">
            <dl className="flex flex-col">
              <Row k="Who must approve">An on-call engineer, for every production migration</Row>
              <Row k="Change window">22:00 to 06:00 UTC</Row>
              <Row k="Now">14:10 UTC · window opens in 7 h 50 min</Row>
              <Row k="Backup rule">Younger than 24 h · yours is 12 h</Row>
            </dl>
            <p className="flex items-start gap-cs-2 text-body-m text-text-primary">
              <span className="mt-cs-0-5 shrink-0">
                <Glyph state="rejected" size={16} />
              </span>
              <span>
                <span className="text-label-m text-status-negative-fg">Running now isn&apos;t allowed.</span> Production migrations are only allowed in the change window, and
                it&apos;s 14:10 UTC. You can schedule it for the window or reject it.
              </span>
            </p>
          </Section>
        </div>

        <div className="flex min-w-0 flex-col gap-cs-6">
          <ReviewPanel
            titleAs="h2"
            state={state}
            actor="Deploy agent"
            time="14:10:05"
            expiry="expires in 52 min"
            title={`Run ${MIGRATION} on orders-prod`}
            explanation="Needs review · change policy. Production migrations need an on-call engineer, and now is outside the 22:00–06:00 UTC window."
            details={[
              { key: "Database", value: "orders-prod" },
              { key: "Lock", value: "~40 s on orders" },
              { key: "Run time", value: scheduledFor ? `${scheduledFor} (was: now)` : "Now · outside window" },
              { key: "Backup", value: "02:00 UTC · 12 h old" },
            ]}
            consequence={
              state === "approved"
                ? `Scheduled for ${scheduledFor}. Nothing runs before then. This migration can't be rolled back automatically; restoring means using the 02:00 UTC backup.`
                : "Nothing has run. This migration can't be rolled back automatically; restoring means using the 02:00 UTC backup. Replication lag wasn't checked, and policy doesn't allow running it now."
            }
            signedBy={ENGINEER}
            signedAt={signedAt}
            edited
            diff={
              <DiffView
                editedBy={ENGINEER.name}
                editedAt={signedAt}
                beforeLabel="Proposed"
                afterLabel="Approved"
                fields={[{ field: "Run time", before: "Now · 14:10 UTC", after: scheduledFor ?? "", change: "changed" }]}
              />
            }
            rejectedBy={ENGINEER.name}
            rejectedAt={rejectInfo?.at}
            rejectReason={rejectInfo?.reason}
            onApprove={() => setBlocked(true)}
            onEdit={() => setEditing(true)}
            onReject={reject}
            onCancel={cancelSchedule}
          />

          {editing && state === "needs-review" ? (
            <section aria-labelledby="edit-h" className="flex flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-5 shadow-[inset_0_0_0_1px_var(--cs-border-default)]">
              <h2 id="edit-h" className="text-heading-3 text-text-primary">Change the run time</h2>
              <p className="text-body-s text-text-secondary">Pick a time inside the change window. Your approval covers that time only; the original request stays in the log.</p>
              <div ref={slotRef}>
                <Select label="Run at" options={SLOTS} value={slot} onValueChange={setSlot} />
              </div>
              <p className="text-caption text-text-tertiary">Once it starts, this migration can&apos;t be rolled back automatically.</p>
              <div className="flex flex-wrap gap-cs-2">
                <Button variant="secondary" label={`Schedule for ${slot} UTC`} onClick={() => schedule(slot)} />
                <Button variant="ghost" label="Cancel" onClick={() => setEditing(false)} />
              </div>
            </section>
          ) : null}

          <DecisionTimeline titleAs="h2" title="Agent log" entries={log} count={`${log.length} of ${log.length}`} drawSignatureFor={signId} />
        </div>
      </div>

      <Dialog
        open={blocked}
        onOpenChange={setBlocked}
        title="Approving can't run it now"
        body={
          <>
            It&apos;s 14:10 UTC, outside the 22:00–06:00 UTC change window, and policy doesn&apos;t allow production migrations outside it. You can approve it for the window instead.
            <span className="mt-cs-2 block">Once it starts, the migration can&apos;t be rolled back automatically.</span>
          </>
        }
        actions={
          <>
            <DialogClose asChild>
              <Button variant="secondary" label="Back to review" />
            </DialogClose>
            <Button variant="secondary" label="Schedule for 22:00 UTC" onClick={() => schedule("22:00")} />
          </>
        }
      />
    </main>
  );
}

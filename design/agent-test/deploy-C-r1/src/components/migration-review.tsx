"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { DiffView } from "@/components/ui/diff-view";
import { CodeBlock } from "@/components/ui/tool-call-card";
import { Glyph } from "@/components/ui/glyph";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { person } from "@/lib/decision";

const ENGINEER = person("Priya Nair");
const SQL = `-- 0087_add_orders_status_index
CREATE INDEX idx_orders_status
  ON orders (status);`;

const INITIAL_LOG: TimelineEntry[] = [
  { id: "l1", state: "proposed", summary: "Run 0087_add_orders_status_index on orders-prod", actor: "Deploy agent", time: "14:06:42" },
  { id: "l2", state: "executed", summary: "migrate staging · 0087 succeeded in 31 s", actor: "Deploy agent", time: "14:07:19" },
  { id: "l3", state: "executed", summary: "backups.latest · orders-prod finished 02:00 UTC, 12 h old", actor: "Deploy agent", time: "14:08:03" },
  { id: "l4", state: "unavailable", summary: "replication.lag · metrics service didn't respond", actor: "Deploy agent", time: "14:09:31" },
  { id: "l5", state: "needs-review", summary: "change policy · 14:10 UTC is outside the 22:00–06:00 UTC window", actor: "Change policy", time: "14:10:05" },
];

function isInWindow(hhmm: string) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  return h >= 22 || h < 6;
}
const whenLabel = (hhmm: string) => `${Number(hhmm.trim().slice(0, 2)) < 6 ? "2026-12-04" : "2026-12-03"} ${hhmm.trim()} UTC`;

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-5 inset-ring inset-ring-border-subtle" aria-label={title}>
      <div className="flex items-center justify-between gap-cs-3">
        <h2 className="text-heading-4 text-text-primary">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Facts({ rows }: { rows: { k: string; v: React.ReactNode }[] }) {
  return (
    <dl className="flex flex-col">
      {rows.map((r) => (
        <div key={r.k} className="grid grid-cols-[160px_minmax(0,1fr)] items-baseline gap-cs-3 border-b border-border-subtle py-cs-1-5 last:border-b-0">
          <dt className="text-body-s text-text-tertiary">{r.k}</dt>
          <dd className="min-w-0 font-mono text-data-s text-text-primary">{r.v}</dd>
        </div>
      ))}
    </dl>
  );
}

function PreCheck({ name, detail, children }: { name: string; detail: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[170px_minmax(0,1fr)_auto] items-start gap-x-cs-3 border-b border-border-subtle py-cs-2 last:border-b-0">
      <span className="text-label-m text-text-primary">{name}</span>
      <span className="font-mono text-data-xs text-text-secondary">{detail}</span>
      <span className="justify-self-end">{children}</span>
    </li>
  );
}

const Passed = () => (
  <span className="inline-flex items-center gap-cs-1-5 text-label-s text-text-secondary">
    <Check aria-hidden size={14} /> Passed
  </span>
);

export function MigrationReview() {
  const [state, setState] = React.useState<ReviewState>("needs-review");
  const [editing, setEditing] = React.useState(false);
  const [log, setLog] = React.useState<TimelineEntry[]>(INITIAL_LOG);
  const [scheduledFor, setScheduledFor] = React.useState<string | null>(null);
  const [rejectInfo, setRejectInfo] = React.useState<{ at: string; reason: string } | null>(null);
  const [retrying, setRetrying] = React.useState(false);
  const [lastLagAttempt, setLastLagAttempt] = React.useState("14:09:31");
  const [time, setTime] = React.useState("14:11:00");
  const [startTime, setStartTime] = React.useState("22:00");
  const panelRef = React.useRef<HTMLDivElement>(null);
  const clock = React.useRef(0);

  const stamp = () => {
    clock.current += 23;
    const s = 11 * 60 + clock.current;
    const t = `14:${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    setTime(t);
    return t;
  };
  const add = (e: Record<string, unknown>) => setLog((l) => [...l, { ...e, id: `n${l.length}` } as TimelineEntry]);

  const focusIn = (label: string) =>
    window.setTimeout(() => {
      const b = Array.from(panelRef.current?.querySelectorAll("button") ?? []).find((x) => x.textContent?.includes(label));
      b?.focus();
    }, 0);

  const decided = state !== "needs-review";
  const inWindow = isInWindow(startTime);
  const startError = inWindow === null ? "Enter a time as HH:MM, 24-hour, UTC." : inWindow ? undefined : "Outside the window. Policy allows 22:00–06:00 UTC.";

  function retryLag() {
    setRetrying(true);
    window.setTimeout(() => {
      const t = stamp();
      setLastLagAttempt(t);
      add({ state: "unavailable", summary: "replication.lag retry · metrics service didn't respond", actor: "Deploy agent", time: t });
      setRetrying(false);
    }, 1200);
  }

  const banner =
    state === "rejected"
      ? { s: "cancelled" as const, t: "Request rejected. Nothing ran on orders-prod." }
      : state === "approved"
        ? { s: "waiting" as const, t: `Scheduled for ${scheduledFor}. Nothing has run on orders-prod yet; you can cancel until it starts.` }
        : { s: "waiting" as const, t: "Needs your review. Nothing has run on orders-prod." };

  return (
    <main className="mx-auto flex max-w-content-max flex-col gap-cs-6 px-cs-8 py-cs-8">
      <header className="flex flex-col gap-cs-2">
        <p className="text-overline uppercase text-text-tertiary">Deploy agent · request awaiting on-call review</p>
        <h1 className="text-heading-2 text-text-primary">
          Run <span className="font-mono">0087_add_orders_status_index</span> on <span className="font-mono">orders-prod</span>
        </h1>
        <p className="max-w-content-prose text-body-m text-text-secondary">
          Production migration, requested 14:06 UTC. It adds an index to a 48-million-row table and locks it for about 40 s. It can&apos;t be rolled back automatically.
        </p>
      </header>

      <RunStatusBanner state={banner.s} summary={banner.t} />

      <div className="flex flex-col gap-cs-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-cs-6">
          <Section title="What will run">
            <CodeBlock code={SQL} label="Migration SQL" />
            <Facts
              rows={[
                { k: "Migration", v: "0087_add_orders_status_index" },
                { k: "Target database", v: "orders-prod · production" },
                { k: "Table", v: "orders · ~48,000,000 rows" },
                { k: "Expected lock", v: "~40 s table lock (estimated)" },
                { k: "Rollback", v: "Not automatic. Restore from the 02:00 UTC backup." },
              ]}
            />
          </Section>

          <Section title="Pre-checks" aside={<span className="font-mono text-data-xs text-text-tertiary">2 passed · 1 didn&apos;t run</span>}>
            <ul>
              <PreCheck name="Staging run" detail="0087 succeeded on staging in 31 s">
                <Passed />
              </PreCheck>
              <PreCheck name="Production backup" detail="finished 02:00 UTC · 12 h old, policy requires under 24 h">
                <Passed />
              </PreCheck>
              <PreCheck
                name="Replication lag"
                detail={
                  <>
                    Didn&apos;t run: the metrics service didn&apos;t respond (last attempt {lastLagAttempt} UTC). The lag is unknown, not zero. This isn&apos;t a failed check.
                  </>
                }
              >
                <span className="flex flex-col items-end gap-cs-2">
                  <DecisionBadge state="unavailable" size="sm" />
                  <Button variant="secondary" size="sm" label="Retry check" loading={retrying} disabled={decided} onClick={retryLag} />
                </span>
              </PreCheck>
            </ul>
          </Section>

          <Section title="Policy">
            <Facts
              rows={[
                { k: "Approval required", v: "On-call engineer, for every production migration" },
                { k: "Change window", v: "22:00–06:00 UTC" },
                {
                  k: "Now",
                  v: (
                    <span className="inline-flex flex-wrap items-center gap-cs-2">
                      14:10 UTC
                      <span className="inline-flex items-center gap-cs-1-5 text-status-attention-fg">
                        <Glyph state="needs-review" size={16} /> Outside the window · opens in 7 h 50 min
                      </span>
                    </span>
                  ),
                },
                { k: "Backup age", v: "12 h, under the 24 h limit" },
              ]}
            />
          </Section>
        </div>

        <div className="flex w-full flex-col gap-cs-6 lg:w-panel-review lg:shrink-0" ref={panelRef}>
          {editing ? (
            <section aria-labelledby="sched-title" className="flex flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-5 inset-ring inset-ring-border-subtle">
              <h2 id="sched-title" className="text-heading-3 text-text-primary">Schedule for the change window</h2>
              <p className="text-body-m text-text-secondary">
                Move the run from &ldquo;as soon as approved&rdquo; to a time inside 22:00–06:00 UTC. Nothing runs until then.
              </p>
              <div className="flex flex-wrap gap-cs-2">
                <Button variant="secondary" label="Window opens · 22:00" onClick={() => setStartTime("22:00")} />
              </div>
              <Input label="Start time (UTC)" suffix="UTC" value={startTime} onChange={(e) => setStartTime(e.target.value)} error={startError} hint={startError ? undefined : `Runs ${whenLabel(startTime)}.`} />
              <p className="text-caption text-text-tertiary">
                Replication lag is still unchecked. This can&apos;t be rolled back automatically; the 02:00 UTC backup is the restore point.
              </p>
              <div className="flex flex-wrap gap-cs-2">
                <Button
                  variant="primary"
                  label="Approve schedule"
                  aria-disabled={inWindow !== true}
                  onClick={() => {
                    if (inWindow !== true) return;
                    const t = stamp();
                    const when = whenLabel(startTime);
                    setScheduledFor(when);
                    setEditing(false);
                    setState("approved");
                    add({ kind: "countersigned", state: "edited", signedBy: ENGINEER, summary: `Edited run time to ${when}, then approved`, actor: ENGINEER.name, time: t });
                    focusIn("Cancel");
                  }}
                />
                <Button variant="ghost" label="Back" onClick={() => { setEditing(false); focusIn("Edit before running"); }} />
              </div>
            </section>
          ) : (
            <ReviewPanel
              titleAs="h2"
              state={state}
              actor="Deploy agent"
              time="14:06:42"
              title="Run 0087_add_orders_status_index on orders-prod"
              explanation={
                state === "needs-review"
                  ? "Needs review · change policy. 14:10 UTC is outside the 22:00–06:00 UTC change window, and the replication-lag check didn't run."
                  : state === "approved"
                    ? `Edited to run ${scheduledFor}. The original request was to run as soon as approved.`
                    : "The request was rejected before anything ran."
              }
              details={[
                { key: "Database", value: "orders-prod" },
                { key: "Lock", value: "~40 s (estimated)" },
                { key: "Restore", value: "02:00 UTC backup" },
              ]}
              consequence={
                state === "approved"
                  ? `Runs ${scheduledFor}. Replication lag is unchecked. Once it runs it can't be rolled back automatically; the 02:00 UTC backup is the restore point.`
                  : state === "rejected"
                    ? "Nothing ran. The deploy agent was told why."
                    : "Nothing has run. Once run, this migration can't be rolled back automatically; restoring means using the 02:00 UTC backup."
              }
              approveUnavailable="policy allows production migrations only 22:00–06:00 UTC, and replication lag wasn't checked. Use Edit before running to schedule it."
              signedBy={ENGINEER}
              signedAt={time}
              edited
              diff={
                <DiffView
                  surface="flat"
                  showBadge={false}
                  editedBy={ENGINEER.name}
                  editedAt={time}
                  fields={[
                    { field: "Run at", before: "As soon as approved", after: scheduledFor ?? "" },
                    { field: "Migration", before: "0087_add_orders_status_index", after: "0087_add_orders_status_index" },
                    { field: "Database", before: "orders-prod", after: "orders-prod" },
                  ]}
                />
              }
              rejectedBy={ENGINEER.name}
              rejectedAt={rejectInfo?.at}
              rejectReason={rejectInfo?.reason}
              onEdit={() => setEditing(true)}
              onReject={(reason) => {
                const t = stamp();
                setRejectInfo({ at: t, reason });
                setState("rejected");
                add({ state: "rejected", summary: reason ? `request rejected · ${reason}` : "request rejected", actor: ENGINEER.name, time: t });
              }}
              onCancel={() => {
                const t = stamp();
                setScheduledFor(null);
                setState("needs-review");
                add({ state: "needs-review", summary: "schedule cancelled · back to review", actor: ENGINEER.name, time: t });
              }}
            />
          )}

          <DecisionTimeline titleAs="h2" title="Agent log" entries={log} count={`${log.length} entries`} />
        </div>
      </div>
    </main>
  );
}

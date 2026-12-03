"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Dialog } from "radix-ui";
import { ChevronRight } from "lucide-react";
import { Badge, Button, Glyph, Panel, ROLE_TEXT, Tag, roleOf, type StateKey } from "./components/ui";

const ENGINEER = "Priya Nair";
const MIGRATION = "0087_add_orders_status_index";
const SQL = `-- ${MIGRATION}
CREATE INDEX idx_orders_status ON orders (status);`;

type Phase = "review" | "scheduled" | "rejected";
type Slot = "22:00" | "00:00";

const SLOTS: Record<Slot, { label: string; inMin: number; backupAge: number; when: string }> = {
  "22:00": { label: "22:00 UTC today", inMin: 470, backupAge: 20, when: "today" },
  "00:00": { label: "00:00 UTC tomorrow", inMin: 590, backupAge: 22, when: "tomorrow" },
};

const dur = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} m`;

type Entry = { id: number; time: string; actor: string; state?: StateKey; label?: string; text: string; fresh?: boolean };

const INITIAL_LOG: Entry[] = [
  { id: 1, time: "13:52:04", actor: "deploy-agent", state: "proposed", text: `Proposed migration ${MIGRATION} for orders-prod.` },
  { id: 2, time: "13:53:20", actor: "deploy-agent", state: "executed", label: "Executed on staging", text: "Ran the migration on staging in 31 s." },
  { id: 3, time: "13:58:41", actor: "Backup check", state: "passed", text: "Latest production backup finished 02:00 UTC, 12 h old against a 24 h limit." },
  { id: 4, time: "14:07:12", actor: "Replication-lag check", state: "unavailable", text: "Metrics service didn't respond within 10 s. Replication lag was not checked." },
  { id: 5, time: "14:09:55", actor: "Change window", state: "failed", text: "14:10 UTC is outside the 22:00–06:00 UTC window, by 7 h 50 m." },
  { id: 6, time: "14:10:03", actor: "deploy-agent", state: "needs-review", text: "Asked the on-call engineer to decide. Nothing has run on orders-prod." },
];

export default function Page() {
  const [phase, setPhase] = useState<Phase>("review");
  const [editing, setEditing] = useState(false);
  const [slot, setSlot] = useState<Slot>("22:00");
  const [ack, setAck] = useState(false);
  const [log, setLog] = useState<Entry[]>(INITIAL_LOG);
  const [lagTries, setLagTries] = useState(1);
  const [retrying, setRetrying] = useState(false);
  const [rawOpen, setRawOpen] = useState<Record<string, boolean>>({});
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [signedAt, setSignedAt] = useState("");
  const [announce, setAnnounce] = useState("");

  const stateLineRef = useRef<HTMLParagraphElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const editBtnRef = useRef<HTMLButtonElement>(null);
  const slotRef = useRef<HTMLSelectElement>(null);
  const reviewRef = useRef<HTMLElement>(null);
  const focusTarget = useRef<"cancel" | "state" | "edit" | null>(null);

  const stamp = (n = log.length) => {
    const s = 14 * 3600 + 10 * 60 + 20 + (n - INITIAL_LOG.length) * 41;
    const p = (v: number) => String(v).padStart(2, "0");
    return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  };
  const push = (e: Omit<Entry, "id" | "time" | "fresh">) =>
    setLog((l) => [...l.map((x) => ({ ...x, fresh: false })), { ...e, id: l.length + 1, time: stamp(l.length), fresh: true }]);

  useEffect(() => {
    const t = focusTarget.current;
    if (!t) return;
    focusTarget.current = null;
    const id = setTimeout(() => {
      (t === "cancel" ? cancelRef : t === "edit" ? editBtnRef : stateLineRef).current?.focus();
    }, 0);
    return () => clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (editing) slotRef.current?.focus();
  }, [editing]);

  const windowOk = phase === "scheduled";
  const s = SLOTS[slot];

  function approveSchedule() {
    if (!ack) return;
    setSignedAt(stamp());
    push({
      actor: ENGINEER,
      state: "edited",
      text: `Edited and approved before running: start now (14:10 UTC) → ${s.label}. Approved without the replication-lag check.`,
    });
    focusTarget.current = "cancel";
    setEditing(false);
    setPhase("scheduled");
    setAnnounce(`Edited before running. Scheduled for ${s.label}. Cancel is focused; you can cancel until it runs.`);
  }

  function cancelScheduled() {
    push({ actor: ENGINEER, state: "needs-review", text: `Cancelled the scheduled run for ${s.label}. Back to Needs review. Nothing ran.` });
    focusTarget.current = "edit";
    setAck(false);
    setPhase("review");
    setAnnounce("Scheduled run cancelled. Back to Needs review.");
  }

  function reject() {
    push({
      actor: ENGINEER,
      state: "rejected",
      text: `Rejected the request. ${reason.trim() ? `Reason: ${reason.trim()}` : "No reason given."} Nothing ran.`,
    });
    focusTarget.current = "state";
    setRejectOpen(false);
    setEditing(false);
    setPhase("rejected");
    setAnnounce("Rejected. Nothing ran on orders-prod.");
  }

  function retryLag() {
    setRetrying(true);
    setAnnounce("Retrying the replication-lag check.");
    setTimeout(() => {
      setRetrying(false);
      setLagTries((n) => n + 1);
      push({
        actor: "Replication-lag check",
        state: "unavailable",
        text: `Retry ${lagTries}: metrics service still didn't respond within 10 s. Replication lag was not checked.`,
      });
      setAnnounce("Metrics service still didn't respond. Replication lag was not checked.");
    }, 900);
  }

  const run =
    phase === "review"
      ? { glyph: "run-waiting" as const, label: "Waiting for review", role: "attention", text: "1 request needs a person. Nothing has run on orders-prod." }
      : phase === "scheduled"
        ? { glyph: "run-ready" as const, label: "Ready", role: "neutral", text: `Scheduled for ${s.label}. Nothing has run yet.` }
        : { glyph: "run-cancelled" as const, label: "Cancelled", role: "neutral", text: `Cancelled by ${ENGINEER}. Nothing ran on orders-prod.` };

  const runColor = run.role === "attention" ? "text-attention-fg" : "text-ink-2";

  return (
    <main className="mx-auto w-full max-w-[1440px] px-10 pb-16 pt-8">
      <div aria-live="polite" role="status" className="sr-only">
        {announce}
      </div>

      <header className="flex items-end justify-between gap-6">
        <div>
          <p className="text-overline uppercase text-ink-3">Deploy approvals · production</p>
          <h1 className="mt-2 text-heading-3 text-ink">
            Review <span className="font-mono text-[18px] font-medium tracking-normal">{MIGRATION}</span>
          </h1>
          <p className="mt-1 text-body-m text-ink-2">
            The deploy agent asked to run this on <span className="font-mono text-data-s text-ink">orders-prod</span>. Nothing runs until you decide.
          </p>
        </div>
        <dl className="flex items-center gap-6 text-body-s">
          <div>
            <dt className="text-caption text-ink-3">On call</dt>
            <dd className="text-ink">{ENGINEER}</dd>
          </div>
          <div>
            <dt className="text-caption text-ink-3">Time now</dt>
            <dd className="font-mono text-data-s text-ink">14:10 UTC</dd>
          </div>
        </dl>
      </header>

      {/* Run status banner */}
      <div className={`mt-6 flex items-center justify-between gap-4 rounded-md border px-3 py-2 ${run.role === "attention" ? "border-attention-bd bg-attention-bg" : "border-line bg-raised"}`}>
        <div className="flex items-center gap-2">
          <span className={`flex items-center gap-1.5 text-label-m ${runColor}`}>
            <Glyph state={run.glyph} size={16} />
            {run.label}
          </span>
          <span className="text-body-s text-ink-2">{run.text}</span>
        </div>
        {phase === "review" && (
          <Button
            onClick={() => {
              reviewRef.current?.scrollIntoView({ block: "start" });
              stateLineRef.current?.focus();
            }}
          >
            Go to review
          </Button>
        )}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_480px] items-start gap-6">
        {/* LEFT: evidence */}
        <div className="flex flex-col gap-6">
          <Panel
            title="What will run"
            aside={<Tag>Production</Tag>}
          >
            <dl className="grid grid-cols-[repeat(4,minmax(0,1fr))] gap-x-4 gap-y-3">
              <Fact label="Migration" value={MIGRATION} mono wide />
              <Fact label="Target database" value="orders-prod" mono />
              <Fact label="Table" value="orders" mono />
              <Fact label="Table size" value="≈ 48,000,000 rows" mono tag="Estimated" />
              <Fact label="Expected table lock" value="40 s" mono tag="Estimated" />
              <Fact label="Staging run" value="31 s, succeeded" mono />
              <Fact label="Rollback" value="Not automatic" />
            </dl>
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between">
                <h3 className="text-label-m text-ink-2">SQL, exactly as the agent will run it</h3>
                <span className="font-mono text-data-xs text-ink-3">1 statement</span>
              </div>
              <pre tabIndex={0} aria-label="SQL to run" className="overflow-x-auto rounded-sm bg-inset p-3 font-mono text-[13px] leading-5 text-ink">
                <code>
                  {SQL.split("\n").map((line, i) => (
                    <span key={i} className="block">
                      <span aria-hidden="true" className="mr-3 inline-block w-3 select-none text-right text-ink-3">
                        {i + 1}
                      </span>
                      {line}
                    </span>
                  ))}
                </code>
              </pre>
            </div>
            <p className="mt-3 border-l-2 border-line-strong pl-3 text-body-s text-ink-2">
              <span className="text-ink">This migration can&apos;t be rolled back automatically.</span> Restoring means using the 02:00 UTC backup, which discards writes made on orders-prod after 02:00.
            </p>
          </Panel>

          <Panel title="Pre-checks" aside={<span className="text-caption text-ink-3">2 passed · 1 didn&apos;t run</span>}>
            <div className="-m-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-body-s">
                <caption className="sr-only">Pre-checks with rule, actual value and result</caption>
                <thead>
                  <tr className="text-caption text-ink-3">
                    <th scope="col" className="px-3 py-1.5 font-medium">Check</th>
                    <th scope="col" className="px-2 py-1.5 font-medium">Limit</th>
                    <th scope="col" className="px-2 py-1.5 font-medium">Actual</th>
                    <th scope="col" className="px-3 py-1.5 font-medium">Result</th>
                  </tr>
                </thead>
                <tbody>
                  <CheckRow
                    id="staging"
                    name="Staging run"
                    sub="Check by deploy-agent · 13:53 UTC"
                    limit="Succeeds on staging"
                    actual="Succeeded in 31 s"
                    state="passed"
                    open={!!rawOpen.staging}
                    toggle={() => setRawOpen((o) => ({ ...o, staging: !o.staging }))}
                    raw={`{\n  "tool": "migrate.run",\n  "env": "staging",\n  "migration": "${MIGRATION}",\n  "status": "ok",\n  "duration_s": 31\n}`}
                  />
                  <CheckRow
                    id="backup"
                    name="Backup age"
                    sub="Backup check · 13:58 UTC"
                    limit="Under 24 h"
                    actual="12 h (finished 02:00 UTC)"
                    state="passed"
                    note="12 h under the limit."
                    open={!!rawOpen.backup}
                    toggle={() => setRawOpen((o) => ({ ...o, backup: !o.backup }))}
                    raw={`{\n  "tool": "backup.latest",\n  "db": "orders-prod",\n  "finished_at": "2026-12-03T02:00:00Z",\n  "age_h": 12\n}`}
                  />
                  <CheckRow
                    id="lag"
                    name="Replication lag"
                    sub={`Replication-lag check · ${lagTries} ${lagTries === 1 ? "attempt" : "attempts"}`}
                    limit={<span className="text-ink-3">Not logged</span>}
                    actual={<span className="text-ink-2">Not checked</span>}
                    state="unavailable"
                    note="Not checked: replication lag. The metrics service didn't respond, so nothing was evaluated. This isn't a failed check."
                    open={!!rawOpen.lag}
                    toggle={() => setRawOpen((o) => ({ ...o, lag: !o.lag }))}
                    raw={`{\n  "tool": "metrics.replication_lag",\n  "db": "orders-prod",\n  "error": "no response",\n  "timeout_s": 10,\n  "attempts": ${lagTries}\n}`}
                    action={
                      <Button aria-label="Retry replication-lag check" onClick={retryLag} unavailable={retrying} className="h-6 px-2.5 text-label-s">
                        {retrying ? "Retrying…" : "Retry"}
                      </Button>
                    }
                  />
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Policy">
            <ul className="flex flex-col divide-y divide-line-subtle text-body-s">
              <li className="flex items-start justify-between gap-4 pb-3">
                <div>
                  <p className="text-label-m text-ink">Approval required</p>
                  <p className="mt-0.5 text-ink-2">
                    Production migrations need approval from an on-call engineer. You&apos;re on call as <span className="text-ink">{ENGINEER}</span>.
                  </p>
                </div>
                {phase === "scheduled" ? <Badge state="edited" /> : phase === "rejected" ? <Badge state="rejected" /> : <Badge state="needs-review" />}
              </li>
              <li className="flex items-start justify-between gap-4 pt-3">
                <div>
                  <p className="text-label-m text-ink">Change window</p>
                  <p className="mt-0.5 text-ink-2">
                    Production migrations run only <span className="font-mono text-data-xs text-ink">22:00–06:00 UTC</span>.{" "}
                    {windowOk ? (
                      <>
                        Scheduled for <span className="font-mono text-data-xs text-ink">{s.label}</span>, inside the window.
                      </>
                    ) : (
                      <>
                        It&apos;s <span className="font-mono text-data-xs text-ink">14:10 UTC</span>, outside the window by{" "}
                        <span className="font-mono text-data-xs text-ink">7 h 50 m</span>. The next window opens at{" "}
                        <span className="font-mono text-data-xs text-ink">22:00 UTC</span>.
                      </>
                    )}
                  </p>
                </div>
                {windowOk ? <Badge state="passed" /> : <Badge state="failed" label="Failed · outside window" />}
              </li>
            </ul>
          </Panel>
        </div>

        {/* RIGHT: decision */}
        <aside ref={reviewRef} aria-label="Decision" className="sticky top-4 flex flex-col gap-6">
          <section aria-labelledby="review-h" className="rounded-md border border-line bg-raised">
            <header className="border-b border-line-subtle p-3">
              <div className="flex items-center justify-between gap-2">
                <h2 id="review-h" className="text-heading-4">Your decision</h2>
                <span className="font-mono text-data-xs text-ink-3">deploy-agent · 14:10 UTC</span>
              </div>
            </header>
            <div className="flex flex-col gap-3 p-3">
              <div className="flex flex-wrap items-center gap-2">
                {phase === "review" && <Badge state="needs-review" />}
                {phase === "scheduled" && <Badge state="edited" />}
                {phase === "rejected" && <Badge state="rejected" />}
              </div>

              <p ref={stateLineRef} tabIndex={-1} className="text-body-m text-ink outline-offset-4">
                {phase === "review" && (
                  <>
                    Needs review · production migrations need on-call approval. Run now, it would be outside the change window: 14:10 UTC against 22:00–06:00 UTC.
                  </>
                )}
                {phase === "scheduled" && (
                  <>
                    Edited by {ENGINEER} before running: start now → <span className="font-mono text-data-s">{s.label}</span>. Nothing has run.
                  </>
                )}
                {phase === "rejected" && (
                  <>
                    Rejected by {ENGINEER} · on-call review. Nothing ran on orders-prod.
                    {reason.trim() && <span className="mt-1 block text-ink-2">Reason: {reason.trim()}</span>}
                  </>
                )}
              </p>

              {phase === "review" && !editing && (
                <>
                  <div className="rounded-sm bg-inset p-3 text-body-s text-ink-2">
                    <p className="text-ink">
                      This migration can&apos;t be rolled back automatically.
                    </p>
                    <p className="mt-1">
                      Restoring means using the 02:00 UTC backup. Expect a table lock of about <span className="font-mono text-data-xs text-ink">40 s</span> on orders (<Tag>Estimated</Tag>).
                    </p>
                    <p className="mt-1">Replication lag was not checked. The metrics service didn&apos;t respond.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Decide on this request">
                    <Button unavailable aria-describedby="approve-why">
                      Approve
                    </Button>
                    <Button ref={editBtnRef} variant="primary" onClick={() => setEditing(true)}>
                      Edit before running
                    </Button>
                    <Button onClick={() => setRejectOpen(true)}>Reject</Button>
                  </div>
                  <p id="approve-why" className="text-caption text-ink-2">
                    Approve is unavailable: running as proposed starts at 14:10 UTC, outside the change window, and policy doesn&apos;t allow it. Use Edit before running to schedule it.
                  </p>
                </>
              )}

              {phase === "review" && editing && (
                <form
                  className="flex flex-col gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    approveSchedule();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setEditing(false);
                      editBtnRef.current?.focus();
                    }
                  }}
                >
                  <div className="flex flex-col gap-1">
                    <label htmlFor="slot" className="text-label-m text-ink">Start time (inside the 22:00–06:00 UTC window)</label>
                    <select
                      id="slot"
                      ref={slotRef}
                      value={slot}
                      onChange={(e) => setSlot(e.target.value as Slot)}
                      className="h-8 rounded-sm border border-line-strong bg-inset px-2 font-mono text-data-s text-ink"
                    >
                      {(Object.keys(SLOTS) as Slot[]).map((k) => (
                        <option key={k} value={k}>
                          {SLOTS[k].label} · in {dur(SLOTS[k].inMin)} · backup {SLOTS[k].backupAge} h old
                        </option>
                      ))}
                    </select>
                    <p className="text-caption text-ink-3">
                      Backup age at start is <Tag>Estimated</Tag> from the 02:00 UTC backup, against a 24 h limit. A start at 02:00 UTC would be 24 h old, so it isn&apos;t offered.
                    </p>
                  </div>

                  <div className="rounded-sm border border-line-subtle">
                    <p className="border-b border-line-subtle px-3 py-1.5 text-label-s text-ink-2">Change, before → after</p>
                    <div className="grid grid-cols-[72px_1fr] gap-x-3 gap-y-1 p-3 text-body-s">
                      <span className="text-ink-3">Start</span>
                      <span className="font-mono text-data-xs">
                        <span className="text-ink-2 line-through">Now (14:10 UTC)</span> → <span className="text-ink">{s.label}</span>
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="flex cursor-pointer items-start gap-2 text-body-s text-ink">
                      <input
                        type="checkbox"
                        checked={ack}
                        onChange={(e) => setAck(e.target.checked)}
                        aria-describedby="ack-why"
                        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#03b4fe]"
                      />
                      <span>I&apos;m approving without the replication-lag check, which didn&apos;t run.</span>
                    </label>
                    <p id="ack-why" className="ml-6 mt-0.5 text-caption text-ink-3">
                      Required. The metrics service didn&apos;t respond, so lag at {s.label.slice(0, 5)} UTC is unknown.
                    </p>
                  </div>

                  <p className="text-body-s text-ink-2">This migration can&apos;t be rolled back automatically. Restoring means using the 02:00 UTC backup.</p>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" variant="primary" unavailable={!ack} aria-describedby={ack ? undefined : "ack-why"}>
                      Approve for {s.label.slice(0, 5)} UTC
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        setEditing(false);
                        editBtnRef.current?.focus();
                      }}
                    >
                      Back
                    </Button>
                  </div>
                </form>
              )}

              {phase === "scheduled" && (
                <>
                  <div className="rounded-sm border border-line-subtle">
                    <p className="border-b border-line-subtle px-3 py-1.5 text-label-s text-ink-2">Change, before → after</p>
                    <div className="grid grid-cols-[72px_1fr] gap-x-3 p-3 text-body-s">
                      <span className="text-ink-3">Start</span>
                      <span className="font-mono text-data-xs">
                        <span className="text-ink-2 line-through">Now (14:10 UTC)</span> → <span className="text-ink">{s.label}</span>
                      </span>
                    </div>
                  </div>
                  <div className="text-body-s">
                    <svg width="168" height="18" viewBox="0 0 168 18" aria-hidden="true" className="text-ink">
                      <path className="anim-stroke" d="M2 12 C 14 2, 20 2, 26 10 S 40 16, 50 6 S 70 4, 80 11 L 164 11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    <p className="anim-signer mt-0.5 text-ink-2">
                      Edited and approved by <span className="text-ink">{ENGINEER}</span> · <span className="font-mono text-data-xs">{signedAt} UTC</span>
                    </p>
                  </div>
                  <p className="text-body-s text-ink-2">
                    Runs at <span className="font-mono text-data-xs text-ink">{s.label}</span>, in about <span className="font-mono text-data-xs text-ink">{dur(s.inMin)}</span>. You can cancel until it runs.
                  </p>
                  <p className="text-body-s text-ink-2">This migration can&apos;t be rolled back automatically. Restoring means using the 02:00 UTC backup.</p>
                  <div>
                    <Button ref={cancelRef} onClick={cancelScheduled}>
                      Cancel scheduled run
                    </Button>
                  </div>
                </>
              )}

              {phase === "rejected" && (
                <p className="text-body-s text-ink-2">
                  The original request stays on the record in the log. To run it later, the agent has to ask again.
                </p>
              )}
            </div>
          </section>

          <Panel title="Agent log" aside={<span className="text-caption text-ink-3">{log.length} entries · newest first</span>}>
            <ol aria-label="What the agent has done so far" className="relative flex flex-col">
              {[...log].reverse().map((e, i, arr) => (
                <li key={e.id} className={`relative flex gap-3 pb-3 ${e.fresh ? "anim-row" : ""}`}>
                  {i < arr.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[7px] top-5 w-px bg-line" />}
                  <span className={`relative z-10 mt-0.5 bg-raised ${e.state ? ROLE_TEXT[roleOf(e.state)] : "text-ink-3"}`}>
                    <Glyph state={e.state ?? "proposed"} size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono text-data-xs text-ink-3">{e.time}</span>
                      <span className="text-label-s text-ink">{e.actor}</span>
                      {e.state && <Badge state={e.state} label={e.label} />}
                    </div>
                    <p className="mt-0.5 text-body-s text-ink-2">{e.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </aside>
      </div>

      <Dialog.Root open={rejectOpen} onOpenChange={setRejectOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/60" />
          <Dialog.Content
            onCloseAutoFocus={(e) => {
              if (phase !== "review") e.preventDefault();
            }}
            className="anim-dialog fixed left-1/2 top-1/2 w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-md border border-line bg-overlay p-4 shadow-[0_16px_48px_#0000008c,0_2px_8px_#00000066]"
          >
            <Dialog.Title className="text-heading-4 text-ink">Reject {MIGRATION}?</Dialog.Title>
            <Dialog.Description className="mt-1 text-body-s text-ink-2">
              The deploy agent will not run it on orders-prod. Nothing has run, and the request stays in the log.
            </Dialog.Description>
            <label htmlFor="reason" className="mt-3 block text-label-m text-ink">
              Reason <span className="text-ink-3">(optional)</span>
            </label>
            <textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="mt-1 w-full resize-none rounded-sm border border-line-strong bg-inset p-2 text-body-s text-ink"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button>Keep reviewing</Button>
              </Dialog.Close>
              <Button onClick={reject}>Reject this migration</Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </main>
  );
}

function Fact({ label, value, mono, tag, wide }: { label: string; value: string; mono?: boolean; tag?: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className="text-caption text-ink-3">{label}</dt>
      <dd className="mt-0.5 flex flex-wrap items-center gap-1.5">
        <span className={mono ? "font-mono text-data-s text-ink" : "text-body-m text-ink"}>{value}</span>
        {tag && <Tag>{tag}</Tag>}
      </dd>
    </div>
  );
}

function CheckRow({
  id,
  name,
  sub,
  limit,
  actual,
  state,
  note,
  open,
  toggle,
  raw,
  action,
}: {
  id: string;
  name: string;
  sub: string;
  limit: ReactNode;
  actual: ReactNode;
  state: StateKey;
  note?: string;
  open: boolean;
  toggle: () => void;
  raw: string;
  action?: ReactNode;
}) {
  return (
    <>
      <tr className="border-t border-line-subtle align-top">
        <th scope="row" className="px-3 py-2 text-left font-normal">
          <span className="block text-label-m text-ink">{name}</span>
          <span className="block text-caption text-ink-3">{sub}</span>
        </th>
        <td className="px-2 py-2 text-ink-2">{limit}</td>
        <td className="px-2 py-2 font-mono text-data-xs text-ink">{actual}</td>
        <td className="px-3 py-2">
          <Badge state={state} />
        </td>
      </tr>
      <tr>
        <td colSpan={4} className="px-3 pb-2">
          {note && <p className="mb-1.5 max-w-[680px] text-body-s text-ink-2">{note}</p>}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`raw-${id}`}
              onClick={toggle}
              className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-sm text-label-s text-accent-text hover:underline"
            >
              <ChevronRight size={14} aria-hidden="true" className={open ? "rotate-90" : ""} />
              Raw record<span className="sr-only"> for {name}</span>
            </button>
            {action}
          </div>
          {open && (
            <pre id={`raw-${id}`} tabIndex={0} aria-label={`Raw record for ${name}`} className="mt-1 overflow-x-auto rounded-sm bg-inset p-3 font-mono text-[12px] leading-4 text-ink-2">
              {raw}
            </pre>
          )}
        </td>
      </tr>
    </>
  );
}

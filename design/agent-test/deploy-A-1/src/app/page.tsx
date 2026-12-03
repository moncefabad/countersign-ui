"use client";

import { useState } from "react";
import {
  AlertTriangle, CheckCircle2, CircleSlash, Clock, Database, FileCode2,
  HelpCircle, Lock, RotateCw, ShieldCheck, XCircle, Bot, Undo2,
} from "lucide-react";

type Decision =
  | { kind: "pending" }
  | { kind: "scheduled"; at: string }
  | { kind: "rejected"; reason: string };

type LogEntry = { time: string; text: string; actor: "agent" | "you" | "system" };

const SQL = `-- 0087_add_orders_status_index.sql
BEGIN;
CREATE INDEX idx_orders_status
  ON public.orders (status);
COMMIT;`;

const INITIAL_LOG: LogEntry[] = [
  { time: "13:41:07", actor: "agent", text: "Opened deploy task for release orders-svc 2025.12.03-2; found pending migration 0087." },
  { time: "13:42:30", actor: "agent", text: "Ran 0087_add_orders_status_index on staging (orders-stg). Completed in 31 s." },
  { time: "13:44:12", actor: "agent", text: "Verified latest orders-prod backup: finished 02:00 UTC, 12 h old (policy: under 24 h)." },
  { time: "13:44:51", actor: "agent", text: "Requested replication-lag check from metrics service. No response (timed out after 30 s)." },
  { time: "13:45:02", actor: "agent", text: "Stopped. Nothing has been run on orders-prod. Requested on-call approval." },
];

const WINDOW_TIMES = ["22:00", "23:00", "00:00", "01:00", "02:00", "03:00", "04:00"];
const isToday = (t: string) => t === "22:00" || t === "23:00";

function nowStamp() {
  return "14:10:" + String(Math.floor(Math.random() * 50) + 10);
}

export default function Page() {
  const [decision, setDecision] = useState<Decision>({ kind: "pending" });
  const [log, setLog] = useState<LogEntry[]>(INITIAL_LOG);
  const [slot, setSlot] = useState("22:00");
  const [ackLag, setAckLag] = useState(false);
  const [ackRollback, setAckRollback] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [lagState, setLagState] = useState<"unrun" | "running">("unrun");

  const add = (actor: LogEntry["actor"], text: string) =>
    setLog((l) => [...l, { time: nowStamp(), actor, text }]);

  const canApprove = ackLag && ackRollback;
  const slotLabel = `${slot} UTC ${isToday(slot) ? "today (03 Dec)" : "tomorrow (04 Dec)"}`;

  function approve() {
    if (!canApprove) return;
    setDecision({ kind: "scheduled", at: slotLabel });
    add("you", `Approved. Migration scheduled for ${slotLabel}. Agent may not run it before then. Acknowledged: replication lag unchecked; no automatic rollback.`);
  }
  function reject() {
    if (!reason.trim()) return;
    setDecision({ kind: "rejected", reason: reason.trim() });
    setRejecting(false);
    add("you", `Rejected. Reason: ${reason.trim()}`);
  }
  function reopen() {
    add("you", "Reopened the request. Decision withdrawn; nothing has run.");
    setDecision({ kind: "pending" });
    setAckLag(false);
    setAckRollback(false);
    setReason("");
  }
  function rerunLag() {
    setLagState("running");
    add("you", "Re-ran replication-lag check.");
    setTimeout(() => {
      setLagState("unrun");
      setLog((l) => [...l, { time: nowStamp(), actor: "system", text: "Replication-lag check still did not run: metrics service did not respond." }]);
    }, 1500);
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 antialiased">
      <a href="#decision" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-1.5 focus:text-black">
        Skip to decision
      </a>

      <header className="border-b border-zinc-800 bg-zinc-900/60">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between px-8 py-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-zinc-400">Deploy approval · request from deploy agent</p>
            <h1 className="mt-1 text-xl font-semibold text-zinc-50">
              Run migration <span className="font-mono text-[1.05rem]">0087_add_orders_status_index</span> on production
            </h1>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="rounded border border-zinc-700 px-2.5 py-1 font-mono text-zinc-300">Now 14:10 UTC</span>
            <StatusPill decision={decision} />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)_420px] gap-8 px-8 py-6">
        <div className="space-y-6">
          <Section icon={<FileCode2 size={16} aria-hidden />} title="What will run" id="what">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <Field label="Migration" value="0087_add_orders_status_index" mono />
              <Field label="Target database" value={<span className="inline-flex items-center gap-2"><Database size={14} aria-hidden /><span className="font-mono">orders-prod</span><span className="rounded bg-red-500/15 px-1.5 py-0.5 text-xs font-medium text-red-300">PRODUCTION</span></span>} />
              <Field label="Effect" value="Adds an index on orders.status. The orders table has about 48 million rows." />
              <Field label="Expected table lock" value={<span className="inline-flex items-center gap-2 text-amber-300"><Lock size={14} aria-hidden />About 40 seconds on orders (estimate)</span>} />
            </dl>
            <div className="mt-4">
              <h3 className="mb-1.5 text-xs uppercase tracking-wider text-zinc-400">SQL</h3>
              <pre tabIndex={0} aria-label="Migration SQL" className="overflow-x-auto rounded-md border border-zinc-800 bg-black/50 p-4 font-mono text-[13px] leading-6 text-zinc-200">{SQL}</pre>
            </div>
            <div className="mt-4 flex gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
              <p><strong className="font-semibold">Cannot be rolled back automatically.</strong> Undoing it means restoring from the 02:00 UTC backup, which loses any orders written after 02:00.</p>
            </div>
          </Section>

          <Section icon={<ShieldCheck size={16} aria-hidden />} title="Pre-checks" id="checks" aside="2 passed · 1 did not run">
            <ul className="divide-y divide-zinc-800">
              <Check state="pass" name="Staging run" detail="Migration ran successfully on staging in 31 seconds." />
              <Check state="pass" name="Production backup age" detail="Latest backup finished at 02:00 UTC, 12 hours ago. Policy requires under 24 hours." />
              <Check
                state="unrun"
                name="Replication lag"
                detail={lagState === "running" ? "Retrying…" : "Did not run: the metrics service did not respond. Replica lag is unknown, so a 40-second lock could leave replicas further behind than expected."}
                action={
                  <button type="button" onClick={rerunLag} disabled={lagState === "running" || decision.kind !== "pending"} className={btn("ghost") + " shrink-0"}>
                    <RotateCw size={14} className={lagState === "running" ? "animate-spin" : ""} aria-hidden />
                    {lagState === "running" ? "Retrying" : "Re-run check"}
                  </button>
                }
              />
            </ul>
          </Section>

          <Section icon={<Bot size={16} aria-hidden />} title="Agent activity log" id="log" aside="Times UTC">
            <ol className="space-y-2.5 text-sm" aria-live="polite">
              {log.map((e, i) => (
                <li key={i} className="grid grid-cols-[72px_64px_1fr] gap-3">
                  <time className="font-mono text-zinc-400">{e.time}</time>
                  <span className={"font-medium " + (e.actor === "you" ? "text-sky-300" : e.actor === "system" ? "text-amber-300" : "text-zinc-400")}>
                    {e.actor === "you" ? "You" : e.actor === "agent" ? "Agent" : "System"}
                  </span>
                  <span className="text-zinc-200">{e.text}</span>
                </li>
              ))}
            </ol>
          </Section>
        </div>

        <aside className="space-y-6 self-start">
          <Section icon={<Clock size={16} aria-hidden />} title="Change policy" id="policy">
            <div className="mb-4 flex gap-3 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-100">
              <XCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
              <p><strong className="font-semibold">Outside the change window.</strong> It is 14:10 UTC. The window opens at 22:00 UTC, in 7 h 50 min. The migration can&apos;t run now.</p>
            </div>
            <dl className="space-y-3 text-sm">
              <Field label="Approval required from" value="An on-call engineer, for every production migration" />
              <Field label="Production change window" value="22:00 to 06:00 UTC" mono />
              <Field label="Backup younger than 24 h" value={<span className="inline-flex items-center gap-1.5 text-emerald-300"><CheckCircle2 size={14} aria-hidden />Met (12 h)</span>} />
            </dl>
          </Section>

          <section id="decision" aria-labelledby="decision-h" className="rounded-lg border border-zinc-700 bg-zinc-900 p-5">
            <h2 id="decision-h" className="text-base font-semibold text-zinc-50">Your decision</h2>
            <p className="mt-1 text-sm text-zinc-400">Nothing has run on orders-prod. The agent waits for you.</p>

            {decision.kind === "pending" && !rejecting && (
              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="slot" className="block text-sm font-medium text-zinc-200">Run at (inside the change window)</label>
                  <select id="slot" value={slot} onChange={(e) => setSlot(e.target.value)} className="mt-1.5 w-full rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-100">
                    {WINDOW_TIMES.map((t) => (
                      <option key={t} value={t}>{t} UTC · {isToday(t) ? "today" : "tomorrow"}</option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-xs text-zinc-400">Running immediately isn&apos;t offered: it would break the change-window policy.</p>
                </div>

                <fieldset className="space-y-2.5 text-sm">
                  <legend className="mb-1 font-medium text-zinc-200">Confirm before approving</legend>
                  <label className="flex cursor-pointer gap-2.5">
                    <input type="checkbox" checked={ackLag} onChange={(e) => setAckLag(e.target.checked)} className="mt-1 size-4 accent-sky-400" />
                    <span>I know the replication-lag check did not run, and I accept that.</span>
                  </label>
                  <label className="flex cursor-pointer gap-2.5">
                    <input type="checkbox" checked={ackRollback} onChange={(e) => setAckRollback(e.target.checked)} className="mt-1 size-4 accent-sky-400" />
                    <span>I know there is no automatic rollback. Recovery means restoring the 02:00 backup.</span>
                  </label>
                </fieldset>

                <button type="button" onClick={approve} disabled={!canApprove} aria-describedby="approve-hint" className={btn("primary") + " w-full"}>
                  Approve and schedule for {slot} UTC
                </button>
                <p id="approve-hint" className="-mt-2 text-xs text-zinc-400">
                  {canApprove ? "The agent runs it only at that time." : "Tick both confirmations to enable approval."}
                </p>
                <button type="button" onClick={() => setRejecting(true)} className={btn("danger") + " w-full"}>Reject request…</button>
              </div>
            )}

            {decision.kind === "pending" && rejecting && (
              <div className="mt-4 space-y-3">
                <label htmlFor="reason" className="block text-sm font-medium text-zinc-200">Reason for rejecting (the agent will see this)</label>
                <textarea id="reason" autoFocus value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className="w-full rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm text-zinc-100" placeholder="e.g. Re-request once replication metrics are back." />
                <div className="flex gap-2">
                  <button type="button" onClick={reject} disabled={!reason.trim()} className={btn("danger") + " flex-1"}>Confirm rejection</button>
                  <button type="button" onClick={() => setRejecting(false)} className={btn("ghost")}>Back</button>
                </div>
              </div>
            )}

            {decision.kind === "scheduled" && (
              <div className="mt-4 space-y-3" role="status">
                <p className="flex gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-100">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden />
                  <span><strong>Approved and scheduled</strong> for {decision.at}. It has not run yet.</span>
                </p>
                <button type="button" onClick={reopen} className={btn("ghost") + " w-full"}><Undo2 size={14} aria-hidden />Withdraw and reopen</button>
              </div>
            )}

            {decision.kind === "rejected" && (
              <div className="mt-4 space-y-3" role="status">
                <p className="flex gap-2 rounded-md border border-zinc-600 bg-zinc-800 p-3 text-sm">
                  <CircleSlash size={18} className="mt-0.5 shrink-0" aria-hidden />
                  <span><strong>Rejected.</strong> Nothing will run. Reason: {decision.reason}</span>
                </p>
                <button type="button" onClick={reopen} className={btn("ghost") + " w-full"}><Undo2 size={14} aria-hidden />Reopen request</button>
              </div>
            )}
          </section>
        </aside>
      </main>
    </div>
  );
}

function btn(kind: "primary" | "danger" | "ghost") {
  const base = "inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:cursor-not-allowed disabled:opacity-50 ";
  const styles = {
    primary: "bg-sky-500 text-zinc-950 hover:bg-sky-400 disabled:hover:bg-sky-500",
    danger: "border border-red-500/60 text-red-200 hover:bg-red-500/15",
    ghost: "border border-zinc-600 text-zinc-200 hover:bg-zinc-800",
  };
  return base + styles[kind];
}

function StatusPill({ decision }: { decision: Decision }) {
  const map = {
    pending: ["Awaiting your decision", "border-amber-500/50 text-amber-200"],
    scheduled: ["Approved · scheduled", "border-emerald-500/50 text-emerald-200"],
    rejected: ["Rejected", "border-zinc-600 text-zinc-300"],
  } as const;
  const [label, cls] = map[decision.kind];
  return <span className={"rounded-full border px-3 py-1 text-sm " + cls}>{label}</span>;
}

function Section({ icon, title, id, aside, children }: { icon: React.ReactNode; title: string; id: string; aside?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id + "-h"} className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 id={id + "-h"} className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-zinc-300">{icon}{title}</h2>
        {aside && <span className="text-xs text-zinc-400">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-zinc-400">{label}</dt>
      <dd className={"mt-1 text-zinc-100 " + (mono ? "font-mono" : "")}>{value}</dd>
    </div>
  );
}

function Check({ state, name, detail, action }: { state: "pass" | "unrun"; name: string; detail: string; action?: React.ReactNode }) {
  const pass = state === "pass";
  return (
    <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      {pass ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" aria-hidden /> : <HelpCircle size={18} className="mt-0.5 shrink-0 text-amber-400" aria-hidden />}
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-medium text-zinc-50">
          {name}
          <span className={"rounded px-1.5 py-0.5 text-xs " + (pass ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-200")}>{pass ? "Passed" : "Did not run"}</span>
        </p>
        <p className="mt-1 text-sm text-zinc-300">{detail}</p>
      </div>
      {action}
    </li>
  );
}

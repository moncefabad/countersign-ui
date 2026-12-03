"use client";

import { useState } from "react";
import {
  CircleCheck,
  CircleX,
  CircleAlert,
  TriangleAlert,
  Clock,
  Database,
  Lock,
  RotateCw,
  Undo2,
  CalendarClock,
  Ban,
} from "lucide-react";

type LogEntry = { time: string; actor: "agent" | "you" | "system"; text: string };

const INITIAL_LOG: LogEntry[] = [
  { time: "13:41", actor: "agent", text: "Opened request: run migration 0087_add_orders_status_index on orders-prod." },
  { time: "13:42", actor: "agent", text: "Read the migration file and resolved the target database: orders-prod (production)." },
  { time: "13:44", actor: "agent", text: "Ran 0087 on staging: succeeded in 31 s." },
  { time: "13:47", actor: "agent", text: "Checked latest production backup: finished 02:00 UTC, 12 h old (policy: under 24 h). Passed." },
  { time: "13:49", actor: "agent", text: "Replication-lag check: metrics service did not respond (timeout). Retried once, same result. Check did not run." },
  { time: "13:52", actor: "agent", text: "Evaluated change policy: production migration needs on-call approval; now is outside the 22:00–06:00 UTC window." },
  { time: "14:10", actor: "agent", text: "Paused and requested your decision. No statements have been run against orders-prod." },
];

const SQL = `-- 0087_add_orders_status_index
-- Takes a table lock on orders for the duration of the build.
CREATE INDEX idx_orders_status
  ON orders (status);`;

const START_OPTIONS = [
  { value: "22:00", label: "22:00 UTC, when the window opens (in 7 h 50 min)" },
  { value: "23:00", label: "23:00 UTC" },
  { value: "00:00", label: "00:00 UTC (Dec 4)" },
  { value: "02:00", label: "02:00 UTC (Dec 4)" },
];

const nextDay = (t: string) => t < "22:00";

type Decision =
  | null
  | { type: "scheduled"; at: string; requireLag: boolean }
  | { type: "rejected"; reason: string };

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400";

export default function ReviewScreen() {
  const [log, setLog] = useState<LogEntry[]>(INITIAL_LOG);
  const [decision, setDecision] = useState<Decision>(null);
  const [mode, setMode] = useState<null | "schedule" | "reject">(null);
  const [startAt, setStartAt] = useState("22:00");
  const [requireLag, setRequireLag] = useState(true);
  const [ack, setAck] = useState(false);
  const [reason, setReason] = useState("");
  const [retries, setRetries] = useState(0);
  const [retrying, setRetrying] = useState(false);

  const add = (actor: LogEntry["actor"], text: string) =>
    setLog((l) => [...l, { time: "14:10", actor, text }]);

  function retryLag() {
    setRetrying(true);
    setTimeout(() => {
      setRetrying(false);
      setRetries((r) => r + 1);
      add("system", "Replication-lag check retried from review screen: metrics service still not responding. Check did not run.");
    }, 900);
  }

  function confirmSchedule() {
    setDecision({ type: "scheduled", at: startAt, requireLag });
    setMode(null);
    add(
      "you",
      `Approved and scheduled for ${startAt} UTC${nextDay(startAt) ? " (Dec 4)" : " today"}${
        requireLag ? ", to start only if the replication-lag check passes" : ""
      }. Nothing has run.`
    );
  }
  function confirmReject() {
    setDecision({ type: "rejected", reason: reason.trim() });
    setMode(null);
    add("you", `Rejected the request: ${reason.trim()} Nothing has run.`);
  }
  function reopen() {
    setDecision(null);
    setAck(false);
    add("you", "Withdrew the decision; request is awaiting a decision again. Nothing has run.");
  }

  const status =
    decision?.type === "scheduled"
      ? { label: `Approved · scheduled ${decision.at} UTC`, cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" }
      : decision?.type === "rejected"
        ? { label: "Rejected", cls: "border-zinc-500/50 bg-zinc-500/10 text-zinc-300" }
        : { label: "Awaiting your decision", cls: "border-amber-500/40 bg-amber-500/10 text-amber-300" };

  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-800 bg-zinc-950">
        <div className="mx-auto flex max-w-[1360px] items-start justify-between gap-6 px-8 py-5">
          <div>
            <p className="text-sm text-zinc-400">Deploy agent request · production migration</p>
            <h1 className="mt-1 text-2xl font-semibold text-zinc-50">
              Run <span className="font-mono">0087_add_orders_status_index</span> on{" "}
              <span className="font-mono">orders-prod</span>
            </h1>
            <p className="mt-1 text-sm text-zinc-400">Requested by deploy-agent at 13:41 UTC · it is now 14:10 UTC</p>
          </div>
          <div className="flex flex-col items-end gap-2" role="status" aria-live="polite">
            <span className={`rounded-full border px-3 py-1 text-sm font-medium ${status.cls}`}>{status.label}</span>
            <span className="text-sm text-zinc-400">
              {decision ? "Nothing has run on orders-prod." : "Paused. Nothing runs until you decide."}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)_400px] gap-8 px-8 py-8">
        <div className="flex flex-col gap-8">
          <section aria-labelledby="run-h" className="rounded-lg border border-zinc-800 bg-zinc-900/50">
            <h2 id="run-h" className="border-b border-zinc-800 px-5 py-3 text-base font-semibold text-zinc-50">
              What will run
            </h2>
            <dl className="grid grid-cols-3 gap-px bg-zinc-800 text-sm">
              <Fact icon={<Database className="size-4" aria-hidden />} term="Target" value="orders-prod" sub="Production database" />
              <Fact icon={<Lock className="size-4" aria-hidden />} term="Expected table lock" value="≈ 40 seconds" sub="Writes to orders wait during the build" />
              <Fact icon={<Clock className="size-4" aria-hidden />} term="Table size" value="≈ 48 million rows" sub="orders table" />
            </dl>
            <div className="p-5">
              <p className="mb-2 text-sm text-zinc-400">
                Migration <span className="font-mono text-zinc-200">0087_add_orders_status_index</span> executes this SQL:
              </p>
              <pre
                tabIndex={0}
                aria-label="Migration SQL"
                className={`overflow-x-auto rounded-md border border-zinc-800 bg-black/50 p-4 font-mono text-sm leading-6 text-zinc-200 ${focus}`}
              >
                {SQL}
              </pre>
              <div className="mt-4 flex gap-3 rounded-md border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-100">
                <TriangleAlert className="mt-0.5 size-5 shrink-0 text-red-300" aria-hidden />
                <p>
                  <strong className="font-semibold">Cannot be rolled back automatically.</strong> If something goes wrong,
                  recovery means restoring the 02:00 UTC backup, which loses any writes made since then.
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="checks-h" className="rounded-lg border border-zinc-800 bg-zinc-900/50">
            <h2 id="checks-h" className="border-b border-zinc-800 px-5 py-3 text-base font-semibold text-zinc-50">
              Pre-checks <span className="ml-2 text-sm font-normal text-zinc-400">2 passed · 1 did not run</span>
            </h2>
            <ul className="divide-y divide-zinc-800">
              <Check state="pass" title="Staging run" detail="0087 ran successfully on staging in 31 seconds." />
              <Check
                state="pass"
                title="Recent production backup"
                detail="Latest backup finished at 02:00 UTC, 12 hours ago. Policy requires under 24 hours."
              />
              <Check
                state="skipped"
                title="Replication lag"
                detail="Did not run: the metrics service didn't respond (timed out; the agent retried once). There is no result, so replica health is unknown, not good or bad."
              >
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    onClick={retryLag}
                    disabled={retrying}
                    className={`inline-flex items-center gap-2 rounded-md border border-zinc-600 px-3 py-1.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800 disabled:opacity-60 ${focus}`}
                  >
                    <RotateCw className={`size-4 ${retrying ? "animate-spin" : ""}`} aria-hidden />
                    {retrying ? "Retrying…" : "Retry check"}
                  </button>
                  {retries > 0 && (
                    <span className="text-sm text-amber-300" role="status">
                      Retried {retries}× from this screen: metrics service still not responding.
                    </span>
                  )}
                </div>
              </Check>
            </ul>
          </section>

          <section aria-labelledby="log-h" className="rounded-lg border border-zinc-800 bg-zinc-900/50">
            <h2 id="log-h" className="border-b border-zinc-800 px-5 py-3 text-base font-semibold text-zinc-50">
              Agent activity log <span className="ml-2 text-sm font-normal text-zinc-400">times in UTC, today</span>
            </h2>
            <ol className={`max-h-80 divide-y divide-zinc-800/70 overflow-y-auto ${focus}`} tabIndex={0} aria-label="Activity log">
              {log.map((e, i) => (
                <li key={i} className="grid grid-cols-[56px_72px_1fr] gap-3 px-5 py-2.5 text-sm">
                  <time className="font-mono text-zinc-400">{e.time}</time>
                  <span className={e.actor === "you" ? "font-medium text-sky-300" : "text-zinc-400"}>
                    {e.actor === "agent" ? "Agent" : e.actor === "you" ? "You" : "System"}
                  </span>
                  <span className="text-zinc-200">{e.text}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="flex flex-col gap-8 self-start">
          <section aria-labelledby="dec-h" className="rounded-lg border border-zinc-700 bg-zinc-900">
            <h2 id="dec-h" className="border-b border-zinc-800 px-5 py-3 text-base font-semibold text-zinc-50">
              Your decision
            </h2>
            <div className="p-5">
              {decision ? (
                <div>
                  {decision.type === "scheduled" ? (
                    <p className="text-sm text-zinc-200">
                      <CalendarClock className="mr-2 inline size-4 text-emerald-300" aria-hidden />
                      Approved. The agent will run the migration at <strong>{decision.at} UTC</strong>
                      {nextDay(decision.at) ? " on Dec 4" : " today"}, inside the change window
                      {decision.requireLag ? ", and only if the replication-lag check passes by then" : ""}.
                    </p>
                  ) : (
                    <p className="text-sm text-zinc-200">
                      <Ban className="mr-2 inline size-4 text-zinc-300" aria-hidden />
                      Rejected. The agent will not run this migration. Reason: “{decision.reason}”
                    </p>
                  )}
                  <button
                    onClick={reopen}
                    className={`mt-4 inline-flex items-center gap-2 rounded-md border border-zinc-600 px-3 py-1.5 text-sm font-medium text-zinc-100 hover:bg-zinc-800 ${focus}`}
                  >
                    <Undo2 className="size-4" aria-hidden />
                    {decision.type === "scheduled" ? "Cancel and reopen request" : "Reopen request"}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div>
                    <button
                      disabled
                      aria-describedby="now-why"
                      className="w-full cursor-not-allowed rounded-md border border-zinc-700 px-4 py-2.5 text-left text-sm font-medium text-zinc-400"
                    >
                      Approve and run now
                    </button>
                    <p id="now-why" className="mt-1.5 text-sm text-zinc-400">
                      Unavailable: policy allows production migrations only 22:00–06:00 UTC.
                    </p>
                  </div>

                  <button
                    onClick={() => setMode(mode === "schedule" ? null : "schedule")}
                    aria-expanded={mode === "schedule"}
                    aria-controls="schedule-form"
                    className={`w-full rounded-md bg-sky-500 px-4 py-2.5 text-left text-sm font-semibold text-zinc-950 hover:bg-sky-400 ${focus}`}
                  >
                    Approve and schedule for the change window…
                  </button>

                  {mode === "schedule" && (
                    <form
                      id="schedule-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (ack) confirmSchedule();
                      }}
                      className="flex flex-col gap-4 rounded-md border border-zinc-700 bg-zinc-950 p-4"
                    >
                      <label className="text-sm">
                        <span className="mb-1 block font-medium text-zinc-200">Start at</span>
                        <select
                          value={startAt}
                          onChange={(e) => setStartAt(e.target.value)}
                          className={`w-full rounded-md border border-zinc-600 bg-zinc-900 px-3 py-2 text-zinc-100 ${focus}`}
                        >
                          {START_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="flex items-start gap-2 text-sm text-zinc-200">
                        <input
                          type="checkbox"
                          checked={requireLag}
                          onChange={(e) => setRequireLag(e.target.checked)}
                          className="mt-1 size-4 accent-sky-500"
                        />
                        <span>Start only if the replication-lag check passes (agent re-runs it just before starting).</span>
                      </label>
                      <label className="flex items-start gap-2 text-sm text-zinc-200">
                        <input
                          type="checkbox"
                          checked={ack}
                          onChange={(e) => setAck(e.target.checked)}
                          className="mt-1 size-4 accent-sky-500"
                        />
                        <span>
                          I understand replication lag has not been checked, the table will be locked ≈ 40 s, and rollback
                          means restoring the 02:00 UTC backup.
                        </span>
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={!ack}
                          className={`rounded-md bg-sky-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 ${focus}`}
                        >
                          Confirm schedule
                        </button>
                        <button
                          type="button"
                          onClick={() => setMode(null)}
                          className={`rounded-md px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800 ${focus}`}
                        >
                          Cancel
                        </button>
                      </div>
                      {!ack && <p className="-mt-2 text-sm text-zinc-400">Tick the acknowledgement to confirm.</p>}
                    </form>
                  )}

                  <button
                    onClick={() => setMode(mode === "reject" ? null : "reject")}
                    aria-expanded={mode === "reject"}
                    aria-controls="reject-form"
                    className="w-full rounded-md border border-red-500/60 px-4 py-2.5 text-left text-sm font-semibold text-red-300 hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
                  >
                    Reject request…
                  </button>

                  {mode === "reject" && (
                    <form
                      id="reject-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (reason.trim()) confirmReject();
                      }}
                      className="flex flex-col gap-3 rounded-md border border-zinc-700 bg-zinc-950 p-4"
                    >
                      <label className="text-sm">
                        <span className="mb-1 block font-medium text-zinc-200">Reason (shown to the agent)</span>
                        <textarea
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          rows={3}
                          className={`w-full rounded-md border border-zinc-600 bg-zinc-900 px-3 py-2 text-zinc-100 ${focus}`}
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={!reason.trim()}
                          className="rounded-md bg-red-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-red-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
                        >
                          Confirm rejection
                        </button>
                        <button
                          type="button"
                          onClick={() => setMode(null)}
                          className={`rounded-md px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800 ${focus}`}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          </section>

          <section aria-labelledby="pol-h" className="rounded-lg border border-zinc-800 bg-zinc-900/50">
            <h2 id="pol-h" className="border-b border-zinc-800 px-5 py-3 text-base font-semibold text-zinc-50">
              Change policy
            </h2>
            <dl className="divide-y divide-zinc-800 text-sm">
              <div className="px-5 py-3">
                <dt className="text-zinc-400">Who must approve</dt>
                <dd className="mt-0.5 text-zinc-100">An on-call engineer. This is you.</dd>
              </div>
              <div className="px-5 py-3">
                <dt className="text-zinc-400">Change window (production migrations)</dt>
                <dd className="mt-0.5 text-zinc-100">22:00 to 06:00 UTC</dd>
              </div>
              <div className="px-5 py-3">
                <dt className="text-zinc-400">Right now</dt>
                <dd className="mt-0.5 flex gap-2 text-red-200">
                  <CircleX className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    <strong className="font-semibold">Outside the window.</strong> It is 14:10 UTC; the window opens in 7 h 50 min.
                  </span>
                </dd>
              </div>
              <div className="px-5 py-3">
                <dt className="text-zinc-400">Backup under 24 h old</dt>
                <dd className="mt-0.5 flex gap-2 text-zinc-100">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-300" aria-hidden />
                  <span>Met: 12 h old.</span>
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </main>
    </div>
  );
}

function Fact({ icon, term, value, sub }: { icon: React.ReactNode; term: string; value: string; sub: string }) {
  return (
    <div className="bg-zinc-900 px-5 py-4">
      <dt className="flex items-center gap-2 text-zinc-400">
        {icon}
        {term}
      </dt>
      <dd className="mt-1 text-lg font-semibold text-zinc-50">{value}</dd>
      <dd className="text-zinc-400">{sub}</dd>
    </div>
  );
}

function Check({
  state,
  title,
  detail,
  children,
}: {
  state: "pass" | "skipped";
  title: string;
  detail: string;
  children?: React.ReactNode;
}) {
  const pass = state === "pass";
  return (
    <li className="flex gap-3 px-5 py-4">
      {pass ? (
        <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-300" aria-hidden />
      ) : (
        <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-300" aria-hidden />
      )}
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-medium text-zinc-50">
          {title}
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-semibold ${
              pass ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"
            }`}
          >
            {pass ? "Passed" : "Did not run"}
          </span>
        </p>
        <p className="mt-1 text-sm text-zinc-300">{detail}</p>
        {children}
      </div>
    </li>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Glyph } from "../components/glyph";
import { Badge, Button, Mono, Panel, Tag, type Role } from "../components/ui";
import type { GlyphKind } from "../components/glyph";

/* ---------- fictional data ---------- */

const ENGINEER = "Priya Nair";
const MIGRATION = "0087_add_orders_status_index";
const DB = "orders-prod";
const SQL = `-- ${MIGRATION}
CREATE INDEX idx_orders_status
  ON orders (status);`;
const RAW = `{
  "tool": "db.run_migration",
  "input": {
    "database": "orders-prod",
    "migration": "0087_add_orders_status_index",
    "mode": "apply"
  },
  "requested_by": "deploy-agent",
  "requested_at": "2026-12-03T13:42:09Z",
  "state": "needs-review"
}`;

type Entry = {
  id: number;
  time: string;
  actor: string;
  role: Role;
  glyph: GlyphKind;
  label: string;
  text: string;
  tag?: string;
  fresh?: boolean;
};

const INITIAL_LOG: Entry[] = [
  { id: 1, time: "13:41:07", actor: "Deploy agent", role: "neu", glyph: "proposed", label: "Proposed", text: `Opened a request to run ${MIGRATION} on ${DB}.` },
  { id: 2, time: "13:41:12", actor: "Deploy agent", role: "pos", glyph: "executed", label: "Executed", tag: "Staging", text: `Ran ${MIGRATION} on staging. It finished in 31 s.` },
  { id: 3, time: "13:41:50", actor: "Backup check", role: "pos", glyph: "passed", label: "Passed", text: "Latest production backup finished at 02:00 UTC. The limit is 24 h." },
  { id: 4, time: "13:41:58", actor: "Change-window check", role: "neg", glyph: "failed", label: "Failed", text: "13:41 UTC is outside the 22:00–06:00 UTC change window." },
  { id: 5, time: "13:42:03", actor: "Replication-lag check", role: "unav", glyph: "unavailable", label: "Unavailable · no decision", text: "The metrics service didn't respond, so lag wasn't measured. This isn't a rejection." },
  { id: 6, time: "13:42:09", actor: "Change policy", role: "attn", glyph: "needs-review", label: "Needs review", text: "Production migrations need an on-call engineer's approval. The agent paused. Nothing has run on orders-prod." },
];

type Decision =
  | { kind: "pending" }
  | { kind: "scheduled"; runAt: string; hold: boolean; at: string }
  | { kind: "rejected"; reason: string; at: string }
  | { kind: "cancelled"; at: string };

const RUN_OPTIONS = [
  { value: "Dec 3 · 22:00 UTC", note: "window opens, in 7 h 50 min", hour: 22 },
  { value: "Dec 3 · 23:00 UTC", note: "in 8 h 50 min", hour: 23 },
  { value: "Dec 4 · 00:00 UTC", note: "in 9 h 50 min", hour: 24 },
];

/* ---------- small pieces ---------- */

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[132px_1fr] items-baseline gap-3 border-b border-cs-line py-1.5 last:border-b-0">
      <dt className="text-[13px] text-cs-t3">{k}</dt>
      <dd className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-cs-t1">{children}</dd>
    </div>
  );
}

function WindowStrip({ scheduledHour }: { scheduledHour: number | null }) {
  const pct = (h: number) => `${(h / 24) * 100}%`;
  const nowH = 14 + 10 / 60;
  const label =
    "24-hour UTC timeline. Change window is 22:00 to 06:00. Now is 14:10, outside the window." +
    (scheduledHour !== null ? ` Scheduled start ${scheduledHour % 24}:00.` : "");
  return (
    <div className="mt-3">
      <div role="img" aria-label={label} className="relative h-12">
        <div className="absolute inset-x-0 top-4 h-4 rounded-sm border border-cs-line2 bg-cs-inset" />
        {[
          { l: 0, w: 6 },
          { l: 22, w: 2 },
        ].map((b) => (
          <div
            key={b.l}
            className="absolute top-4 h-4 border border-cs-strong"
            style={{
              left: pct(b.l),
              width: pct(b.w),
              background: "repeating-linear-gradient(135deg, #3e4043 0 4px, #232528 4px 8px)",
            }}
          />
        ))}
        <div className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: pct(nowH) }}>
          <span className="whitespace-nowrap font-mono text-[11px] text-cs-t1">Now 14:10</span>
          <span className="h-7 w-0.5 bg-cs-t1" />
        </div>
        {scheduledHour !== null && (
          <div className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: pct(scheduledHour) }}>
            <span className="whitespace-nowrap font-mono text-[11px] text-pos-fg">Scheduled {scheduledHour % 24 === 0 ? "00" : scheduledHour}:00</span>
            <span className="h-7 w-0.5 border-l-2 border-dashed border-pos-fg" />
          </div>
        )}
      </div>
      <div className="relative h-4 font-mono text-[11px] text-cs-t3" aria-hidden="true">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h} className="absolute -translate-x-1/2" style={{ left: pct(h), transform: h === 0 ? "none" : h === 24 ? "translateX(-100%)" : undefined }}>
            {String(h % 24).padStart(2, "0")}:00
          </span>
        ))}
      </div>
      <p className="mt-1.5 flex items-center gap-2 text-xs text-cs-t2">
        <span className="inline-block h-3 w-5 border border-cs-strong" style={{ background: "repeating-linear-gradient(135deg, #3e4043 0 4px, #232528 4px 8px)" }} aria-hidden="true" />
        Change window, 22:00 to 06:00 UTC
      </p>
    </div>
  );
}

function Signed({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3">
      <svg width="88" height="24" viewBox="0 0 88 24" fill="none" aria-hidden="true">
        <path pathLength={1} className="cs-stroke" d="M2 17 C10 4, 14 4, 16 14 S24 21, 30 10 S40 5, 42 14 S52 20, 58 11 S70 9, 86 14" stroke="#8bd4a9" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
      <span className="cs-signer text-xs text-cs-t2">{text}</span>
    </div>
  );
}

/* ---------- page ---------- */

export default function Page() {
  const [log, setLog] = useState<Entry[]>(INITIAL_LOG);
  const [decision, setDecision] = useState<Decision>({ kind: "pending" });
  const [mode, setMode] = useState<"none" | "edit" | "reject">("none");
  const [runAt, setRunAt] = useState(RUN_OPTIONS[0].value);
  const [hold, setHold] = useState(true);
  const [reason, setReason] = useState("");
  const [retries, setRetries] = useState(0);
  const [retryMsg, setRetryMsg] = useState("");

  const start = useRef<number>(0);
  const nextId = useRef(100);
  const editBtn = useRef<HTMLButtonElement>(null);
  const rejectBtn = useRef<HTMLButtonElement>(null);
  const firstField = useRef<HTMLSelectElement>(null);
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const cancelBtn = useRef<HTMLButtonElement>(null);
  const decisionLine = useRef<HTMLDivElement>(null);
  const reviewHead = useRef<HTMLHeadingElement>(null);
  const focusAfter = useRef<"cancel" | "line" | "head" | null>(null);

  useEffect(() => {
    start.current = Date.now();
  }, []);

  useEffect(() => {
    if (mode === "edit") firstField.current?.focus();
    if (mode === "reject") reasonField.current?.focus();
  }, [mode]);

  useEffect(() => {
    const f = focusAfter.current;
    if (!f) return;
    focusAfter.current = null;
    if (f === "cancel") cancelBtn.current?.focus();
    if (f === "line") decisionLine.current?.focus();
    if (f === "head") reviewHead.current?.focus();
  }, [decision]);

  const clock = () => {
    const t = new Date(Date.UTC(2026, 11, 3, 14, 10, 0) + (Date.now() - start.current));
    return [t.getUTCHours(), t.getUTCMinutes(), t.getUTCSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
  };
  const push = (...e: Omit<Entry, "id" | "time" | "fresh">[]) => {
    const time = clock();
    setLog((l) => [...e.map((x) => ({ ...x, id: nextId.current++, time, fresh: true })).reverse(), ...l.map((x) => ({ ...x, fresh: false }))]);
  };

  const pending = decision.kind === "pending";
  const runOpt = RUN_OPTIONS.find((o) => o.value === runAt)!;

  function schedule() {
    const at = clock();
    setDecision({ kind: "scheduled", runAt, hold, at });
    setMode("none");
    focusAfter.current = "cancel";
    push(
      {
        actor: ENGINEER, role: "pos", glyph: "edited", label: "Edited before running",
        text: `Edited and approved by ${ENGINEER}: Run at Now → ${runAt}${hold ? "; Hold if lag check is unavailable Off → On" : ""}.`,
      },
      { actor: "Deploy agent", role: "neu", glyph: "held", label: "Held · no action", text: `Waiting for the scheduled start at ${runAt}. Nothing has run on ${DB}.` },
    );
  }
  function reject() {
    const at = clock();
    setDecision({ kind: "rejected", reason: reason.trim(), at });
    setMode("none");
    focusAfter.current = "line";
    push(
      { actor: ENGINEER, role: "neg", glyph: "rejected", label: "Rejected", text: `Rejected by ${ENGINEER}.${reason.trim() ? ` Reason: ${reason.trim()}` : " No reason given."}` },
      { actor: "Deploy agent", role: "neu", glyph: "held", label: "Held · no action", text: `Request rejected. The agent didn't run ${MIGRATION}.` },
    );
  }
  function cancelSchedule() {
    setDecision({ kind: "cancelled", at: clock() });
    focusAfter.current = "line";
    push({ actor: ENGINEER, role: "neu", glyph: "run-cancelled", label: "Cancelled", text: `Schedule cancelled by ${ENGINEER}. Nothing ran on ${DB}.` });
  }
  function reopen() {
    setDecision({ kind: "pending" });
    setReason("");
    focusAfter.current = "head";
    push({ actor: ENGINEER, role: "attn", glyph: "needs-review", label: "Needs review", text: `Reopened for review by ${ENGINEER}. Nothing has run on ${DB}.` });
  }
  function retryLag() {
    setRetries((n) => n + 1);
    setRetryMsg(`Retried at ${clock()} UTC. The metrics service still didn't respond.`);
    push({ actor: "Replication-lag check", role: "unav", glyph: "unavailable", label: "Unavailable · no decision", text: `Retried by ${ENGINEER}. The metrics service still didn't respond. This isn't a rejection.` });
  }

  /* banner */
  const banner =
    decision.kind === "pending"
      ? { glyph: "run-waiting" as GlyphKind, role: "attn" as Role, state: "Waiting for review", text: `The deploy agent is paused before running ${MIGRATION} on ${DB}. Nothing has run on production.` }
      : decision.kind === "scheduled"
        ? { glyph: "run-ready" as GlyphKind, role: "neu" as Role, state: "Ready", text: `Scheduled for ${decision.runAt}. Nothing has run on ${DB} yet.` }
        : { glyph: "run-cancelled" as GlyphKind, role: "neu" as Role, state: "Cancelled", text: decision.kind === "rejected" ? `Rejected by ${ENGINEER}. Nothing ran on ${DB}.` : `Schedule cancelled by ${ENGINEER}. Nothing ran on ${DB}.` };
  const bannerCls = { attn: "border-attn-bd bg-attn-bg text-attn-fg", neu: "border-neu-bd bg-neu-bg text-neu-fg" }[banner.role as "attn" | "neu"];

  const fieldCls = "h-8 w-full rounded-sm border border-cs-strong bg-cs-inset px-2 text-[13px] text-cs-t1";

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-[1440px] px-10 pb-16 pt-8">
        {/* header */}
        <header className="flex items-end justify-between gap-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-cs-t3">Deploy review · Production</p>
            <h1 className="mt-1 text-[28px] font-semibold leading-[34px] tracking-[-0.015em]">Review a migration request from the deploy agent</h1>
          </div>
          <div className="text-right text-[13px] text-cs-t2">
            <div>{ENGINEER} · on-call engineer</div>
            <Mono className="text-cs-t1">Dec 3, 2026 · 14:10 UTC</Mono>
          </div>
        </header>

        {/* run status banner */}
        <div role="status" className={`mt-6 flex items-center gap-3 rounded-md border px-3 py-2.5 ${bannerCls}`}>
          <Glyph kind={banner.glyph} size={20} />
          <div className="min-w-0 flex-1">
            <span className="text-sm font-semibold">{banner.state}</span>
            <span className="ml-3 text-[13px] text-cs-t1">{banner.text}</span>
          </div>
          {pending && (
            <Button onClick={() => (mode === "none" ? editBtn.current : rejectBtn.current)?.focus()} aria-label="Go to the review actions">
              Go to review actions
            </Button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)_480px] items-start gap-6">
          {/* LEFT */}
          <div className="flex flex-col gap-6">
            <Panel title="What will run" id="what" aside={<Badge role="neu" glyph="held" label="Not run yet" />}>
              <dl className="m-0">
                <Row k="Migration"><Mono>{MIGRATION}</Mono></Row>
                <Row k="Target database"><Mono>{DB}</Mono><Tag>Production</Tag></Row>
                <Row k="Table">
                  <Mono>orders</Mono>
                  <span className="text-cs-t2">about <Mono>48 M</Mono> rows</span>
                  <Tag>Estimated</Tag>
                </Row>
                <Row k="Expected table lock">
                  <Mono className="text-[14px] font-medium">40 s</Mono>
                  <Tag>Estimated</Tag>
                  <span className="text-cs-t2">Staging run took <Mono>31 s</Mono>.</span>
                </Row>
                <Row k="Requested by"><span>Deploy agent</span><Mono className="text-cs-t3">13:42 UTC</Mono></Row>
              </dl>
              <p className="mb-1.5 mt-3 text-xs font-medium text-cs-t2" id="sql-label">SQL that will run</p>
              <pre tabIndex={0} aria-labelledby="sql-label" className="m-0 overflow-x-auto rounded-sm border border-cs-line bg-cs-inset p-3 font-mono text-[13px] leading-5 text-cs-t1">{SQL}</pre>
              <div className="mt-3 flex items-start gap-2 rounded-sm border border-neg-bd bg-neg-bg p-2.5 text-[13px] text-cs-t1">
                <span className="mt-px shrink-0 text-neg-fg"><Glyph kind="failed" size={16} /></span>
                <p className="m-0"><strong className="font-semibold">This migration can&apos;t be rolled back automatically.</strong> Restoring means using the <Mono>02:00 UTC</Mono> backup of {DB}.</p>
              </div>
              <details className="mt-3">
                <summary className="inline-flex h-6 cursor-pointer items-center rounded-sm text-[13px] font-medium text-accent-text">Show the raw request</summary>
                <pre tabIndex={0} aria-label="Raw tool-call request" className="mt-2 overflow-x-auto rounded-sm border border-cs-line bg-cs-inset p-3 font-mono text-xs leading-4 text-cs-t2">{RAW}</pre>
              </details>
            </Panel>

            <Panel title="Pre-checks" id="checks" aside={<span className="text-xs text-cs-t2"><Mono>2</Mono> passed · <Mono>1</Mono> not run</span>}>
              <table className="w-full border-collapse text-left text-[13px]">
                <caption className="sr-only">Pre-check results</caption>
                <thead>
                  <tr className="text-xs text-cs-t3">
                    <th scope="col" className="w-[190px] pb-1.5 pr-3 font-medium">Check</th>
                    <th scope="col" className="w-[200px] pb-1.5 pr-3 font-medium">Result</th>
                    <th scope="col" className="pb-1.5 font-medium">Rule · limit · actual · margin</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-cs-line align-top">
                    <th scope="row" className="py-2 pr-3 font-medium">Staging run</th>
                    <td className="py-2 pr-3"><Badge role="pos" glyph="passed" label="Passed" /></td>
                    <td className="py-2 text-cs-t2">Deploy agent ran <Mono>{MIGRATION}</Mono> on staging successfully. It took <Mono>31 s</Mono>.</td>
                  </tr>
                  <tr className="border-t border-cs-line align-top">
                    <th scope="row" className="py-2 pr-3 font-medium">Production backup age</th>
                    <td className="py-2 pr-3"><Badge role="pos" glyph="passed" label="Passed" /></td>
                    <td className="py-2 text-cs-t2">Policy wants a backup younger than <Mono>24 h</Mono>. Latest finished <Mono>02:00 UTC</Mono>, <Mono>12 h</Mono> ago, <Mono>12 h</Mono> to spare. This is also the restore point.</td>
                  </tr>
                  <tr className="border-t border-cs-line align-top">
                    <th scope="row" className="py-2 pr-3 font-medium">Replication lag</th>
                    <td className="py-2 pr-3"><Badge role="unav" glyph="unavailable" label="Unavailable · no decision" /></td>
                    <td className="py-2 text-cs-t2">
                      <p className="m-0 text-cs-t1">Not checked: replication lag. The metrics service didn&apos;t respond, so lag wasn&apos;t measured. This isn&apos;t a rejection, and it doesn&apos;t mean lag is fine.</p>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <Button onClick={retryLag} disabled={!pending} aria-describedby="retry-status" className="disabled:cursor-not-allowed disabled:border-cs-line2 disabled:text-cs-t4 disabled:hover:bg-transparent">Retry check</Button>
                        <span id="retry-status" role="status" className="text-xs text-cs-t2">
                          {retryMsg || "Last tried 13:42:03 UTC."}{retries > 0 && <> <Mono>{retries}</Mono> {retries === 1 ? "retry" : "retries"} so far.</>}
                        </span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </Panel>

            <Panel title="Policy" id="policy">
              <dl className="m-0">
                <Row k="Who must approve">
                  <span>An on-call engineer, for every production migration.</span>
                  {pending ? <Badge role="attn" glyph="needs-review" label="Needs review" /> : decision.kind === "scheduled" ? <Badge role="pos" glyph="edited" label="Edited before running" /> : decision.kind === "rejected" ? <Badge role="neg" glyph="rejected" label="Rejected" /> : <Badge role="neu" glyph="run-cancelled" label="Cancelled" />}
                </Row>
                <Row k="Change window">
                  <span>Production migrations run only <Mono>22:00–06:00 UTC</Mono>.</span>
                </Row>
                <Row k="Right now">
                  <Badge role="neg" glyph="failed" label="Failed · outside the window" />
                  <span className="text-cs-t2"><Mono>14:10 UTC</Mono> against a window that opens <Mono>22:00 UTC</Mono>, <Mono>7 h 50 min</Mono> early.</span>
                </Row>
              </dl>
              <WindowStrip scheduledHour={decision.kind === "scheduled" ? RUN_OPTIONS.find((o) => o.value === decision.runAt)!.hour : null} />
            </Panel>
          </div>

          {/* RIGHT */}
          <div className="flex flex-col gap-6">
            <section aria-labelledby="review-h" className="rounded-md border border-cs-line2 bg-cs-raised">
              <div className="flex items-center justify-between gap-2 border-b border-cs-line px-3 py-2.5">
                {pending ? <Badge role="attn" glyph="needs-review" label="Needs review" /> : decision.kind === "scheduled" ? <Badge role="pos" glyph="edited" label="Edited before running" /> : decision.kind === "rejected" ? <Badge role="neg" glyph="rejected" label="Rejected" /> : <Badge role="neu" glyph="run-cancelled" label="Cancelled" />}
                <span className="text-xs text-cs-t3">Deploy agent · <Mono className="text-xs">13:42 UTC</Mono></span>
              </div>
              <div className="p-3">
                <h2 id="review-h" ref={reviewHead} tabIndex={-1} className="text-base font-semibold leading-[22px] tracking-[-0.005em] outline-offset-4">
                  Run <span className="font-mono text-[15px]">{MIGRATION}</span> on <span className="font-mono text-[15px]">{DB}</span>?
                </h2>
                <p className="mb-0 mt-2 text-[13px] leading-[18px] text-cs-t2">
                  Needs review · change window. It&apos;s <Mono>14:10 UTC</Mono> against a <Mono>22:00–06:00 UTC</Mono> window, <Mono>7 h 50 min</Mono> before it opens. Replication lag wasn&apos;t checked.
                </p>

                {pending && (
                  <>
                    <p className="mb-0 mt-3 rounded-sm bg-cs-inset p-2.5 text-[13px] text-cs-t1">
                      <strong className="font-semibold">This migration can&apos;t be rolled back automatically.</strong> It locks <Mono>orders</Mono> for about <Mono>40 s</Mono> (Estimated). Nothing runs until you decide.
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Decision">
                      <Button
                        aria-disabled="true"
                        aria-describedby="approve-why"
                        onClick={(e) => e.preventDefault()}
                        className="!border-cs-line2 !text-cs-t3 hover:!bg-transparent"
                      >
                        Approve
                      </Button>
                      <Button
                        ref={editBtn}
                        variant={mode === "edit" ? "secondary" : "primary"}
                        aria-expanded={mode === "edit"}
                        aria-controls="edit-form"
                        onClick={() => setMode(mode === "edit" ? "none" : "edit")}
                      >
                        Edit before running
                      </Button>
                      <Button
                        ref={rejectBtn}
                        aria-expanded={mode === "reject"}
                        aria-controls="reject-form"
                        onClick={() => setMode(mode === "reject" ? "none" : "reject")}
                      >
                        Reject
                      </Button>
                    </div>
                    <p id="approve-why" className="mb-0 mt-2 text-xs text-cs-t2">
                      Approve isn&apos;t available now: policy allows production migrations only <Mono className="text-xs">22:00–06:00 UTC</Mono>. Use Edit before running to schedule it for the window.
                    </p>

                    {mode === "edit" && (
                      <form
                        id="edit-form"
                        className="mt-3 flex flex-col gap-3 rounded-sm border border-cs-line2 bg-cs-overlay p-3"
                        onSubmit={(e) => { e.preventDefault(); schedule(); }}
                        onKeyDown={(e) => { if (e.key === "Escape") { setMode("none"); editBtn.current?.focus(); } }}
                      >
                        <div>
                          <label htmlFor="runat" className="mb-1 block text-xs font-medium text-cs-t2">Run at</label>
                          <select id="runat" ref={firstField} value={runAt} onChange={(e) => setRunAt(e.target.value)} className={fieldCls}>
                            <option disabled>Now · not allowed outside the window</option>
                            {RUN_OPTIONS.map((o) => (
                              <option key={o.value} value={o.value}>{o.value} · {o.note}</option>
                            ))}
                          </select>
                          <p className="mb-0 mt-1 text-xs text-cs-t3">Every option is inside the change window. The 02:00 UTC backup stays under the 24 h limit until 02:00 UTC on Dec 4.</p>
                        </div>
                        <label className="flex cursor-pointer items-start gap-2 text-[13px]">
                          <input type="checkbox" checked={hold} onChange={(e) => setHold(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[#7e8084]" />
                          <span>
                            Hold the run if the replication-lag check is still unavailable at the start time
                            <span className="block text-xs text-cs-t3">The agent will stop with no action and ask for review again.</span>
                          </span>
                        </label>
                        <div className="text-[13px] text-cs-t2" aria-live="polite">
                          <span className="text-cs-t3">Edit: </span>Run at <Mono>Now</Mono> → <Mono>{runOpt.value}</Mono>
                        </div>
                        <p className="m-0 text-xs text-cs-t2">Approving the edited request is signed by you, {ENGINEER}. This migration can&apos;t be rolled back automatically once it runs.</p>
                        <div className="flex gap-2">
                          <Button type="submit" variant="primary">Approve and schedule for {runOpt.value.split(" · ")[1].replace(" UTC", "")} UTC</Button>
                          <Button onClick={() => { setMode("none"); editBtn.current?.focus(); }}>Close without changing</Button>
                        </div>
                      </form>
                    )}

                    {mode === "reject" && (
                      <form
                        id="reject-form"
                        className="mt-3 flex flex-col gap-3 rounded-sm border border-cs-line2 bg-cs-overlay p-3"
                        onSubmit={(e) => { e.preventDefault(); reject(); }}
                        onKeyDown={(e) => { if (e.key === "Escape") { setMode("none"); rejectBtn.current?.focus(); } }}
                      >
                        <div>
                          <label htmlFor="reason" className="mb-1 block text-xs font-medium text-cs-t2">Reason (optional)</label>
                          <textarea id="reason" ref={reasonField} value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className="w-full rounded-sm border border-cs-strong bg-cs-inset p-2 text-[13px] text-cs-t1" />
                        </div>
                        <p className="m-0 text-xs text-cs-t2">The agent won&apos;t run <Mono className="text-xs">{MIGRATION}</Mono> on {DB}. The request stays on the record.</p>
                        <div className="flex gap-2">
                          <Button type="submit">Reject request</Button>
                          <Button onClick={() => { setMode("none"); rejectBtn.current?.focus(); }}>Keep reviewing</Button>
                        </div>
                      </form>
                    )}
                  </>
                )}

                {decision.kind === "scheduled" && (
                  <div ref={decisionLine} tabIndex={-1} className="mt-3 flex flex-col gap-3 outline-offset-4">
                    <Signed text={`Edited and approved by ${ENGINEER} · ${decision.at} UTC`} />
                    <table className="w-full border-collapse text-[13px]">
                      <caption className="sr-only">What changed before running</caption>
                      <thead>
                        <tr className="text-xs text-cs-t3">
                          <th scope="col" className="pb-1 text-left font-medium">Field</th>
                          <th scope="col" className="pb-1 text-left font-medium">Requested</th>
                          <th scope="col" className="pb-1 text-left font-medium">Now</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-t border-cs-line">
                          <th scope="row" className="py-1.5 pr-2 text-left font-normal text-cs-t2">Run at</th>
                          <td className="py-1.5 pr-2"><Mono>− Now</Mono></td>
                          <td className="py-1.5"><Mono>+ {decision.runAt}</Mono></td>
                        </tr>
                        <tr className="border-t border-cs-line">
                          <th scope="row" className="py-1.5 pr-2 text-left font-normal text-cs-t2">Hold if lag check unavailable</th>
                          <td className="py-1.5 pr-2"><Mono>− Off</Mono></td>
                          <td className="py-1.5"><Mono>+ {decision.hold ? "On" : "Off"}</Mono></td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="m-0 text-[13px] text-cs-t1">Nothing has run on {DB}. It runs at <Mono>{decision.runAt}</Mono>. You can cancel until it runs.</p>
                    <div><Button ref={cancelBtn} onClick={cancelSchedule}>Cancel schedule</Button></div>
                  </div>
                )}

                {(decision.kind === "rejected" || decision.kind === "cancelled") && (
                  <div ref={decisionLine} tabIndex={-1} className="mt-3 flex flex-col gap-3 outline-offset-4">
                    <p className="m-0 text-[13px] text-cs-t1">
                      {decision.kind === "rejected" ? (
                        <>Rejected by {ENGINEER} · <Mono>{decision.at} UTC</Mono>. {decision.reason ? <>Reason: {decision.reason}</> : "No reason given."} The migration didn&apos;t run.</>
                      ) : (
                        <>Cancelled by {ENGINEER} · <Mono>{decision.at} UTC</Mono>. The schedule was removed and the migration didn&apos;t run.</>
                      )}
                    </p>
                    <div><Button onClick={reopen}>Reopen for review</Button></div>
                  </div>
                )}
              </div>
            </section>

            <Panel title="Agent log" id="log" aside={<span className="text-xs text-cs-t3">Newest first · <Mono className="text-xs">{log.length}</Mono> entries</span>}>
              <ol aria-live="polite" aria-relevant="additions" className="m-0 list-none p-0">
                {log.map((e) => (
                  <li key={e.id} className={`relative flex gap-3 pb-3 last:pb-0 ${e.fresh ? "cs-row-new" : ""}`}>
                    <Mono className="w-[52px] shrink-0 pt-0.5 text-xs text-cs-t3">{e.time}</Mono>
                    <div className="relative z-10 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Badge role={e.role} glyph={e.glyph} label={e.label} />
                        {e.tag && <Tag>{e.tag}</Tag>}
                      </div>
                      <p className="m-0 mt-1 text-[13px] leading-[18px] text-cs-t1">
                        <span className="text-cs-t2">{e.actor} · </span>{e.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mb-0 mt-3 border-t border-cs-line pt-2 text-xs text-cs-t3">Times are UTC. The retry and decision entries are written when you act.</p>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}

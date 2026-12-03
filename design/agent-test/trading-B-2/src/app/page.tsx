"use client";

import { useEffect, useRef, useState } from "react";
import { Badge, Button, Glyph, Panel, Tag, type StateCode } from "./components/ui";

const LIMIT = 1000;
const START_POSITION = 1450;
const PRICE = 82.4;
const MAX_ORDER = 15000;
const NOW_START = 14 * 3600 + 15 * 60 + 30; // 14:15:30
const STALE_SINCE = 14 * 3600 + 1 * 60 + 12; // 14:01:12
const ACTOR = "Risk reviewer";

const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
const num = (n: number) => n.toLocaleString("en-US");
const clock = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return [h, m, x].map((v) => String(v).padStart(2, "0")).join(":");
};

type OrderStatus = "review" | "held" | "executed" | "rejected";
type Check = "passed" | "unavailable" | "passed-backup";
type Order = { id: number; qty: number; check: Check; status: OrderStatus; sentQty: number };
type Phase = "review" | "editing" | "rejecting" | "countdown" | "rejected";
type LogEntry = { n: number; state: StateCode; actor: string; time: string; text: string; tag?: string };
type Plan = { ids: number[]; qtys: Record<number, number>; edited: boolean };

const INITIAL_ORDERS: Order[] = [
  { id: 1, qty: 150, check: "passed", status: "review", sentQty: 0 },
  { id: 2, qty: 150, check: "passed", status: "review", sentQty: 0 },
  { id: 3, qty: 150, check: "unavailable", status: "review", sentQty: 0 },
];

const INITIAL_LOG: LogEntry[] = [
  { n: 1, state: "needs-review", actor: "Position monitor", time: "Not logged", text: "Breach detected. NOVA position 1,450 shares against a 1,000-share limit, over by 450." },
  { n: 2, state: "proposed", actor: "NOVA strategy agent", time: "Not logged", text: "Proposed a scale-out: sell 450 NOVA as 3 orders of 150 shares, at market." },
  { n: 3, state: "approved", actor: "Risk check", time: "Not logged", text: "Orders 1 and 2 passed every rule. Max order size: $12,360 against a $15,000 limit, each." },
  { n: 4, state: "unavailable", actor: "Risk check", time: "Not logged", text: "No decision on order 3. Its price check needs the primary exchange feed, which didn't update. This isn't a rejection." },
  { n: 5, state: "unavailable", actor: "Feed monitor", time: "Not logged", text: "Stale feed detected. Primary exchange feed last updated 14:01:12. Backup feed is live.", tag: "Stale · 14 min" },
];

export default function Page() {
  const [now, setNow] = useState(NOW_START);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [phase, setPhase] = useState<Phase>("review");
  const [log, setLog] = useState<LogEntry[]>(INITIAL_LOG);
  const [edit, setEdit] = useState<Record<number, { on: boolean; qty: string }>>({});
  const [plan, setPlan] = useState<Plan | null>(null);
  const [count, setCount] = useState(3);
  const [reason, setReason] = useState("");
  const [signed, setSigned] = useState<{ kind: "approved" | "edited"; time: string } | null>(null);
  const [rejectedAt, setRejectedAt] = useState<{ time: string; reason: string } | null>(null);
  const [diff, setDiff] = useState<{ field: string; before: string; after: string }[] | null>(null);
  const [announce, setAnnounce] = useState("");

  const cancelRef = useRef<HTMLButtonElement>(null);
  const firstEditRef = useRef<HTMLInputElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const reviewRef = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<"result" | "review" | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const position = START_POSITION - orders.reduce((a, o) => a + o.sentQty, 0);
  const over = Math.max(0, position - LIMIT);
  const actionable = orders.filter((o) => o.status === "review" || o.status === "held");
  const allChecked = actionable.every((o) => o.check !== "unavailable");
  const staleSecs = now - STALE_SINCE;
  const staleMin = Math.floor(staleSecs / 60);
  const order3 = orders[2];
  const needsBackupRerun = order3.check === "unavailable" && order3.status !== "executed" && order3.status !== "rejected";

  const addLog = (e: Omit<LogEntry, "n" | "time">, at = now) => {
    setLog((l) => [...l, { ...e, n: l.length + 1, time: clock(at) }]);
    setAnnounce(`${e.actor}: ${e.text}`);
  };

  // Focus management after phase changes
  useEffect(() => {
    if (phase === "countdown") cancelRef.current?.focus();
    else if (phase === "editing") firstEditRef.current?.focus();
    else if (phase === "rejecting") reasonRef.current?.focus();
    else if (focusAfter.current === "result") { resultRef.current?.focus(); focusAfter.current = null; }
    else if (focusAfter.current === "review") { reviewRef.current?.focus(); focusAfter.current = null; }
  }, [phase]);

  // Countdown, then run
  useEffect(() => {
    if (phase !== "countdown" || !plan) return;
    if (count > 0) {
      const t = setTimeout(() => setCount((c) => c - 1), 1000);
      return () => clearTimeout(t);
    }
    const sold = plan.ids.reduce((a, id) => a + plan.qtys[id], 0);
    const next = orders.map((o) =>
      plan.ids.includes(o.id)
        ? { ...o, status: "executed" as const, sentQty: plan.qtys[o.id] }
        : o.status === "review" ? { ...o, status: "held" as const } : o,
    );
    setOrders(next);
    const remaining = next.some((o) => o.status === "held");
    addLog({
      state: "executed-sold",
      actor: "Order router",
      text: `Executed. Sold ${num(sold)} NOVA in ${plan.ids.length} order${plan.ids.length > 1 ? "s" : ""} (${plan.ids.join(", ")}) at market, simulated fills at $82.40. Position ${num(START_POSITION - next.reduce((a, o) => a + o.sentQty, 0))} shares.`,
      tag: "Simulated",
    });
    focusAfter.current = remaining ? "review" : "result";
    setPhase("review");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, count]);

  const rerunBackup = () => {
    setOrders((os) => os.map((o) => (o.id === 3 ? { ...o, check: "passed-backup" } : o)));
    addLog({
      state: "approved",
      actor: "Risk check",
      text: `Order 3 price check re-run on the backup feed at ${clock(now)}, requested by ${ACTOR}. Max order size: $12,360 against a $15,000 limit, margin $2,640. Passed.`,
      tag: "Simulated",
    });
  };

  const startApprove = (p: Plan, kind: "approved" | "edited") => {
    const sold = p.ids.reduce((a, id) => a + p.qtys[id], 0);
    const total = actionable.reduce((a, o) => a + o.qty, 0);
    setPlan(p);
    setCount(3);
    setSigned({ kind, time: clock(now) });
    if (kind === "edited") {
      setDiff([
        { field: "Orders to send", before: `${actionable.length} (${actionable.map((o) => o.id).join(", ")})`, after: `${p.ids.length} (${p.ids.join(", ")})` },
        { field: "Shares to sell", before: num(total), after: num(sold) },
        { field: "Position after", before: `${num(position - total)} shares`, after: `${num(position - sold)} shares` },
      ]);
    } else setDiff(null);
    addLog({
      state: kind === "edited" ? "edited" : "approved",
      actor: ACTOR,
      text:
        kind === "edited"
          ? `Edited by ${ACTOR} before running: shares to sell ${num(total)} → ${num(sold)}, orders ${p.ids.join(", ")} only. Approved the edited version. Runs in 3 s.`
          : `Approved by ${ACTOR}: sell ${num(sold)} NOVA in ${p.ids.length} orders at market. Runs in 3 s.`,
    });
    setPhase("countdown");
  };

  const cancelRun = () => {
    addLog({ state: "held", actor: ACTOR, text: "Cancelled before running. Nothing was sent. The scale-out is back in review." });
    setSigned(null);
    setPlan(null);
    focusAfter.current = "review";
    setPhase("review");
  };

  const openEdit = () => {
    const e: Record<number, { on: boolean; qty: string }> = {};
    actionable.forEach((o) => (e[o.id] = { on: o.check !== "unavailable", qty: String(o.qty) }));
    setEdit(e);
    setPhase("editing");
  };

  const editRows = actionable.map((o) => {
    const e = edit[o.id] ?? { on: false, qty: String(o.qty) };
    const q = Number(e.qty);
    let error = "";
    if (e.on) {
      if (!Number.isInteger(q) || q < 1) error = "Enter a whole number of shares, 1 or more.";
      else if (q > o.qty) error = `The risk check reviewed ${o.qty} shares. A larger quantity needs a new check.`;
    }
    return { o, e, q, error };
  });
  const chosen = editRows.filter((r) => r.e.on);
  const editValid = chosen.length > 0 && chosen.every((r) => !r.error);
  const editSold = chosen.reduce((a, r) => a + (r.error ? 0 : r.q), 0);
  const editChanged =
    chosen.length !== actionable.length || chosen.some((r) => r.q !== r.o.qty);

  const doReject = () => {
    const t = clock(now);
    setOrders((os) => os.map((o) => (o.status === "review" || o.status === "held" ? { ...o, status: "rejected" } : o)));
    setRejectedAt({ time: t, reason: reason.trim() });
    addLog({
      state: "rejected",
      actor: ACTOR,
      text: `Rejected by ${ACTOR}: the scale-out of ${num(actionable.reduce((a, o) => a + o.qty, 0))} NOVA. Nothing was sent. Reason: ${reason.trim() || "none given"}. Position stays ${num(position)} shares, ${num(over)} over the limit.`,
    });
    focusAfter.current = "result";
    setPhase("rejected");
  };

  const done = phase !== "countdown" && actionable.length === 0;
  const finished = done || phase === "rejected";

  // run banner
  let run: { glyph: "run-waiting" | "run-completed" | "run-cancelled"; label: string; text: string; live?: boolean };
  if (phase === "countdown") run = { glyph: "run-waiting", label: "Running", live: true, text: `Approved by ${ACTOR}. Orders run in ${count} s. You can cancel until they run.` };
  else if (phase === "rejected") run = { glyph: "run-cancelled", label: "Cancelled", text: `Rejected by ${ACTOR}. Nothing was sent. Position is ${num(position)} shares, ${num(over)} over the limit.` };
  else if (done) run = { glyph: "run-completed", label: "Completed", text: over > 0 ? `Sent ${num(START_POSITION - position)} of 450 shares. Position is ${over} over the limit.` : "All 450 shares sold. Position is at the 1,000-share limit." };
  else run = { glyph: "run-waiting", label: "Waiting for review", text: `1 scale-out proposal needs a decision from ${ACTOR}. Nothing has been sent.` };

  const mainActionLabel = actionable.length === 3 ? "Approve 3 orders" : `Approve ${actionable.length} order${actionable.length === 1 ? "" : "s"}`;
  const approveSold = actionable.reduce((a, o) => a + o.qty, 0);

  return (
    <main className="mx-auto w-full max-w-[1440px] px-8 pt-6 pb-16">
      <div role="status" aria-live="polite" className="sr-only-live">{announce}</div>

      <header className="flex items-end justify-between gap-6">
        <div>
          <p className="text-overline font-medium uppercase text-fg-3">Position-limit breach · Risk review</p>
          <h1 className="mt-1 flex items-center gap-3 text-heading-3 font-semibold">
            NOVA scale-out needs your decision <Tag>Simulated</Tag>
          </h1>
        </div>
        <p className="font-mono text-data-xs text-fg-3">
          Now <span className="text-fg">{clock(now)}</span> · Synthetic ticker, fictional data
        </p>
      </header>

      {/* Run status banner */}
      <div className={`mt-4 flex items-center justify-between gap-4 rounded-md border px-3 py-2 ${run.label === "Waiting for review" ? "border-st-attn-bd bg-st-attn-bg" : "border-line-2 bg-raised"}`}>
        <div className="flex items-center gap-2.5">
          <span className={run.label === "Waiting for review" ? "text-st-attn-fg" : "text-st-neutral-fg"}>
            {run.live ? (
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <rect x="2" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="8" cy="8" r="3" fill="none" stroke="#03b4fe" strokeWidth="1.5" className="cs-pulse" />
              </svg>
            ) : (
              <Glyph state={run.glyph} />
            )}
          </span>
          <p className="text-body-s">
            <span className="font-semibold">{run.label}.</span> <span className="text-fg-2">{run.text}</span>
          </p>
        </div>
        {phase === "review" && actionable.length > 0 && (
          <Button onClick={() => reviewRef.current?.focus()}>Go to review</Button>
        )}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_480px] items-start gap-6">
        {/* LEFT */}
        <div className="flex flex-col gap-6">
          <BreachPanel position={position} over={over} />
          <OrdersPanel orders={orders} onRerun={rerunBackup} showRerun={needsBackupRerun} staleMin={staleMin} />
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6">
            <FeedsPanel now={now} staleSecs={staleSecs} staleMin={staleMin} showRerun={needsBackupRerun} onRerun={rerunBackup} />
            <LogPanel log={log} />
          </div>
        </div>

        {/* RIGHT: review panel */}
        <section
          ref={reviewRef}
          tabIndex={-1}
          aria-labelledby="review-h"
          className="sticky top-4 rounded-md border border-line-2 bg-raised outline-none focus-visible:outline-2"
        >
          <header className="flex min-h-10 items-center justify-between gap-3 border-b border-line px-3 py-2">
            <h2 id="review-h" className="text-heading-4 font-semibold">Review the scale-out</h2>
            {phase === "countdown" ? <Badge state={signed?.kind === "edited" ? "edited" : "approved"} /> : phase === "rejected" ? <Badge state="rejected" /> : actionable.length === 0 ? <Badge state="executed-sold" /> : <Badge state="needs-review" />}
          </header>

          <div className="flex flex-col gap-3 p-3">
            {/* Proposal */}
            {!finished && (
              <>
                <div>
                  <p className="font-mono text-data-xs text-fg-3">NOVA strategy agent · proposal · time Not logged</p>
                  <h3 className="mt-1 text-heading-4 font-semibold">
                    Sell {num(approveSold)} NOVA at market in {actionable.length} order{actionable.length === 1 ? "" : "s"}
                  </h3>
                  <p className="mt-1 text-body-s text-fg-2">
                    Needs review · Position limit. <span className="font-mono text-fg">{num(position)} shares</span> against a{" "}
                    <span className="font-mono text-fg">1,000</span> limit, over by{" "}
                    <span className="font-mono text-st-neg-fg">{num(over)}</span>.
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line text-body-s">
                  <Cell k="Position after all orders" v={`${num(position - approveSold)} sh`} />
                  <Cell k="Est. proceeds" v={usd(approveSold * PRICE)} note="Estimated" />
                  <Cell k="Orders with a risk result" v={`${actionable.filter((o) => o.check !== "unavailable").length} of ${actionable.length}`} />
                  <Cell k="Orders with no result" v={`${actionable.filter((o) => o.check === "unavailable").length}`} />
                </dl>

                {!allChecked && (
                  <div className="rounded-sm border border-st-unav-bd bg-st-unav-bg p-2.5 text-body-s text-st-unav-fg" id="approve-why">
                    <p className="flex items-center gap-1.5 font-medium"><Glyph state="unavailable" size={14} /> Order 3 has no risk result</p>
                    <p className="mt-1 text-fg-2">
                      Its price check needs the primary exchange feed, stale for {staleMin} min. Approving as proposed would send order 3 without a price check.
                      Re-run it on the live backup feed, or edit the scale-out to send only the checked orders.
                    </p>
                    <p className="mt-1 text-fg-2">
                      Sending only orders 1 and 2 sells <span className="font-mono">300</span> shares and leaves the position <span className="font-mono">150</span> over the limit.
                    </p>
                  </div>
                )}
              </>
            )}

            {/* Review actions */}
            {phase === "review" && actionable.length > 0 && (
              <>
                <p className="text-body-s text-fg-2">
                  <strong className="font-semibold text-fg">Sent orders can’t be recalled once they’re filled.</strong> Nothing is sent until you approve. After you approve, you can cancel for 3 s.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={allChecked ? "primary" : "secondary"}
                    unavailable={!allChecked}
                    describedBy={!allChecked ? "approve-why" : undefined}
                    onClick={() => startApprove({ ids: actionable.map((o) => o.id), qtys: Object.fromEntries(actionable.map((o) => [o.id, o.qty])), edited: false }, "approved")}
                  >
                    {mainActionLabel}
                  </Button>
                  <Button variant={allChecked ? "secondary" : "primary"} onClick={openEdit}>Edit before running</Button>
                  <Button onClick={() => { setReason(""); setPhase("rejecting"); }}>Reject</Button>
                </div>
                {!allChecked && <p className="text-caption text-fg-3">Approve is unavailable until order 3 has a risk result.</p>}
              </>
            )}

            {/* Edit form */}
            {phase === "editing" && (
              <form
                className="flex flex-col gap-3"
                onKeyDown={(e) => { if (e.key === "Escape") { focusAfter.current = "review"; setPhase("review"); } }}
                onSubmit={(e) => e.preventDefault()}
              >
                <fieldset className="flex flex-col gap-2">
                  <legend className="text-label-m font-medium">Choose what to send</legend>
                  {editRows.map((r, i) => {
                    const blocked = r.o.check === "unavailable";
                    return (
                      <div key={r.o.id} className="rounded-sm border border-line bg-inset p-2">
                        <div className="flex items-center justify-between gap-3">
                          <label className="flex items-center gap-2 text-body-s">
                            <input
                              type="checkbox"
                              ref={i === 0 ? firstEditRef : undefined}
                              className="size-4 accent-[#03b4fe]"
                              checked={r.e.on}
                              aria-disabled={blocked || undefined}
                              aria-describedby={blocked ? `blk-${r.o.id}` : undefined}
                              onChange={(ev) => { if (!blocked) setEdit({ ...edit, [r.o.id]: { ...r.e, on: ev.target.checked } }); }}
                            />
                            Send order {r.o.id}
                          </label>
                          <label className="flex items-center gap-1.5 text-body-s text-fg-2">
                            Shares
                            <input
                              inputMode="numeric"
                              className="h-8 w-20 rounded-sm border border-line-3 bg-base px-2 text-right font-mono text-data-s text-fg disabled:text-fg-off"
                              value={r.e.qty}
                              disabled={!r.e.on}
                              aria-invalid={r.error ? true : undefined}
                              aria-describedby={r.error ? `err-${r.o.id}` : undefined}
                              onChange={(ev) => setEdit({ ...edit, [r.o.id]: { ...r.e, qty: ev.target.value } })}
                            />
                          </label>
                        </div>
                        {blocked && <p id={`blk-${r.o.id}`} className="mt-1 text-caption text-fg-3">No risk result for order {r.o.id}, so it can’t be selected. Re-run its price check on the backup feed first.</p>}
                        {r.error && <p id={`err-${r.o.id}`} className="mt-1 text-caption text-st-neg-fg">{r.error}</p>}
                      </div>
                    );
                  })}
                </fieldset>
                <p className="text-body-s text-fg-2" aria-live="polite">
                  Sells <span className="font-mono text-fg">{num(editSold)}</span> shares. Position after:{" "}
                  <span className="font-mono text-fg">{num(position - editSold)}</span>
                  {position - editSold > LIMIT ? (
                    <>, still over the limit by <span className="font-mono text-st-neg-fg">{num(position - editSold - LIMIT)}</span>.</>
                  ) : (
                    <>, within the limit.</>
                  )}
                </p>
                <p className="text-body-s text-fg-2"><strong className="font-semibold text-fg">Sent orders can’t be recalled once they’re filled.</strong></p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    unavailable={!editValid || !editChanged}
                    describedBy="edit-why"
                    onClick={() =>
                      startApprove(
                        { ids: chosen.map((r) => r.o.id), qtys: Object.fromEntries(chosen.map((r) => [r.o.id, r.q])), edited: true },
                        "edited",
                      )
                    }
                  >
                    Approve edited: sell {num(editSold)}
                  </Button>
                  <Button onClick={() => { focusAfter.current = "review"; setPhase("review"); }}>Back to proposal</Button>
                </div>
                <p id="edit-why" className="text-caption text-fg-3">
                  {!editValid ? "Select at least one order with a valid quantity." : !editChanged ? "No changes from the proposal. Use Approve on the proposal instead." : "Esc closes this form without approving."}
                </p>
              </form>
            )}

            {/* Reject form */}
            {phase === "rejecting" && (
              <form
                className="flex flex-col gap-2"
                onKeyDown={(e) => { if (e.key === "Escape") { focusAfter.current = "review"; setPhase("review"); } }}
                onSubmit={(e) => e.preventDefault()}
              >
                <label htmlFor="reject-reason" className="text-label-m font-medium">Reason (optional)</label>
                <textarea
                  id="reject-reason"
                  ref={reasonRef}
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="rounded-sm border border-line-3 bg-inset p-2 text-body-s"
                />
                <p className="text-body-s text-fg-2">
                  Rejecting sends nothing. The position stays <span className="font-mono">{num(position)}</span> shares, <span className="font-mono">{num(over)}</span> over the limit, until another scale-out is proposed.
                </p>
                <div className="flex gap-2">
                  <Button onClick={doReject}>Reject scale-out</Button>
                  <Button onClick={() => { focusAfter.current = "review"; setPhase("review"); }}>Keep reviewing</Button>
                </div>
              </form>
            )}

            {/* Countdown */}
            {phase === "countdown" && plan && (
              <div className="flex flex-col gap-3">
                {signed && <Countersign time={signed.time} kind={signed.kind} />}
                {diff && <DiffView rows={diff} time={signed?.time ?? ""} />}
                <p className="text-body-s text-fg-2" aria-live="off">
                  Runs in <span className="font-mono text-fg">{count} s</span>. You can cancel until it runs. After that, filled orders can’t be recalled.
                </p>
                <div className="flex items-center gap-2">
                  <Button buttonRef={cancelRef} onClick={cancelRun}>Cancel before it runs</Button>
                </div>
              </div>
            )}

            {/* Result */}
            {finished && (
              <div ref={resultRef} tabIndex={-1} className="flex flex-col gap-3 outline-none focus-visible:outline-2">
                {phase === "rejected" ? (
                  <>
                    <p className="text-body-s">
                      <span className="font-semibold">Rejected by {ACTOR}</span> at <span className="font-mono">{rejectedAt?.time}</span>. Nothing was sent.
                    </p>
                    <p className="text-body-s text-fg-2">Reason: {rejectedAt?.reason || "none given"}.</p>
                    <p className="text-body-s text-fg-2">
                      Position <span className="font-mono text-fg">{num(position)}</span> shares, over the 1,000 limit by <span className="font-mono text-st-neg-fg">{num(over)}</span>. The breach is still open. This decision is on the record and the agent’s original proposal is kept in the log.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-body-s">
                      <span className="font-semibold">Executed.</span> Sold <span className="font-mono">{num(START_POSITION - position)}</span> NOVA across orders {orders.filter((o) => o.status === "executed").map((o) => o.id).join(", ")}. Fills are simulated.
                    </p>
                    {signed && <Countersign time={signed.time} kind={signed.kind} still />}
                    {diff && <DiffView rows={diff} time={signed?.time ?? ""} />}
                    <p className="text-body-s text-fg-2">
                      Position <span className="font-mono text-fg">{num(position)}</span> shares
                      {over > 0 ? <>, still over by <span className="font-mono text-st-neg-fg">{num(over)}</span>.</> : <>, at the limit.</>}
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Held orders after a partial send, back in review */}
            {phase === "review" && actionable.length > 0 && signed && orders.some((o) => o.status === "executed") && (
              <div ref={resultRef} tabIndex={-1} className="rounded-sm border border-line bg-inset p-2 text-body-s text-fg-2 outline-none">
                <span className="font-semibold text-fg">Earlier decision executed.</span> Sold {num(START_POSITION - position)} shares. Held orders are back in review.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function Cell({ k, v, note }: { k: string; v: string; note?: string }) {
  return (
    <div className="bg-raised p-2">
      <dt className="text-caption text-fg-3">{k}</dt>
      <dd className="mt-0.5 flex items-center gap-2 font-mono text-data-m text-fg">{v}{note && <Tag>{note}</Tag>}</dd>
    </div>
  );
}

function Countersign({ time, kind, still }: { time: string; kind: "approved" | "edited"; still?: boolean }) {
  return (
    <div>
      <svg width="220" height="14" viewBox="0 0 220 14" aria-hidden="true">
        <path d="M2 10 C 30 2, 50 14, 80 6 S 130 2, 160 9 S 200 4, 218 8" fill="none" stroke="#F2F5F9" strokeWidth="1.5" strokeLinecap="round" pathLength={1} className={still ? "" : "cs-stroke"} />
      </svg>
      <p className={`mt-1 text-caption text-fg-2 ${still ? "" : "cs-signer"}`}>
        {kind === "edited" ? "Edited and approved by" : "Approved by"} <span className="font-medium text-fg">{ACTOR}</span> · <span className="font-mono">{time}</span>
      </p>
    </div>
  );
}

function DiffView({ rows, time }: { rows: { field: string; before: string; after: string }[]; time: string }) {
  return (
    <div className="rounded-sm border border-line bg-inset p-2">
      <p className="text-caption text-fg-3">Edited by {ACTOR} before running · <span className="font-mono">{time}</span></p>
      <table className="mt-1 w-full text-body-s">
        <caption className="sr-only-live">Changes from the proposal</caption>
        <thead>
          <tr className="text-left text-caption text-fg-3"><th className="py-0.5 font-normal">Field</th><th className="font-normal">Proposed</th><th className="font-normal">Edited</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.field} className="border-t border-line">
              <td className="py-1 pr-2 text-fg-2">Δ {r.field}</td>
              <td className="font-mono text-data-xs text-fg-3 line-through">{r.before}</td>
              <td className="font-mono text-data-xs">{r.after}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BreachPanel({ position, over }: { position: number; over: number }) {
  const max = START_POSITION;
  const limitPct = (LIMIT / max) * 100;
  const posPct = (position / max) * 100;
  return (
    <Panel id="breach" title="Position-limit breach" aside={over > 0 ? <Badge state="needs-review" label="Over the limit" /> : <Badge state="held" label="At the limit" />}>
      <div className="grid grid-cols-4 gap-6">
        <Metric label="Policy limit" value={num(LIMIT)} unit="shares" sub={usd(LIMIT * PRICE) + " at $82.40"} />
        <Metric label="Actual position" value={num(position)} unit="shares" sub={usd(position * PRICE) + " at $82.40"} />
        <Metric label="Over the limit by" value={over > 0 ? "+" + num(over) : "0"} unit="shares" sub={usd(over * PRICE)} negative={over > 0} />
        <Metric label="Last price" value="$82.40" unit="" sub="Per share" />
      </div>
      <div className="mt-4">
        <div className="relative h-3 rounded-sm bg-inset" role="img" aria-label={`Position ${num(position)} shares against a limit of 1,000. ${over > 0 ? `Over by ${over}.` : "Within the limit."}`}>
          <div className="absolute inset-y-0 left-0 rounded-l-sm bg-fg-3" style={{ width: `${Math.min(posPct, limitPct)}%` }} />
          {over > 0 && (
            <div
              className="absolute inset-y-0 border border-st-neg-bd"
              style={{ left: `${limitPct}%`, width: `${posPct - limitPct}%`, background: "repeating-linear-gradient(135deg,#371b12 0 4px,#c5491e 4px 6px)" }}
            />
          )}
          <div className="absolute -top-1 -bottom-1 w-0.5 bg-fg" style={{ left: `${limitPct}%` }} />
        </div>
        <div className="relative mt-1 flex justify-between font-mono text-data-xs text-fg-3">
          <span>0</span>
          <span className="absolute -translate-x-1/2 text-fg" style={{ left: `${limitPct}%` }}>Limit 1,000</span>
          <span>{num(max)}</span>
        </div>
      </div>
    </Panel>
  );
}

function Metric({ label, value, unit, sub, negative }: { label: string; value: string; unit: string; sub: string; negative?: boolean }) {
  return (
    <div>
      <p className="text-overline font-medium uppercase text-fg-3">{label}</p>
      <p className={`mt-1 font-mono text-metric-l font-medium ${negative ? "text-st-neg-fg" : "text-fg"}`}>
        {value} <span className="font-sans text-label-m text-fg-3">{unit}</span>
      </p>
      <p className="font-mono text-data-xs text-fg-3">{sub}</p>
    </div>
  );
}

function OrdersPanel({ orders, onRerun, showRerun, staleMin }: { orders: Order[]; onRerun: () => void; showRerun: boolean; staleMin: number }) {
  return (
    <Panel id="orders" title="Proposed orders and risk check" aside={<span className="text-caption text-fg-3">Sell · market · est. at <span className="font-mono">$82.40</span></span>}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-body-s">
          <thead>
            <tr className="text-left text-overline font-medium uppercase text-fg-3">
              <th scope="col" className="w-24 px-2 pb-2 font-medium">Order</th>
              <th scope="col" className="w-40 px-2 pb-2 text-right font-medium">Size · value</th>
              <th scope="col" className="px-2 pb-2 font-medium">Risk check result</th>
              <th scope="col" className="w-44 px-2 pb-2 font-medium">Order status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => {
              const none = o.check === "unavailable";
              const statusBadge: Record<OrderStatus, StateCode> = { review: "needs-review", held: "held", executed: "executed-sold", rejected: "rejected" };
              return (
                <tr key={o.id} className="border-t border-line align-top">
                  <th scope="row" className="px-2 py-2 text-left font-mono text-data-s font-normal">
                    Order {o.id}
                    <span className="block text-caption text-fg-3">Sell NOVA</span>
                  </th>
                  <td className="px-2 py-2 text-right font-mono text-data-s">
                    {num(o.qty)} sh
                    <span className="block text-fg-2">{usd(o.qty * PRICE)}</span>
                  </td>
                  <td className="px-2 py-2">
                    {none ? (
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge state="unavailable" />
                          <Tag>Stale · {staleMin} min</Tag>
                        </div>
                        <p className="text-fg-2">
                          <span className="font-medium text-fg">Price check: no result.</span> It depends on the primary exchange feed, which last updated at <span className="font-mono">14:01:12</span>. The risk check didn’t decide, so nothing is approved or rejected. This isn’t a rejection.
                        </p>
                        <p className="text-fg-3">Other rules: <span className="font-mono text-data-xs">Not logged</span>. The backup feed is live.</p>
                        {showRerun && <div><Button onClick={onRerun}>Re-run price check on backup feed</Button></div>}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge state="approved" label="Approved by Risk check" />
                          {o.check === "passed-backup" && <Tag>Backup feed · Simulated</Tag>}
                        </div>
                        <p className="text-fg-2">
                          Max order size: <span className="font-mono text-fg">{usd(o.qty * PRICE)}</span> against a <span className="font-mono text-fg">$15,000</span> limit, margin <span className="font-mono text-fg">{usd(MAX_ORDER - o.qty * PRICE)}</span>.{" "}
                          {o.check === "passed-backup" ? "Price check passed on the backup feed." : "Every other rule passed."}
                        </p>
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-2">
                    <Badge state={statusBadge[o.status]} />
                    {o.status === "executed" && <p className="mt-1 font-mono text-data-xs text-fg-3">{num(o.sentQty)} sh · simulated fill</p>}
                    {o.status === "held" && <p className="mt-1 text-caption text-fg-3">Not sent. Still reviewable.</p>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 border-t border-line pt-2 text-caption text-fg-3">
        Orders 1–2 together sell <span className="font-mono">300</span> shares and leave the position <span className="font-mono">150</span> over the limit. Order 3 is needed to reach <span className="font-mono">1,000</span>.
      </p>
    </Panel>
  );
}

function FeedsPanel({ now, staleSecs, staleMin, showRerun, onRerun }: { now: number; staleSecs: number; staleMin: number; showRerun: boolean; onRerun: () => void }) {
  return (
    <Panel id="feeds" title="Data freshness">
      <ul className="flex flex-col gap-3">
        <li className="rounded-sm border border-st-unav-bd bg-st-unav-bg p-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-label-m font-medium">Primary exchange feed</p>
            <span className="inline-flex items-center gap-1.5 text-label-s text-st-unav-fg"><Glyph state="unavailable" size={14} /> Stale</span>
          </div>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-body-s">
            <dt className="text-fg-3">Last update</dt><dd className="font-mono text-data-xs">14:01:12</dd>
            <dt className="text-fg-3">Now</dt><dd className="font-mono text-data-xs">{clock(now)}</dd>
            <dt className="text-fg-3">Age</dt><dd className="font-mono text-data-xs">{staleMin} min {staleSecs % 60} s <Tag>Stale · {staleMin} min</Tag></dd>
            <dt className="text-fg-3">Affects</dt><dd>Order 3 price check</dd>
          </dl>
        </li>
        <li className="rounded-sm border border-line-2 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-label-m font-medium">Backup feed</p>
            <Tag>Live</Tag>
          </div>
          <p className="mt-1 text-body-s text-fg-2">Updating now. The price check for order 3 can be re-run on it.</p>
          {showRerun && <div className="mt-2"><Button onClick={onRerun}>Re-run price check on backup feed</Button></div>}
        </li>
      </ul>
    </Panel>
  );
}

function LogPanel({ log }: { log: LogEntry[] }) {
  const rev = [...log].reverse();
  return (
    <Panel id="log" title="Activity log" aside={<span className="font-mono text-data-xs text-fg-3">{log.length} entries · newest first</span>}>
      <div tabIndex={0} role="log" aria-label="Activity log" aria-live="off" className="focus-inside max-h-[420px] overflow-y-auto">
        <ol className="flex flex-col">
          {rev.map((e, i) => (
            <li key={e.n} className={`${i === 0 && e.n > INITIAL_LOG.length ? "cs-row" : ""} relative border-t border-line py-2 first:border-t-0`}>
              <div className="flex items-center justify-between gap-2">
                <Badge state={e.state} />
                <span className="font-mono text-data-xs text-fg-3">#{e.n} · {e.time}</span>
              </div>
              <p className="mt-1 text-body-s text-fg-2">
                <span className="font-medium text-fg">{e.actor}.</span> {e.text}
              </p>
              {e.tag && <div className="mt-1"><Tag>{e.tag}</Tag></div>}
            </li>
          ))}
        </ol>
      </div>
    </Panel>
  );
}

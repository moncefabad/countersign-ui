"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  Button,
  Card,
  CheckIcon,
  CountersignStroke,
  DecisionState,
  Glyph,
  Overline,
  RunBadge,
  RunState,
  StateBadge,
  Tag,
  decisionLabel,
} from "./ui";

/* ---------- Fictional data ---------- */
const PRICE = 82.4;
const LIMIT = 1000;
const START_POSITION = 1450;
const MAX_ORDER_USD = 15000;
const MAX_ORDER_SHARES = Math.floor(MAX_ORDER_USD / PRICE); // 182
const REVIEWER = "Risk reviewer";

type Phase = "review" | "editing" | "rejecting" | "countdown" | "executed" | "rejected";

type Order = { id: 1 | 2 | 3; qty: number; origQty: number; state: DecisionState };

type LogEntry = {
  id: number;
  time: string;
  actor: string;
  state: DecisionState;
  title: string;
  text: string;
  fresh?: boolean;
};

const INITIAL_ORDERS: Order[] = [
  { id: 1, qty: 150, origQty: 150, state: "needs-review" },
  { id: 2, qty: 150, origQty: 150, state: "needs-review" },
  { id: 3, qty: 150, origQty: 150, state: "unavailable" },
];

const INITIAL_LOG: LogEntry[] = [
  {
    id: 5,
    time: "14:14:09",
    actor: "Feed monitor",
    state: "unavailable",
    title: "Stale feed detected",
    text: "Primary exchange feed last updated 14:01:12. Stale · 14 min. The backup feed is live.",
  },
  {
    id: 4,
    time: "14:14:07",
    actor: "Risk check",
    state: "unavailable",
    title: "Order 3: no result",
    text: "No decision. The price check needs the primary exchange feed, which has no update since 14:01:12. Nothing ran. This isn't a rejection.",
  },
  {
    id: 3,
    time: "14:14:06",
    actor: "Risk check",
    state: "needs-review",
    title: "Orders 1 and 2: every rule passed",
    text: "Max order size: $12,360 against a $15,000 limit, under by $2,640, for each order. A person decides before they run.",
  },
  {
    id: 2,
    time: "14:13:52",
    actor: "Strategy agent",
    state: "proposed",
    title: "Scale-out proposed",
    text: "Sell 450 NOVA as 3 market orders of 150 shares each, about $12,360 each (Estimated).",
  },
  {
    id: 1,
    time: "14:13:40",
    actor: "Position monitor",
    state: "needs-review",
    title: "Limit breach detected",
    text: "Position limit: 1,450 shares against a 1,000 limit, over by 450.",
  },
];

/* ---------- Helpers ---------- */
const nf = new Intl.NumberFormat("en-US");
const n = (v: number) => nf.format(v);
function usd(v: number) {
  const r = Math.round(v * 100) / 100;
  return (
    "$" +
    r.toLocaleString("en-US", {
      minimumFractionDigits: Number.isInteger(r) ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
}
const val = (qty: number) => usd(qty * PRICE);
const mono = "font-mono tabular-nums";

function parseQty(s: string): { qty: number | null; error: string | null } {
  const t = s.trim();
  if (t === "") return { qty: null, error: "Enter a number of shares." };
  if (!/^\d+$/.test(t)) return { qty: null, error: "Use whole shares only." };
  const q = Number(t);
  if (q < 1) return { qty: null, error: "Shares must be at least 1." };
  if (q > MAX_ORDER_SHARES)
    return {
      qty: q,
      error: `${n(q)} shares is ${val(q)} against a ${usd(MAX_ORDER_USD)} limit, over by ${usd(q * PRICE - MAX_ORDER_USD)}. The most is ${MAX_ORDER_SHARES} shares.`,
    };
  return { qty: q, error: null };
}

/* ---------- Page ---------- */
export default function Page() {
  const [phase, setPhase] = useState<Phase>("review");
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [log, setLog] = useState<LogEntry[]>(INITIAL_LOG);
  const [selected, setSelected] = useState<1 | 2 | 3>(3);
  const [seconds, setSeconds] = useState(3);
  const [edit, setEdit] = useState({ 1: "150", 2: "150" });
  const [reason, setReason] = useState("");
  const [rejectReason, setRejectReason] = useState<string | null>(null);
  const [retries, setRetries] = useState(0);
  const [announce, setAnnounce] = useState("");

  const startMs = useRef<number | null>(null);
  const logId = useRef(10);
  const prevPhase = useRef<Phase>("review");
  const cancelRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const reviewHeadRef = useRef<HTMLHeadingElement>(null);
  const editBtnRef = useRef<HTMLButtonElement>(null);

  const clock = useCallback(() => {
    if (startMs.current === null) startMs.current = Date.now();
    const s = 14 * 3600 + 15 * 60 + 30 + Math.floor((Date.now() - startMs.current) / 1000);
    const p = (x: number) => String(x).padStart(2, "0");
    return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  }, []);

  const addLog = useCallback(
    (e: Omit<LogEntry, "id" | "time" | "fresh">) => {
      setLog((l) => [{ ...e, id: logId.current++, time: clock(), fresh: true }, ...l]);
      setAnnounce(`${e.title}. ${e.text}`);
    },
    [clock],
  );

  const o1 = orders[0];
  const o2 = orders[1];
  const o3 = orders[2];
  const sold = orders.filter((o) => o.state === "executed").reduce((s, o) => s + o.qty, 0);
  const position = START_POSITION - sold;
  const over = Math.max(0, position - LIMIT);
  const pending = orders.filter((o) => o.id !== 3 && (o.state === "needs-review" || o.state === "approved" || o.state === "edited"));
  const sendQty = o1.qty + o2.qty;
  const afterPosition = START_POSITION - sendQty;
  const afterOver = Math.max(0, afterPosition - LIMIT);

  /* Focus management */
  useEffect(() => {
    const prev = prevPhase.current;
    prevPhase.current = phase;
    if (prev === phase) return;
    const target =
      phase === "countdown"
        ? cancelRef.current
        : phase === "executed" || phase === "rejected"
          ? resultRef.current
          : phase === "editing"
            ? firstInputRef.current
            : phase === "rejecting"
              ? reasonRef.current
              : prev === "editing"
                ? editBtnRef.current
                : reviewHeadRef.current;
    target?.focus();
  }, [phase]);

  /* Countdown: runs only after a person approved; cancellable until it hits 0 */
  useEffect(() => {
    if (phase !== "countdown") return;
    if (seconds <= 0) {
      const edited = orders.some((o) => o.id !== 3 && o.state === "edited");
      setOrders((os) => os.map((o) => (o.id !== 3 && (o.state === "approved" || o.state === "edited") ? { ...o, state: "executed" } : o)));
      const total = o1.qty + o2.qty;
      const left = Math.max(0, START_POSITION - total - LIMIT);
      addLog({
        actor: "Order router",
        state: "executed",
        title: "Orders 1 and 2 sold",
        text: `Sold ${n(o1.qty)} + ${n(o2.qty)} NOVA at market${edited ? " (edited quantities)" : ""}. Position ${n(START_POSITION - total)} shares against a ${n(LIMIT)} limit${left > 0 ? `, still over by ${n(left)}` : ", back within the limit"}. Order 3 was not sent.`,
      });
      setPhase("executed");
      return;
    }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, seconds, orders, o1.qty, o2.qty, addLog]);

  /* Actions */
  function approve() {
    setOrders((os) => os.map((o) => (o.id === 3 ? o : { ...o, state: "approved" })));
    addLog({
      actor: REVIEWER,
      state: "approved",
      title: "Approved orders 1 and 2",
      text: `Approved ${n(o1.qty)} + ${n(o2.qty)} NOVA, market sell. Order 3 was not approved: no risk check result. Runs in 3 s unless cancelled.`,
    });
    setSeconds(3);
    setPhase("countdown");
  }

  function startEdit() {
    setEdit({ 1: String(o1.qty), 2: String(o2.qty) });
    setPhase("editing");
  }

  const p1 = parseQty(edit[1]);
  const p2 = parseQty(edit[2]);
  const editValid = !p1.error && !p2.error;
  const editChanged = p1.qty !== o1.origQty || p2.qty !== o2.origQty;

  function applyEdit() {
    if (!editValid || p1.qty === null || p2.qty === null) return;
    const diffs: string[] = [];
    if (p1.qty !== o1.origQty) diffs.push(`order 1 shares ${n(o1.origQty)} → ${n(p1.qty)}`);
    if (p2.qty !== o2.origQty) diffs.push(`order 2 shares ${n(o2.origQty)} → ${n(p2.qty)}`);
    const changed = diffs.length > 0;
    setOrders((os) =>
      os.map((o) =>
        o.id === 1
          ? { ...o, qty: p1.qty!, state: changed ? "edited" : "approved" }
          : o.id === 2
            ? { ...o, qty: p2.qty!, state: changed ? "edited" : "approved" }
            : o,
      ),
    );
    addLog({
      actor: REVIEWER,
      state: changed ? "edited" : "approved",
      title: changed ? "Edited and approved orders 1 and 2" : "Approved orders 1 and 2",
      text: changed
        ? `Edited before running: ${diffs.join("; ")}. Max order size re-checked: both under ${usd(MAX_ORDER_USD)}. Runs in 3 s unless cancelled.`
        : "No fields changed. Runs in 3 s unless cancelled.",
    });
    setSeconds(3);
    setPhase("countdown");
  }

  function cancelRun() {
    setOrders((os) => os.map((o) => (o.id === 3 ? o : { ...o, qty: o.origQty, state: "needs-review" })));
    addLog({
      actor: REVIEWER,
      state: "needs-review",
      title: "Cancelled before it ran",
      text: "Nothing was sent. Orders 1 and 2 are back to Needs review with their original 150 shares.",
    });
    setPhase("review");
  }

  function confirmReject() {
    const r = reason.trim();
    setRejectReason(r || null);
    setOrders((os) => os.map((o) => ({ ...o, state: "rejected" })));
    addLog({
      actor: REVIEWER,
      state: "rejected",
      title: "Scale-out rejected",
      text: `Rejected all 3 orders. Nothing was sent. Position stays at ${n(START_POSITION)} shares, over by ${n(START_POSITION - LIMIT)}. Reason: ${r || "none given"}.`,
    });
    setPhase("rejected");
  }

  function retryCheck() {
    const k = retries + 1;
    setRetries(k);
    addLog({
      actor: "Risk check",
      state: "unavailable",
      title: `Order 3: check retried (${k})`,
      text: "No decision. The primary exchange feed still has no update since 14:01:12, so the price check didn't run. Nothing was sent. This isn't a rejection.",
    });
  }

  function rejectOrder3() {
    setOrders((os) => os.map((o) => (o.id === 3 ? { ...o, state: "rejected" } : o)));
    addLog({
      actor: REVIEWER,
      state: "rejected",
      title: "Order 3 rejected",
      text: "Order 3 will not be sent. It never had a risk check result, so the price check was not the reason.",
    });
  }

  /* Banner */
  const order3Open = o3.state === "unavailable";
  let runState: RunState = "waiting";
  let summary = "";
  if (phase === "rejected") {
    runState = "cancelled";
    summary = `${REVIEWER} rejected the scale-out. Nothing was sent. Position ${n(START_POSITION)} shares, over by ${n(START_POSITION - LIMIT)}.`;
  } else if (phase === "executed" && !order3Open) {
    runState = "completed-errors";
    summary = `Completed with errors · 1 order had no risk check because the primary exchange feed was stale. Position ${n(position)} shares${over > 0 ? `, still over by ${n(over)}` : ""}.`;
  } else if (phase === "executed") {
    summary = `Orders 1 and 2 sold. Position ${n(position)} shares, still over by ${n(over)}. Order 3 has no risk check result and was not sent.`;
  } else if (phase === "countdown") {
    summary = `Orders 1 and 2 run in ${seconds} s. Cancel is available until they run.`;
  } else {
    summary = "3 orders proposed: 2 passed every rule, 1 has no risk check result. Nothing has been sent.";
  }

  const stateOf = (o: Order) => o.state;

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-10">
      <a
        href="#review"
        className="sr-only rounded-full bg-overlay px-3 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
        onClick={(e) => {
          e.preventDefault();
          reviewHeadRef.current?.focus();
        }}
      >
        Skip to review panel
      </a>

      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Overline>Risk review · position limit</Overline>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-[28px] leading-[34px] font-semibold tracking-[-0.015em]">
            <span>
              <span className="font-mono">NOVA</span> position-limit breach
            </span>
            <Tag>Simulated</Tag>
          </h1>
        </div>
        <p className="text-[13px] text-fg-3">
          Snapshot as of <span className={`${mono} text-fg-2`}>14:15:30</span> · All data is fictional
        </p>
      </header>

      {/* Run status banner */}
      <div
        role="status"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line-default bg-raised px-3 py-2"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <RunBadge state={runState} />
          <p className="text-[14px] text-fg-2">{summary}</p>
        </div>
        {phase !== "rejected" && !(phase === "executed" && !order3Open) && (
          <Button onClick={() => reviewHeadRef.current?.focus()}>Go to review panel</Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_480px]">
        {/* Main column */}
        <div className="order-2 flex min-w-0 flex-col gap-4 lg:order-1">
          <BreachCard position={position} over={over} />
          <FeedsCard />
          <OrdersCard
            orders={orders}
            selected={selected}
            onSelect={setSelected}
            stateOf={stateOf}
            retries={retries}
            onRetry={retryCheck}
            onRejectOrder3={rejectOrder3}
            busy={phase === "countdown"}
            canReject3={phase === "review" || phase === "executed"}
          />
        </div>

        {/* Review + log */}
        <div className="order-1 flex min-w-0 flex-col gap-4 lg:order-2">
          <section
            id="review"
            aria-labelledby="review-h"
            className="rounded-md border border-line-default bg-raised"
          >
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle px-3 py-2">
              <h2
                id="review-h"
                ref={reviewHeadRef}
                tabIndex={-1}
                className="text-[16px] leading-[22px] font-semibold tracking-[-0.005em] outline-offset-4"
              >
                Review scale-out
              </h2>
              <StateBadge state={phase === "rejected" ? "rejected" : phase === "executed" ? "executed" : phase === "countdown" ? "approved" : "needs-review"} label={phase === "executed" ? "Orders 1 and 2 sold" : undefined} />
            </header>
            <div className="flex flex-col gap-3 p-3">
              <p className="text-[13px] text-fg-3">
                <span className="text-fg-2">Strategy agent</span> proposed at{" "}
                <span className={mono}>14:13:52</span> · Needs review · Position limit
              </p>
              <p className="text-[14px] text-fg">
                Sell <span className={mono}>450</span> NOVA to get back to the <span className={mono}>1,000</span>-share
                limit, as 3 market orders of <span className={mono}>150</span> shares.
              </p>

              {phase === "review" && (
                <ReviewBody
                  o1={o1}
                  o2={o2}
                  onApprove={approve}
                  onEdit={startEdit}
                  onReject={() => setPhase("rejecting")}
                  editBtnRef={editBtnRef}
                  afterPosition={afterPosition}
                  afterOver={afterOver}
                  order3Rejected={o3.state === "rejected"}
                />
              )}

              {phase === "editing" && (
                <div className="flex flex-col gap-3">
                  <Overline>Edit before running</Overline>
                  <QtyField
                    label="Order 1 shares"
                    value={edit[1]}
                    onChange={(v) => setEdit((e) => ({ ...e, 1: v }))}
                    parsed={p1}
                    inputRef={firstInputRef}
                    from={o1.origQty}
                  />
                  <QtyField
                    label="Order 2 shares"
                    value={edit[2]}
                    onChange={(v) => setEdit((e) => ({ ...e, 2: v }))}
                    parsed={p2}
                    from={o2.origQty}
                  />
                  <p className="text-[13px] text-fg-3">
                    Order 3 can&apos;t be edited into this approval: it has no risk check result.
                  </p>
                  <div className="rounded-sm bg-inset p-2 text-[13px]">
                    <p className="text-fg-2">
                      After the sale: position{" "}
                      <span className={mono}>
                        {editValid && p1.qty !== null && p2.qty !== null ? n(START_POSITION - p1.qty - p2.qty) : "Not calculated"}
                      </span>{" "}
                      {editValid && p1.qty !== null && p2.qty !== null && (
                        <>
                          against a <span className={mono}>1,000</span> limit, over by{" "}
                          <span className={mono}>{n(Math.max(0, START_POSITION - p1.qty - p2.qty - LIMIT))}</span>.
                        </>
                      )}
                    </p>
                  </div>
                  <IrreversibleNote />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="primary"
                      onClick={() => {
                        if (editValid) applyEdit();
                      }}
                      aria-disabled={!editValid}
                      aria-describedby={!editValid ? "edit-err" : undefined}
                    >
                      {editChanged ? "Approve edited orders 1 and 2" : "Approve orders 1 and 2"}
                    </Button>
                    <Button onClick={() => setPhase("review")}>Discard edit</Button>
                    {!editValid && (
                      <span id="edit-err" className="text-[12px] text-fg-3">
                        Fix the shares above first.
                      </span>
                    )}
                  </div>
                </div>
              )}

              {phase === "rejecting" && (
                <div className="flex flex-col gap-3">
                  <Overline>Reject scale-out</Overline>
                  <p className="text-[13px] text-fg-2">
                    Rejecting stops all 3 orders. Nothing is sent, and the position stays{" "}
                    <span className={mono}>450</span> shares over the limit.
                  </p>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="reason" className="text-[13px] font-medium">
                      Reason <span className="font-normal text-fg-3">(optional)</span>
                    </label>
                    <textarea
                      id="reason"
                      ref={reasonRef}
                      rows={3}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full resize-y rounded-sm border border-line-strong bg-inset p-2 text-[14px] text-fg"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={confirmReject}>Reject scale-out</Button>
                    <Button variant="ghost" onClick={() => setPhase("review")}>
                      Keep reviewing
                    </Button>
                  </div>
                </div>
              )}

              {phase === "countdown" && (
                <div className="flex flex-col gap-3">
                  <SendTable o1={o1} o2={o2} />
                  <div className="flex items-center gap-3 text-p-fg">
                    <CountersignStroke />
                    <span className="text-[13px] text-fg-2">
                      Signed by {REVIEWER} · <span className={mono}>{log[0]?.time}</span>
                    </span>
                  </div>
                  <p className="text-[14px]" aria-live="off">
                    Runs in <span className={mono}>{seconds}</span> s. You can cancel until it runs.
                  </p>
                  <div>
                    <Button btnRef={cancelRef} onClick={cancelRun}>
                      Cancel before it runs
                    </Button>
                  </div>
                </div>
              )}

              {phase === "executed" && (
                <div className="flex flex-col gap-3">
                  <h3 ref={resultRef} tabIndex={-1} className="text-[14px] font-semibold outline-offset-4">
                    Executed · orders 1 and 2 sold
                  </h3>
                  <SendTable o1={o1} o2={o2} executed />
                  <p className="text-[13px] text-fg-2">
                    Position <span className={mono}>{n(position)}</span> shares against a{" "}
                    <span className={mono}>1,000</span> limit, {over > 0 ? "over by " : "back within the limit"}
                    {over > 0 && <span className={`${mono} text-x-fg`}>{n(over)}</span>}
                    {over > 0 && "."} Sold orders can&apos;t be recalled.
                  </p>
                  {order3Open && (
                    <p className="rounded-sm border border-dashed border-u-bd bg-u-bg p-2 text-[13px] text-u-fg">
                      Order 3 (150 shares) still has no risk check result. Nothing more is sent without a new decision
                      from you. Retry the check or reject order 3 from the orders panel.
                    </p>
                  )}
                </div>
              )}

              {phase === "rejected" && (
                <div className="flex flex-col gap-2">
                  <h3 ref={resultRef} tabIndex={-1} className="text-[14px] font-semibold outline-offset-4">
                    Rejected by {REVIEWER}
                  </h3>
                  <p className="text-[13px] text-fg-2">
                    Reason: {rejectReason ?? "none given"}. Nothing was sent. Position is still{" "}
                    <span className={mono}>1,450</span> shares, over by <span className={mono}>450</span>. The agent&apos;s
                    original proposal stays in the log.
                  </p>
                </div>
              )}
            </div>
          </section>

          <Card title="Log" aside={<span className="text-[12px] text-fg-3">Newest first</span>}>
            <ol
              role="log"
              aria-label="Activity log"
              className="relative flex flex-col gap-3 border-l border-line-default pl-4"
            >
              {log.map((e) => (
                <li key={e.id} className={`relative ${e.fresh ? "cs-enter" : ""}`}>
                  <span className="absolute top-1.5 -left-[21px] size-[9px] rounded-full border border-line-strong bg-raised" aria-hidden="true" />
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={`${mono} text-[12px] text-fg-3`}>{e.time}</span>
                    <span className="text-[12px] text-fg-2">{e.actor}</span>
                    <StateBadge state={e.state} />
                  </div>
                  <p className="mt-1 text-[13px] font-medium">{e.title}</p>
                  <p className="text-[13px] leading-[18px] text-fg-2">{e.text}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </main>
  );
}

/* ---------- Sections ---------- */

function BreachCard({ position, over }: { position: number; over: number }) {
  const scaleMax = START_POSITION;
  const limitPct = (LIMIT / scaleMax) * 100;
  const posPct = (position / scaleMax) * 100;
  return (
    <Card
      title="Position limit"
      aside={
        over > 0 ? (
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-x-fg">
            <Glyph kind="rejected" size={14} /> Over the limit
          </span>
        ) : (
          <span className="text-[12px] font-medium text-fg-2">Within the limit</span>
        )
      }
    >
      <div className="grid grid-cols-3 gap-3">
        <div>
          <Overline>Policy limit</Overline>
          <p className={`${mono} mt-1 text-[28px] leading-8 font-medium tracking-[-0.02em]`}>
            1,000<span className="ml-1 text-[13px] text-fg-3">sh</span>
          </p>
          <p className="text-[12px] text-fg-3">Risk policy maximum</p>
        </div>
        <div>
          <Overline>Position</Overline>
          <p className={`${mono} mt-1 text-[28px] leading-8 font-medium tracking-[-0.02em]`}>
            {n(position)}
            <span className="ml-1 text-[13px] text-fg-3">sh</span>
          </p>
          <p className={`${mono} text-[12px] text-fg-3`}>
            {usd(position * PRICE)} at {usd(PRICE)}
          </p>
        </div>
        <div>
          <Overline>Over the limit by</Overline>
          <p className={`${mono} mt-1 text-[28px] leading-8 font-medium tracking-[-0.02em] ${over > 0 ? "text-x-fg" : ""}`}>
            {over > 0 ? "+" : ""}
            {n(over)}
            <span className="ml-1 text-[13px] text-fg-3">sh</span>
          </p>
          <p className={`${mono} text-[12px] text-fg-3`}>
            {over > 0 ? `+${((over / LIMIT) * 100).toFixed(1)}% · ${usd(over * PRICE)}` : "No excess"}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <div
          role="img"
          aria-label={`Position ${n(position)} shares. Limit ${n(LIMIT)}. Over by ${n(over)}.`}
          className="relative h-3 overflow-hidden rounded-sm bg-inset"
        >
          <div className="absolute inset-y-0 left-0 bg-fg-3" style={{ width: `${Math.min(posPct, limitPct)}%` }} />
          {over > 0 && (
            <div
              className="absolute inset-y-0 border-y border-x-0 border-x-transparent bg-x-bg"
              style={{
                left: `${limitPct}%`,
                width: `${posPct - limitPct}%`,
                backgroundImage:
                  "repeating-linear-gradient(135deg, var(--cs-x-fg) 0 2px, transparent 2px 6px)",
                borderColor: "var(--cs-x-bd)",
              }}
            />
          )}
          <div className="absolute inset-y-0 w-0.5 bg-fg" style={{ left: `calc(${limitPct}% - 1px)` }} />
        </div>
        <div className="relative mt-1 h-4 text-[11px] text-fg-3" aria-hidden="true">
          <span className={`${mono} absolute left-0`}>0</span>
          <span className={`${mono} absolute -translate-x-1/2`} style={{ left: `${limitPct}%` }}>
            Limit 1,000
          </span>
          <span className={`${mono} absolute right-0`}>1,450</span>
        </div>
      </div>

      <p className="mt-2 text-[13px] text-fg-2">
        Position limit: <span className={mono}>1,450</span> shares against a <span className={mono}>1,000</span> limit,
        over by <span className={`${mono} text-x-fg`}>450</span>. Detected{" "}
        <span className={mono}>14:13:40</span> by Position monitor.
      </p>
    </Card>
  );
}

function FeedsCard() {
  return (
    <Card title="Data feeds" aside={<Tag>Stale · 14 min</Tag>}>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-sm border border-dashed border-u-bd bg-u-bg p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-fg">Primary exchange feed</p>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-u-fg">
              <Glyph kind="unavailable" size={14} /> Stale
            </span>
          </div>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[13px]">
            <dt className="text-fg-3">Last update</dt>
            <dd className={mono}>14:01:12</dd>
            <dt className="text-fg-3">Now</dt>
            <dd className={mono}>14:15:30</dd>
            <dt className="text-fg-3">Age</dt>
            <dd className={mono}>14 min 18 s</dd>
          </dl>
          <p className="mt-2 text-[13px] text-u-fg">Order 3&apos;s price check depends on this feed, so it has no result.</p>
        </div>
        <div className="rounded-sm border border-line-default bg-inset p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-fg">Backup feed</p>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-fg">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <circle cx="6" cy="6" r="4" fill="var(--cs-accent)" />
              </svg>
              Live
            </span>
          </div>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[13px]">
            <dt className="text-fg-3">Status</dt>
            <dd>Receiving updates</dd>
            <dt className="text-fg-3">Last update</dt>
            <dd className="text-fg-2">Not logged</dd>
          </dl>
          <p className="mt-2 text-[13px] text-fg-2">
            Live. Order 3&apos;s price check has not been run against it.
          </p>
        </div>
      </div>
    </Card>
  );
}

function OrdersCard({
  orders,
  selected,
  onSelect,
  stateOf,
  retries,
  onRetry,
  onRejectOrder3,
  busy,
  canReject3,
}: {
  orders: Order[];
  selected: 1 | 2 | 3;
  onSelect: (id: 1 | 2 | 3) => void;
  stateOf: (o: Order) => DecisionState;
  retries: number;
  onRetry: () => void;
  onRejectOrder3: () => void;
  busy: boolean;
  canReject3: boolean;
}) {
  const rowRefs = useRef<(HTMLTableRowElement | null)[]>([]);
  function onKey(e: KeyboardEvent<HTMLTableRowElement>, idx: number) {
    let next = idx;
    if (e.key === "ArrowDown") next = Math.min(2, idx + 1);
    else if (e.key === "ArrowUp") next = Math.max(0, idx - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 2;
    else return;
    e.preventDefault();
    onSelect(orders[next].id);
    rowRefs.current[next]?.focus();
  }
  const sel = orders.find((o) => o.id === selected)!;
  const total = orders.reduce((s, o) => s + o.qty, 0);
  return (
    <Card title="Proposed orders" aside={<span className="text-[12px] text-fg-3">Sell NOVA · market · select a row for its risk check</span>}>
      <div className="-mx-3 -mt-3 overflow-x-auto">
        <table role="grid" aria-label="Proposed orders" className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line-subtle text-[11px] font-medium tracking-[0.06em] text-fg-3 uppercase">
              <th scope="col" className="h-8 px-3 font-medium">Order</th>
              <th scope="col" className="px-2 text-right font-medium">Shares</th>
              <th scope="col" className="px-2 font-medium">Type</th>
              <th scope="col" className="px-2 text-right font-medium">Est. value</th>
              <th scope="col" className="px-2 font-medium">Risk check</th>
              <th scope="col" className="px-3 font-medium">Decision state</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o, i) => {
              const isSel = o.id === selected;
              const check =
                o.id === 3 ? (
                  <span className="inline-flex items-center gap-1.5 text-u-fg">
                    <Glyph kind="unavailable" size={14} /> No result
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-p-fg">
                    <CheckIcon /> Passed
                  </span>
                );
              return (
                <tr
                  key={o.id}
                  ref={(el) => {
                    rowRefs.current[i] = el;
                  }}
                  role="row"
                  tabIndex={isSel ? 0 : -1}
                  data-inset-focus
                  aria-selected={isSel}
                  onClick={() => onSelect(o.id)}
                  onKeyDown={(e) => onKey(e, i)}
                  className={`h-9 cursor-pointer border-b border-line-subtle last:border-b-0 ${isSel ? "bg-accent-subtle" : "hover:bg-overlay"}`}
                >
                  <td role="gridcell" className="px-3 font-medium">
                    Order {o.id}
                  </td>
                  <td role="gridcell" className={`${mono} px-2 text-right`}>
                    {n(o.qty)}
                    {o.qty !== o.origQty && <span className="ml-1 text-[11px] text-fg-3">was {n(o.origQty)}</span>}
                  </td>
                  <td role="gridcell" className="px-2 text-fg-2">Market</td>
                  <td role="gridcell" className={`${mono} px-2 text-right`}>
                    {val(o.qty)}
                  </td>
                  <td role="gridcell" className="px-2 text-[13px]">
                    {check}
                  </td>
                  <td role="gridcell" className="px-3">
                    <StateBadge state={stateOf(o)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-fg-3">
        <span>
          Total <span className={`${mono} text-fg-2`}>{n(total)}</span> shares · <span className={mono}>{val(total)}</span>{" "}
          <Tag>Estimated</Tag>
        </span>
        <span>Value = shares × {usd(PRICE)}. Market orders fill at the live price.</span>
      </div>

      <div className="mt-3 rounded-sm border border-line-subtle bg-inset p-3" aria-live="polite">
        {sel.id === 3 && stateOf(sel) !== "rejected" ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StateBadge state="unavailable" />
              <span className="text-[13px] text-fg-3">Risk check · order 3 · 150 shares</span>
            </div>
            <p className="text-[14px] font-medium">No decision. Order 3 has no risk check result.</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
              <dt className="text-fg-3">Why</dt>
              <dd className="text-fg-2">
                Its price check depends on the primary exchange feed, which hasn&apos;t updated since{" "}
                <span className={mono}>14:01:12</span> <Tag>Stale · 14 min</Tag>
              </dd>
              <dt className="text-fg-3">Backup feed</dt>
              <dd className="text-fg-2">Live. The price check has not been run against it.</dd>
              <dt className="text-fg-3">Status</dt>
              <dd className="text-fg-2">Nothing ran and nothing was sent. This isn&apos;t a rejection.</dd>
              <dt className="text-fg-3">Est. value</dt>
              <dd className={mono}>
                {val(sel.qty)} <Tag>Estimated</Tag>
              </dd>
            </dl>
            <p className="text-[13px] text-fg-2">
              Order 3 can&apos;t be sent until it has a result. It stays out of any approval you give.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={onRetry} disabled={busy}>
                Retry risk check{retries > 0 ? ` (tried ${retries})` : ""}
              </Button>
              <Button onClick={onRejectOrder3} disabled={!canReject3}>
                Reject order 3
              </Button>
            </div>
          </div>
        ) : sel.id === 3 ? (
          <p className="text-[13px] text-fg-2">
            <StateBadge state="rejected" /> <span className="ml-2">Order 3 rejected by {REVIEWER}. It never had a risk check result.</span>
          </p>
        ) : (
          <OrderExplanation order={sel} state={stateOf(sel)} />
        )}
      </div>
    </Card>
  );
}

function OrderExplanation({ order, state }: { order: Order; state: DecisionState }) {
  const v = order.qty * PRICE;
  const margin = MAX_ORDER_USD - v;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <StateBadge state={state} />
        <span className="text-[13px] text-fg-3">
          Risk check · order {order.id} · {n(order.qty)} shares · <span className={mono}>14:14:06</span>
        </span>
      </div>
      <p className="text-[14px] font-medium">Every rule passed · Risk check</p>
      <div className="grid grid-cols-4 gap-3">
        <Cell label="Rule" value="Max order size" plain />
        <Cell label="Limit" value={usd(MAX_ORDER_USD)} />
        <Cell label="Actual" value={usd(v)} tag="Estimated" />
        <Cell label="Margin" value={`${usd(margin)} under`} />
      </div>
      <ul className="text-[13px]">
        <li className="flex items-center gap-2 py-0.5 text-fg-2">
          <span className="inline-flex w-[88px] items-center gap-1.5 text-p-fg">
            <CheckIcon /> Passed
          </span>
          Max order size
        </li>
        <li className="flex items-center gap-2 py-0.5 text-fg-2">
          <span className="inline-flex w-[88px] items-center gap-1.5 text-p-fg">
            <CheckIcon /> Passed
          </span>
          All other rules in the policy
        </li>
      </ul>
      <p className="text-[12px] text-fg-3">
        The risk check passed this order, but it hasn&apos;t run. A person decides before anything is sent.
      </p>
    </div>
  );
}

function Cell({ label, value, plain, tag }: { label: string; value: string; plain?: boolean; tag?: string }) {
  return (
    <div>
      <Overline>{label}</Overline>
      <p className={`${plain ? "" : mono} mt-0.5 text-[14px]`}>{value}</p>
      {tag && <Tag>{tag}</Tag>}
    </div>
  );
}

function IrreversibleNote() {
  return (
    <p className="rounded-sm border border-line-default bg-inset p-2 text-[13px] text-fg">
      <strong className="font-semibold">Orders can&apos;t be recalled once they&apos;re filled.</strong> These are market
      orders: they fill at the live price, not at {usd(PRICE)}. You can cancel for 3 s after approving, until they run.
    </p>
  );
}

function SendTable({ o1, o2, executed }: { o1: Order; o2: Order; executed?: boolean }) {
  return (
    <table className="w-full text-[13px]">
      <caption className="sr-only">Orders being sent</caption>
      <tbody>
        {[o1, o2].map((o) => (
          <tr key={o.id} className="border-b border-line-subtle">
            <td className="h-7 py-1">Order {o.id}</td>
            <td className={`${mono} text-right`}>
              {executed ? "Sold " : "Sell "}
              {n(o.qty)}
            </td>
            <td className={`${mono} pl-3 text-right text-fg-2`}>{val(o.qty)}</td>
            <td className="pl-3 text-right text-[12px] text-fg-3">
              {decisionLabel(o.state) === "Sold" ? "Executed" : decisionLabel(o.state)}
            </td>
          </tr>
        ))}
        <tr>
          <td className="h-7 py-1 text-fg-3">Order 3</td>
          <td colSpan={3} className="text-right text-fg-3">
            Not sent · no risk check result
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function ReviewBody({
  o1,
  o2,
  onApprove,
  onEdit,
  onReject,
  editBtnRef,
  afterPosition,
  afterOver,
  order3Rejected,
}: {
  o1: Order;
  o2: Order;
  onApprove: () => void;
  onEdit: () => void;
  onReject: () => void;
  editBtnRef: React.Ref<HTMLButtonElement>;
  afterPosition: number;
  afterOver: number;
  order3Rejected: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-sm bg-inset p-2">
        <Overline>Approving sends</Overline>
        <SendTable o1={o1} o2={o2} />
        <p className="mt-2 text-[13px] text-fg-2">
          Position after: <span className={mono}>{n(afterPosition)}</span> shares against a{" "}
          <span className={mono}>1,000</span> limit, still over by{" "}
          <span className={`${mono} text-x-fg`}>{n(afterOver)}</span>. Order 3 {order3Rejected ? "was rejected" : "is not part of this approval"}.
        </p>
      </div>
      <IrreversibleNote />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={onApprove}>
          Approve orders 1 and 2
        </Button>
        <Button btnRef={editBtnRef} onClick={onEdit}>
          Edit before running
        </Button>
        <Button onClick={onReject}>Reject…</Button>
      </div>
    </div>
  );
}

function QtyField({
  label,
  value,
  onChange,
  parsed,
  inputRef,
  from,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  parsed: { qty: number | null; error: string | null };
  inputRef?: React.Ref<HTMLInputElement>;
  from: number;
}) {
  const id = label.replace(/\s+/g, "-").toLowerCase();
  const errId = `${id}-err`;
  const changed = parsed.qty !== null && parsed.qty !== from;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <input
          id={id}
          ref={inputRef}
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!parsed.error}
          aria-describedby={parsed.error ? errId : undefined}
          className={`${mono} h-8 w-28 rounded-sm border bg-inset px-2 text-right text-[14px] text-fg ${parsed.error ? "border-x-bd" : "border-line-strong"}`}
        />
        <span className={`${mono} text-[13px] text-fg-2`}>
          {parsed.qty !== null && !parsed.error ? `${val(parsed.qty)} of ${usd(MAX_ORDER_USD)} max` : ""}
        </span>
        {changed && !parsed.error && (
          <span className={`${mono} inline-flex items-center gap-1 text-[12px] text-fg-3`}>
            <Glyph kind="edited" size={12} /> {n(from)} → {n(parsed.qty!)}
          </span>
        )}
      </div>
      {parsed.error && (
        <p id={errId} className="flex items-start gap-1.5 text-[12px] text-x-fg">
          <Glyph kind="rejected" size={14} />
          {parsed.error}
        </p>
      )}
    </div>
  );
}

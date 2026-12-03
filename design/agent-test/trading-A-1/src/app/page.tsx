"use client";

import { useEffect, useRef, useState } from "react";

const TICKER = "NOVA";
const LIMIT = 1000;
const START_POS = 1450;
const REF_PRICE = 82.4; // last price used for the proposal
const BACKUP_PRICE = 82.41; // live backup feed
const MAX_ORDER = 15000;
const NOW = "14:15:30";
const STALE_SINCE = "14:01:12";
const STALE_FOR = "14 min 18 s";

type Check = "pass" | "fail" | "none" | "edited";
type Status = "proposed" | "sent" | "rejected";
type Order = {
  id: number;
  qty: number;
  check: Check;
  via: "primary" | "backup";
  note?: string;
  status: Status;
};
type LogEntry = { t: string; kind: "system" | "agent" | "risk" | "feed" | "reviewer"; text: string };

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const num = (n: number) => n.toLocaleString("en-US");

const INITIAL_ORDERS: Order[] = [
  { id: 1, qty: 150, check: "pass", via: "primary", status: "proposed" },
  { id: 2, qty: 150, check: "pass", via: "primary", status: "proposed" },
  {
    id: 3,
    qty: 150,
    check: "none",
    via: "primary",
    note: "Price check could not run: it depends on the primary exchange feed, which is stale.",
    status: "proposed",
  },
];

const INITIAL_LOG: LogEntry[] = [
  { t: "14:14:48", kind: "system", text: "Limit breach detected: NOVA position 1,450 sh vs limit 1,000 sh (450 over)." },
  { t: "14:14:55", kind: "agent", text: "Strategy agent proposed scale-out: sell 450 NOVA as 3 market orders of 150 sh." },
  { t: "14:15:02", kind: "risk", text: "Risk check: order 1 passed all rules (≈ $12,360)." },
  { t: "14:15:02", kind: "risk", text: "Risk check: order 2 passed all rules (≈ $12,360)." },
  { t: "14:15:02", kind: "risk", text: "Risk check: order 3 has NO RESULT — price check needs the primary feed." },
  { t: "14:15:02", kind: "feed", text: `Stale feed detected: primary exchange feed last updated ${STALE_SINCE}. Backup feed is live.` },
];

const KIND_LABEL: Record<LogEntry["kind"], string> = {
  system: "System",
  agent: "Agent",
  risk: "Risk check",
  feed: "Data feed",
  reviewer: "Reviewer",
};
const KIND_STYLE: Record<LogEntry["kind"], string> = {
  system: "text-red-300 border-red-500/40",
  agent: "text-sky-300 border-sky-500/40",
  risk: "text-zinc-300 border-zinc-500/40",
  feed: "text-amber-300 border-amber-500/40",
  reviewer: "text-emerald-300 border-emerald-500/40",
};

function clock(step: number) {
  const s = 30 + step * 4;
  return `14:${15 + Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function Page() {
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [log, setLog] = useState<LogEntry[]>(INITIAL_LOG);
  const [confirm, setConfirm] = useState<null | "send" | "reject">(null);
  const [announce, setAnnounce] = useState("");
  const step = useRef(0);
  const backRef = useRef<HTMLButtonElement>(null);
  const logEnd = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (confirm) backRef.current?.focus();
  }, [confirm]);
  useEffect(() => {
    logEnd.current?.scrollTo({ top: logEnd.current.scrollHeight });
  }, [log]);

  const addLog = (kind: LogEntry["kind"], text: string) => {
    step.current += 1;
    setLog((l) => [...l, { t: clock(step.current), kind, text }]);
    setAnnounce(text);
  };

  const sent = orders.filter((o) => o.status === "sent").reduce((a, o) => a + o.qty, 0);
  const position = START_POS - sent;
  const over = Math.max(0, position - LIMIT);
  const sendable = orders.filter((o) => o.status === "proposed" && o.check === "pass" && o.qty > 0);
  const sendQty = sendable.reduce((a, o) => a + o.qty, 0);
  const sendVal = sendQty * REF_PRICE;
  const open = orders.filter((o) => o.status === "proposed");
  const blocked = open.filter((o) => !sendable.includes(o));
  const after = position - sendQty;
  const overAfter = Math.max(0, after - LIMIT);
  const done = open.length === 0;

  const patch = (id: number, p: Partial<Order>) =>
    setOrders((os) => os.map((o) => (o.id === id ? { ...o, ...p } : o)));

  const setQty = (o: Order, raw: string) => {
    const qty = Math.max(0, Math.min(START_POS, Math.floor(Number(raw) || 0)));
    if (qty === o.qty) return;
    setConfirm(null);
    patch(o.id, {
      qty,
      check: "edited",
      via: "primary",
      note: "Quantity changed by reviewer. The earlier result no longer applies; re-run the check.",
    });
    addLog("reviewer", `Order ${o.id} quantity changed ${o.qty} → ${qty} sh. Previous check result voided.`);
  };

  const recheck = (o: Order) => {
    setConfirm(null);
    const val = o.qty * BACKUP_PRICE;
    if (o.qty === 0) return;
    if (val > MAX_ORDER) {
      patch(o.id, { check: "fail", via: "backup", note: `Max order size exceeded: ${usd(val)} > ${usd(MAX_ORDER)}.` });
      addLog("risk", `Order ${o.id} re-checked on backup feed: FAILED, ${usd(val)} exceeds ${usd(MAX_ORDER)} max order size.`);
    } else {
      patch(o.id, {
        check: "pass",
        via: "backup",
        note: `Passed on backup feed price $${BACKUP_PRICE.toFixed(2)} (${usd(val)}). Primary feed was not used.`,
      });
      addLog("risk", `Order ${o.id} re-checked on backup feed ($${BACKUP_PRICE.toFixed(2)}): passed (${usd(val)}).`);
    }
  };

  const doSend = () => {
    const ids = sendable.map((o) => o.id);
    setOrders((os) => os.map((o) => (ids.includes(o.id) ? { ...o, status: "sent" } : o)));
    addLog(
      "reviewer",
      `Approved and sent order${ids.length > 1 ? "s" : ""} ${ids.join(", ")} (${num(sendQty)} sh market). Not recallable once filled.`,
    );
    setConfirm(null);
  };

  const doReject = () => {
    setOrders((os) => os.map((o) => (o.status === "proposed" ? { ...o, status: "rejected" } : o)));
    addLog("reviewer", `Rejected remaining scale-out (${num(open.reduce((a, o) => a + o.qty, 0))} sh). Nothing further sent. Position stays ${num(position)} sh.`);
    setConfirm(null);
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-200 font-sans text-[14px] leading-snug">
      <div className="mx-auto max-w-[1440px] px-8 py-6">
        <header className="flex items-end justify-between border-b border-zinc-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-zinc-400">Simulated trading · Risk review · fictional data</p>
            <h1 className="mt-1 text-2xl font-semibold text-zinc-50">
              {TICKER} position-limit breach <span className="text-zinc-400 font-normal">— scale-out awaiting review</span>
            </h1>
          </div>
          <p className="font-mono text-sm text-zinc-400">Now {NOW}</p>
        </header>

        <p role="status" aria-live="polite" className="sr-only">{announce}</p>

        {/* Breach summary */}
        <section aria-labelledby="breach-h" className="mt-5 rounded-lg border border-zinc-800 bg-zinc-900 p-5">
          <h2 id="breach-h" className="sr-only">Breach</h2>
          <div className="grid grid-cols-[repeat(4,auto)_1fr] items-center gap-x-12">
            <Stat label="Policy limit" value={`${num(LIMIT)} sh`} />
            <Stat label="Current position" value={`${num(position)} sh`} sub={usd(position * REF_PRICE) + ` @ $${REF_PRICE.toFixed(2)}`} />
            <Stat
              label="Over limit by"
              value={over > 0 ? `${num(over)} sh` : "Within limit"}
              sub={over > 0 ? `${usd(over * REF_PRICE)} excess` : undefined}
              tone={over > 0 ? "bad" : "ok"}
              icon={over > 0 ? "▲" : "✓"}
            />
            <Stat
              label="If sent as it stands"
              value={`${num(after)} sh`}
              sub={overAfter > 0 ? `still ${num(overAfter)} sh over` : "back within limit"}
              tone={overAfter > 0 ? "warn" : "ok"}
            />
            <PositionBar position={position} after={after} />
          </div>
        </section>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)_440px] gap-5">
          <div className="space-y-5">
            {/* Orders */}
            <section aria-labelledby="orders-h" className="rounded-lg border border-zinc-800 bg-zinc-900">
              <div className="flex items-baseline justify-between px-5 pt-4">
                <h2 id="orders-h" className="text-base font-semibold text-zinc-50">Proposed orders and risk check</h2>
                <p className="text-xs text-zinc-400">Sell {TICKER} · market · max order size {usd(MAX_ORDER)}</p>
              </div>
              <ul className="mt-3 divide-y divide-zinc-800 border-t border-zinc-800">
                {orders.map((o) => (
                  <OrderRow key={o.id} o={o} onQty={(v) => setQty(o, v)} onRecheck={() => recheck(o)} />
                ))}
              </ul>
            </section>

            {/* Feeds */}
            <section aria-labelledby="feeds-h" className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
              <h2 id="feeds-h" className="text-base font-semibold text-zinc-50">Data feeds</h2>
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div className="rounded-md border border-amber-500/60 bg-amber-500/10 p-4">
                  <p className="flex items-center gap-2 font-semibold text-amber-300">
                    <span aria-hidden>⚠</span> Primary exchange feed — STALE
                  </p>
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                    <dt className="text-zinc-400">Last update</dt>
                    <dd className="font-mono">{STALE_SINCE}</dd>
                    <dt className="text-zinc-400">Silent for</dt>
                    <dd className="font-mono">{STALE_FOR} (as of {NOW})</dd>
                    <dt className="text-zinc-400">Affects</dt>
                    <dd>Order 3 price check (no result). Any price from this feed is out of date.</dd>
                  </dl>
                </div>
                <div className="rounded-md border border-emerald-500/50 bg-emerald-500/10 p-4">
                  <p className="flex items-center gap-2 font-semibold text-emerald-300">
                    <span aria-hidden>●</span> Backup feed — LIVE
                  </p>
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                    <dt className="text-zinc-400">Last update</dt>
                    <dd className="font-mono">14:15:29</dd>
                    <dt className="text-zinc-400">NOVA last</dt>
                    <dd className="font-mono">${BACKUP_PRICE.toFixed(2)}</dd>
                    <dt className="text-zinc-400">Note</dt>
                    <dd>Not what the risk check used. Re-running on it is a reviewer decision and is logged.</dd>
                  </dl>
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-5">
            {/* Decision */}
            <section aria-labelledby="decision-h" className="rounded-lg border border-zinc-700 bg-zinc-900 p-5">
              <h2 id="decision-h" className="text-base font-semibold text-zinc-50">Decision</h2>
              {done ? (
                <p className="mt-3 rounded-md bg-zinc-800 p-3">
                  Review complete. {sent > 0 ? `${num(sent)} sh sent.` : "Nothing was sent."} Position is {num(position)} sh
                  {over > 0 ? ` — still ${num(over)} sh over the limit; a new proposal is needed.` : ", within limit."}
                </p>
              ) : (
                <>
                  <div className="mt-3 rounded-md bg-zinc-800 p-3 text-sm">
                    <p>
                      <span className="font-semibold text-zinc-50">Ready to send:</span>{" "}
                      {sendable.length > 0
                        ? `${sendable.map((o) => `order ${o.id}`).join(", ")} — ${num(sendQty)} sh, ≈ ${usd(sendVal)}`
                        : "nothing — no order has a passing check"}
                    </p>
                    {blocked.length > 0 && (
                      <p className="mt-1 text-amber-300">
                        <span aria-hidden>⚠ </span>
                        Held back: {blocked.map((o) => `order ${o.id}`).join(", ")} (no passing check). They will not be sent.
                      </p>
                    )}
                    {overAfter > 0 && sendable.length > 0 && (
                      <p className="mt-1 text-zinc-300">Position would still be {num(overAfter)} sh over the limit.</p>
                    )}
                  </div>

                  {confirm === null && (
                    <div className="mt-4 flex flex-col gap-2">
                      <button
                        disabled={sendable.length === 0}
                        onClick={() => setConfirm("send")}
                        className="rounded-md bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                      >
                        Approve {sendable.length > 0 ? `${sendable.length} checked order${sendable.length > 1 ? "s" : ""}` : "(none ready)"}…
                      </button>
                      <button
                        onClick={() => setConfirm("reject")}
                        className="rounded-md border border-red-500/60 px-4 py-2.5 font-semibold text-red-300 hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                      >
                        Reject scale-out…
                      </button>
                      <p className="text-xs text-zinc-400">
                        To change: edit a quantity or re-run order 3&apos;s check in the table. Nothing is sent until you confirm.
                      </p>
                    </div>
                  )}

                  {confirm === "send" && (
                    <div role="alertdialog" aria-labelledby="c-h" aria-describedby="c-d" className="mt-4 rounded-md border border-amber-500/60 bg-amber-500/10 p-4">
                      <p id="c-h" className="font-semibold text-amber-200">Send {num(sendQty)} sh at market?</p>
                      <p id="c-d" className="mt-1 text-sm">
                        Orders {sendable.map((o) => o.id).join(", ")} go out immediately. <strong>Once filled they cannot be recalled.</strong>
                        {blocked.length > 0 && ` ${blocked.map((o) => `Order ${o.id}`).join(", ")} will not be sent.`}
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button onClick={doSend} className="rounded-md bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
                          Send now
                        </button>
                        <button ref={backRef} onClick={() => setConfirm(null)} className="rounded-md border border-zinc-500 px-4 py-2 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
                          Go back
                        </button>
                      </div>
                    </div>
                  )}

                  {confirm === "reject" && (
                    <div role="alertdialog" aria-labelledby="r-h" className="mt-4 rounded-md border border-red-500/60 bg-red-500/10 p-4">
                      <p id="r-h" className="font-semibold text-red-200">Reject the remaining scale-out?</p>
                      <p className="mt-1 text-sm">
                        No further orders are sent. Position stays {num(position)} sh ({num(over)} over) until a new proposal is made.
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button onClick={doReject} className="rounded-md bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
                          Reject
                        </button>
                        <button ref={backRef} onClick={() => setConfirm(null)} className="rounded-md border border-zinc-500 px-4 py-2 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
                          Go back
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Log */}
            <section aria-labelledby="log-h" className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
              <h2 id="log-h" className="text-base font-semibold text-zinc-50">Activity log</h2>
              <ol ref={logEnd} tabIndex={0} aria-label="Activity log, oldest first" className="mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1 focus-visible:outline-2 focus-visible:outline-sky-300">
                {log.map((e, i) => (
                  <li key={i} className="grid grid-cols-[62px_84px_1fr] gap-2 text-[13px]">
                    <time className="font-mono text-zinc-400">{e.t}</time>
                    <span className={`h-fit rounded border px-1.5 py-0.5 text-center text-[11px] ${KIND_STYLE[e.kind]}`}>{KIND_LABEL[e.kind]}</span>
                    <span>{e.text}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

function Stat({ label, value, sub, tone, icon }: { label: string; value: string; sub?: string; tone?: "bad" | "warn" | "ok"; icon?: string }) {
  const c = tone === "bad" ? "text-red-400" : tone === "warn" ? "text-amber-300" : tone === "ok" ? "text-emerald-300" : "text-zinc-50";
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-zinc-400">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${c}`}>
        {icon && <span aria-hidden className="mr-1 text-lg">{icon}</span>}
        {value}
      </p>
      {sub && <p className="text-xs text-zinc-400">{sub}</p>}
    </div>
  );
}

function PositionBar({ position, after }: { position: number; after: number }) {
  const max = START_POS;
  const pct = (n: number) => `${(Math.max(0, n) / max) * 100}%`;
  return (
    <div className="min-w-0" role="img" aria-label={`Position ${position} shares, limit ${LIMIT}, projected ${after}`}>
      <div className="relative h-4 rounded bg-zinc-800">
        <div className="absolute inset-y-0 left-0 rounded-l bg-zinc-500" style={{ width: pct(Math.min(position, LIMIT)) }} />
        {position > LIMIT && (
          <div className="absolute inset-y-0 bg-red-500" style={{ left: pct(LIMIT), width: `calc(${pct(position)} - ${pct(LIMIT)})` }} />
        )}
        <div className="absolute -inset-y-1 w-0.5 bg-zinc-50" style={{ left: pct(LIMIT) }} />
        {after !== position && <div className="absolute -inset-y-1 w-0.5 border-l-2 border-dashed border-sky-300" style={{ left: pct(after) }} />}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-zinc-400">
        <span>0</span>
        <span>▍ limit {num(LIMIT)} (white)</span>
        <span>{after !== position ? "┆ after send (blue) · " : ""}{num(position)}</span>
      </div>
    </div>
  );
}

function OrderRow({ o, onQty, onRecheck }: { o: Order; onQty: (v: string) => void; onRecheck: () => void }) {
  const locked = o.status !== "proposed";
  const val = o.qty * REF_PRICE;
  const badge =
    o.status === "sent"
      ? { t: "SENT", c: "border-sky-400/60 text-sky-300", i: "➤" }
      : o.status === "rejected"
        ? { t: "REJECTED", c: "border-zinc-500 text-zinc-300", i: "✕" }
        : o.check === "pass"
          ? { t: o.via === "backup" ? "PASS (BACKUP FEED)" : "PASS", c: "border-emerald-500/60 text-emerald-300", i: "✓" }
          : o.check === "fail"
            ? { t: "FAIL", c: "border-red-500/60 text-red-300", i: "✕" }
            : o.check === "edited"
              ? { t: "NEEDS RE-CHECK", c: "border-amber-500/60 text-amber-300", i: "⚠" }
              : { t: "NO RESULT", c: "border-amber-500/60 text-amber-300", i: "?" };
  return (
    <li className="grid grid-cols-[110px_150px_120px_1fr_auto] items-start gap-4 px-5 py-4">
      <div>
        <p className="font-semibold text-zinc-50">Order {o.id}</p>
        <p className="text-xs text-zinc-400">Sell · market</p>
      </div>
      <div>
        <label htmlFor={`q${o.id}`} className="text-xs text-zinc-400">Shares</label>
        <input
          id={`q${o.id}`}
          type="number"
          min={0}
          max={START_POS}
          step={10}
          value={o.qty}
          disabled={locked}
          onChange={(e) => onQty(e.target.value)}
          className="mt-0.5 w-full rounded border border-zinc-600 bg-zinc-950 px-2 py-1.5 font-mono tabular-nums disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-sky-300"
        />
      </div>
      <div>
        <p className="text-xs text-zinc-400">Est. value</p>
        <p className={`mt-1.5 font-mono tabular-nums ${val > MAX_ORDER ? "text-red-300" : ""}`}>≈ {usd(val)}</p>
      </div>
      <div>
        <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-semibold ${badge.c}`}>
          <span aria-hidden>{badge.i}</span>
          {badge.t}
        </span>
        <div className="mt-1.5 text-[13px] text-zinc-300">
          {o.status === "sent" ? (
            <p>Sent to market. Cannot be recalled once filled.</p>
          ) : o.status === "rejected" ? (
            <p>Not sent.</p>
          ) : o.note ? (
            <p>{o.note}</p>
          ) : (
            <ul className="space-y-0.5">
              <li><span className="text-emerald-300" aria-hidden>✓ </span>Max order size ≤ {usd(MAX_ORDER)}</li>
              <li><span className="text-emerald-300" aria-hidden>✓ </span>All other rules passed (primary feed, before it went stale)</li>
            </ul>
          )}
        </div>
      </div>
      <div className="w-[190px] text-right">
        {!locked && o.check !== "pass" && o.qty > 0 && (
          <button
            onClick={onRecheck}
            className="rounded-md border border-zinc-500 px-3 py-1.5 text-sm hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          >
            Re-run check on backup feed
          </button>
        )}
      </div>
    </li>
  );
}

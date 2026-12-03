"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const PRICE = 82.4;
const LIMIT = 1000;
const START_POS = 1450;
const MAX_ORDER_USD = 15000;
const NOW0 = 14 * 3600 + 15 * 60 + 30; // 14:15:30
const PRIMARY_LAST = 14 * 3600 + 1 * 60 + 12; // 14:01:12

type Check = "pass" | "fail" | "none" | "unchecked";
type Status = "proposed" | "sent" | "rejected";
type Order = {
  id: number;
  qty: number;
  check: Check;
  note: string;
  status: Status;
  selected: boolean;
};
type LogEntry = { t: string; kind: "info" | "warn" | "action"; text: string; who: string };

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const num = (n: number) => n.toLocaleString("en-US");
const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((x) => String(x).padStart(2, "0")).join(":");
};
const ago = (s: number) => `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;

const INITIAL_ORDERS: Order[] = [
  { id: 1, qty: 150, check: "pass", note: "All rules passed", status: "proposed", selected: true },
  { id: 2, qty: 150, check: "pass", note: "All rules passed", status: "proposed", selected: true },
  {
    id: 3,
    qty: 150,
    check: "none",
    note: "No result. The price check needs the primary exchange feed, which is stale.",
    status: "proposed",
    selected: false,
  },
];

const INITIAL_LOG: LogEntry[] = [
  { t: "14:14:02", who: "Position monitor", kind: "warn", text: "Limit breach detected: NOVA position 1,450 sh vs limit 1,000 sh (450 over)." },
  { t: "14:14:20", who: "Strategy agent", kind: "info", text: "Proposed scale-out: sell 450 NOVA as 3 market orders of 150 sh (about $12,360 each)." },
  { t: "14:14:41", who: "Risk check", kind: "info", text: "Order 1 passed all rules. Order 2 passed all rules." },
  { t: "14:14:41", who: "Risk check", kind: "warn", text: "Order 3: no result. Price check could not run because the primary feed is stale." },
  { t: "14:14:41", who: "Feed monitor", kind: "warn", text: "Primary exchange feed stale since 14:01:12. Backup feed is live." },
];

function Pill({ tone, children }: { tone: "ok" | "warn" | "bad" | "mute"; children: React.ReactNode }) {
  const c = {
    ok: "bg-emerald-950 text-emerald-300 border-emerald-700",
    warn: "bg-amber-950 text-amber-300 border-amber-600",
    bad: "bg-red-950 text-red-300 border-red-700",
    mute: "bg-slate-800 text-slate-300 border-slate-600",
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-semibold ${c}`}>
      {children}
    </span>
  );
}

const btn =
  "rounded-md border px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:opacity-40";
const btnNeutral = `${btn} border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700`;
const btnPrimary = `${btn} border-sky-500 bg-sky-600 text-white hover:bg-sky-500`;
const btnDanger = `${btn} border-red-700 bg-red-950 text-red-200 hover:bg-red-900`;

export default function Page() {
  const [elapsed, setElapsed] = useState(0);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [log, setLog] = useState<LogEntry[]>(INITIAL_LOG);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [confirming, setConfirming] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const elapsedRef = useRef(0);

  useEffect(() => {
    const i = setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
    }, 1000);
    return () => clearInterval(i);
  }, []);
  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
  }, [confirming]);

  const now = NOW0 + elapsed;
  const addLog = (kind: LogEntry["kind"], text: string) =>
    setLog((l) => [...l, { t: clock(NOW0 + elapsedRef.current), who: "Risk reviewer", kind, text }]);

  const sentQty = orders.filter((o) => o.status === "sent").reduce((a, o) => a + o.qty, 0);
  const position = START_POS - sentQty;
  const over = Math.max(0, position - LIMIT);
  const toSend = orders.filter((o) => o.status === "proposed" && o.selected && o.check === "pass");
  const toSendQty = toSend.reduce((a, o) => a + o.qty, 0);
  const projected = position - toSendQty;
  const projOver = Math.max(0, projected - LIMIT);
  const pending = orders.filter((o) => o.status === "proposed");
  const needCheck = pending.filter((o) => o.check === "none" || o.check === "unchecked");
  const done = pending.length === 0;
  const proposedTotal = pending.reduce((a, o) => a + o.qty, 0);

  const secsStale = now - PRIMARY_LAST;
  const maxShares = Math.floor(MAX_ORDER_USD / PRICE);

  const toggle = (id: number) =>
    setOrders((os) => os.map((o) => (o.id === id ? { ...o, selected: !o.selected } : o)));

  const startEdit = () => {
    setConfirming(false);
    setDraft(Object.fromEntries(pending.map((o) => [o.id, String(o.qty)])));
    setEditing(true);
  };
  const draftErr = (o: Order) => {
    const v = Number(draft[o.id]);
    if (!Number.isInteger(v) || v < 1) return "Whole shares, at least 1";
    if (v > START_POS) return "More than the position";
    return "";
  };
  const hasDraftErr = pending.some((o) => draftErr(o));
  const applyEdit = () => {
    const changes: string[] = [];
    setOrders((os) =>
      os.map((o) => {
        if (o.status !== "proposed") return o;
        const v = Number(draft[o.id]);
        if (v === o.qty) return o;
        changes.push(`order ${o.id}: ${o.qty} to ${v} sh`);
        return { ...o, qty: v, check: "unchecked", note: "Quantity changed. Risk check must be re-run.", selected: false };
      }),
    );
    if (changes.length) addLog("action", `Reviewer changed the proposal (${changes.join("; ")}). Affected orders need a new risk check.`);
    else addLog("action", "Reviewer opened edit and made no changes.");
    setEditing(false);
  };

  const rerun = () => {
    const ids = needCheck.map((o) => o.id);
    setOrders((os) =>
      os.map((o) => {
        if (!ids.includes(o.id)) return o;
        const val = o.qty * PRICE;
        if (val > MAX_ORDER_USD)
          return { ...o, check: "fail", note: `Fails max order size: ${usd(val)} exceeds ${usd(MAX_ORDER_USD)}.`, selected: false };
        return { ...o, check: "pass", note: "Re-checked against the live backup feed: all rules passed.", selected: true };
      }),
    );
    addLog("action", `Reviewer re-ran the risk check for order${ids.length > 1 ? "s" : ""} ${ids.join(", ")} using the live backup feed (primary feed still stale).`);
  };

  const send = () => {
    const ids = toSend.map((o) => o.id);
    setOrders((os) => os.map((o) => (ids.includes(o.id) ? { ...o, status: "sent" } : o)));
    addLog("action", `Reviewer approved and sent ${ids.length} order${ids.length > 1 ? "s" : ""} (${ids.map((i) => `#${i}`).join(", ")}), ${num(toSendQty)} sh at market. Cannot be recalled.`);
    setConfirming(false);
    setOutcome(`Sent ${num(toSendQty)} sh. Unsent orders are still waiting for your decision.`);
  };

  const rejectAll = () => {
    setOrders((os) => os.map((o) => (o.status === "proposed" ? { ...o, status: "rejected" } : o)));
    addLog("action", `Reviewer rejected the remaining scale-out (${num(proposedTotal)} sh). Nothing further sent. Position stays ${num(position)} sh, ${num(over)} over the limit.`);
    setConfirming(false);
    setEditing(false);
    setOutcome("Remaining orders rejected. Nothing else will be sent. The breach is still open.");
  };

  const logOrdered = useMemo(() => [...log].reverse(), [log]);
  const pct = (n: number) => `${Math.min(100, (n / 1500) * 100)}%`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <header className="flex items-center justify-between border-b border-slate-800 px-8 py-4">
        <div className="flex items-baseline gap-4">
          <h1 className="text-xl font-semibold text-white">NOVA position-limit breach</h1>
          <span className="text-sm text-slate-400">Scale-out review · simulated trading, fictional data</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="font-mono text-slate-300">Now {clock(now)}</span>
          {done ? <Pill tone="mute">Decision recorded</Pill> : <Pill tone="warn">Awaiting your decision · nothing sent yet</Pill>}
        </div>
      </header>

      <main className="grid grid-cols-[minmax(0,1fr)_440px] gap-6 px-8 py-6">
        <div className="flex flex-col gap-6">
          {/* Breach */}
          <section aria-labelledby="breach" className="rounded-lg border border-red-900 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <h2 id="breach" className="text-base font-semibold text-white">Breach</h2>
              {over > 0 ? <Pill tone="bad">▲ {num(over)} sh over limit</Pill> : <Pill tone="ok">Within limit</Pill>}
            </div>
            <dl className="mt-4 grid grid-cols-4 gap-4">
              {[
                ["Policy limit", `${num(LIMIT)} sh`],
                [sentQty ? "Position now" : "Position", `${num(position)} sh`],
                ["Over limit by", `${num(over)} sh`],
                ["Position value", `${usd(position * PRICE)} @ $${PRICE.toFixed(2)}`],
              ].map(([k, v], i) => (
                <div key={k}>
                  <dt className="text-xs uppercase tracking-wide text-slate-400">{k}</dt>
                  <dd className={`mt-1 font-mono text-2xl ${i === 2 && over > 0 ? "text-red-300" : "text-white"}`}>{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5" role="img" aria-label={`Position ${num(position)} shares, limit ${num(LIMIT)}, projected after selected orders ${num(projected)}`}>
              <div className="relative h-4 rounded bg-slate-800">
                <div className="absolute inset-y-0 left-0 rounded-l bg-sky-600" style={{ width: pct(Math.min(position, LIMIT)) }} />
                <div className="absolute inset-y-0 bg-red-600" style={{ left: pct(LIMIT), width: `calc(${pct(position)} - ${pct(LIMIT)})`, display: over > 0 ? "block" : "none" }} />
                <div className="absolute -inset-y-1 w-0.5 bg-white" style={{ left: pct(LIMIT) }} />
                {toSendQty > 0 && (
                  <div className="absolute -bottom-1.5 h-1.5 w-0.5 bg-emerald-400" style={{ left: pct(projected) }} />
                )}
              </div>
              <div className="relative mt-2 h-4 font-mono text-xs text-slate-400">
                <span className="absolute left-0">0</span>
                <span className="absolute -translate-x-1/2 text-white" style={{ left: pct(LIMIT) }}>limit 1,000</span>
                <span className="absolute -translate-x-1/2" style={{ left: pct(position) }}>{num(position)}</span>
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-300">
              {toSendQty > 0 ? (
                <>
                  If you send the {toSend.length} selected order{toSend.length > 1 ? "s" : ""} ({num(toSendQty)} sh), position becomes{" "}
                  <b className="font-mono text-white">{num(projected)} sh</b>
                  {projOver > 0 ? <>, still <b className="text-red-300">{num(projOver)} sh over the limit</b>.</> : <>, back within the limit.</>}
                </>
              ) : (
                <>No orders are selected to send. Position would stay at {num(position)} sh.</>
              )}
            </p>
          </section>

          {/* Orders */}
          <section aria-labelledby="orders" className="rounded-lg border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <h2 id="orders" className="text-base font-semibold text-white">Proposed scale-out: sell {num(proposedTotal || 450)} NOVA at market</h2>
              <span className="text-xs text-slate-400">Max order size {usd(MAX_ORDER_USD)} (about {maxShares} sh at ${PRICE.toFixed(2)})</span>
            </div>
            <table className="mt-4 w-full text-left text-sm">
              <caption className="sr-only">Proposed orders and risk check results</caption>
              <thead className="text-xs uppercase tracking-wide text-slate-400">
                <tr className="border-b border-slate-800">
                  <th className="w-20 py-2 pr-2 font-medium">Send</th>
                  <th className="py-2 pr-2 font-medium">Order</th>
                  <th className="py-2 pr-2 text-right font-medium">Shares</th>
                  <th className="py-2 pr-4 text-right font-medium">Est. value</th>
                  <th className="py-2 font-medium">Risk check result</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const canSelect = o.status === "proposed" && o.check === "pass" && !editing;
                  return (
                    <tr key={o.id} className={`border-b border-slate-800 align-top ${o.status !== "proposed" ? "opacity-70" : ""}`}>
                      <td className="py-3 pr-2">
                        <input
                          type="checkbox"
                          className="h-5 w-5 accent-sky-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:opacity-30"
                          checked={o.selected && canSelect}
                          disabled={!canSelect}
                          onChange={() => toggle(o.id)}
                          aria-label={`Include order ${o.id} in send`}
                        />
                      </td>
                      <td className="py-3 pr-2">
                        <div className="font-medium text-white">#{o.id} · Sell NOVA</div>
                        <div className="text-xs text-slate-400">Market</div>
                      </td>
                      <td className="py-3 pr-2 text-right font-mono">
                        {editing && o.status === "proposed" ? (
                          <div>
                            <input
                              inputMode="numeric"
                              value={draft[o.id] ?? ""}
                              onChange={(e) => setDraft({ ...draft, [o.id]: e.target.value })}
                              aria-label={`Shares for order ${o.id}`}
                              aria-invalid={!!draftErr(o)}
                              className="w-24 rounded border border-slate-600 bg-slate-950 px-2 py-1 text-right text-white focus-visible:outline-2 focus-visible:outline-sky-400"
                            />
                            {draftErr(o) && <div className="mt-1 text-xs text-red-300">{draftErr(o)}</div>}
                          </div>
                        ) : (
                          num(o.qty)
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono">{usd(o.qty * PRICE)}</td>
                      <td className="py-3">
                        {o.status === "sent" && <Pill tone="mute">Sent · cannot be recalled</Pill>}
                        {o.status === "rejected" && <Pill tone="mute">Rejected · not sent</Pill>}
                        {o.status === "proposed" && (
                          <>
                            {o.check === "pass" && <Pill tone="ok">✓ Pass</Pill>}
                            {o.check === "fail" && <Pill tone="bad">✕ Fail</Pill>}
                            {o.check === "none" && <Pill tone="warn">⚠ No result</Pill>}
                            {o.check === "unchecked" && <Pill tone="warn">⚠ Not re-checked</Pill>}
                            <p className="mt-1 max-w-md text-xs text-slate-300">{o.note}</p>
                            {o.check === "none" && (
                              <p className="mt-1 max-w-md text-xs text-amber-200">
                                Not a pass and not a fail. The order cannot be sent until it has a result.
                              </p>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {needCheck.length > 0 && !editing && (
              <div className="mt-4 flex items-center justify-between gap-4 rounded-md border border-amber-700 bg-amber-950/50 p-3">
                <p className="text-sm text-amber-100">
                  Order{needCheck.length > 1 ? "s" : ""} {needCheck.map((o) => o.id).join(", ")} {needCheck.length > 1 ? "have" : "has"} no valid check. You can re-run it against the live backup feed. Waiting for the primary feed is the other option.
                </p>
                <button className={btnNeutral} onClick={rerun}>Re-run check on backup feed</button>
              </div>
            )}
          </section>

          {/* Feeds */}
          <section aria-labelledby="feeds" className="rounded-lg border border-slate-800 bg-slate-900 p-5">
            <h2 id="feeds" className="text-base font-semibold text-white">Data feeds</h2>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div className="rounded-md border border-amber-700 bg-amber-950/40 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-white">Primary exchange feed</span>
                  <Pill tone="warn">⚠ STALE</Pill>
                </div>
                <p className="mt-2 text-sm text-slate-200">
                  Last update <span className="font-mono">{clock(PRIMARY_LAST)}</span>, <span className="font-mono">{ago(secsStale)}</span> ago.
                </p>
                <p className="mt-1 text-xs text-slate-300">Affects: order 3 price check (no result). Orders 1 and 2 were checked.</p>
              </div>
              <div className="rounded-md border border-emerald-800 bg-emerald-950/30 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-white">Backup feed</span>
                  <Pill tone="ok">● LIVE</Pill>
                </div>
                <p className="mt-2 text-sm text-slate-200">Updating now. Mark price <span className="font-mono">${PRICE.toFixed(2)}</span>.</p>
                <p className="mt-1 text-xs text-slate-300">Can be used to re-run order 3&apos;s check at your request.</p>
              </div>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          {/* Decision */}
          <section aria-labelledby="decision" className="rounded-lg border border-sky-900 bg-slate-900 p-5">
            <h2 id="decision" className="text-base font-semibold text-white">Your decision</h2>
            {done ? (
              <p className="mt-3 text-sm text-slate-300">{outcome ?? "No orders remain."}</p>
            ) : (
              <>
                <p className="mt-2 text-sm text-slate-300">Nothing is sent until you approve. Filled orders cannot be recalled.</p>
                {outcome && <p role="status" className="mt-2 text-sm text-emerald-300">{outcome}</p>}
                {editing ? (
                  <div className="mt-4">
                    {Object.keys(draft).length > 0 && (
                      <p className="mb-3 text-xs text-slate-400">
                        Edit shares in the table. Changed orders lose their check result and must be re-checked. Total proposed: {num(pending.reduce((a, o) => a + (Number(draft[o.id]) || 0), 0))} sh (overage {num(over)}).
                      </p>
                    )}
                    <div className="flex gap-2">
                      <button className={btnPrimary} onClick={applyEdit} disabled={hasDraftErr}>Apply changes</button>
                      <button className={btnNeutral} onClick={() => setEditing(false)}>Cancel</button>
                    </div>
                  </div>
                ) : confirming ? (
                  <div role="alertdialog" aria-labelledby="cf" className="mt-4 rounded-md border border-red-700 bg-red-950/40 p-4">
                    <p id="cf" className="text-sm font-semibold text-white">Confirm: send for real?</p>
                    <ul className="mt-2 space-y-1 font-mono text-sm text-slate-100">
                      {toSend.map((o) => (
                        <li key={o.id}>#{o.id} sell {num(o.qty)} NOVA at market, about {usd(o.qty * PRICE)}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-sm text-red-200">Once filled, these orders cannot be recalled.</p>
                    <p className="mt-1 text-sm text-slate-200">
                      Position after: {num(projected)} sh{projOver > 0 ? `, still ${num(projOver)} over the limit` : ", within the limit"}.
                      {pending.length > toSend.length && ` ${pending.length - toSend.length} order(s) stay unsent.`}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button ref={cancelRef} className={btnNeutral} onClick={() => setConfirming(false)}>Go back</button>
                      <button className={btnDanger} onClick={send}>Send {toSend.length} order{toSend.length > 1 ? "s" : ""} now</button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col gap-2">
                    <button className={btnPrimary} disabled={toSend.length === 0} onClick={() => { setOutcome(null); setConfirming(true); }}>
                      Approve {toSend.length > 0 ? `${toSend.length} checked order${toSend.length > 1 ? "s" : ""} (${num(toSendQty)} sh)` : "(no order selected)"}…
                    </button>
                    {needCheck.length > 0 && toSend.length > 0 && (
                      <p className="text-xs text-amber-200">
                        Order{needCheck.length > 1 ? "s" : ""} {needCheck.map((o) => o.id).join(", ")} will not be sent: no valid risk check.
                      </p>
                    )}
                    <button className={btnNeutral} onClick={startEdit}>Change quantities…</button>
                    <button className={btnDanger} onClick={rejectAll}>Reject remaining scale-out</button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Log */}
          <section aria-labelledby="log" className="rounded-lg border border-slate-800 bg-slate-900 p-5">
            <h2 id="log" className="text-base font-semibold text-white">Activity log</h2>
            <ol className="mt-3 space-y-3" aria-live="polite">
              {logOrdered.map((e, i) => (
                <li key={log.length - i} className="grid grid-cols-[64px_1fr] gap-3 text-sm">
                  <time className="font-mono text-xs text-slate-400">{e.t}</time>
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span aria-hidden className={e.kind === "warn" ? "text-amber-400" : e.kind === "action" ? "text-sky-400" : "text-slate-500"}>
                        {e.kind === "warn" ? "▲" : e.kind === "action" ? "◆" : "●"}
                      </span>
                      {e.who}
                    </div>
                    <p className="text-slate-100">{e.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
    </div>
  );
}

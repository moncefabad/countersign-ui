"use client";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { QualifierTag } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DataFreshness } from "@/components/ui/data-freshness";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DiffView } from "@/components/ui/diff-view";
import { ExplanationCard } from "@/components/ui/explanation-card";
import { Input } from "@/components/ui/input";
import { MetricTile } from "@/components/ui/metric-tile";
import { ReviewPanel } from "@/components/ui/review-panel";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { money, person } from "@/lib/decision";

/* All data is fictional. NOVA is a synthetic ticker. */
const SAM = person("Sam Reyes");
const LIMIT = 1000;
const START_POSITION = 1450;
const PRICE = 82.4;
const MAX_ORDER = 15000;
const MAX_ORDER_SHARES = Math.floor(MAX_ORDER / PRICE); // 182
const sh = (n: number) => n.toLocaleString("en-US");

type Check = "passed" | "unavailable";
type Order = { id: number; qty: number; proposedQty: number; check: Check; viaBackup?: boolean; sent: boolean };
type Phase = "review" | "approved" | "executed" | "rejected";

const INITIAL_ORDERS: Order[] = [
  { id: 1, qty: 150, proposedQty: 150, check: "passed", sent: false },
  { id: 2, qty: 150, proposedQty: 150, check: "passed", sent: false },
  { id: 3, qty: 150, proposedQty: 150, check: "unavailable", sent: false },
];

const INITIAL_LOG: TimelineEntry[] = [
  { id: "l1", state: "needs-review", label: "Breach detected", summary: "position limit · 1,450 shares against a 1,000 limit, over by 450", meta: "Position monitor · time not logged" },
  { id: "l2", state: "proposed", summary: "Scale out: sell 450 NOVA as 3 orders of 150, at market", meta: "Strategy agent · time not logged" },
  { id: "l3", state: "approved", label: "Approved · order 1", summary: "max order size · $12,360 against a $15,000 limit", meta: "Risk check · time not logged", amount: "$12,360" },
  { id: "l4", state: "approved", label: "Approved · order 2", summary: "max order size · $12,360 against a $15,000 limit", meta: "Risk check · time not logged", amount: "$12,360" },
  { id: "l5", state: "unavailable", label: "Unavailable · no decision · order 3", summary: "price check needs the primary exchange feed, which is stale. This isn't a rejection.", meta: "Risk check · time not logged", amount: "$12,360" },
  { id: "l6", state: "unavailable", label: "Primary exchange feed stale", summary: "last update 14:01:12, 14 min before 14:15:30. Backup feed is live.", meta: "Feed monitor · time not logged" },
];

const orderValue = (o: Order) => o.qty * PRICE;
const ids = (os: Order[]) => (os.length === 1 ? `order ${os[0].id}` : `orders ${os.map((o) => o.id).join(" and ")}`);
const uid = () => `e${Math.random().toString(36).slice(2, 8)}`;

export function ScaleOutScreen() {
  const [orders, setOrders] = React.useState<Order[]>(INITIAL_ORDERS);
  const [phase, setPhase] = React.useState<Phase>("review");
  const [round, setRound] = React.useState(1);
  const [editing, setEditing] = React.useState(false);
  const [edited, setEdited] = React.useState(false);
  const [selected, setSelected] = React.useState("3");
  const [log, setLog] = React.useState<TimelineEntry[]>(INITIAL_LOG);
  const [signedAt, setSignedAt] = React.useState("");
  const [rejectInfo, setRejectInfo] = React.useState({ at: "", reason: "" });
  const [resultText, setResultText] = React.useState("");
  const [drawFor, setDrawFor] = React.useState<string | undefined>();
  const [batch, setBatch] = React.useState<Order[]>([]);
  const t0 = React.useRef<number | null>(null);

  // Simulated clock: starts at 14:15:30, the moment shown on screen.
  const now = () => {
    t0.current ??= Date.now();
    const s = 14 * 3600 + 15 * 60 + 30 + Math.floor((Date.now() - t0.current) / 1000);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
  };
  const addLog = (...e: TimelineEntry[]) => setLog((l) => [...l, ...e]);

  const position = START_POSITION - orders.filter((o) => o.sent).reduce((n, o) => n + o.qty, 0);
  const over = Math.max(0, position - LIMIT);
  const pending = orders.filter((o) => !o.sent && o.qty > 0 && o.check === "passed");
  const unchecked = orders.filter((o) => !o.sent && o.qty > 0 && o.check === "unavailable");
  const pendingQty = pending.reduce((n, o) => n + o.qty, 0);
  const pendingValue = pending.reduce((n, o) => n + orderValue(o), 0);
  const shown = phase === "approved" || phase === "executed" ? batch : pending;
  const shownQty = shown.reduce((n, o) => n + o.qty, 0);
  const after = position - (phase === "review" ? pendingQty : 0);
  const afterOver = Math.max(0, after - LIMIT);

  // ---- actions ----
  const approve = () => {
    const t = now();
    const id = uid();
    setBatch(pending);
    setSignedAt(t);
    setPhase("approved");
    setDrawFor(id);
    addLog({ id, kind: "countersigned", state: edited ? "edited" : "approved", signedBy: SAM, time: t, summary: `Sends ${ids(pending)} · ${sh(pendingQty)} NOVA at market, after a 3 s countdown.`, amount: money(pendingValue) });
  };
  const cancel = () => {
    setPhase("review");
    addLog({ id: uid(), state: "needs-review", label: "Approval cancelled before it ran", summary: "Nothing was sent.", actor: SAM.name, time: now() });
  };
  const run = () => {
    const t = now();
    const sentIds = new Set(batch.map((o) => o.id));
    setOrders((os) => os.map((o) => (sentIds.has(o.id) ? { ...o, sent: true } : o)));
    setPhase("executed");
    setResultText(`Ran at ${t}. ${ids(batch)} sent at market, ${sh(batch.reduce((n, o) => n + o.qty, 0))} NOVA in total. Filled orders can't be recalled.`);
    addLog(...batch.map<TimelineEntry>((o) => ({ id: uid(), state: "executed", trade: "sell", summary: `Order ${o.id} · sell ${sh(o.qty)} NOVA at market`, actor: "Order router", time: t, amount: money(orderValue(o)) })));
  };
  const reject = (reason: string) => {
    const t = now();
    setPhase("rejected");
    setRejectInfo({ at: t, reason });
    addLog({ id: uid(), state: "rejected", summary: `Scale-out rejected${reason ? ` · ${reason}` : ""}. Nothing was sent.`, actor: SAM.name, time: t });
  };
  const checkOnBackup = () => {
    const o3 = orders.find((o) => o.id === 3)!;
    setOrders((os) => os.map((o) => (o.id === 3 ? { ...o, check: "passed", viaBackup: true } : o)));
    if (phase === "executed") {
      setPhase("review");
      setRound((r) => r + 1);
      setEdited(false);
    }
    addLog({ id: uid(), state: "approved", label: "Approved · order 3", summary: `price check re-run on the backup feed · ${money(orderValue(o3))} against a $15,000 limit`, actor: "Risk check", time: now(), amount: money(orderValue(o3)) });
  };
  const saveEdits = (qtys: Record<number, number>) => {
    const changes = orders.filter((o) => !o.sent && qtys[o.id] !== undefined && qtys[o.id] !== o.qty);
    setOrders((os) => os.map((o) => (qtys[o.id] !== undefined && !o.sent ? { ...o, qty: qtys[o.id] } : o)));
    setEditing(false);
    if (!changes.length) return;
    setEdited(true);
    addLog({ id: uid(), state: "proposed", label: "Proposal edited", summary: changes.map((o) => `order ${o.id}: ${sh(o.qty)} → ${sh(qtys[o.id])} shares`).join("; ") + ". Not approved yet.", actor: SAM.name, time: now() });
  };

  // ---- derived copy ----
  const banner =
    phase === "rejected"
      ? { state: "cancelled" as const, summary: `Scale-out rejected by ${SAM.name}. Nothing was sent. Position is still ${sh(position)} shares, ${sh(over)} over the limit.` }
      : phase === "executed" && unchecked.length > 0
        ? { state: "completed-errors" as const, summary: `Completed with errors · ${unchecked.length} order had no risk review because the primary exchange feed is stale (1 fault, 0 rejections). Position is ${sh(position)} shares${over ? `, ${sh(over)} over the limit` : ""}.` }
        : phase === "executed"
          ? { state: "completed" as const, summary: `Scale-out sent. Position is ${sh(position)} shares${over ? `, ${sh(over)} over the limit` : ", at the limit"}.` }
          : { state: "waiting" as const, summary: unchecked.length ? `Nothing has been sent. ${unchecked.length} order has no risk result because the primary exchange feed is stale. Your decision is needed.` : "Nothing has been sent. Every proposed order has a risk result. Your decision is needed." };

  const columns: Column<Order>[] = [
    { key: "order", header: "Order", kind: "mono", width: 90, value: (o) => `Order ${o.id}` },
    { key: "side", header: "Side", kind: "text", width: 120, value: () => "Sell · market" },
    { key: "qty", header: "Quantity", kind: "numeric", width: 130, value: (o) => (o.qty !== o.proposedQty ? `${sh(o.qty)} (was ${sh(o.proposedQty)})` : sh(o.qty)) },
    { key: "value", header: "Est. value", kind: "numeric", width: 110, value: (o) => money(orderValue(o)) },
    { key: "check", header: "Risk check", kind: "decision", width: 230, value: (o) => (o.check === "passed" ? { state: "approved", label: "Approved" } : { state: "unavailable", label: "Unavailable · no decision" }) },
    { key: "status", header: "Order status", kind: "text", width: 160, value: (o) => (o.sent ? "Sold" : phase === "rejected" ? "Rejected · not sent" : o.qty === 0 ? "Dropped" : o.check === "passed" ? (phase === "approved" ? "Approved · sending" : "Not sent · awaiting you") : "Not sent · no result") },
  ];

  const sel = orders.find((o) => String(o.id) === selected) ?? orders[2];
  const subject = `Order ${sel.id} · SELL ${sh(sel.qty)} NOVA at market`;
  const locked = phase === "approved" || phase === "rejected" || sel.sent;

  const reviewCopy = {
    title: `Sell ${sh(shownQty)} NOVA at market (${shown.length ? ids(shown) : "no orders"})`,
    explanation: `Needs review · position limit. ${sh(position)} shares against a ${sh(LIMIT)} limit, over by ${sh(over)}. ${unchecked.length ? "Order 3 has no risk result and is held back." : "Every order has a risk result."}`,
    consequence:
      phase === "rejected"
        ? `Nothing was sent. Position remains ${sh(position)} shares, ${sh(over)} over the limit.`
        : `Approve sends ${pending.length} sell ${pending.length === 1 ? "order" : "orders"} at market, ${sh(pendingQty)} NOVA, once. Orders can't be recalled once they're filled.${unchecked.length ? " Order 3 is not sent while it has no risk result." : ""}`,
  };

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-cs-5 px-cs-8 py-cs-6">
      <header className="flex flex-wrap items-center justify-between gap-cs-3">
        <div className="flex flex-col gap-cs-1">
          <h1 className="text-heading-1 text-text-primary">NOVA position-limit breach</h1>
          <p className="text-body-m text-text-secondary">Review the strategy agent’s scale-out. Nothing is sent until you approve.</p>
        </div>
        <QualifierTag qualifier="simulated" text="Simulated · synthetic ticker" />
      </header>

      <RunStatusBanner state={banner.state} summary={banner.summary} />

      <div className="grid grid-cols-[minmax(0,1fr)_480px] items-start gap-cs-6">
        <div className="flex min-w-0 flex-col gap-cs-5">
          <section aria-labelledby="breach-h" className="flex flex-col gap-cs-3">
            <h2 id="breach-h" className="text-heading-3 text-text-primary">The breach</h2>
            <div className="grid grid-cols-3 gap-cs-3">
              <MetricTile label="Risk policy limit" value={`${sh(LIMIT)} shares`} delta="Position limit for NOVA" />
              <MetricTile label="Current position" value={`${sh(position)} shares`} delta={`${money(position * PRICE)} at ${money(PRICE)}`} qualifier={{ qualifier: "estimated", text: "Estimated at $82.40" }} />
              <MetricTile label={over ? "Over the limit" : "Within the limit"} value={over ? `+${sh(over)} shares` : "0 shares"} delta={over ? `${((over / LIMIT) * 100).toFixed(1)}% over · ${money(over * PRICE)}` : "At the limit"} />
            </div>
          </section>

          <section aria-labelledby="orders-h" className="flex flex-col gap-cs-3">
            <div className="flex items-baseline justify-between gap-cs-3">
              <h2 id="orders-h" className="text-heading-3 text-text-primary">Proposed scale-out</h2>
              <span className="text-body-s text-text-tertiary">Strategy agent · sell {sh(orders.reduce((n, o) => n + o.proposedQty, 0))} NOVA at market · values estimated at {money(PRICE)}</span>
            </div>
            <DataTable
              label="Proposed orders and risk check results"
              width="fill"
              columns={columns}
              rows={orders}
              rowKey={(o) => String(o.id)}
              selectedKey={selected}
              onSelect={setSelected}
              footer={`${orders.length} orders · ${orders.filter((o) => o.check === "passed").length} with a risk result · ${orders.filter((o) => o.check === "unavailable").length} without`}
            />
            {sel.check === "passed" ? (
              <ExplanationCard
                titleAs="h3"
                outcome="approved"
                subject={subject}
                time={sel.viaBackup ? "re-run on backup feed" : "time not logged"}
                title={`Approved by Risk check · max order size${sel.viaBackup ? " (backup feed)" : ""}`}
                cells={{
                  rule: { value: "max_order_size", sub: "per order" },
                  limit: { value: money(MAX_ORDER), sub: "per order" },
                  actual: { value: money(orderValue(sel)), sub: `${sh(sel.qty)} × ${money(PRICE)}` },
                  margin: { value: `−${money(MAX_ORDER - orderValue(sel))}`, sub: `${(((MAX_ORDER - orderValue(sel)) / MAX_ORDER) * 100).toFixed(1)}% under the limit`, tone: "under" },
                }}
                checks={[
                  { name: "1 · Max order size", detail: `${money(orderValue(sel))} against ${money(MAX_ORDER)}`, result: "passed" },
                  { name: "2 · All other rules", detail: sel.viaBackup ? "Price check ran on the backup feed" : "Passed in the original risk check", result: "passed" },
                ]}
              />
            ) : (
              <ExplanationCard
                titleAs="h3"
                outcome="unavailable"
                subject={subject}
                time="now 14:15:30"
                explanation="No decision. The price check for order 3 depends on the primary exchange feed, last updated 14:01:12 (14 min ago), so it couldn't run and nothing was sent. This isn't a rejection. The backup feed is live."
                note="Without a result, order 3 isn't sent when you approve. You can re-run its price check on the backup feed, or edit it out."
                actions={<Button variant="secondary" label="Re-run order 3 check on backup feed" disabled={locked} onClick={checkOnBackup} />}
              />
            )}
          </section>

          <Card surface="raised" region title="Data feeds" titleAs="h2">
            <div className="grid grid-cols-2 gap-cs-3">
              <div className="flex flex-col gap-cs-1-5 rounded-sm bg-surface-inset p-cs-3 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
                <span className="text-label-m text-text-primary">Primary exchange feed</span>
                <DataFreshness status="stale" time="14:01:12" age="14 min" detail="Last update 14:01:12; it is now 14:15:30" />
                <p className="text-body-s text-text-secondary">Order 3’s price check depends on this feed, so it has no result. Orders 1 and 2 passed.</p>
              </div>
              <div className="flex flex-col gap-cs-1-5 rounded-sm bg-surface-inset p-cs-3 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
                <span className="text-label-m text-text-primary">Backup feed</span>
                <DataFreshness status="live" time="14:15:30" />
                <p className="text-body-s text-text-secondary">Still live. Order 3’s price check can be re-run on it.</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-cs-5">
          {editing ? (
            <EditPanel orders={orders.filter((o) => !o.sent)} position={position} onSave={saveEdits} onDiscard={() => setEditing(false)} />
          ) : (
            <ReviewPanel
              key={`r${round}`}
              titleAs="h2"
              state={phase === "approved" ? "approved" : phase === "executed" ? "executed" : phase === "rejected" ? "rejected" : "needs-review"}
              edited={edited}
              actor="Strategy agent"
              time="proposal"
              title={reviewCopy.title}
              explanation={phase === "executed" ? `Scale-out sent for ${ids(batch)}. Position is now ${sh(position)} shares${over ? `, ${sh(over)} over the limit` : ", at the limit"}.${unchecked.length ? " Order 3 was not sent: it still has no risk result." : ""}` : reviewCopy.explanation}
              details={
                phase === "review"
                  ? [
                      { key: "Sends", value: `${pending.map((o) => `#${o.id} · ${sh(o.qty)}`).join("  ") || "Nothing"} · ${money(pendingValue)} est.` },
                      { key: "Held back", value: unchecked.length ? `Order ${unchecked.map((o) => o.id).join(", ")} · no risk result` : "None" },
                      { key: "Position after", value: `${sh(after)} shares · ${afterOver ? `${sh(afterOver)} still over` : "within the limit"}` },
                    ]
                  : undefined
              }
              toolCall={phase === "executed" ? undefined : { name: "orders.submit", input: { symbol: "NOVA", side: "sell", type: "market", orders: shown.map((o) => ({ order: o.id, quantity: o.qty })) } }}
              consequence={reviewCopy.consequence}
              signedBy={SAM}
              signedAt={signedAt}
              countdown={3}
              result={resultText}
              diff={edited ? <DiffView surface="flat" editedBy={SAM.name} editedAt={signedAt} fields={orders.map((o) => ({ field: `Order ${o.id} quantity`, before: sh(o.proposedQty), after: sh(o.qty) }))} /> : undefined}
              rejectedBy={SAM.name}
              rejectedAt={rejectInfo.at}
              rejectReason={rejectInfo.reason}
              onApprove={approve}
              onEdit={() => setEditing(true)}
              onReject={reject}
              onCancel={cancel}
              onRun={run}
              className="max-w-none"
            />
          )}

          <DecisionTimeline titleAs="h2" title="Log" entries={log} count={`${log.length} entries`} drawSignatureFor={drawFor} />
        </div>
      </div>
    </main>
  );
}

function EditPanel({ orders, position, onSave, onDiscard }: { orders: Order[]; position: number; onSave: (q: Record<number, number>) => void; onDiscard: () => void }) {
  const [vals, setVals] = React.useState<Record<number, string>>(() => Object.fromEntries(orders.map((o) => [o.id, String(o.qty)])));
  const err = (o: Order) => {
    const raw = vals[o.id]?.trim() ?? "";
    if (!/^\d+$/.test(raw)) return "Enter a whole number of shares, 0 or more.";
    if (Number(raw) > MAX_ORDER_SHARES) return `Over the ${money(MAX_ORDER)} max order size. Enter ${MAX_ORDER_SHARES} or fewer.`;
    return undefined;
  };
  const parsed = orders.map((o) => (err(o) ? 0 : Number(vals[o.id])));
  const total = parsed.reduce((a, b) => a + b, 0);
  const checkedQty = orders.reduce((n, o, i) => n + (o.check === "passed" ? parsed[i] : 0), 0);
  const problem = orders.some((o) => err(o))
    ? "Fix the quantities marked above."
    : total > position
      ? `Total ${sh(total)} is more than the position of ${sh(position)}.`
      : checkedQty === 0
        ? "At least one order with a risk result needs a quantity above 0."
        : undefined;
  const firstRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => firstRef.current?.focus(), []);
  return (
    <section aria-labelledby="edit-h" className="flex flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-5 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]" onKeyDown={(e) => { if (e.key === "Escape") onDiscard(); }}>
      <h2 id="edit-h" className="text-heading-3 text-text-primary">Edit before running</h2>
      <p className="text-body-m text-text-secondary">Change the quantity of each order. Use 0 to drop an order. The original proposal stays in the log.</p>
      {orders.map((o, i) => (
        <Input
          key={o.id}
          ref={i === 0 ? firstRef : undefined}
          label={`Order ${o.id} quantity`}
          suffix="shares"
          inputMode="numeric"
          value={vals[o.id]}
          onChange={(e) => setVals((v) => ({ ...v, [o.id]: e.target.value }))}
          error={err(o)}
          hint={o.check === "passed" ? `Proposed ${sh(o.proposedQty)} · max ${MAX_ORDER_SHARES} shares under the ${money(MAX_ORDER)} cap` : `Proposed ${sh(o.proposedQty)} · no risk result, so it can't be sent yet`}
        />
      ))}
      <p className="text-caption text-text-tertiary">Position after sending the orders that have a risk result: {sh(position - checkedQty)} shares against a {sh(LIMIT)} limit.</p>
      {problem ? <p role="alert" className="text-body-s text-text-secondary">{problem}</p> : null}
      <div className="flex flex-wrap gap-cs-2">
        <Button variant="primary" label="Save changes" aria-disabled={problem ? true : undefined} className={problem ? "cursor-not-allowed opacity-60" : undefined} onClick={() => { if (!problem) onSave(Object.fromEntries(orders.map((o, i) => [o.id, parsed[i]]))); }} />
        <Button variant="secondary" label="Discard changes" onClick={onDiscard} />
      </div>
      <p className="text-caption text-text-tertiary">Saving doesn't send anything. You approve the edited orders in the next step.</p>
    </section>
  );
}

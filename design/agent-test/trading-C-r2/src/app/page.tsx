"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { QualifierTag } from "@/components/ui/badge";
import { DataFreshness } from "@/components/ui/data-freshness";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DiffView } from "@/components/ui/diff-view";
import { ExplanationCard } from "@/components/ui/explanation-card";
import { MetricTile } from "@/components/ui/metric-tile";
import { ReviewPanel } from "@/components/ui/review-panel";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { money, person } from "@/lib/decision";

/* ---------- fictional data ---------- */

const REVIEWER = person("Risk reviewer");
const PRICE = 82.4;
const LIMIT = 1000;
const START_POSITION = 1450;
const PROPOSED_QTY = 150;
const STALE_SINCE = "14:01:12";
const START_CLOCK = 14 * 3600 + 15 * 60 + 30; // 14:15:30
const STALE_CLOCK = 14 * 3600 + 1 * 60 + 12;

type Order = { id: 1 | 2 | 3; qty: number; check: "passed" | "none"; sent: boolean };
type Phase = "needs-review" | "approved" | "executed" | "rejected";

const INITIAL_ORDERS: Order[] = [
  { id: 1, qty: PROPOSED_QTY, check: "passed", sent: false },
  { id: 2, qty: PROPOSED_QTY, check: "passed", sent: false },
  { id: 3, qty: PROPOSED_QTY, check: "none", sent: false },
];

const INITIAL_LOG: TimelineEntry[] = [
  { id: "l1", state: "needs-review", label: "Breach detected", actor: "Position monitor", time: "14:15:02", summary: "position limit · 1,450 sh against a 1,000 sh limit, over by 450 sh ($37,080)" },
  { id: "l2", state: "proposed", actor: "Strategy agent", time: "14:15:09", summary: "Scale out: sell 450 NOVA as 3 market orders of 150 sh (about $12,360 each)", amount: "$37,080" },
  { id: "l3", state: "approved", actor: "Risk check", time: "14:15:18", summary: "Order 1 · max order size · $12,360 against a $15,000 limit, under by $2,640" },
  { id: "l4", state: "approved", actor: "Risk check", time: "14:15:19", summary: "Order 2 · max order size · $12,360 against a $15,000 limit, under by $2,640" },
  { id: "l5", state: "unavailable", actor: "Risk check", time: "14:15:21", summary: "Order 3 · price check has no result: it needs the primary exchange feed, which is stale. This isn't a rejection." },
  { id: "l6", state: "unavailable", label: "Stale feed detected", actor: "Feed monitor", time: "14:15:21", summary: "Primary exchange feed last updated " + STALE_SINCE + ". Backup feed is live." },
];

const fmtClock = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
};
const sh = (n: number) => n.toLocaleString("en-US") + " sh";

/* ---------- page ---------- */

export default function Page() {
  const [clock, setClock] = React.useState(START_CLOCK);
  const [phase, setPhase] = React.useState<Phase>("needs-review");
  const [orders, setOrders] = React.useState<Order[]>(INITIAL_ORDERS);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState<Record<number, string>>({ 1: "150", 2: "150" });
  const [edited, setEdited] = React.useState(false);
  const [log, setLog] = React.useState<TimelineEntry[]>(INITIAL_LOG);
  const [selectedOrder, setSelectedOrder] = React.useState("3");
  const [signId, setSignId] = React.useState<string | undefined>();
  const [rejectInfo, setRejectInfo] = React.useState({ at: "", reason: "" });
  const [resultText, setResultText] = React.useState("");
  const reviewRef = React.useRef<HTMLDivElement>(null);
  const seq = React.useRef(0);

  React.useEffect(() => {
    const t = window.setInterval(() => setClock((c) => c + 1), 1000);
    return () => window.clearInterval(t);
  }, []);

  const now = fmtClock(clock);
  const staleMin = Math.floor((clock - STALE_CLOCK) / 60);
  const append = (e: Record<string, unknown>) => {
    const id = "a" + ++seq.current;
    setLog((l) => [...l, { ...e, id } as TimelineEntry]);
    return id;
  };

  const checked = orders.filter((o) => o.check === "passed");
  const sendQty = checked.reduce((a, o) => a + o.qty, 0);
  const sentQty = orders.filter((o) => o.sent).reduce((a, o) => a + o.qty, 0);
  const position = START_POSITION - sentQty;
  const over = position - LIMIT;
  const overAfterSend = START_POSITION - sendQty - LIMIT;
  const sendList = checked.map((o) => o.id).join(" and ");
  const title = "Sell " + sendQty.toLocaleString("en-US") + " NOVA at market (orders " + sendList + ")";

  /* ----- actions ----- */
  const approve = () => {
    const id = append({
      kind: "countersigned", state: edited ? "edited" : "approved", signedBy: REVIEWER, time: now,
      summary: title + ". Order 3 is not sent.", amount: money(sendQty * PRICE),
    });
    setSignId(id);
    setPhase("approved");
  };
  const cancel = () => {
    append({ state: "held", actor: REVIEWER.name, time: now, summary: "Approval cancelled before sending. Nothing was sent." });
    setPhase("needs-review");
  };
  const run = () => {
    if (phase !== "approved") return;
    setOrders((os) => os.map((o) => (o.check === "passed" ? { ...o, sent: true } : o)));
    for (const o of checked) {
      append({ state: "executed", trade: "sell", actor: "Execution", time: now, summary: "Order " + o.id + " · sold " + o.qty + " NOVA at market, filled", amount: money(o.qty * PRICE) });
    }
    setResultText(
      "Sent at " + now + ". Sold " + sendQty + " NOVA in orders " + sendList + ". Order 3 wasn't sent. Position is " +
        (START_POSITION - sendQty).toLocaleString("en-US") + " sh, " + overAfterSend + " sh over the limit. Filled orders can't be recalled.",
    );
    setPhase("executed");
  };
  const reject = (reason: string) => {
    const r = reason.trim();
    append({ state: "rejected", actor: REVIEWER.name, time: now, summary: "Scale-out rejected. Nothing was sent; position stays 1,450 sh, 450 sh over the limit." + (r ? " Reason: " + r : "") });
    setRejectInfo({ at: now, reason: r });
    setPhase("rejected");
  };

  /* ----- edit ----- */
  const parsed = (id: number) => (/^\d+$/.test(draft[id] ?? "") ? Number(draft[id]) : NaN);
  const draftError = (id: number) => {
    const n = parsed(id);
    if (Number.isNaN(n) || n < 1) return "Enter a whole number of shares, 1 or more.";
    if (n > PROPOSED_QTY) return "The risk check passed orders of up to 150 sh ($12,360). A larger order has no check result. Enter 150 or fewer.";
    return undefined;
  };
  const draftInvalid = Boolean(draftError(1) || draftError(2));
  const backToReview = () => window.setTimeout(() => reviewRef.current?.focus(), 0);
  const saveEdit = () => {
    if (draftInvalid) return;
    const q1 = parsed(1);
    const q2 = parsed(2);
    setOrders((os) => os.map((o) => (o.id === 1 ? { ...o, qty: q1 } : o.id === 2 ? { ...o, qty: q2 } : o)));
    setEdited(q1 !== PROPOSED_QTY || q2 !== PROPOSED_QTY);
    setEditing(false);
    backToReview();
  };
  const discardEdit = () => {
    setEditing(false);
    backToReview();
  };

  /* ----- table ----- */
  const columns: Column<Order>[] = [
    { key: "id", header: "Order", kind: "mono", width: 80, value: (o) => "Order " + o.id },
    { key: "qty", header: "Sell at market", kind: "mono", width: 160, value: (o) => (o.qty !== PROPOSED_QTY ? sh(o.qty) + " (was 150)" : sh(o.qty)) },
    { key: "val", header: "Est. value", kind: "numeric", width: 100, value: (o) => money(o.qty * PRICE) },
    {
      key: "check", header: "Risk check result", kind: "decision", width: 220,
      value: (o) => (o.check === "passed" ? { state: "approved", label: "Approved" } : { state: "unavailable", label: "Unavailable · no decision" }),
    },
    {
      key: "status", header: "Order status", kind: "decision",
      value: (o) => (o.sent ? { state: "executed", label: "Sold" } : phase === "rejected" ? { state: "rejected", label: "Rejected" } : { state: "proposed", label: "Proposed" }),
    },
  ];

  const sel = orders.find((o) => String(o.id) === selectedOrder) ?? orders[2];

  const banner =
    phase === "needs-review" ? (
      <RunStatusBanner state="waiting" summary="1 scale-out needs your decision. Orders 1 and 2 have risk check results; order 3 has none. Nothing has been sent."
        action={{ label: "Go to review", variant: "secondary", onClick: () => reviewRef.current?.focus() }} />
    ) : phase === "approved" ? (
      <RunStatusBanner state="waiting" summary="Approved. Orders 1 and 2 send in 3 s unless you cancel." />
    ) : phase === "executed" ? (
      <RunStatusBanner state="completed-errors" summary="Completed with errors · 1 order had no risk check because the primary exchange feed was stale. It was not sent." />
    ) : (
      <RunStatusBanner state="cancelled" summary="You rejected the scale-out. Nothing was sent." />
    );

  return (
    <main className="flex w-full flex-col gap-cs-4 p-cs-6">
      <header className="flex items-end justify-between gap-cs-4">
        <div className="flex flex-col gap-cs-1">
          <h1 className="text-heading-2">NOVA position-limit breach</h1>
          <p className="text-body-m text-text-secondary">The strategy agent proposes to scale out 450 shares. Review before anything is sent.</p>
        </div>
        <div className="flex items-center gap-cs-3">
          <QualifierTag qualifier="simulated" />
          <span className="font-mono text-data-s text-text-secondary">Now {now}</span>
        </div>
      </header>

      {banner}

      <div className="flex items-start gap-cs-6">
        {/* left: the breach, the orders, the feeds */}
        <div className="flex min-w-0 flex-1 flex-col gap-cs-5">
          <section aria-labelledby="breach-h" className="flex flex-col gap-cs-2">
            <h2 id="breach-h" className="text-heading-4">Limit breach</h2>
            <div className="grid grid-cols-3 gap-cs-3">
              <MetricTile label="Position limit" value={sh(LIMIT)} delta="risk policy" />
              <MetricTile
                label="Position" value={sh(position)}
                delta={sentQty ? "was " + sh(START_POSITION) + " · " + money(position * PRICE) : money(position * PRICE) + " at $82.40"}
                qualifier={{ qualifier: "simulated" }}
              />
              <MetricTile label="Over the limit" value={"+" + sh(over)} delta={((over / LIMIT) * 100).toFixed(1) + "% over · " + money(over * PRICE)} />
            </div>
          </section>

          <section aria-labelledby="orders-h" className="flex flex-col gap-cs-2">
            <h2 id="orders-h" className="text-heading-4">Proposed orders and risk check results</h2>
            <DataTable<Order>
              label="Proposed scale-out orders" width="fill" columns={columns} rows={orders} rowKey={(o) => String(o.id)}
              selectedKey={selectedOrder} onSelect={setSelectedOrder}
              footer={"3 orders · 450 sh proposed · " + sh(sendQty) + " would be sent"}
            />
          </section>

          <section aria-labelledby="why-h" className="flex flex-col gap-cs-2">
            <h2 id="why-h" className="text-heading-4">Order {sel.id}: why it has this result</h2>
            {sel.check === "passed" ? (
              <ExplanationCard
                titleAs="h3" outcome="approved" subject={"Order " + sel.id + " · SELL 150 NOVA at market"} time={sel.id === 1 ? "14:15:18" : "14:15:19"}
                title="Approved by Risk check · max order size"
                cells={{
                  rule: { value: "max order size", sub: "per order" },
                  limit: { value: "$15,000", sub: "per order" },
                  actual: { value: "$12,360", sub: "150 × $82.40" },
                  margin: { value: "−$2,640", sub: "17.6% under the limit", tone: "under" },
                }}
                checks={[
                  { name: "Max order size", detail: "$12,360 against $15,000", result: "passed" },
                  { name: "Every other rule", detail: "all passed", result: "passed" },
                ]}
              />
            ) : (
              <ExplanationCard
                titleAs="h3" outcome="unavailable" subject="Order 3 · SELL 150 NOVA at market" time="14:15:21"
                explanation={"No decision. The price check for order 3 needs the primary exchange feed, which last updated at " + STALE_SINCE + " (" + staleMin + " min ago), so Risk check has no result and nothing ran. The backup feed is live, but this check doesn't use it. This isn't a rejection."}
              />
            )}
          </section>

          <Card region titleAs="h2" title="Data feeds" className="gap-cs-3">
            <ul className="flex flex-col gap-cs-3">
              <li className="flex flex-col gap-cs-1">
                <div className="flex items-center justify-between gap-cs-3">
                  <span className="text-label-m">Primary exchange feed</span>
                  <QualifierTag qualifier="stale" text={"Stale · " + staleMin + " min"} />
                </div>
                <DataFreshness status="stale" time={STALE_SINCE} age={staleMin + " min"} />
                <p className="text-body-s text-text-secondary">
                  Last update <span className="font-mono">{STALE_SINCE}</span>; it is now <span className="font-mono">{now}</span>. Affects: the order 3 price check, which has no result.
                </p>
              </li>
              <li className="flex flex-col gap-cs-1 border-t border-border-subtle pt-cs-3">
                <span className="text-label-m">Backup feed</span>
                <DataFreshness status="live" detail="prices stream" time={now} />
                <p className="text-body-s text-text-secondary">Still live. Orders 1 and 2 are not affected.</p>
              </li>
            </ul>
          </Card>
        </div>

        {/* middle: the decision */}
        <div ref={reviewRef} tabIndex={-1} aria-label="Scale-out review" className="w-panel-review shrink-0 rounded-md outline-none focus-visible:outline-2 focus-visible:outline-accent-focus-ring">
          {editing ? (
            <Card region titleAs="h2" title="Edit before running" className="gap-cs-4">
              <p className="text-body-s text-text-secondary">
                You can lower the size of orders 1 and 2. The risk check passed orders of up to 150 sh, so a larger order would have no result. Order 3 stays out: it has no risk check result.
              </p>
              {[1, 2].map((id) => (
                <Input
                  key={id} label={"Order " + id + " quantity"} suffix="sh" inputMode="numeric" value={draft[id]}
                  onChange={(e) => setDraft((d) => ({ ...d, [id]: e.target.value }))}
                  error={draftError(id)}
                  hint={Number.isNaN(parsed(id)) ? undefined : money(parsed(id) * PRICE) + " at $82.40, market"}
                />
              ))}
              <p className="text-body-s text-text-secondary">
                After this edit the position would still be{" "}
                <span className="font-mono">{draftInvalid ? "Not calculated" : (START_POSITION - parsed(1) - parsed(2) - LIMIT).toLocaleString("en-US") + " sh"}</span> over the limit.
              </p>
              <div className="flex gap-cs-2">
                <Button variant="primary" label="Save edit" aria-disabled={draftInvalid} onClick={saveEdit} />
                <Button variant="secondary" label="Discard changes" onClick={discardEdit} />
              </div>
            </Card>
          ) : (
            <ReviewPanel
              titleAs="h2"
              state={phase}
              edited={edited}
              diff={
                edited ? (
                  <DiffView
                    surface="flat" showBadge={false} editedBy={REVIEWER.name} editedAt={now}
                    fields={orders.filter((o) => o.check === "passed" && o.qty !== PROPOSED_QTY).map((o) => ({ field: "Order " + o.id + " quantity", before: "150 sh", after: sh(o.qty) }))}
                  />
                ) : undefined
              }
              actor="Strategy agent" time="14:15:09"
              title={title}
              explanation={"Needs review · position limit. 1,450 sh against a 1,000 sh limit, over by 450 sh. Risk check passed orders 1 and 2; order 3 has no result, so this approval covers orders " + sendList + " only."}
              details={[
                { key: "Would send", value: <span className="font-mono">{sh(sendQty)} · {money(sendQty * PRICE)}</span> },
                { key: "Not sent", value: <span>Order 3 · <span className="font-mono">150 sh</span> · no risk check result</span> },
                { key: "Over after", value: <span className="font-mono">{overAfterSend.toLocaleString("en-US")} sh over the limit</span> },
              ]}
              toolCall={{ name: "orders.submit", input: { symbol: "NOVA", side: "sell", type: "market", orders: checked.map((o) => ({ order: o.id, quantity: o.qty })) } }}
              consequence={"Approve sends " + checked.length + " market orders to sell " + sendQty + " NOVA, once. Order 3 isn't sent, so the position stays " + overAfterSend + " sh over the limit. Filled orders can't be recalled."}
              signedBy={REVIEWER} signedAt={now} countdown={3}
              result={resultText}
              rejectedBy={REVIEWER.name} rejectedAt={rejectInfo.at} rejectReason={rejectInfo.reason || undefined}
              drawSignature={signId !== undefined}
              onApprove={approve}
              onEdit={() => {
                setDraft({ 1: String(orders[0].qty), 2: String(orders[1].qty) });
                setEditing(true);
              }}
              onReject={reject}
              onCancel={cancel}
              onRun={run}
              onViewTimeline={() => document.getElementById("audit-log")?.scrollIntoView()}
            />
          )}
        </div>

        {/* right: the log */}
        <div id="audit-log" className="w-panel-timeline shrink-0">
          <DecisionTimeline titleAs="h2" title="What has happened" entries={log} count={log.length + " entries"} drawSignatureFor={signId} />
        </div>
      </div>
    </main>
  );
}

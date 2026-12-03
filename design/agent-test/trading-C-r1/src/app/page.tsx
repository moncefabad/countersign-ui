"use client";

import * as React from "react";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { DataFreshness } from "@/components/ui/data-freshness";
import { MetricTile } from "@/components/ui/metric-tile";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { QualifierTag } from "@/components/ui/badge";
import { DiffView } from "@/components/ui/diff-view";
import { person } from "@/lib/decision";
import type { RunState } from "@/lib/decision";

const REVIEWER = person("Risk reviewer");
const LIMIT = 1000;
const START_POSITION = 1450;
const PRICE = 82.4;
const MAX_ORDER = 15000;
const ORDER_QTY = 150;
const ORDER_VALUE = ORDER_QTY * PRICE; // 12,360

const fmt = (n: number) => n.toLocaleString("en-US");
const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const idList = (ids: number[]) => (ids.length === 1 ? `${ids[0]}` : `${ids.slice(0, -1).join(", ")} and ${ids[ids.length - 1]}`);
const orderWord = (ids: number[]) => `${ids.length === 1 ? "order" : "orders"} ${idList(ids)}`;

type Check = "passed" | "unavailable";
type Order = { id: number; check: Check; checkedAt?: string };
type NewEntry = TimelineEntry extends infer T ? (T extends { id: string } ? Omit<T, "id"> : never) : never;
type Phase = "review" | "approved" | "executed" | "rejected";

const INITIAL_ORDERS: Order[] = [
  { id: 1, check: "passed" },
  { id: 2, check: "passed" },
  { id: 3, check: "unavailable" },
];

const INITIAL_TRAIL: TimelineEntry[] = [
  { id: "e1", state: "needs-review", actor: "Position monitor", time: "14:15:04", summary: "breach detected · position limit · 1,450 shares against a 1,000-share limit, over by 450" },
  { id: "e2", state: "proposed", actor: "Strategy agent", time: "14:15:11", summary: "scale out · sell 450 NOVA as 3 × 150 at market", amount: "$37,080" },
  { id: "e3", state: "approved", actor: "Risk check", time: "14:15:18", summary: "order 1 · max order size · $12,360 against $15,000, every rule passed", amount: "$12,360" },
  { id: "e4", state: "approved", actor: "Risk check", time: "14:15:18", summary: "order 2 · max order size · $12,360 against $15,000, every rule passed", amount: "$12,360" },
  { id: "e5", state: "unavailable", actor: "Feed monitor", time: "14:15:18", summary: "stale feed detected · primary exchange feed last updated 14:01:12, 14 min ago. Backup feed live" },
  { id: "e6", state: "unavailable", actor: "Risk check", time: "14:15:18", summary: "order 3 · price check needs the primary exchange feed. No result. This isn't a rejection", amount: "$12,360" },
];

export default function Page() {
  const [orders, setOrders] = React.useState<Order[]>(INITIAL_ORDERS);
  const [phase, setPhase] = React.useState<Phase>("review");
  const [sendIds, setSendIds] = React.useState<number[]>([1, 2, 3]);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState<number[]>([1, 2]);
  const [editedAt, setEditedAt] = React.useState<string | null>(null);
  const [trail, setTrail] = React.useState<TimelineEntry[]>(INITIAL_TRAIL);
  const [signedAt, setSignedAt] = React.useState("");
  const [drawFor, setDrawFor] = React.useState<string | undefined>();
  const [rejection, setRejection] = React.useState({ reason: "", at: "" });
  const [sentIds, setSentIds] = React.useState<number[]>([]);
  const [runAt, setRunAt] = React.useState("");

  const clock = React.useRef(14 * 3600 + 15 * 60 + 30);
  const idc = React.useRef(10);
  const tick = () => {
    clock.current += 9;
    const s = clock.current;
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  };
  const log = (...e: NewEntry[]) =>
    setTrail((t) => [...t, ...e.map((x) => ({ ...x, id: `e${idc.current++}` }) as TimelineEntry)]);

  const unchecked = sendIds.filter((id) => orders.find((o) => o.id === id)?.check === "unavailable");
  const checkedIds = orders.filter((o) => o.check === "passed").map((o) => o.id);
  const sendQty = sendIds.length * ORDER_QTY;
  const edited = sendIds.length !== 3 && editedAt !== null;
  const position = START_POSITION - sentIds.length * ORDER_QTY;
  const over = position - LIMIT;
  const orderThreeOpen = orders[2].check === "unavailable";

  // Focus: into the edit form when it opens; back to the panel's first action when it closes.
  const tableRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const focusPanel = React.useRef(false);
  React.useEffect(() => {
    if (editing) tableRef.current?.querySelector<HTMLElement>('button[role="checkbox"]:not([disabled]), input[type="checkbox"]:not([disabled])')?.focus();
  }, [editing]);
  React.useEffect(() => {
    if (!focusPanel.current) return;
    focusPanel.current = false;
    panelRef.current?.querySelector<HTMLElement>("button:not([aria-disabled]):not([disabled])")?.focus();
  });

  const startEdit = () => {
    setDraft(sendIds.filter((id) => checkedIds.includes(id)));
    setEditing(true);
  };
  const closeEdit = () => {
    focusPanel.current = true;
    setEditing(false);
  };
  const applyEdit = () => {
    const at = tick();
    const ids = [...draft].sort();
    setSendIds(ids);
    setEditedAt(at);
    log({
      state: "proposed",
      actor: REVIEWER.name,
      time: at,
      summary: `edited proposal · sell ${fmt(ids.length * ORDER_QTY)} NOVA (${orderWord(ids)})${ids.length < 3 ? "; the other orders are held back" : ""}`,
      amount: usd(ids.length * ORDER_VALUE),
    });
    closeEdit();
  };

  const recheck = () => {
    const at = tick();
    setOrders((os) => os.map((o) => (o.id === 3 ? { ...o, check: "passed", checkedAt: at } : o)));
    log({
      state: "approved",
      actor: "Risk check",
      time: at,
      summary: `order 3 · re-run on the live backup feed · max order size · ${usd(ORDER_VALUE)} against ${usd(MAX_ORDER)}, every rule passed`,
      amount: usd(ORDER_VALUE),
    });
  };

  const approve = () => {
    const at = tick();
    const id = `e${idc.current++}`;
    setSignedAt(at);
    setDrawFor(id);
    setPhase("approved");
    setTrail((t) => [
      ...t,
      {
        id,
        kind: "countersigned",
        state: edited ? "edited" : "approved",
        signedBy: REVIEWER,
        time: at,
        summary: `${edited ? "edited and approved" : "approved"} · sell ${fmt(sendQty)} NOVA (${orderWord(sendIds)}), sends in 5 s unless cancelled`,
      } as TimelineEntry,
    ]);
  };
  const cancelApproval = () => {
    log({ state: "held", actor: REVIEWER.name, time: tick(), summary: "approval cancelled before it ran. Nothing was sent" });
    setDrawFor(undefined);
    setPhase("review");
  };
  const run = () => {
    const at = tick();
    setRunAt(at);
    setSentIds(sendIds);
    setPhase("executed");
    log(
      ...sendIds.map((id) => ({
        state: "executed" as const,
        trade: "sell" as const,
        actor: "Simulator",
        time: at,
        summary: `order ${id} · sold ${ORDER_QTY} NOVA at market`,
        amount: usd(ORDER_VALUE),
      })),
    );
  };
  const reject = (reason: string) => {
    const at = tick();
    setRejection({ reason, at });
    setPhase("rejected");
    log({ state: "rejected", actor: REVIEWER.name, time: at, summary: `scale-out rejected${reason ? ` · ${reason}` : ""}. Nothing was sent` });
  };

  const reviewState: ReviewState = phase === "review" ? "needs-review" : phase === "approved" ? "approved" : phase === "executed" ? "executed" : "rejected";
  const unsentIds = [1, 2, 3].filter((i) => !sentIds.includes(i));

  const title = sendIds.length === 3 ? "Sell 450 NOVA as 3 orders of 150 at market" : `Sell ${fmt(sendQty)} NOVA (${orderWord(sendIds)})`;
  const approveUnavailable = unchecked.length
    ? `${orderWord(unchecked)} has no risk check result, and Approve sends exactly what is proposed. Use Edit before running to send only the checked orders (1 and 2), or re-run order 3's check on the backup feed.`
    : undefined;
  const remaining = START_POSITION - sendQty;

  const diff = edited ? (
    <DiffView
      surface="flat"
      editedBy={REVIEWER.name}
      editedAt={editedAt ?? ""}
      showBadge={false}
      fields={[
        { field: "Orders", before: "1, 2 and 3", after: idList(sendIds) },
        { field: "Shares sold", before: "450", after: fmt(sendQty) },
        { field: "Est. value", before: usd(3 * ORDER_VALUE), after: usd(sendIds.length * ORDER_VALUE) },
      ]}
    />
  ) : undefined;

  const runState: RunState =
    phase === "rejected" ? "cancelled" : phase === "executed" ? (sentIds.length < 3 ? "completed-errors" : "completed") : "waiting";
  const bannerSummary =
    phase === "review"
      ? `1 scale-out needs you. Nothing has been sent. Orders 1 and 2 passed the risk check; order 3 ${orderThreeOpen ? "has no result" : "now passes, re-run on the backup feed"}.`
      : phase === "approved"
        ? `Approved by ${REVIEWER.name}. Sends in a few seconds; you can cancel until then.`
        : phase === "rejected"
          ? `Rejected by ${REVIEWER.name} at ${rejection.at}. Nothing was sent. The position is still ${fmt(over)} shares over the limit.`
          : `${sentIds.length} of 3 orders sold at ${runAt}.${unsentIds.length ? ` ${orderWord(unsentIds)} not sent${orderThreeOpen && unsentIds.includes(3) ? ": no risk check result" : ""}.` : ""} The position is ${over > 0 ? `still ${fmt(over)} shares over` : "within"} the limit.`;

  return (
    <main className="mx-auto flex max-w-content-max flex-col gap-cs-6 px-cs-8 py-cs-8">
      <header className="flex flex-wrap items-end justify-between gap-cs-3">
        <div className="flex flex-col gap-cs-1">
          <span className="text-overline uppercase text-text-tertiary">Risk review · position limit</span>
          <h1 className="text-heading-2 text-text-primary">
            <span className="font-mono">NOVA</span> is over its position limit
          </h1>
        </div>
        <div className="flex items-center gap-cs-3">
          <QualifierTag qualifier="simulated" text="Simulated · synthetic ticker · fictional data" />
          <span className="font-mono text-data-s text-text-secondary">Now 14:15:30</span>
        </div>
      </header>

      <RunStatusBanner state={runState} summary={bannerSummary} />

      <div className="flex flex-col gap-cs-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-cs-6">
          {/* ---- The breach ---- */}
          <Card title="The breach" titleAs="h2" region>
            <div className="grid grid-cols-3 gap-cs-3">
              <MetricTile label="Policy limit" value={`${fmt(LIMIT)} shares`} delta="risk policy, position size" />
              <MetricTile
                label="Actual position"
                value={`${fmt(position)} shares`}
                delta={`${usd(position * PRICE)} at $82.40${position !== START_POSITION ? ` · was ${fmt(START_POSITION)}` : ""}`}
              />
              <MetricTile
                label="Over the limit by"
                value={over > 0 ? `+${fmt(over)} shares` : "0 shares"}
                delta={over > 0 ? `${usd(over * PRICE)} · ${((over / LIMIT) * 100).toFixed(1)}% above the limit` : "back within the limit"}
              />
            </div>
            <figure className="mt-cs-4 flex flex-col gap-cs-2" aria-label={`Position ${fmt(position)} shares against a limit of ${fmt(LIMIT)}`}>
              <div className="flex h-cs-3 w-full overflow-hidden rounded-sm bg-surface-inset" aria-hidden="true">
                <div className="bg-border-strong" style={{ width: `${(Math.min(position, LIMIT) / START_POSITION) * 100}%` }} />
                {over > 0 ? <div className="bg-status-attention-fg" style={{ width: `${(over / START_POSITION) * 100}%` }} /> : null}
              </div>
              <figcaption className="flex justify-between font-mono text-data-xs text-text-secondary">
                <span>0</span>
                <span>Limit {fmt(LIMIT)}</span>
                <span>{over > 0 ? `${fmt(position)} · +${fmt(over)} over` : fmt(position)}</span>
              </figcaption>
            </figure>
          </Card>

          {/* ---- The orders ---- */}
          <Card title="Proposed scale-out · sell 450 NOVA as 3 × 150 at market" titleAs="h2" region>
            <div ref={tableRef} className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">Proposed orders and the risk check result for each</caption>
                <thead>
                  <tr className="text-label-s text-text-tertiary">
                    {editing ? <th scope="col" className="py-cs-2 pr-cs-2 font-medium">Send</th> : null}
                    <th scope="col" className="py-cs-2 pr-cs-3 font-medium">Order</th>
                    <th scope="col" className="py-cs-2 pr-cs-3 text-right font-medium">Quantity</th>
                    <th scope="col" className="py-cs-2 pr-cs-3 text-right font-medium">Est. value</th>
                    <th scope="col" className="py-cs-2 pr-cs-3 font-medium">Risk check result</th>
                    <th scope="col" className="py-cs-2 font-medium">Sent</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => {
                    const sent = sentIds.includes(o.id);
                    const ok = o.check === "passed";
                    return (
                      <tr key={o.id} className="border-t border-border-subtle align-top">
                        {editing ? (
                          <td className="py-cs-3 pr-cs-2">
                            <Checkbox
                              label={<span className="sr-only">Send order {o.id}{ok ? "" : ": unavailable, no risk check result"}</span>}
                              checked={draft.includes(o.id)}
                              disabled={!ok}
                              onCheckedChange={(c) => setDraft((d) => (c ? [...d, o.id].sort() : d.filter((i) => i !== o.id)))}
                            />
                          </td>
                        ) : null}
                        <th scope="row" className="py-cs-3 pr-cs-3 text-left font-normal">
                          <div className="font-mono text-data-m text-text-primary">Order {o.id}</div>
                          <div className="font-mono text-data-xs text-text-tertiary">SELL NOVA · market</div>
                        </th>
                        <td className="py-cs-3 pr-cs-3 text-right font-mono text-data-m text-text-primary">{ORDER_QTY} sh</td>
                        <td className="py-cs-3 pr-cs-3 text-right font-mono text-data-m text-text-primary">
                          {usd(ORDER_VALUE)}
                          <div className="text-data-xs text-text-tertiary">{ORDER_QTY} × $82.40</div>
                        </td>
                        <td className="py-cs-3 pr-cs-3">
                          <div className="flex flex-col gap-cs-1-5">
                            <div>
                              <DecisionBadge state={ok ? "approved" : "unavailable"} />
                            </div>
                            {ok ? (
                              <p className="text-body-s text-text-secondary">
                                Passed every rule. Max order size: <span className="font-mono">{usd(ORDER_VALUE)}</span> against a{" "}
                                <span className="font-mono">{usd(MAX_ORDER)}</span> limit, <span className="font-mono">{usd(MAX_ORDER - ORDER_VALUE)}</span> under.
                                {o.checkedAt ? (
                                  <>
                                    {" "}Re-run on the backup feed at <span className="font-mono">{o.checkedAt}</span>.
                                  </>
                                ) : null}
                              </p>
                            ) : (
                              <>
                                <p className="text-body-s text-text-secondary">
                                  No result. The price check needs the primary exchange feed, stale since <span className="font-mono">14:01:12</span>. Max order
                                  size: <span className="font-mono">Not checked</span>. This isn&apos;t a rejection.
                                </p>
                                <div>
                                  <Button size="sm" variant="secondary" label="Re-run check on backup feed" onClick={recheck} disabled={phase !== "review"} />
                                </div>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-cs-3">
                          {sent ? (
                            <DecisionBadge state="executed" trade="sell" />
                          ) : (
                            <span className="text-body-s text-text-secondary">
                              {phase === "executed" || phase === "rejected" ? "Not sent" : sendIds.includes(o.id) ? "Not sent yet" : "Held back by edit"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {editing ? (
              <div className="mt-cs-3 flex flex-col gap-cs-2 rounded-sm bg-surface-inset p-cs-3 inset-ring inset-ring-border-subtle">
                <p className="text-label-m text-text-primary">
                  Edit before running · sending {draft.length} of 3 orders · <span className="font-mono">{fmt(draft.length * ORDER_QTY)}</span> shares · position would be{" "}
                  <span className="font-mono">{fmt(START_POSITION - draft.length * ORDER_QTY)}</span>
                  {START_POSITION - draft.length * ORDER_QTY > LIMIT ? (
                    <>
                      , still <span className="font-mono">{fmt(START_POSITION - draft.length * ORDER_QTY - LIMIT)}</span> over the limit
                    </>
                  ) : null}
                </p>
                <p className="text-caption text-text-tertiary">
                  Tick the orders to send. Quantities can&apos;t be changed here: the risk check results apply to these exact orders. Order 3 can&apos;t be included without a result.
                </p>
                <div className="flex gap-cs-2">
                  <Button
                    variant="secondary"
                    label="Apply edit"
                    disabled={draft.length === 0 || (draft.length === sendIds.length && draft.every((d) => sendIds.includes(d)))}
                    onClick={applyEdit}
                  />
                  <Button variant="ghost" label="Discard edit" onClick={closeEdit} />
                </div>
              </div>
            ) : null}
          </Card>

          {/* ---- Stale data ---- */}
          <Card title="Data feeds" titleAs="h2" region>
            <ul className="flex flex-col">
              <li className="flex flex-wrap items-start justify-between gap-cs-3 border-b border-border-subtle pb-cs-3">
                <div className="flex flex-col gap-cs-1">
                  <span className="text-label-m text-text-primary">Primary exchange feed</span>
                  <span className="text-body-s text-text-secondary">
                    Last update <span className="font-mono">14:01:12</span>; it is now <span className="font-mono">14:15:30</span>, so it is{" "}
                    <span className="font-mono">14 min 18 s</span> old.
                  </span>
                  <span className="text-body-s text-text-secondary">
                    Affects: order 3 price check, <span className="font-mono">Not checked</span>. Orders 1 and 2 were checked before the stale feed was detected.
                  </span>
                </div>
                <DataFreshness status="stale" time="14:01:12" age="14 min" detail="Primary exchange feed" />
              </li>
              <li className="flex flex-wrap items-start justify-between gap-cs-3 pt-cs-3">
                <div className="flex flex-col gap-cs-1">
                  <span className="text-label-m text-text-primary">Backup feed</span>
                  <span className="text-body-s text-text-secondary">Live. The risk check only uses it for order 3 if you re-run that check.</span>
                </div>
                <DataFreshness status="live" detail="Backup feed" />
              </li>
            </ul>
          </Card>
        </div>

        {/* ---- Decision + log ---- */}
        <div className="flex w-full flex-col gap-cs-6 lg:w-panel-review lg:shrink-0">
          <div ref={panelRef}>
            <ReviewPanel
              titleAs="h2"
              state={reviewState}
              actor="Strategy agent"
              time="14:15:11"
              title={title}
              explanation={
                unchecked.length
                  ? "Needs review · risk check. Orders 1 and 2 passed. Order 3 has no result: its price check needs the primary exchange feed, stale since 14:01:12. This isn't a rejection."
                  : `Needs review · position limit. ${orderWord(sendIds)} passed every risk rule. The position is ${fmt(START_POSITION - LIMIT)} over the limit; this sells ${fmt(sendQty)}${remaining > LIMIT ? `, leaving it ${fmt(remaining - LIMIT)} over` : ""}.`
              }
              details={[
                { key: "Position", value: `${fmt(START_POSITION)} sh · ${usd(START_POSITION * PRICE)}` },
                { key: "Over limit", value: `+${fmt(START_POSITION - LIMIT)} sh` },
                { key: "Sends", value: `${sendIds.length} × ${ORDER_QTY} sh at market · ${usd(sendQty * PRICE)}` },
                { key: "After sending", value: `${fmt(remaining)} sh${remaining > LIMIT ? ` · +${fmt(remaining - LIMIT)} over` : " · within limit"}` },
              ]}
              consequence={`Approve sends ${sendIds.length === 1 ? "the order" : `these ${sendIds.length} orders`} once, at market. Filled orders can't be recalled.`}
              approveUnavailable={phase === "review" ? approveUnavailable : undefined}
              signedBy={REVIEWER}
              signedAt={signedAt}
              edited={edited}
              diff={diff}
              countdown={5}
              result={`Ran at ${runAt}. ${sentIds.length} sell order${sentIds.length === 1 ? "" : "s"} filled in the simulator and can't be recalled.${unsentIds.length ? ` ${orderWord(unsentIds)} not sent.` : ""}`}
              rejectedBy={REVIEWER.name}
              rejectedAt={rejection.at}
              rejectReason={rejection.reason}
              onApprove={approve}
              onEdit={startEdit}
              onReject={reject}
              onCancel={cancelApproval}
              onRun={run}
              onViewTimeline={() => document.getElementById("log")?.scrollIntoView({ block: "nearest" })}
            />
          </div>

          <div id="log">
            <DecisionTimeline titleAs="h2" title="Log" entries={trail} count={`${trail.length} entries`} drawSignatureFor={drawFor} />
          </div>
        </div>
      </div>
    </main>
  );
}

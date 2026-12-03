"use client";

import * as React from "react";
import { person, money } from "@/lib/decision";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { QualifierTag } from "@/components/ui/badge";
import { MetricTile } from "@/components/ui/metric-tile";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { DataFreshness } from "@/components/ui/data-freshness";
import { ExplanationCard } from "@/components/ui/explanation-card";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { ReviewPanel } from "@/components/ui/review-panel";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { Glyph } from "@/components/ui/glyph";

/* All data is fictional. NOVA is a synthetic ticker; nothing here is sent anywhere. */

const REVIEWER = person("Jordan Lee");
const LIMIT_SH = 1000;
const START_SH = 1450;
const PRICE = 82.4;
const ORDER_CAP = 15000;
const ORDER_SH = 150;
const NOW = { h: 14, m: 15, s: 30 };

type DistOmitId<E> = E extends { id: string } ? Omit<E, "id"> : never;
type NewEntry = DistOmitId<TimelineEntry>;
type Phase ="review" | "editing" | "approved" | "executed" | "rejected";
type Plan = { id: 1 | 2 | 3; qty: number; include: boolean };
type Check = "passed" | "unavailable";

const ORIGINAL: Plan[] = [1, 2, 3].map((id) => ({ id: id as 1 | 2 | 3, qty: ORDER_SH, include: true }));

const fmtSh = (n: number) => `${n.toLocaleString("en-US")} sh`;
const notional = (qty: number) => qty * PRICE;

const SEED: TimelineEntry[] = [
  { id: "e1", state: "needs-review", label: "Breach detected", summary: "max position · 1,450 sh against a 1,000 sh limit, over by +450 sh", actor: "Position monitor", time: "14:14:48", amount: "$119,480" },
  { id: "e2", state: "proposed", summary: "Scale out · sell 450 NOVA as 3 market orders of 150 sh", actor: "Strategy agent", time: "14:14:55", amount: "$37,080" },
  { id: "e3", state: "approved", label: "Approved", summary: "Order 1 · max order size · $12,360 against $15,000, under by $2,640", actor: "Risk check", time: "14:15:02", amount: "$12,360" },
  { id: "e4", state: "approved", label: "Approved", summary: "Order 2 · max order size · $12,360 against $15,000, under by $2,640", actor: "Risk check", time: "14:15:02", amount: "$12,360" },
  { id: "e5", state: "unavailable", label: "Stale feed detected", summary: "Primary exchange feed · last update 14:01:12 · stale 14 min · backup feed live", actor: "Feed monitor", time: "14:15:03" },
  { id: "e6", state: "unavailable", summary: "Order 3 · price check needs the primary feed · no result · not a rejection", actor: "Risk check", time: "14:15:03", amount: "$12,360" },
];

export default function Page() {
  const [phase, setPhase] = React.useState<Phase>("review");
  const [plan, setPlan] = React.useState<Plan[]>(ORIGINAL);
  const [draft, setDraft] = React.useState<Plan[]>(ORIGINAL);
  const [edited, setEdited] = React.useState(false);
  const [check3, setCheck3] = React.useState<Check>("unavailable");
  const [log, setLog] = React.useState<TimelineEntry[]>(SEED);
  const [sigId, setSigId] = React.useState<string | undefined>();
  const [soldSh, setSoldSh] = React.useState(0);
  const [rejectReason, setRejectReason] = React.useState("");
  const [signedAt, setSignedAt] = React.useState("");
  const [filled, setFilled] = React.useState<number[]>([]);

  const startedAt = React.useRef<number>(0);
  const seq = React.useRef(0);
  const reviewRef = React.useRef<HTMLDivElement>(null);
  const firstEditRef = React.useRef<HTMLInputElement>(null);

  const stamp = () => {
    if (!startedAt.current) startedAt.current = Date.now();
    const t = NOW.h * 3600 + NOW.m * 60 + NOW.s + Math.round((Date.now() - startedAt.current) / 1000);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(Math.floor(t / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`;
  };
  const push = (...entries: NewEntry[]) =>
    setLog((l) => [...l, ...entries.map((e) => ({ ...e, id: `n${++seq.current}` }) as TimelineEntry)]);
  const lastId = () => `n${seq.current}`;

  const active = plan.filter((o) => o.include);
  const activeSh = active.reduce((s, o) => s + o.qty, 0);
  const position = START_SH - soldSh;
  const over = position - LIMIT_SH;
  const includesUnchecked = active.some((o) => o.id === 3) && check3 === "unavailable";
  const orderLabel = (o: Plan) => `Order ${o.id}`;

  /* ---------- actions ---------- */

  const approve = () => {
    const t = stamp();
    setSignedAt(t);
    const note = edited ? `Edited scale-out · ${activeSh} sh in ${active.length} order${active.length === 1 ? "" : "s"}` : `Scale-out as proposed · ${activeSh} sh in ${active.length} orders`;
    push({ kind: "countersigned", state: edited ? "edited" : "approved", signedBy: REVIEWER, summary: note, time: t } as NewEntry);
    setSigId(lastId());
    setPhase("approved");
  };

  const cancelApproval = () => {
    push({ state: "held", label: "Cancelled before sending", summary: "Approval withdrawn before any order was sent. Nothing ran.", actor: REVIEWER.name, time: stamp() });
    setPhase("review");
  };

  const run = () => {
    const t = stamp();
    push(
      ...active.map((o) => ({
        state: "executed" as const,
        trade: "sell" as const,
        summary: `${orderLabel(o)} · sold ${o.qty} NOVA at market · filled at ${money(PRICE)}`,
        actor: "Simulator",
        time: t,
        amount: money(notional(o.qty), { cents: false }),
      })),
    );
    setFilled(active.map((o) => o.id));
    setSoldSh(activeSh);
    setPhase("executed");
  };

  const reject = (reason: string) => {
    setSignedAt(stamp());
    push({ state: "rejected", summary: `Scale-out rejected · nothing sent${reason ? ` · ${reason}` : ""}`, actor: REVIEWER.name, time: stamp() });
    setRejectReason(reason);
    setPhase("rejected");
  };

  const reopen = () => {
    push({ state: "needs-review", label: "Review reopened", summary: "Scale-out is waiting for a decision again. Nothing has been sent.", actor: REVIEWER.name, time: stamp() });
    setPhase("review");
  };

  const startEdit = () => {
    setDraft(plan.map((o) => ({ ...o })));
    setPhase("editing");
  };
  React.useEffect(() => {
    if (phase === "editing") firstEditRef.current?.focus();
  }, [phase]);

  const rerunOrder3 = () => {
    setCheck3("passed");
    push({ state: "approved", label: "Approved", summary: "Order 3 · max order size on backup feed · $12,360 against $15,000, under by $2,640", actor: "Risk check", time: stamp(), amount: "$12,360" });
  };

  const draftErrors = draft.map((o) => (o.include && (!Number.isInteger(o.qty) || o.qty < 1 || o.qty > ORDER_SH) ? `Enter a whole number from 1 to ${ORDER_SH}.` : undefined));
  const draftSh = draft.filter((o) => o.include).reduce((s, o) => s + (Number.isFinite(o.qty) ? o.qty : 0), 0);
  const draftValid = draft.some((o) => o.include) && !draftErrors.some(Boolean);

  const saveEdit = () => {
    const diffs = plan.length ? draft.filter((d, i) => d.include !== plan[i].include || d.qty !== plan[i].qty) : [];
    setPlan(draft);
    setEdited(true);
    push({
      state: "proposed",
      label: "Edited by reviewer",
      summary: diffs.length ? diffs.map((d) => (d.include ? `Order ${d.id} ${d.qty} sh` : `Order ${d.id} removed`)).join(" · ") : "No changes to the orders",
      actor: REVIEWER.name,
      time: stamp(),
    });
    setPhase("review");
    window.setTimeout(() => reviewRef.current?.querySelector<HTMLButtonElement>("button")?.focus(), 0);
  };

  /* ---------- derived status ---------- */

  const run3Fault = check3 === "unavailable";
  const bannerState =
    phase === "executed" ? (run3Fault ? "completed-errors" : "completed")
    : phase === "rejected" ? "cancelled"
    : "waiting";
  const banner = {
    waiting: "The strategy agent is paused until you decide. Order 3 has no risk result because the primary feed is stale. This isn't a rejection, and nothing has been sent.",
    cancelled: "You rejected the scale-out. Nothing was sent. NOVA is still 450 sh over the limit.",
    completed: `Orders sent and filled. NOVA is now ${fmtSh(position)}${over > 0 ? `, still ${fmtSh(over)} over the limit` : ", within the limit"}.`,
    "completed-errors": `Orders sent and filled. 1 risk check was unavailable (order 3, stale primary feed), so it had no price check. NOVA is now ${fmtSh(position)}${over > 0 ? `, still ${fmtSh(over)} over the limit` : ", within the limit"}.`,
  }[bannerState];

  const panelState = phase === "approved" ? "approved" : phase === "executed" ? "executed" : phase === "rejected" ? "rejected" : "needs-review";
  const consequence = includesUnchecked
    ? `Approve sends ${active.length} market sell order${active.length === 1 ? "" : "s"} for ${activeSh} NOVA, including order 3, which has no risk result and goes out unchecked. Filled orders can't be recalled.`
    : `Approve sends ${active.length} market sell order${active.length === 1 ? "" : "s"} for ${activeSh} NOVA, all with a passing risk check. Filled orders can't be recalled.`;

  const diffNode = edited ? (
    <ul className="flex flex-col gap-cs-1 rounded-sm bg-surface-inset p-cs-3 text-data-xs font-mono text-text-secondary shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]" aria-label="Changes from the agent's proposal">
      {ORIGINAL.map((o, i) => {
        const p = plan[i];
        if (!p.include) return <li key={o.id}>Order {o.id}: {o.qty} sh → removed</li>;
        if (p.qty !== o.qty) return <li key={o.id}>Order {o.id}: {o.qty} sh → {p.qty} sh</li>;
        return <li key={o.id} className="text-text-tertiary">Order {o.id}: {o.qty} sh · unchanged</li>;
      })}
    </ul>
  ) : undefined;

  const sendStatus = (o: Plan) =>
    filled.includes(o.id) ? "filled" : !o.include ? "excluded" : phase === "approved" ? "queued" : "not-sent";

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-cs-6 px-cs-8 py-cs-6">
      <header className="flex flex-wrap items-end justify-between gap-cs-4">
        <div className="flex flex-col gap-cs-1">
          <p className="text-overline uppercase text-text-tertiary">Risk review · simulated trading operations</p>
          <h1 className="flex flex-wrap items-center gap-cs-3 text-heading-2 text-text-primary">
            NOVA is over its position limit
            <QualifierTag qualifier="simulated" />
          </h1>
        </div>
        <p className="font-mono text-data-s text-text-secondary">Reviewer {REVIEWER.name} · 14:15:30 · all data fictional</p>
      </header>

      <RunStatusBanner
        state={bannerState}
        summary={banner}
        action={phase === "review" || phase === "approved" ? { label: "Go to the decision", variant: "secondary", onClick: () => reviewRef.current?.querySelector<HTMLButtonElement>("button")?.focus() } : phase === "rejected" ? { label: "Reopen review", variant: "secondary", onClick: reopen } : undefined}
      />

      <div className="grid grid-cols-[minmax(0,1fr)_480px] items-start gap-cs-6">
        {/* ---------------- left: the facts ---------------- */}
        <div className="flex min-w-0 flex-col gap-cs-6">
          <section aria-labelledby="breach-h" className="flex flex-col gap-cs-3">
            <h2 id="breach-h" className="text-heading-4">Breach</h2>
            <div className="grid grid-cols-3 gap-cs-3">
              <MetricTile label="Policy limit" value="1,000 sh" delta="max position size" />
              <MetricTile label="Actual position" value={fmtSh(position)} delta={`${money(position * PRICE, { cents: false })} at ${money(PRICE)}`} qualifier={{ qualifier: "simulated" }} />
              <MetricTile
                label={over > 0 ? "Over the limit by" : "Margin to limit"}
                value={over > 0 ? `+${over} sh` : `${over === 0 ? "0" : "−" + Math.abs(over)} sh`}
                delta={over > 0 ? `+${money(over * PRICE, { cents: false })} · ${((over / LIMIT_SH) * 100).toFixed(1)}% over` : "within the limit"}
              />
            </div>
          </section>

          <section aria-labelledby="orders-h" className="flex flex-col gap-cs-3">
            <div className="flex items-baseline justify-between gap-cs-4">
              <h2 id="orders-h" className="text-heading-4">Proposed scale-out · Strategy agent</h2>
              <p className="font-mono text-data-xs text-text-tertiary">
                Sell {activeSh} of 450 sh · {money(activeSh * PRICE, { cents: false })} · max order size {money(ORDER_CAP, { cents: false })}
              </p>
            </div>
            <ol className="flex flex-col overflow-hidden rounded-md bg-surface-raised shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
              {plan.map((o) => {
                const unchecked = o.id === 3 && check3 === "unavailable";
                const status = sendStatus(o);
                return (
                  <li key={o.id} className="grid grid-cols-[170px_minmax(0,1fr)_230px] items-start gap-cs-4 p-cs-4 shadow-[inset_0_-1px_0_var(--cs-border-subtle)] last:shadow-none">
                    <div className="flex flex-col gap-cs-0-5">
                      <span className="text-label-m text-text-primary">Order {o.id} of 3</span>
                      <span className="font-mono text-data-s text-text-primary">Sell {o.qty} NOVA</span>
                      <span className="font-mono text-data-xs text-text-tertiary">market · ≈ {money(notional(o.qty), { cents: false })}</span>
                    </div>
                    <div className="flex min-w-0 flex-col gap-cs-1">
                      <span className="text-label-s text-text-secondary">Max order size</span>
                      {unchecked ? (
                        <p className="text-body-s text-text-secondary">
                          <span className="font-mono text-data-xs">Limit {money(ORDER_CAP, { cents: false })}</span> · the price check needs the primary exchange feed, which is stale. <span className="text-text-primary">No result yet.</span>
                        </p>
                      ) : (
                        <p className="text-body-s text-text-secondary">
                          <span className="font-mono text-data-xs">{money(notional(o.qty), { cents: false })} against {money(ORDER_CAP, { cents: false })}, under by {money(ORDER_CAP - notional(o.qty), { cents: false })}</span>
                          {o.id === 3 ? " · re-checked on the backup feed" : " · passes every rule"}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-start gap-cs-2">
                      <DecisionBadge state={unchecked ? "unavailable" : "approved"} />
                      {status === "filled" ? (
                        <DecisionBadge state="executed" trade="sell" size="sm" />
                      ) : (
                        <span className="inline-flex items-center gap-cs-1-5 text-label-s text-text-secondary">
                          <Glyph state={status === "queued" ? "approved" : status === "excluded" ? "held" : "proposed"} size={12} />
                          {status === "queued" ? "Queued, cancellable" : status === "excluded" ? "Removed by you · not sent" : "Not sent yet"}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>

            {check3 === "unavailable" ? (
              <ExplanationCard
                titleAs="h3"
                outcome="unavailable"
                subject="Order 3 · SELL 150 NOVA at market · price check"
                time="14:15:03"
                explanation="No decision. Risk check couldn't price order 3: the check depends on the primary exchange feed, which last updated at 14:01:12 (14 min ago). The backup feed is live. This isn't a rejection, and the other rules weren't evaluated."
                note="Orders 1 and 2 passed every rule. Order 3 can't be called safe or unsafe until it's priced from a live feed."
                actions={
                  phase === "review" ? (
                    <Button variant="secondary" label="Re-run order 3 check on the backup feed" onClick={rerunOrder3} />
                  ) : undefined
                }
              />
            ) : null}
          </section>

          <section aria-labelledby="feeds-h" className="flex flex-col gap-cs-3">
            <h2 id="feeds-h" className="text-heading-4">Data feeds</h2>
            <div className="grid grid-cols-2 gap-cs-3">
              <div className="flex flex-col gap-cs-2 rounded-md bg-surface-raised p-cs-4 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
                <div className="flex items-center justify-between gap-cs-2">
                  <h3 className="text-label-m text-text-primary">Primary exchange feed</h3>
                </div>
                <DataFreshness status="stale" time="14:01:12" age="14 min" />
                <p className="text-body-s text-text-secondary">Stale since 14:01:12, now 14:15:30. Used by order 3&apos;s price check, which has no result because of it.</p>
              </div>
              <div className="flex flex-col gap-cs-2 rounded-md bg-surface-raised p-cs-4 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
                <h3 className="text-label-m text-text-primary">Backup feed</h3>
                <DataFreshness status="live" detail="prices stream" time="14:15:30" />
                <p className="text-body-s text-text-secondary">Still live. Orders 1 and 2 don&apos;t depend on the primary feed. Market orders fill at the live price, which may differ from {money(PRICE)}.</p>
              </div>
            </div>
          </section>
        </div>

        {/* ---------------- right: decide + log ---------------- */}
        <div className="flex min-w-0 flex-col gap-cs-6">
          <div ref={reviewRef} className="flex flex-col gap-cs-3">
            {phase === "editing" ? (
              <section aria-labelledby="edit-h" className="flex flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-5 shadow-[inset_0_0_0_1px_var(--cs-border-subtle),var(--cs-elevation-raised)]">
                <h2 id="edit-h" className="text-heading-3">Edit the scale-out</h2>
                <p className="text-body-m text-text-secondary">Nothing is sent until you approve. Quantities can only go down, so each order stays inside the limit it was checked against.</p>
                <div className="flex flex-col gap-cs-3">
                  {draft.map((o, i) => (
                    <fieldset key={o.id} className="flex flex-col gap-cs-2 rounded-sm bg-surface-inset p-cs-3 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
                      <legend className="sr-only">Order {o.id}</legend>
                      <Checkbox label={`Include order ${o.id}`} checked={o.include} onCheckedChange={(c) => setDraft((d) => d.map((x, j) => (j === i ? { ...x, include: c === true } : x)))} />
                      <Input
                        ref={i === 0 ? firstEditRef : undefined}
                        label={`Order ${o.id} quantity`}
                        suffix="sh"
                        unitLabel="shares"
                        inputMode="numeric"
                        disabled={!o.include}
                        value={String(o.qty)}
                        error={draftErrors[i]}
                        hint={o.id === 3 && check3 === "unavailable" ? "No risk result. Including it sends it unchecked." : `Proposed ${ORDER_SH} sh`}
                        onChange={(e) => {
                          const v = e.target.value.trim() === "" ? NaN : Number(e.target.value);
                          setDraft((d) => d.map((x, j) => (j === i ? { ...x, qty: v } : x)));
                        }}
                      />
                    </fieldset>
                  ))}
                </div>
                <div className="flex flex-wrap gap-cs-2">
                  <Button variant="secondary" label="Send orders 1 and 2 only" onClick={() => setDraft((d) => d.map((x) => ({ ...x, qty: x.id === 3 ? x.qty : ORDER_SH, include: x.id !== 3 })))} />
                </div>
                <p className="font-mono text-data-xs text-text-secondary" role="status">
                  Total {draftValid ? `${draftSh} sh` : "not valid"} · position after ≈ {draftValid ? `${fmtSh(START_SH - soldSh - draftSh)}` : "not logged"} · limit {fmtSh(LIMIT_SH)}
                </p>
                <p className="text-caption text-text-tertiary">Saving brings you back to the decision. Orders still aren&apos;t sent, and you approve the edited version there.</p>
                <div className="flex flex-wrap gap-cs-2">
                  <Button variant="secondary" label="Save changes" disabled={!draftValid} onClick={saveEdit} />
                  <Button variant="ghost" label="Discard changes" onClick={() => setPhase("review")} />
                </div>
              </section>
            ) : (
              <ReviewPanel
                titleAs="h2"
                state={panelState}
                edited={edited}
                diff={diffNode}
                actor="Strategy agent"
                time="14:14:55"
                expiry={undefined}
                title={`Sell ${activeSh} NOVA in ${active.length} market order${active.length === 1 ? "" : "s"}`}
                explanation={
                  edited
                    ? `Edited by you. The agent proposed 450 sh in 3 orders to bring NOVA back to the ${fmtSh(LIMIT_SH)} limit.`
                    : `Needs review · position limit. ${fmtSh(START_SH)} against a ${fmtSh(LIMIT_SH)} limit, over by ${fmtSh(START_SH - LIMIT_SH)}. Risk check approved orders 1 and 2; order 3 has no result.`
                }
                details={[
                  { key: "Sells", value: `${activeSh} sh · ≈ ${money(activeSh * PRICE, { cents: false })}` },
                  { key: "After fills", value: `${fmtSh(START_SH - activeSh)} · ${START_SH - activeSh > LIMIT_SH ? `still ${fmtSh(START_SH - activeSh - LIMIT_SH)} over` : "within the limit"}` },
                  { key: "Risk results", value: includesUnchecked ? `${active.length - 1} passed · 1 no result` : `${active.length} passed` },
                ]}
                consequence={consequence}
                countdown={5}
                signedBy={phase === "approved" || phase === "executed" ? REVIEWER : undefined}
                signedAt={phase === "approved" || phase === "executed" ? signedAt : undefined}
                drawSignature={undefined}
                result={`Sent ${active.length} order${active.length === 1 ? "" : "s"} and filled ${activeSh} sh at ${money(PRICE)} (simulated). Position is now ${fmtSh(position)}. Filled orders can't be recalled.`}
                rejectedBy={REVIEWER.name}
                rejectedAt={signedAt}
                rejectReason={rejectReason || undefined}
                onApprove={approve}
                onEdit={startEdit}
                onReject={reject}
                onCancel={cancelApproval}
                onRun={run}
              />
            )}
            {phase === "rejected" ? (
              <p className="text-caption text-text-tertiary">Nothing was sent and the agent was told why. NOVA remains {fmtSh(START_SH - LIMIT_SH)} over the limit until someone acts.</p>
            ) : null}
          </div>

          <DecisionTimeline titleAs="h2" title="Log" entries={log} count={`${log.length} of ${log.length}`} drawSignatureFor={sigId} />
        </div>
      </div>
    </main>
  );
}

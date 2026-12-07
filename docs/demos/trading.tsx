"use client";

/*
 * Trading demo: "Strategy run review", built only from registry components plus layout.
 * Run 7f2e is a finished simulated run with problems. "Run with …" or "Run anyway" starts a live run that
 * streams from the seeded simulator in sim.ts: synthetic prices, no market data, no network calls.
 * All state is client-side; Reset returns to the start.
 */
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { money } from "@/registry/countersign/lib/decision";
import { RunStatusBanner } from "@/registry/countersign/ui/run-status-banner";
import { MetricTile } from "@/registry/countersign/ui/metric-tile";
import { DecisionTimeline, type TimelineEntry } from "@/registry/countersign/ui/decision-timeline";
import { ExplanationCard } from "@/registry/countersign/ui/explanation-card";
import { OutageState } from "@/registry/countersign/ui/outage-state";
import { PreflightCheck, type PreflightItem } from "@/registry/countersign/ui/preflight-check";
import { QualifierTag, Badge } from "@/registry/countersign/ui/badge";
import { Button } from "@/registry/countersign/ui/button";
import { Card } from "@/registry/countersign/ui/card";
import { simulate, tally, type SimEvent, type SimStep } from "@/docs/demos/sim";

// ---------- run 7f2e (finished) ----------
const STEPS_88_96: TimelineEntry = {
  id: "g88", kind: "grouped", state: "unavailable", range: "steps 88–96", summary: "Risk check didn’t respond. 9 proposals had no risk review; nothing ran.", meta: "13:58:40 → 13:59:52",
  entries: Array.from({ length: 9 }, (_, i) => ({ id: `s${88 + i}`, state: "unavailable" as const, summary: "Risk check didn’t respond in 10 s", meta: `step ${88 + i} · no decision` })),
};
const REVIEW_TIMELINE: TimelineEntry[] = [
  { id: "s214", state: "executed", trade: "buy", summary: "60 ORBT at $151.20", meta: "step 214 · Risk check approved", amount: "cash −$9,072" },
  { id: "s186", state: "held", summary: "already in a position", meta: "step 186 · Strategy agent" },
  { id: "s177", state: "rejected", summary: "max trade size · $10,469 against $10,000", meta: "step 177 · Risk check", amount: "$10,469" },
  { id: "s124", state: "executed", trade: "buy", summary: "100 ORBT at $98.24", meta: "step 124 · Risk check approved", amount: "cash −$9,824" },
  STEPS_88_96,
  { id: "s51", state: "executed", trade: "sell", summary: "100 ORBT at $94.19", meta: "step 51 · Risk check approved", amount: "cash +$9,419" },
];

const PREFLIGHT: PreflightItem = {
  id: "exits", severity: "warning", title: "Exits will hit the max trade size.",
  detail: "With 100 shares and a $10,000 cap, any SELL above $100.00 is over the cap, so the position can’t close. Both rejections in run 7f2e were SELLs blocked this way.",
  fixes: [
    { id: "q66", label: "Set quantity to 66", math: "66 × $151.50 = $9,999, so each SELL stays under the $10,000 cap up to $151.50.", appliedDetail: "Quantity set to 66. 66 × $151.50 = $9,999, so each SELL stays under the $10,000 cap up to $151.50.", runLabel: "Run with quantity 66" },
    { id: "cap15k", label: "Raise cap to $15,000", math: "100 × $150.00 = $15,000, so 100 shares fit up to $150.00.", appliedDetail: "Cap raised to $15,000. 100 × $150.00 = $15,000, so 100 shares fit up to $150.00.", runLabel: "Run with a $15,000 cap" },
  ],
};

type Mode = { kind: "review" } | { kind: "live"; settings: { quantity: number; cap: number }; label: string };

export function TradingDemo() {
  const [run, setRun] = React.useState(0);
  return <TradingInner key={run} onReset={() => setRun((n) => n + 1)} />;
}

function TradingInner({ onReset }: { onReset: () => void }) {
  const [mode, setMode] = React.useState<Mode>({ kind: "review" });
  return mode.kind === "review"
    ? <Review onReset={onReset} onRun={(settings, label) => setMode({ kind: "live", settings, label })} />
    : <Live settings={mode.settings} label={mode.label} onBack={() => setMode({ kind: "review" })} onReset={onReset} />;
}

function Header({ eyebrow, title, onReset }: { eyebrow: string; title: string; onReset: () => void }) {
  return (
    <header className="flex flex-col gap-cs-3">
      <div className="flex flex-wrap items-center justify-between gap-cs-3">
        <p className="text-body-s text-text-tertiary">{eyebrow}</p>
        <Button variant="ghost" size="sm" icon={RotateCcw} showIcon label="Reset demo" className="-mr-cs-3 max-md:mr-0 max-md:-ml-cs-3" onClick={onReset} />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-cs-3">
        <h1 className="text-heading-1 text-balance text-text-primary max-md:text-heading-2">{title}</h1>
        <div className="flex items-center gap-cs-2"><QualifierTag qualifier="simulated" /><Badge label="Seed 1234" /></div>
      </div>
      <p className="max-w-[680px] text-body-s text-pretty text-text-tertiary">A live demo built only from Countersign registry components. Synthetic prices from a seeded simulator: no market data, no network calls, nothing saved.</p>
    </header>
  );
}

// ---------- review mode ----------
function Review({ onReset, onRun }: { onReset: () => void; onRun: (s: { quantity: number; cap: number }, label: string) => void }) {
  const [selected, setSelected] = React.useState("s177");
  const [problems, setProblems] = React.useState(false);
  const outageRef = React.useRef<HTMLDivElement>(null);
  // After View problems the outage panel moves to the top; focus it once it has rendered there.
  const [focusOutage, setFocusOutage] = React.useState(0);
  React.useEffect(() => { if (focusOutage) outageRef.current?.focus(); }, [focusOutage]);
  const explainRef = React.useRef<HTMLDivElement>(null);

  const viewProblems = () => {
    setProblems(true);
    setSelected("g88");
    setFocusOutage((n) => n + 1);
  };

  const right = [
    <div key="explain" ref={explainRef}><Explanation id={selected} /></div>,
    <div key="bottom" className="grid grid-cols-1 items-start gap-cs-6 lg:grid-cols-2">
      {!problems ? <Outage ref={outageRef} /> : null}
      <PreflightCheck titleAs="h2" name="Before the next run" items={[PREFLIGHT]} checkCount={4} runAnywayNote="Run anyway keeps your original quantity of 100."
        onRun={(chosen) => onRun(chosen.exits === "cap15k" ? { quantity: 100, cap: 15000 } : { quantity: 66, cap: 10000 }, chosen.exits === "cap15k" ? "cap $15,000" : "quantity 66")}
        onRunAnyway={() => onRun({ quantity: 100, cap: 10000 }, "original settings")} />
    </div>,
  ];

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-cs-6 px-cs-4 py-cs-12 max-md:py-cs-8 md:px-cs-8">
      <Header eyebrow="Strategy run 7f2e · ORBT (synthetic) · finished 14:06" title="9 steps had no risk review" onReset={onReset} />
      <RunStatusBanner state="completed-errors" summary="500 steps · 6 executed, 2 rejected · 9 steps had no risk review because Risk check was unavailable." action={{ label: "View problems", onClick: viewProblems }} />
      <div className="grid grid-cols-2 gap-cs-3 md:gap-cs-4 lg:grid-cols-4">
        <MetricTile size="lg" label="Executed" value="6" delta="4 buys, 2 sells" />
        <MetricTile size="lg" label="Rejected" value="2" delta="by Risk check" />
        <MetricTile size="lg" label="Unavailable" value="9" delta="steps 88–96 · no decision" />
        <MetricTile size="lg" label="Portfolio" value="$99,491" delta="−$509 since step 0" qualifier={{ qualifier: "simulated" }} />
      </div>
      <div className="grid grid-cols-1 items-start gap-cs-6 lg:grid-cols-[376px_minmax(0,1fr)]">
        <DecisionTimeline id="run-timeline" titleAs="h2" entries={REVIEW_TIMELINE} count="14 of 500 steps" selectedId={selected} onSelect={(e) => setSelected(e.id)} showMore={{ label: "Show 486 more steps", meta: "older steps", onClick: () => {} }} />
        <div className="flex min-w-0 flex-col gap-cs-6">
          {problems ? <Outage ref={outageRef} /> : null}
          {right}
        </div>
      </div>
    </div>
  );
}

const Outage = React.forwardRef<HTMLDivElement>(function Outage(_, ref) {
  return (
    <div ref={ref} tabIndex={-1} aria-label="Problems: steps 88–96" className="rounded-md outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent-focus-ring">
      <OutageState titleAs="h2" body="Risk check didn’t respond from step 88 to step 96. 9 proposals had no risk review: none were rejected and nothing ran." actions={<><Button variant="secondary" label="Re-run steps 88–96" /><Button variant="ghost" label="Service status" /></>} />
    </div>
  );
});

function Explanation({ id }: { id: string }) {
  if (id === "s177") return (
    <ExplanationCard titleAs="h2" outcome="rejected" subject="Step 177 · SELL 100 ORBT at $104.69" time="14:05:12" title="Rejected by Risk check · Max trade size"
      cells={{ rule: { value: "max_trade_size", sub: "rule 2 of 3" }, limit: { value: "$10,000", sub: "per trade" }, actual: { value: "$10,469", sub: "100 × $104.69" }, margin: { value: "+$469", sub: "4.7% over the limit", tone: "over" } }}
      checks={[{ name: "1 · Enough shares", detail: "needs 100 · holds 100", result: "passed" }, { name: "2 · Max trade size", detail: "$10,469 against $10,000", result: "failed" }, { name: "3 · Concentration", detail: "Risk check stops at the first rule that fails", result: "not-checked" }]}
      note="This SELL would have closed the position. The size cap applies to exits too, so the position stays open."
      actions={<><Button variant="ghost" label="Open raw call" /><Button variant="ghost" label="Show all rejected steps" /></>} />
  );
  if (id === "s214" || id === "s124" || id === "s51") {
    const d = { s214: ["BUY 60 ORBT at $151.20", "$9,072", "60 × $151.20", "$928", "9.3% under · headroom"], s124: ["BUY 100 ORBT at $98.24", "$9,824", "100 × $98.24", "$176", "1.8% under · headroom"], s51: ["SELL 100 ORBT at $94.19", "$9,419", "100 × $94.19", "$581", "5.8% under · headroom"] }[id]!;
    return <ExplanationCard titleAs="h2" outcome="approved" subject={`Step ${id.slice(1)} · ${d[0]}`} time="simulated" title="Approved by Risk check · 3 of 3 rules passed"
      cells={{ rule: { value: "max_trade_size", sub: "deciding rule" }, limit: { value: "$10,000", sub: "per trade" }, actual: { value: d[1], sub: d[2] }, margin: { value: d[3], sub: d[4], tone: "under" } }}
      checks={[{ name: "1 · Enough cash", detail: "cash covers the trade", result: "passed" }, { name: "2 · Max trade size", detail: `${d[1]} against $10,000`, result: "passed" }, { name: "3 · Concentration", detail: "within the 50.0% limit", result: "passed" }]}
      note="Margins are computed from the proposal and the limits." />;
  }
  if (id === "s186") return <Card titleAs="h2" title="Step 186 · Held · no action" region><p className="text-body-m text-text-secondary">No action. The averages crossed upward, but the strategy is already in a position (100 ORBT since step 124).</p></Card>;
  return <ExplanationCard titleAs="h2" outcome="unavailable" subject={id === "g88" ? "Steps 88–96 · BUY 100 ORBT proposed each step" : `Step ${id.slice(1)} · BUY 100 ORBT proposed`} time={id === "g88" ? "13:58:40 → 13:59:52" : "no decision"}
    explanation="No decision. Risk check didn’t respond within 10 s, so nothing ran. This isn’t a rejection." note="No rules ran, so there are no rule rows." actions={<Button variant="secondary" label={id === "g88" ? "Re-run steps 88–96" : `Retry step ${id.slice(1)}`} />} />;
}

// ---------- live mode ----------
const STEP_MS = 40;

function Live({ settings, label, onBack, onReset }: { settings: { quantity: number; cap: number }; label: string; onBack: () => void; onReset: () => void }) {
  const steps = React.useMemo<SimStep[]>(() => simulate({ seed: 1234, steps: 500, cash: 100000, ...settings }), [settings]);
  const [at, setAt] = React.useState(0);
  const [cancelled, setCancelled] = React.useState(false);
  const [selected, setSelected] = React.useState<string>();
  const done = at >= steps.length;

  React.useEffect(() => {
    if (done || cancelled) return;
    const t = window.setInterval(() => setAt((n) => Math.min(steps.length, n + 1)), STEP_MS);
    return () => window.clearInterval(t);
  }, [done, cancelled, steps.length]);

  const seen = steps.slice(0, at);
  const events = seen.flatMap((s) => (s.event ? [s.event] : [])).reverse();
  const t = tally(seen);
  const portfolio = seen.length ? seen[seen.length - 1].portfolio : 100000;
  const delta = portfolio - 100000;
  const lastRejected = events.find((e) => e.state === "rejected");
  const state = cancelled ? "cancelled" : !done ? "running" : t.unavailable > 0 ? "completed-errors" : "completed";
  const counts = `${t.executed} executed, ${t.rejected} rejected`;
  const summary = state === "running" ? `step ${at} of 500 · ${counts}` : state === "cancelled" ? `at step ${at} of 500. Results so far are shown.` : state === "completed-errors" ? `500 steps · ${counts} · ${t.unavailable} steps had no risk review because Risk check was unavailable.` : `500 steps · ${counts}`;
  const title = state === "running" ? `Run 7f2f is at step ${at} of 500` : state === "cancelled" ? `Run 7f2f cancelled at step ${at}` : `Run 7f2f: ${t.rejected} ${t.rejected === 1 ? "rejection" : "rejections"}, ${t.unavailable} without review`;
  const sel = events.find((e) => e.id === selected) ?? lastRejected;

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-cs-6 px-cs-4 py-cs-12 max-md:py-cs-8 md:px-cs-8">
      <Header eyebrow={`Strategy run 7f2f · ORBT (synthetic) · ${label} · quantity ${settings.quantity}, cap ${money(settings.cap, { cents: false })}`} title={title} onReset={onReset} />
      <RunStatusBanner state={state} summary={summary} announcement={state === "running" ? "Run started, 500 steps." : undefined} progress={{ current: at, total: 500 }}
        action={state === "running" ? { label: "Cancel", onClick: () => setCancelled(true) } : { label: "Back to run 7f2e", onClick: onBack }} />
      <div className="grid grid-cols-2 gap-cs-3 md:gap-cs-4 lg:grid-cols-4">
        <MetricTile size="lg" label="Executed" value={String(t.executed)} delta={`${t.buys} ${t.buys === 1 ? "buy" : "buys"}, ${t.sells} ${t.sells === 1 ? "sell" : "sells"}`} />
        <MetricTile size="lg" label="Rejected" value={String(t.rejected)} delta="by Risk check" />
        <MetricTile size="lg" label="Unavailable" value={String(t.unavailable)} delta={t.unavailable ? "no decision · Risk check down" : "none so far"} />
        <MetricTile size="lg" label="Portfolio" value={money(portfolio, { cents: false })} delta={`${money(delta, { cents: false, sign: true })} since step 0`} qualifier={{ qualifier: "simulated" }} />
      </div>
      <div className="grid grid-cols-1 items-start gap-cs-6 lg:grid-cols-[376px_minmax(0,1fr)]">
        <DecisionTimeline id="live-timeline" titleAs="h2" title="Decisions" streaming showRunControls={false} entries={events.slice(0, 12)} count={`${Math.min(12, events.length)} of ${events.length}`} selectedId={sel?.id} onSelect={(e) => setSelected(e.id)} />
        <div className="flex min-w-0 flex-col gap-cs-6">
          {sel ? <LiveExplanation e={sel} cap={settings.cap} /> : <Card titleAs="h2" title="No decisions yet" region><p className="text-body-m text-text-secondary">The strategy proposes a trade when the 5-step average crosses the 30-step average, from step 30.</p></Card>}
        </div>
      </div>
    </div>
  );
}

function LiveExplanation({ e, cap }: { e: SimEvent; cap: number }) {
  if (e.state === "unavailable") return <ExplanationCard titleAs="h2" outcome="unavailable" subject={`Step ${e.step} · BUY ${e.qty} ORBT proposed at ${money(e.price!, { cents: true })}`} time="no decision" explanation="No decision. Risk check didn’t respond within 10 s, so nothing ran. This isn’t a rejection." />;
  if (e.state === "held") return <Card titleAs="h2" title={`Step ${e.step} · Held · no action`} region><p className="text-body-m text-text-secondary">No action. The averages crossed upward, but the strategy is already in a position.</p></Card>;
  const actual = e.actual!;
  const over = actual - cap;
  const rejected = e.state === "rejected";
  const sizeRule = e.rule !== "enough_cash";
  return (
    <ExplanationCard titleAs="h2" outcome={rejected ? "rejected" : "approved"} subject={`Step ${e.step} · ${e.side} ${e.qty} ORBT at ${money(e.price!, { cents: true })}`} time="simulated"
      title={rejected ? `Rejected by Risk check · ${sizeRule ? "Max trade size" : "Enough cash"}` : "Approved by Risk check · 3 of 3 rules passed"}
      cells={{ rule: { value: sizeRule ? "max_trade_size" : "enough_cash", sub: rejected ? (sizeRule ? "rule 2 of 3" : "rule 1 of 3") : "deciding rule" }, limit: { value: money(cap, { cents: false }), sub: "per trade" }, actual: { value: money(actual, { cents: false }), sub: `${e.qty} × ${money(e.price!, { cents: true })}` },
        margin: over > 0 ? { value: money(over, { cents: false, sign: true }), sub: `${((over / cap) * 100).toFixed(1)}% over the limit`, tone: "over" } : { value: money(-over, { cents: false }), sub: `${((-over / cap) * 100).toFixed(1)}% under · headroom`, tone: "under" } }}
      checks={rejected && sizeRule ? [{ name: "1 · Enough shares or cash", detail: "covered", result: "passed" }, { name: "2 · Max trade size", detail: `${money(actual, { cents: false })} against ${money(cap, { cents: false })}`, result: "failed" }, { name: "3 · Concentration", detail: "Risk check stops at the first rule that fails", result: "not-checked" }]
        : rejected ? [{ name: "1 · Enough cash", detail: "not enough cash for the trade", result: "failed" }, { name: "2 · Max trade size", detail: "Risk check stops at the first rule that fails", result: "not-checked" }, { name: "3 · Concentration", detail: "Risk check stops at the first rule that fails", result: "not-checked" }]
        : [{ name: "1 · Enough shares or cash", detail: "covered", result: "passed" }, { name: "2 · Max trade size", detail: `${money(actual, { cents: false })} against ${money(cap, { cents: false })}`, result: "passed" }, { name: "3 · Concentration", detail: "within the 50.0% limit", result: "passed" }]} />
  );
}

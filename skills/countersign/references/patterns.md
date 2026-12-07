# Pattern recipes

Copy and adapt. Imports assume the default shadcn aliases after `npx shadcn@latest add @countersign/<item>`.
All data here is fictional.

## Setup (once)

```css
/* app/globals.css */
@import "tailwindcss";
@import "../styles/countersign.css";
body { background: var(--cs-surface-base); color: var(--cs-text-primary); font-family: var(--cs-font-sans); }
```

Dark is the default; set `data-theme="light"` on `<html>` for Light. Use Geist and Geist Mono if available (the tokens fall back to system fonts).

## 1. Review and approve (a person decides before it runs)

```sh
npx shadcn@latest add @countersign/run-status-banner @countersign/data-table @countersign/review-panel @countersign/decision-timeline
```

```tsx
"use client";
import * as React from "react";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { person } from "@/lib/decision";

const SAM = person("Sam Reyes");

export function Review() {
  const [state, setState] = React.useState<ReviewState>("needs-review");
  const [trail, setTrail] = React.useState<TimelineEntry[]>([
    { id: "p", state: "proposed", summary: "refunds.issue · $240.00 on order 4821", actor: "Ops copilot", time: "14:02:11", amount: "$240.00" },
    { id: "r", state: "needs-review", summary: "refund policy · $240.00 against a $100.00 limit", actor: "Refund policy", time: "14:02:11", amount: "$240.00" },
  ]);
  return (
    <main className="mx-auto flex max-w-content-max flex-col gap-cs-6 p-cs-8">
      <h1 className="text-heading-1">One action needs your signature</h1>
      {/* One filled primary per view: the banner's action is secondary while the panel is open. */}
      <RunStatusBanner state="waiting" summary="1 action needs you. The session continues after." action={{ label: "Review now", variant: "secondary" }} />
      <div className="flex flex-col gap-cs-6 lg:flex-row lg:items-start">
        <ReviewPanel
          className="lg:w-panel-review lg:shrink-0"
          titleAs="h2"
          state={state}
          actor="Ops copilot" time="14:02:11" expiry="expires in 28 min"
          title="Send refund of $240 to order #4821"
          explanation="Needs review · refund policy. $240.00 against a $100.00 auto-approve limit."
          details={[{ key: "Order", value: "#4821 · 2 items · $312.40" }]}
          toolCall={{ name: "refunds.issue", input: { order_id: 4821, amount: "240.00", currency: "USD" } }}
          consequence="Approve runs refunds.issue once. A sent refund can't be recalled from here."
          signedBy={SAM} signedAt="14:05:12" countdown={3}
          result="Ran at 14:05:15. refunds.issue returned succeeded in 840 ms."
          rejectedBy="Sam Reyes" rejectedAt="14:05:40"
          onApprove={() => { setState("approved"); setTrail((t) => [...t, { id: "c", kind: "countersigned", signedBy: SAM, time: "14:05:12" }]); }}
          onCancel={() => setState("needs-review")}
          onRun={() => { setState("executed"); setTrail((t) => [...t, { id: "x", state: "executed", summary: "refunds.issue · succeeded in 840 ms", time: "14:05:15", amount: "$240.00" }]); }}
          onReject={() => setState("rejected")}
          onEdit={() => { /* open the editable fields, then show <DiffView> via edited + diff */ }}
        />
        <div className="min-w-0 flex-1">
          <DecisionTimeline titleAs="h2" title="Order 4821" entries={trail} drawSignatureFor="c" onSelect={() => {}} />
        </div>
      </div>
    </main>
  );
}
```

Focus moves for you: after Approve to "Cancel before it runs" (the countdown is announced), after Reject to the decision line, after it runs to the result.

### 1b. When approving as proposed isn't allowed

Approve runs exactly what's on screen. Before you make it the primary, ask what it would run. If that breaks a policy (outside a change window, over a limit) or includes something with no check result (an order whose check is Unavailable), don't make Approve the primary and don't invent an "approve anyway" path. Pass the reason instead: Approve stays in place, unavailable and explained, and Edit before running becomes the one primary.

```tsx
<ReviewPanel
  titleAs="h2"
  state="needs-review"
  actor="Deploy agent" time="14:10:05"
  title="Run 0087_add_orders_status_index on orders-prod"
  explanation="Needs review · change policy. 14:10 UTC is outside the 22:00–06:00 UTC window."
  consequence="Nothing has run. This migration can't be rolled back automatically."
  approveUnavailable="policy allows production migrations only 22:00–06:00 UTC. Use Edit before running to schedule it."
  onEdit={() => { /* edit the run time; approving the edit shows the Diff view */ }}
  onReject={() => setState("rejected")}
/>
```

Or narrow the approval to what was checked, and name it in the title and the consequence: `title="Sell 300 NOVA (orders 1 and 2)"`, `consequence="Order 3 has no risk check result and isn't sent. Filled orders can't be recalled."`.

## 2. Override with a reason (policy option, off by default)

```tsx
<ReviewPanel
  state={state /* "rejected-check" → "overridden" */}
  allowOverride
  actor="Risk check" time="14:04:31"
  title="Buy 100 ORBT at $104.69"
  explanation="Rejected by Risk check · max trade size. $10,469 against a $10,000 limit, over by $469."
  details={[{ key: "Rule", value: "max_trade_size" }, { key: "Limit", value: "$10,000" }, { key: "Actual", value: "$10,469 · 100 × $104.69" }]}
  signedBy={person("Sam Reyes")} signedAt="14:07:30"
  overrideReason={reason}
  onOverride={(r) => { setReason(r); setState("overridden"); }}
/>
```

The confirm stays unavailable until the trimmed reason has text; it's a secondary with the same weight as "Keep rejected". In the timeline, record it as `{ kind: "override", signedBy, overriddenActor: "Risk check", original: "Rejected by Risk check · max trade size · $10,469 against $10,000", reason }`: the original rejection stays visible.

## 3. Outage (a system failed: no decision)

```tsx
import { OutageState } from "@/components/ui/outage-state";
import { Button } from "@/components/ui/button";

<OutageState
  titleAs="h2"
  body="Risk check hasn't responded since 13:58:40. 9 proposals are waiting for a risk review; none were rejected and nothing ran."
  actions={<><Button variant="secondary" label="Retry all 9" /><Button variant="ghost" label="Service status" /></>}
/>
```

A stale or missing data feed is the same family: show `DataFreshness status="stale"` with the age, mark the affected values `Stale`, and if a decision can't be made, use `state: "unavailable"` with "didn't respond" wording. In a timeline, group consecutive Unavailable entries: `{ kind: "grouped", state: "unavailable", range: "steps 88–96", entries }`. End the run `completed-errors`.

## 4. Explanation card (show the working)

```tsx
import { ExplanationCard } from "@/components/ui/explanation-card";

<ExplanationCard
  outcome="rejected"
  subject="Step 177 · SELL 100 ORBT at $104.69" time="14:05:12"
  title="Rejected by Risk check · Max trade size"
  cells={{
    rule: { value: "max_trade_size", sub: "rule 2 of 3" },
    limit: { value: "$10,000", sub: "per trade" },
    actual: { value: "$10,469", sub: "100 × $104.69" },
    margin: { value: "+$469", sub: "4.7% over the limit", tone: "over" },
  }}
  checks={[
    { name: "1 · Enough shares", detail: "needs 100 · holds 100", result: "passed" },
    { name: "2 · Max trade size", detail: "$10,469 against $10,000", result: "failed" },
    { name: "3 · Concentration", detail: "Risk check stops at the first rule that fails", result: "not-checked" },
  ]}
/>
```

For an outage use `outcome="unavailable"` with `explanation="No decision. Risk check didn't respond within 10 s, so nothing ran. This isn't a rejection."` (no cells, no rule rows).

## 5. Streaming run

```tsx
<RunStatusBanner state="running" summary={`step ${step} of 500 · ${executed} executed, ${rejected} rejected`} progress={{ current: step, total: 500 }} action={{ label: "Cancel", onClick: cancel }} />
<DecisionTimeline titleAs="h2" title="Decisions" streaming showRunControls={false} entries={newestFirst} count={`${newestFirst.length} of ${total}`} />
```

`showRunControls={false}` keeps one pulse and one Cancel per run (the banner's). The timeline throttles announcements and queues rows while the reader is inside it.

## 6. Pre-flight with one-click fixes

```tsx
import { PreflightCheck } from "@/components/ui/preflight-check";

<PreflightCheck
  checkCount={4}
  items={[{
    id: "cap", severity: "warning", title: "Most BUYs will be rejected.",
    detail: "With 100 shares and a $10,000 cap, any BUY above $100.00 is over the cap.",
    fixes: [{ id: "q66", label: "Set quantity to 66", math: "66 × $151.50 = $9,999, under the $10,000 cap up to $151.50.", appliedDetail: "Quantity set to 66.", runLabel: "Run with quantity 66" }],
  }]}
  onRun={run} onRunAnyway={runAnyway} runAnywayNote="Run anyway keeps your original quantity of 100."
/>
```

## 7. Irreversible actions

Say it before the button, in the consequence line: "Approve sends 1,200 emails once. Sent emails can't be recalled." / "Approve runs the migration on production. It can't be rolled back automatically; the backup from 02:00 is the restore point." For destructive actions you start (delete), use `Dialog kind="destructive"`: the title names the object, the body states the consequence and what's kept, the confirm repeats the verb and object.

## Tool calls

Show the exact call with `ToolCallCard` (`status`: `proposed | running | executed | not-executed | unavailable`), raw JSON one tab away. Don't syntax-colour JSON.

## Metric tiles and freshness

`MetricTile` for counts and values (deltas with a reference and a true minus; `qualifier={{ qualifier: "simulated" }}`; `state="not-logged"` for missing values). `DataFreshness` (`live | updated | stale | unknown`) once per view.

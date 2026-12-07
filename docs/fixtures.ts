/*
 * Fictional data shared by the docs examples and the demos. Nothing here is real: a simulated strategy agent
 * trades a synthetic ticker (ORBT), and an operations copilot works for a fictional online shop.
 */
import { person } from "@/registry/countersign/lib/decision";
import type { TimelineEntry } from "@/registry/countersign/ui/decision-timeline";
import type { PreflightItem } from "@/registry/countersign/ui/preflight-check";
import type { RuleCheck } from "@/registry/countersign/ui/explanation-card";

export const SAM = person("Sam Reyes");

/** JSON for display with money fields keeping their cents ("amount": 240.00), as the tool sent them. */
export function json(value: unknown) {
  return JSON.stringify(value, null, 2).replace(/("(?:amount|total|refund_amount)": )(-?\d+(?:\.\d+)?)/g, (_, k, n) => `${k}${Number(n).toFixed(2)}`);
}

export const REFUND_INPUT = { order_id: 4821, amount: 240.0, currency: "USD", reason: "item_damaged", notify_customer: true };
export const REFUND_OUTPUT = { refund_id: "rf_3K9Q", status: "succeeded", amount: 240.0 };

export const REFUND_PANEL = {
  actor: "Ops copilot",
  time: "14:02:11",
  expiry: "expires in 28 min",
  title: "Send refund of $240 to order #4821",
  explanation: "Needs review · refund policy. $240.00 against a $100.00 auto-approve limit.",
  details: [
    { key: "Order", value: "#4821 · 2 items · $312.40" },
    { key: "Reason", value: "item_damaged · message 14:01" },
  ],
  toolCall: { name: "refunds.issue", input: json({ order_id: 4821, amount: 240.0, currency: "USD", notify_customer: true }) },
  consequence: "Approve runs refunds.issue once. A sent refund can’t be recalled from here.",
};

export const TRADE_PANEL = {
  actor: "Risk check",
  time: "14:04:31",
  title: "Buy 100 ORBT at $104.69",
  explanation: "Rejected by Risk check · max trade size. $10,469 against a $10,000 limit, over by $469.",
  details: [
    { key: "Rule", value: "max_trade_size" },
    { key: "Limit", value: "$10,000" },
    { key: "Actual", value: "$10,469 · 100 × $104.69" },
  ],
};

export const TIMELINE: TimelineEntry[] = [
  { id: "t1", state: "needs-review", summary: "refund policy · $240.00 against a $100.00 limit", meta: "expires in 28 min", amount: "$240.00" },
  { id: "t2", kind: "override", signedBy: SAM, overriddenActor: "Risk check", original: "Rejected by Risk check · max trade size · $10,469 against $10,000", reason: "hedging an existing short position.", time: "14:07:30", amount: "$10,469" },
  { id: "t3", state: "rejected", summary: "max trade size · $10,469 against $10,000", actor: "Risk check", time: "14:04:31", amount: "$10,469" },
  { id: "t4", kind: "countersigned", signedBy: SAM, time: "14:05:12" },
  { id: "t5", state: "executed", summary: "refunds.issue · succeeded in 840 ms", time: "14:05:13", amount: "$180.00" },
  { id: "t6", state: "held", summary: "already in a position", actor: "Strategy agent", time: "14:03:10" },
  { id: "t7", state: "unavailable", summary: "Risk check didn’t respond in 10 s", time: "13:58:40" },
];

export const OUTAGE_GROUP: TimelineEntry = {
  id: "g88",
  kind: "grouped",
  state: "unavailable",
  range: "steps 88–96",
  summary: "Risk check didn’t respond. 9 proposals had no risk review; nothing ran.",
  meta: "13:58:40 → 13:59:52",
  entries: Array.from({ length: 9 }, (_, i) => ({ id: `s${88 + i}`, state: "unavailable" as const, summary: "Risk check didn’t respond in 10 s", meta: `step ${88 + i} · 13:${String(58 + Math.floor((40 + i * 9) / 60)).padStart(2, "0")}:${String((40 + i * 9) % 60).padStart(2, "0")}` })),
};

export const REJECTED_CHECKS: RuleCheck[] = [
  { name: "1 · Enough shares", detail: "needs 100 · holds 100", result: "passed" },
  { name: "2 · Max trade size", detail: "$10,469 against $10,000", result: "failed" },
  { name: "3 · Concentration", detail: "Risk check stops at the first rule that fails", result: "not-checked" },
];

export const PREFLIGHT_WARNING: PreflightItem = {
  id: "cap",
  severity: "warning",
  title: "Most BUYs will be rejected.",
  detail: "With 100 shares and a $10,000 cap, any BUY above $100.00 is over the cap. The price starts at $100.00.",
  fixes: [
    { id: "q66", label: "Set quantity to 66", math: "66 × $151.50 = $9,999, so each trade stays under the $10,000 cap up to $151.50.", appliedDetail: "Quantity set to 66. 66 × $151.50 = $9,999. BUYs fit the $10,000 cap up to $151.50.", runLabel: "Run with quantity 66" },
    { id: "cap15k", label: "Raise cap to $15,000", math: "100 × $150.00 = $15,000, so 100 shares fit up to $150.00.", appliedDetail: "Cap raised to $15,000. 100 × $150.00 = $15,000. BUYs fit up to $150.00.", runLabel: "Run with a $15,000 cap" },
  ],
};

export const PREFLIGHT_BLOCKING: PreflightItem = {
  id: "cash",
  severity: "blocking",
  title: "Every BUY will be rejected for insufficient cash.",
  detail: "One trade costs $12,000 at the starting price, more than the $10,000 starting cash.",
  fixes: [
    { id: "q80", label: "Set quantity to 80", math: "80 × $120.00 = $9,600, within $10,000.", appliedDetail: "Quantity set to 80. 80 × $120.00 = $9,600, within $10,000 of cash.", runLabel: "Run with quantity 80" },
    { id: "cash15k", label: "Raise cash to $15,000", math: "100 × $120.00 = $12,000, within $15,000.", appliedDetail: "Cash raised to $15,000. 100 × $120.00 = $12,000.", runLabel: "Run with $15,000 cash" },
  ],
};

/** The explanation's tense follows the state: "Needs review" only while a person still has to decide. */
export function reviewExplanation(text: string, state: string) {
  const waiting = state === "needs-review" || state === "approving" || state === "rejecting";
  return text.replace(/^Need(s|ed) review/, waiting ? "Needs review" : "Needed review");
}

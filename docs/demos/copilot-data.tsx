/* Fictional data for the copilot demo, shared with the product preview on the home page. */
import * as React from "react";
import { person, type DecisionState } from "@/registry/countersign/lib/decision";
import type { Column } from "@/registry/countersign/ui/data-table";
import type { ReviewState } from "@/registry/countersign/ui/review-panel";
import type { TimelineEntry } from "@/registry/countersign/ui/decision-timeline";
import { ConfidenceIndicator } from "@/registry/countersign/ui/confidence-indicator";

export const SAM = person("Sam Reyes");

export type Item = {
  id: string;
  time: string;
  state: DecisionState;
  tool: string;
  action: string;
  /** Short name for two-line rows. */
  what: string;
  amount: string;
  panel: {
    title: string;
    explanation: string;
    details: { key: string; value: React.ReactNode }[];
    input: Record<string, unknown>;
    consequence: string;
    initial: ReviewState;
    actor: string;
    expiry?: string;
    expiredAt?: string;
    allowOverride?: boolean;
    rejectedBy?: string;
    editable?: { field: string; label: string; prefix?: string; value: string }[];
  };
};

export const ITEMS: Item[] = [
  { id: "4821", time: "14:05:10", what: "Refund · order 4821", state: "needs-review", tool: "refunds.issue", action: "refunds.issue · order 4821", amount: "$240.00", panel: {
    title: "Send refund of $240 to order #4821", explanation: "Needs review · refund policy. $240.00 against a $100.00 auto-approve limit.",
    details: [{ key: "Order", value: "#4821 · 2 items · $312.40" }, { key: "Reason", value: "item_damaged · message 14:01" }, { key: "Confidence", value: <ConfidenceIndicator value={0.82} showLabel={false} /> }],
    input: { order_id: 4821, amount: 240.0, currency: "USD", notify_customer: true }, consequence: "Approve runs refunds.issue once. A sent refund can’t be recalled from here.",
    initial: "needs-review", actor: "Ops copilot", expiry: "expires in 28 min",
    editable: [{ field: "amount", label: "Refund amount", prefix: "$", value: "240.00" }, { field: "note", label: "Note to the customer", value: "" }],
  } },
  { id: "4815", time: "14:05:02", what: "Refund · order 4815", state: "edited", tool: "refunds.issue", action: "refunds.issue · order 4815 · ran 14:05:05", amount: "$180.00", panel: {
    title: "Send refund of $180 to order #4815", explanation: "Reviewed under the refund policy: $240.00 proposed against a $100.00 auto-approve limit; edited to $180.00.",
    details: [{ key: "Order", value: "#4815 · 3 items · $412.00" }, { key: "Reason", value: "item_damaged · photos 13:58" }],
    input: { order_id: 4815, amount: 180.0, currency: "USD", note: "Partial refund: one item kept" }, consequence: "", initial: "executed", actor: "Ops copilot",
  } },
  { id: "email", time: "14:04:58", what: "Delay notice email", state: "needs-review", tool: "email.send", action: "email.send · delay notice to 312 customers", amount: "312 emails", panel: {
    title: "Email a delay notice to 312 customers", explanation: "Needs review · bulk email policy. 312 recipients against a 50-recipient auto-send limit.",
    details: [{ key: "Template", value: "delay_notice_v3 · 2 paragraphs" }, { key: "Recipients", value: "312 · orders shipped 28–29 Nov" }, { key: "Confidence", value: <ConfidenceIndicator value={0.64} showLabel={false} /> }],
    input: { template: "delay_notice_v3", recipients: 312, send_at: "now" }, consequence: "Approve sends 312 emails once. Sent emails can’t be recalled.", initial: "needs-review", actor: "Ops copilot", expiry: "expires in 26 min",
  } },
  { id: "4830", time: "14:04:31", what: "Cancel · order 4830", state: "needs-review", tool: "orders.cancel", action: "orders.cancel · order 4830", amount: "$1,180.00", panel: {
    title: "Cancel order #4830 ($1,180.00)", explanation: "Needs review · cancellation policy. $1,180.00 against a $500.00 auto-cancel limit.",
    details: [{ key: "Order", value: "#4830 · 1 item · $1,180.00" }, { key: "Reason", value: "customer request · chat 14:03" }, { key: "Confidence", value: <ConfidenceIndicator value={0.91} showLabel={false} /> }],
    input: { order_id: 4830, refund: "full", restock: true }, consequence: "Approve cancels the order and refunds $1,180.00 once.", initial: "needs-review", actor: "Ops copilot", expiry: "expires in 25 min",
  } },
  { id: "4790", time: "13:49:30", what: "Refund · order 4790", state: "rejected", tool: "refunds.issue", action: "refunds.issue · order 4790 · over $500", amount: "$620.00", panel: {
    title: "Send refund of $620 to order #4790", explanation: "Rejected by Refund policy · refund over $500. $620.00 against a $500.00 limit, over by $120.00.",
    details: [{ key: "Rule", value: "max_refund" }, { key: "Limit", value: "$500.00" }, { key: "Actual", value: "$620.00 · order total" }],
    input: { order_id: 4790, amount: 620.0, currency: "USD" }, consequence: "", initial: "rejected-check", actor: "Refund policy", allowOverride: true,
  } },
  { id: "4799", time: "13:32:11", what: "Refund · order 4799", state: "expired", tool: "refunds.issue", action: "refunds.issue · order 4799 · no review in 30 min", amount: "$95.00", panel: {
    title: "Send refund of $95 to order #4799", explanation: "Needed review under the refund policy: $95.00 for a repeat customer flagged for review.",
    details: [{ key: "Order", value: "#4799 · 1 item · $95.00" }], input: { order_id: 4799, amount: 95.0 }, consequence: "Expired after 30 min with no review. Nothing ran.", initial: "expired", actor: "Ops copilot", expiredAt: "expired 14:02:11",
  } },
];

export const INITIAL_TIMELINE: TimelineEntry[] = [
  { id: "tl-4821", state: "needs-review", summary: "refund policy · $240.00 against a $100.00 limit", meta: "order 4821 · proposed 14:05:10 · expires in 28 min", amount: "$240.00" },
  { id: "tl-4815x", state: "executed", summary: "refunds.issue · order 4815 · succeeded in 840 ms", meta: "ran 14:05:05 → 14:05:06", amount: "$180.00" },
  { id: "tl-4815c", kind: "countersigned", state: "edited", signedBy: SAM, label: "Edited and approved by Sam Reyes", time: "14:05:02 · order 4815", amount: "$180.00" },
  { id: "tl-4790", state: "rejected", summary: "refund over $500 · $620.00 against $500.00", actor: "Refund policy", time: "13:49:30 · order 4790", amount: "$620.00" },
  { id: "tl-4822", state: "rejected", summary: "refund policy · duplicate of refund rf_2P1A", actor: "Refund policy", time: "13:49:02 · order 4822", amount: "$240.00" },
  { id: "tl-held", state: "held", summary: "nothing to refund for order 4822 (refunded 28 Nov)", actor: "Ops copilot", time: "13:40:10" },
  { id: "tl-unav", state: "unavailable", summary: "Payments API didn’t respond in 10 s", time: "13:38:40" },
];

export const LABEL: Partial<Record<DecisionState, string>> = { "needs-review": "Needs review", edited: "Edited before running", rejected: "Rejected", expired: "Expired", executed: "Executed", approved: "Approved", unavailable: "Unavailable · no decision" };
export const COLUMNS: Column<Item & { decision: DecisionState }>[] = [
  { key: "time", header: "Time", kind: "mono", width: 96, value: (r) => r.time, sortable: false },
  { key: "decision", header: "Decision", kind: "decision", width: 176, value: (r) => ({ state: r.decision, label: LABEL[r.decision] ?? r.decision }) },
  { key: "action", header: "Action", kind: "text", value: (r) => r.action },
  { key: "amount", header: "Amount", kind: "numeric", width: 120, align: "end", value: (r) => r.amount },
];

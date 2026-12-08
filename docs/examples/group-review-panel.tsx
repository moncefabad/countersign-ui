"use client";

import * as React from "react";
import type { GroupView } from "@/registry/countersign/lib/review-group";
import { GroupReviewPanel } from "@/registry/countersign/ui/group-review-panel";
import { Example } from "@/docs/site/doc-page";

// Fixed views, as groupView() returns them. The live version is the 14 refunds demo.
const usd = (value: number) => ({ amount: { value, currency: "USD" }, amountText: `$${(value / 100).toFixed(2)}` });
const ITEMS = ([[7701, 1800], [7702, 5300], [7704, 4900], [7706, 4200], [7707, 3150], [7708, 2900], [7710, 4400], [7711, 2750], [7713, 3850], [7714, 4600], [7716, 3400]] as const).map(([n, c]) => ({ id: `r${n}`, title: `Refund order ${n}`, ...usd(c), state: "needs-review" as const }));
const s = (n: number, more: object = {}) => ({ ...ITEMS.find((i) => i.id === `r${n}`)!, ...more });
const RECORD = [{ label: "Carrier", value: "Delivered 2 Dec, 14:10" }, { label: "Signed for", value: "T. Alba" }, { label: "Customer", value: "“It never arrived”" }];
export const GROUP: GroupView = {
  id: "g", state: "open", rule: "parcel not delivered", noun: { one: "refund", many: "refunds" }, proposedBy: "Support agent", question: "What does the carrier’s record say?",
  answers: [{ value: "lost", label: "Lost" }, { value: "returned", label: "Returned" }, { value: "delivered", label: "Delivered" }, { value: "cant-tell", label: "I can’t tell" }],
  sample: [s(7704), s(7713), s(7708)], items: ITEMS, left: [], unsaved: 0,
  apart: [{ id: "r7703", title: "Refund order 7703", ...usd(18000), reason: "3 times the usual amount", state: "needs-review" }, { id: "r7709", title: "Refund order 7709", ...usd(3800), reason: "Second refund this month", state: "needs-review" }, { id: "r7712", title: "Refund order 7712", ...usd(2400), reason: "It has no check result", state: "needs-review" }],
};
const sam = { name: "Sam Reyes", me: true, at: "2026-12-10T15:29:00Z" }, done = { answer: "Lost", evidence: RECORD };
const ran = ITEMS.map((i) => (i.id === "r7706" ? { ...i, state: "not-executed" as const, note: "the card is closed" } : { ...i, state: "executed" as const }));
const noop = () => {};
const P = ({ name, ...view }: Partial<GroupView> & { name: string }) => <GroupReviewPanel className="max-w-[680px]" aria-labelledby={undefined} aria-label={`Example: ${name}`} view={{ ...GROUP, ...view }} onOpen={noop} onAnswer={noop} onSign={noop} onSendBack={noop} onSplit={noop} />;

export default function Examples() {
  return (
    <>
      <Example title="Before" description="The server picked three. Approve is unavailable until they’re answered."><P name="before" /></Example>
      <Example title="One opened" description="The evidence, and a question about it."><P name="one opened" sample={[s(7704, { ...done, answer: "Returned" }), s(7713, { evidence: RECORD }), s(7708)]} /></Example>
      <Example title="One is wrong" description="They can’t be approved together any more."><P name="one is wrong" state="stopped" stopped="Sam Reyes answered “Delivered” for “Refund order 7713”." sample={[s(7704, { ...done, answer: "Returned" }), s(7713, { ...done, answer: "Delivered" })]} /></Example>
      <Example title="Ready" description="It says how many nobody has looked at."><P name="ready" sample={[s(7704, { ...done, answer: "Returned" }), s(7706, done), s(7708, done)]} /></Example>
      <Example title="Signed, and one failed" description="The failure has its own line. Only the ones that ran are added up."><P name="signed, and one failed" state="signed" decidedBy={sam} record="Sam Reyes signed 11 refunds, $412.50 in total, and opened 3" items={ran} /></Example>
      <Example title="The server stopped halfway" description="It counts only what was saved, and can be finished."><P name="the server stopped halfway" state="saving" decidedBy={sam} unsaved={5} record="Sam Reyes signed 6 refunds, $223.00 in total, and opened 3" items={ITEMS.slice(0, 6).map((i) => ({ ...i, state: "approved" as const }))} /></Example>
      <Example title="One left the group" description="With the reason. It isn’t signed."><P name="one left the group" items={ITEMS.slice(1)} left={[{ ...s(7701), reason: "It changed" }]} /></Example>
    </>
  );
}

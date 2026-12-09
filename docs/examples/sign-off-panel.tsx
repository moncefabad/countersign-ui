"use client";

import * as React from "react";
import type { ReviewView } from "@/registry/countersign/lib/review";
import { SignOffHistory, SignOffPanel } from "@/registry/countersign/ui/sign-off-panel";
import { Example } from "@/docs/site/doc-page";
import { paymentContent } from "@/docs/demos/payment-data";

// Fixed views, as viewFor() returns them. The live version is the supplier payment demo.
const t = (m: number) => `2026-12-10T14:${m}:00Z`;
const VIEW: ReviewView = { id: "pay-INV-2207", revision: 1, fingerprint: "example", state: "needs-review", content: paymentContent("4410"), proposedBy: "Payables agent", requestedBy: "Priya Nair", needed: 2, signed: 0, mine: false, signatures: [], voided: [], history: [] };
const VOIDED = [{ name: "Sam Reyes", at: t(44), revision: 1 }];
const V2: ReviewView = { ...VIEW, revision: 2, content: paymentContent("7731"), voided: VOIDED };
const noop = () => {};
const REFUND: ReviewView = { id: "refund-7720", revision: 1, fingerprint: "example", state: "executed", proposedBy: "Support agent", needed: 1, signed: 0, mine: false, signatures: [], voided: [], history: [], outcome: "Refunded $18.00 to the card",
  content: { title: "Refund order 7720", action: { name: "refunds.issue", input: { order: 7720 } }, facts: [{ label: "Order", value: "7720" }, { label: "Amount", value: "$18.00" }], policy: { name: "Refunds under $60", signatures: 1, risk: "normal", undo: { minutes: 1440 } }, check: { rule: "parcel not delivered", passed: true } },
  permit: { title: "Late refunds under $50", owner: "Sam Reyes", version: 1, at: "2026-12-11T18:05:00Z" } };
// Every panel on this page has the same title, so each region gets its own name.
const P = ({ view, name, ...props }: Partial<React.ComponentProps<typeof SignOffPanel>> & { view: ReviewView; name: string }) => <SignOffPanel aria-labelledby={undefined} aria-label={`Example: ${name}`} view={view} titleAs="h3" approveLabel="Approve payment" onSign={noop} onWithdraw={noop} onReject={noop} onSendBack={noop} {...props} />;

/** A new version arrives while version 1 is open. */
function Changing({ from, name }: { from: ReviewView; name: string }) {
  const [view, setView] = React.useState(from);
  React.useEffect(() => { const x = window.setTimeout(() => setView(V2), 0); return () => window.clearTimeout(x); }, []);
  return <P name={name} view={view} />;
}

export default function Examples() {
  return (
    <>
      <Example title="Ask first, then show" description="The account stays hidden until the person says what they expect. The answers come from the app’s own data."><P name="ask first, then show" view={VIEW} /></Example>
      <Example title="Same" description="The pick matches the request."><P name="same" view={VIEW} defaultAnswer={{ picked: "4410" }} /></Example>
      <Example title="Different" description="Nothing is signed, and Send back is the next step."><P name="different" view={VIEW} defaultAnswer={{ picked: "2096" }} /></Example>
      <Example title="Signed by one of two"><P name="signed by one of two" view={{ ...VIEW, signed: 1, mine: true, signatures: [{ name: "Sam Reyes", at: t(44) }] }} /></Example>
      <Example title="It changes while open" description="The old version stays put and can’t be signed. Focus doesn’t move."><Changing name="it changes while open" from={{ ...VIEW, signed: 1 }} /></Example>
      <Example title="Your signature stops counting" description="Marked at once, in words as well as grey."><Changing name="your signature stops counting" from={{ ...VIEW, signed: 1, mine: true, signatures: [{ name: "Sam Reyes", at: t(44) }] }} /></Example>
      <Example title="A new key fact" description="The change is shown straight away, and the question is how it was confirmed."><P name="a new key fact" view={V2} /></Example>
      <Example title="Not confirmed"><P name="not confirmed" view={V2} defaultAnswer={{ confirmation: "no" }} /></Example>
      <Example title="Sent back"><P name="sent back" view={{ ...V2, state: "sent-back", question: "Who confirmed the new account?" }} /></Example>
      <Example title="Signed by two people"><P name="signed by two people" view={{ ...VIEW, revision: 3, state: "executed", signed: 2, mine: true, voided: VOIDED, signatures: [{ name: "Dana Okafor", at: t(56) }, { name: "Sam Reyes", at: t(59) }], outcome: "Paid to the account ending 4410" }} /></Example>
      <Example title="Approved by a permission, with Undo" description="New in 0.4. No person signed it, so there’s no stroke. Undo is there only because the policy and the app give a real one."><P name="approved by a permission" approveLabel="Approve" view={REFUND} undo={{ state: "available", until: "2026-12-12T18:05:00Z", does: "Takes $18.00 back from the customer’s card." }} onUndo={noop} onReceipt={noop} /></Example>
      <Example title="The permission didn’t approve it" description="The reason comes first; then it’s a normal review."><P name="the permission didn't approve it" approveLabel="Approve" view={{ ...REFUND, id: "refund-7722", state: "needs-review", permit: undefined, outcome: undefined, content: { ...REFUND.content, title: "Refund order 7722", facts: [{ label: "Order", value: "7722" }, { label: "Amount", value: "$72.40" }] }, notPermitted: "It’s $72.40, over the $50.00 limit for one refund. A person has to review it." }} /></Example>
      <Example title="Undoing" description="The undo is its own request. This stays Executed until it has run."><P name="undoing" approveLabel="Approve" view={REFUND} undo={{ state: "running", by: "Sam Reyes" }} onUndo={noop} /></Example>
      <Example title="Undone"><P name="undone" approveLabel="Approve" view={REFUND} undo={{ state: "done", by: "Sam Reyes", at: "2026-12-11T18:14:00Z", undo: "undo:refund-7720:1" }} onUndo={noop} onReceipt={noop} /></Example>
      <Example title="Too late to undo" description="No button, and the reason."><P name="too late to undo" approveLabel="Approve" view={REFUND} undo={{ state: "too-late", reason: "Can’t undo after 1 day." }} onUndo={noop} /></Example>
      <Example title="The undo didn’t run" description="Said plainly. It stays Executed."><P name="the undo didn't run" approveLabel="Approve" view={REFUND} undo={{ state: "failed", by: "Sam Reyes", at: "2026-12-11T18:14:00Z", error: "The card ending 0417 is closed", retry: true, until: "2026-12-12T18:05:00Z", does: "Takes $18.00 back from the customer’s card." }} onUndo={noop} /></Example>
      <Example title="History" description="States have their glyph. Signatures and changes are events, so they get a plain dot.">
        <SignOffHistory className="max-w-[360px]" titleAs="h3" items={[{ id: "3", state: "sent-back", text: "Sent back by Dana Okafor", meta: "version 2 · “Who confirmed the new account?”", at: t(50) }, { id: "2", text: "Bank account changed", meta: "version 2 · from an email", at: t(47) }, { id: "1", text: "Sam Reyes signed version 1", meta: "no longer counts", at: t(44) }, { id: "0", state: "proposed", text: "Proposed by Payables agent", meta: "version 1 · asked for by Priya Nair", at: t(41) }]} />
      </Example>
    </>
  );
}

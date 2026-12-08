"use client";

import * as React from "react";
import { ReviewDesk, type DeskItem } from "@/registry/countersign/ui/review-desk";
import { Example } from "@/docs/site/doc-page";

const ROWS: DeskItem[] = [
  { id: "pay", title: "Pay $48,000.00 to Ostrel Packaging", note: "0 of 2 signed", state: "needs-review", filter: "review" },
  { id: "refunds", title: "14 refunds", note: "11 alike, 3 set apart", amount: "$654.50", state: "needs-review", filter: "review" },
  { id: "drop", title: "Drop column legacy_email", note: "Database agent", state: "needs-review", filter: "review" },
  { id: "old", title: "Deploy web 4.17.2", note: "Executed", state: "executed", filter: "done" },
];
const Desk = (p: Partial<React.ComponentProps<typeof ReviewDesk>> & { name: string }) => { const { name, ...props } = p; return <ReviewDesk aria-labelledby={undefined} aria-label={`Example: ${name}`} items={ROWS} asOf="15:29" renderItem={(id, { unavailable }) => <div className="flex min-h-[160px] flex-col gap-cs-2 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-card"><p className="text-heading-3 text-text-primary">{ROWS.find((r) => r.id === id)?.title}</p><p className="text-body-s text-text-secondary">{unavailable ?? "Your panel goes here."}</p></div>} {...props} />; };

/** The payment is signed a moment after the page loads, and a new request arrives. */
function Decided() {
  const [items, setItems] = React.useState(ROWS);
  React.useEffect(() => { const t = window.setTimeout(() => setItems([{ id: "new", title: "Deploy web 4.18.0", note: "Release agent", state: "needs-review", filter: "review" }, { ...ROWS[0], note: "1 of 2 signed", filter: "waiting" }, ...ROWS.slice(1)]), 0); return () => window.clearTimeout(t); }, []);
  return <Desk name="decided" items={items} />;
}

export default function Examples() {
  return (
    <>
      <Example title="Queue and review" description="The whole thing, with real panels, is in the desk demo."><Desk name="queue and review" /></Example>
      <Example title="Decided, and a new request" description="The row stays where it was. The new one waits behind “Show 1 new”, and Next is up to the person."><Decided /></Example>
      <Example title="Outage" description="People can read, but not approve."><Desk name="outage" status="outage" onRetry={() => {}} /></Example>
      <Example title="Loading"><Desk name="loading" items={[]} status="loading" asOf={undefined} /></Example>
      <Example title="Empty"><Desk name="empty" items={[]} /></Example>
    </>
  );
}

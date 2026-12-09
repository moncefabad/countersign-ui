"use client";

import * as React from "react";
import type { PermissionTerms, PermissionView, Preview } from "@/registry/countersign/lib/review-permission";
import { PermissionDraft, PermissionPanel } from "@/registry/countersign/ui/permission-panel";
import { Example } from "@/docs/site/doc-page";
import data from "@/docs/examples/stage-d-data.json";

// Fixed views, as permissionView() returns them. The live version is the "Should the agent stop asking?" demo.
const terms = data.terms as unknown as PermissionTerms, preview = data.preview as unknown as Preview;
const base: PermissionView = {
  id: "late-refunds", state: "in-force", title: "Late refunds under $50", usage: "Used 12 of 50 · $380.00 of $500.00 · ends 10 January", fullest: 0.76,
  covers: "refunds.issue that passed “parcel not delivered”", each: "Up to $50.00", owner: "Sam Reyes", version: 1,
  signed: { name: "Sam Reyes", at: "2026-12-11T18:02:00.000Z", version: 1 },
  can: { sign: false, pause: true, resume: false, revoke: true, change: true },
  uses: [{ request: "refund-7724", title: "Refund order 7724", at: "2026-12-11T18:09:00.000Z", version: 1, amountText: "$9.50" }, { request: "refund-7721", title: "Refund order 7721", at: "2026-12-11T18:06:00.000Z", version: 1, amountText: "$26.50" }],
};
const noop = () => {};
const P = ({ name, ...v }: Partial<PermissionView> & { name: string }) => <PermissionPanel aria-labelledby={undefined} aria-label={`Example: ${name}`} view={{ ...base, ...v }} timeZone="UTC" onPause={noop} onResume={noop} onRevoke={noop} onChange={noop} onReviewDraft={noop} />;

export default function Examples() {
  const [draft, setDraft] = React.useState(terms);
  return (
    <>
      <Example title="Draft" description="Move a limit and the past 30 days are replayed. The ones later sent back come first.">
        <PermissionDraft aria-labelledby={undefined} aria-label="Example: draft" terms={draft} onChange={setDraft} preview={preview} who="the support agent" doing="issue refunds" now="2026-12-11T18:02:00.000Z" timeZone="UTC" onSign={noop} onCancel={noop} />
      </Example>
      <Example title="In force" description="The owner's signature has the stroke. The refunds it approves don't."><P name="in force" /></Example>
      <Example title="Near a limit" description="What's left, and what happens to a refund over it."><P name="near a limit" usage="Used 47 of 50 · $480.00 of $500.00 · ends 10 January" fullest={0.96} near="$20.00 and 3 uses left" /></Example>
      <Example title="Paused" description="Anyone can pause it. Only the owner can resume it."><P name="paused" state="paused" reason="Dana Okafor paused the permission at 18:40." paused={{ name: "Dana Okafor", at: "2026-12-11T18:40:00.000Z" }} can={{ sign: false, pause: false, resume: true, revoke: true, change: true }} /></Example>
      <Example title="A change waits for a signature" description="The version in force stays in force until the owner signs the new one."><P name="changed" draft={{ version: 2, fingerprint: "", terms }} can={{ sign: true, pause: true, resume: false, revoke: true, change: true }} /></Example>
      <Example title="Used up" description="Requests go to a person until it’s changed, and a change is signed again."><P name="used up" state="used-up" usage="Used 50 of 50 · $412.00 of $500.00 · ends 10 January" fullest={1} reason="The permission has been used 50 of 50 times." can={{ sign: false, pause: true, resume: false, revoke: true, change: true }} /></Example>
      <Example title="Ended" description="On its end date. Nothing waits for it to come back."><P name="ended" state="ended" usage="Used 31 of 50 · $498.00 of $500.00 · ended 10 January" fullest={0.996} reason="The permission ended on 10 January." can={{ sign: false, pause: false, resume: false, revoke: true, change: true }} /></Example>
      <Example title="Revoked" description="For good."><P name="revoked" state="revoked" usage="Used 12 of 50 · $380.00 of $500.00" revoked={{ name: "Sam Reyes", at: "2026-12-12T09:14:00.000Z", reason: "The carrier feed is down again." }} can={{ sign: false, pause: false, resume: false, revoke: false, change: false }} /></Example>
    </>
  );
}

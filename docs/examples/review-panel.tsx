"use client";

import * as React from "react";
import { ReviewPanel, type ReviewState } from "@/registry/countersign/ui/review-panel";
import { ConfidenceIndicator } from "@/registry/countersign/ui/confidence-indicator";
import { Button } from "@/registry/countersign/ui/button";
import { DiffView } from "@/registry/countersign/ui/diff-view";
import { Example } from "@/docs/site/doc-page";
import { REFUND_PANEL, reviewExplanation, SAM, TRADE_PANEL } from "@/docs/fixtures";

const DETAILS = [...REFUND_PANEL.details, { key: "Confidence", value: <ConfidenceIndicator value={0.82} showLabel={false} /> }];

function Live() {
  const [state, setState] = React.useState<ReviewState>("needs-review");
  const [reason, setReason] = React.useState("");
  return (
    <div className="flex w-full flex-col gap-cs-3">
      <ReviewPanel {...REFUND_PANEL} explanation={reviewExplanation(REFUND_PANEL.explanation, state)} details={DETAILS} state={state} signedBy={SAM} signedAt="14:05:12" countdown={3} rejectedBy="Sam Reyes" rejectedAt="14:05:40" rejectReason={reason}
        result="Ran at 14:05:15. refunds.issue returned succeeded in 840 ms · refund rf_3K9Q. Recorded in the timeline."
        onApprove={() => setState("approved")} onCancel={() => setState("needs-review")} onRun={() => setState("executed")} onReject={(r) => { setReason(r); setState("rejected"); }} onEdit={() => {}} onViewTimeline={() => {}} onOpenRaw={() => {}} />
      <div><Button variant="ghost" size="sm" label="Reset this example" onClick={() => setState("needs-review")} /></div>
    </div>
  );
}

function LiveOverride() {
  const [state, setState] = React.useState<ReviewState>("rejected-check");
  const [reason, setReason] = React.useState("");
  return (
    <div className="flex w-full flex-col gap-cs-3">
      <ReviewPanel {...TRADE_PANEL} title="Buy 100 ORBT at $104.69 (live)" state={state} allowOverride signedBy={SAM} signedAt="14:07:30" overrideReason={reason} onOverride={(r) => { setReason(r); setState("overridden"); }} />
      <div><Button variant="ghost" size="sm" label="Reset this example" onClick={() => setState("rejected-check")} /></div>
    </div>
  );
}

export default function ReviewPanelExamples() {
  return (
    <>
      <Example title="Live: approve, countdown, run" description="Approve moves focus to “Cancel before it runs” and announces “Runs in 3 seconds”. The countersign stroke draws under the decision; when it runs, focus moves to the result. Reject asks for an optional reason." className="items-start">
        <Live />
      </Example>
      <Example title="Live: the override flow (policy option, off by default)" description="Override and approve stays unavailable until the reason has text, and says why through aria-describedby. It’s a secondary with the same weight as Keep rejected: overriding a rule is never nudged. The original rejection stays on the record." className="items-start">
        <LiveOverride />
      </Example>
      <Example title="States" description="All thirteen Figma states, as static examples. approve-unavailable is needs-review with the approveUnavailable reason: Approve keeps its place but is unavailable and explained, and Edit before running becomes the primary." className="grid items-start gap-cs-6 lg:grid-cols-2">
        <ReviewPanel {...REFUND_PANEL} title="Send refund of $240 to order #4831" details={DETAILS} state="approving" />
        <ReviewPanel {...REFUND_PANEL} explanation={reviewExplanation(REFUND_PANEL.explanation, "approved")} title="Send refund of $240 to order #4832" details={DETAILS} state="approved" signedBy={SAM} signedAt="14:05:12" consequence="Runs in 3 s. You can cancel until it runs." />
        <ReviewPanel {...REFUND_PANEL} title="Send refund of $240 to order #4833" details={DETAILS} state="rejected" rejectedBy="Sam Reyes" rejectedAt="14:05:40" rejectReason="duplicate of refund rf_2P1A, sent on 28 Nov." explanation="Reviewed under the refund policy: $240.00 against a $100.00 auto-approve limit." />
        <ReviewPanel {...REFUND_PANEL} title="Send refund of $240 to order #4834" details={DETAILS} state="expired" expiredAt="expired 14:32:11" explanation="Needed review under the refund policy: $240.00 against a $100.00 auto-approve limit." consequence="Expired after 30 min with no review. Nothing ran." />
        <ReviewPanel {...TRADE_PANEL} title="Buy 100 ORBT at $104.69 (step 177)" state="override" allowOverride />
        <ReviewPanel {...TRADE_PANEL} title="Buy 100 ORBT at $104.69 (step 178)" state="override-ready" allowOverride overrideReason="Hedging an existing short position." />
        <ReviewPanel {...TRADE_PANEL} title="Buy 100 ORBT at $104.69 (step 179)" state="overridden" signedBy={SAM} signedAt="14:07:30" overrideReason="hedging an existing short position." explanation="Approved by Sam Reyes, overriding Risk check · max trade size. $10,469 against a $10,000 limit, over by $469." />
        <ReviewPanel {...REFUND_PANEL} title="Send refund of $240 to order #4836" details={DETAILS} state="rejecting" />
        <ReviewPanel {...REFUND_PANEL} title="Send refund of $240 to order #4838" details={DETAILS} state="needs-review" approveUnavailable="the refund policy caps a single refund at $200.00 without a second approver. Use Edit before running to lower the amount." />
        <ReviewPanel {...REFUND_PANEL} title="Send refund of $240 to order #4837" details={DETAILS} state="approved-edited" signedBy={SAM} signedAt="14:05:12" explanation="Reviewed under the refund policy: $240.00 against a $100.00 auto-approve limit." consequence="Runs in 3 s. You can cancel until it runs."
          diff={<DiffView surface="flat" showBadge={false} editedBy="Sam Reyes" editedAt="14:05:12" fields={[{ field: "amount", before: "240.00", after: "180.00" }, { field: "coupon", before: "\"SPRING10\"" }, { field: "note", after: "\"Partial refund: one item kept\"" }, { field: "currency", before: "\"USD\"", after: "\"USD\"" }]} />} />
        <ReviewPanel {...REFUND_PANEL} title="Send refund of $240 to order #4835" details={DETAILS} state="executed" signedBy={SAM} signedAt="14:08:12" explanation="Reviewed under the refund policy: $240.00 against a $100.00 auto-approve limit." result="Ran at 14:08:15. refunds.issue returned succeeded in 790 ms · refund rf_4Q1C. Recorded in the timeline." onViewTimeline={() => {}} onOpenRaw={() => {}} />
      </Example>
    </>
  );
}

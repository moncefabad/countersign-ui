"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/registry/countersign/lib/utils";
import type { HumanActor } from "@/registry/countersign/lib/decision";
import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { Badge } from "@/registry/countersign/ui/badge";
import { Button } from "@/registry/countersign/ui/button";
import { Input } from "@/registry/countersign/ui/input";
import { CodeBlock } from "@/registry/countersign/ui/tool-call-card";
import { CountersignStroke } from "@/registry/countersign/ui/countersign-stroke";

/*
 * Review panel. Figma: Trust › Review panel (34:717). Figma property `state`: needs-review | approving |
 * approved | rejected | expired | rejected-check | override | override-ready | overridden | executed |
 * rejecting (the inline reject-reason step) | approved-edited (Edited before running, with the diff).
 * Width panel/review (480).
 *
 * Where a person approves, edits or rejects before anything runs. The three actions are always in the same
 * order: Approve, Edit before running, Reject. The expiry and the consequence come before the buttons.
 *
 * Rules enforced here:
 * - Countersign is human-only: `signedBy` is a HumanActor (a type error for agents, checks and systems).
 * - Override needs a reason: "Override and approve" stays unavailable (aria-disabled, focusable, explained
 *   with aria-describedby) until the trimmed reason is non-empty. It's a secondary, with the same weight
 *   as "Keep rejected": overriding a rule is never nudged.
 * - The original rejection always renders after an override.
 * - Approve runs exactly what's on screen. When that would break a policy or run something unchecked, pass
 *   `approveUnavailable` (the reason): Approve keeps its place but is unavailable and explained, and Edit before
 *   running becomes the primary.
 * - Approved shows a countdown ("Runs in 3 s"), announced politely, with Cancel reachable before it runs.
 * - Focus moves sensibly: after Approve to Cancel; after Reject to the decision line; Override… to the
 *   reason field; after an override to the signer line; when it runs, to the result. The panel stays
 *   where the person acted and never just disappears.
 * - Esc never approves.
 */

export type ReviewState = "needs-review" | "approving" | "approved" | "rejected" | "expired" | "rejected-check" | "override" | "override-ready" | "overridden" | "executed" | "rejecting" | "approved-edited";

export type ReviewPanelProps = Omit<React.HTMLAttributes<HTMLElement>, "children" | "title"> & {
  state: ReviewState;
  /** Who proposed or decided first: "Ops copilot" or "Risk check". */
  actor: string;
  /** "14:02:11". */
  time: string;
  /** "expires in 28 min" (needs review). */
  expiry?: string;
  /** "expired 14:32:11". */
  expiredAt?: string;
  title: string;
  /** "Needs review · refund policy. $240.00 against a $100.00 auto-approve limit." */
  explanation: string;
  details?: { key: string; value: React.ReactNode }[];
  toolCall?: { name: string; input: unknown };
  /** Before acting: "Approve runs refunds.issue once. A sent refund can't be recalled from here." */
  consequence?: string;
  /**
   * Needs review: why approving as proposed isn't allowed ("Policy allows production migrations only 22:00–06:00 UTC.
   * Use Edit before running to schedule it."). Approve stays in place but unavailable (aria-disabled, focusable,
   * explained), and Edit before running becomes the primary. Use it when running the proposal as it stands would break
   * a policy or run something with no check result.
   */
  approveUnavailable?: string;

  /** The person who approved, edited or overrode. Only a human actor type is accepted. */
  signedBy?: HumanActor;
  signedAt?: string;
  /** Edited before running: shows the Edited badge and the diff. */
  edited?: boolean;
  diff?: React.ReactNode;
  /** Approved: seconds until it runs. Calls onRun at 0. */
  countdown?: number;
  /** Executed: "Ran at 14:08:15. refunds.issue returned succeeded in 790 ms · refund rf_4Q1C. Recorded in the timeline." */
  result?: string;

  /** Rejected: who rejected, when, and the optional reason. */
  rejectedBy?: string;
  rejectedAt?: string;
  rejectReason?: string;
  /** Override: the policy allows it (off by default). */
  allowOverride?: boolean;
  /** Overridden: the reason on the record. */
  overrideReason?: string;
  /** Override states: the original rejection as one line, kept on the record. */
  original?: string;

  onApprove?: () => void;
  onEdit?: () => void;
  onReject?: (reason: string) => void;
  onCancel?: () => void;
  onRun?: () => void;
  onRequestReview?: () => void;
  onOverride?: (reason: string) => void;
  onKeepRejected?: () => void;
  onViewTimeline?: () => void;
  onOpenRaw?: () => void;
  /** Draw the countersign stroke now (default: drawn when this panel's own action led to the signature). */
  drawSignature?: boolean;
  titleAs?: "h2" | "h3";
};

const BADGE: Record<Exclude<ReviewState, "rejecting" | "approved-edited">, "needs-review" | "approved" | "edited" | "rejected" | "expired" | "executed"> = {
  "needs-review": "needs-review", approving: "needs-review", approved: "approved", rejected: "rejected", expired: "expired",
  "rejected-check": "rejected", override: "rejected", "override-ready": "rejected", overridden: "approved", executed: "executed",
};

export function ReviewPanel({ state: figmaState, edited: editedProp, ...props }: ReviewPanelProps) {
  // The two Figma-only names map onto the base states: rejecting = needs review with the reason form open;
  // approved-edited = approved with the Edited badge and the diff.
  const state = figmaState === "rejecting" ? "needs-review" : figmaState === "approved-edited" ? "approved" : figmaState;
  const edited = editedProp || figmaState === "approved-edited";
  const {
    actor, time, expiry, expiredAt, title, explanation, details, toolCall, consequence, approveUnavailable, signedBy, signedAt, diff, countdown, result,
    rejectedBy, rejectedAt, rejectReason, allowOverride = false, overrideReason, original,
    onApprove, onEdit, onReject, onCancel, onRun, onRequestReview, onOverride, onKeepRejected, onViewTimeline, onOpenRaw, drawSignature, titleAs: H = "h3", className, ...rest
  } = props;
  const titleId = React.useId();
  const hintId = React.useId();
  const reasonFieldId = React.useId();

  // ---- local UI state: the inline reject and override forms ----
  const [rejecting, setRejecting] = React.useState(figmaState === "rejecting");
  const [rejectText, setRejectText] = React.useState("");
  const [overrideOpen, setOverrideOpen] = React.useState(state === "override" || state === "override-ready");
  const [reason, setReason] = React.useState(state === "override-ready" ? overrideReason ?? "" : "");
  const reasonReady = reason.trim().length > 0;
  const showOverride = (state === "rejected-check" || state === "override" || state === "override-ready") && allowOverride;

  // ---- focus management ----
  const hadFocus = React.useRef(false);
  const approveRef = React.useRef<HTMLButtonElement>(null);
  const editRef = React.useRef<HTMLButtonElement>(null);
  const unavailableId = React.useId();
  const approveBlocked = Boolean(approveUnavailable);
  // The first action that can be taken: Approve, or Edit before running when Approve is unavailable.
  const firstActionRef = approveBlocked ? editRef : approveRef;
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  const decidedRef = React.useRef<HTMLParagraphElement>(null);
  const requestRef = React.useRef<HTMLButtonElement>(null);
  const overrideEntryRef = React.useRef<HTMLButtonElement>(null);
  const reasonRef = React.useRef<HTMLInputElement>(null);
  const rejectReasonRef = React.useRef<HTMLInputElement>(null);
  const signerRef = React.useRef<HTMLParagraphElement>(null);
  const resultRef = React.useRef<HTMLParagraphElement>(null);
  const [acted, setActed] = React.useState(false);
  // Focus requested by a click inside the panel (inline forms), applied after the next render.
  const pendingFocus = React.useRef<React.RefObject<HTMLElement | null> | null>(null);
  React.useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    target.current?.focus();
  });
  const [drawNow, setDrawNow] = React.useState(false);

  // ---- countdown ----
  const [left, setLeft] = React.useState(countdown ?? 0);
  const [announce, setAnnounce] = React.useState("");

  // Adjust local state when the state prop changes (during render, not in an effect).
  const [seen, setSeen] = React.useState(state);
  if (seen !== state) {
    setSeen(state);
    setRejecting(false);
    if (state === "rejected-check") setOverrideOpen(false);
    setDrawNow((state === "approved" || state === "overridden") && acted ? true : state === "executed" ? drawNow : false);
    if (state === "approved" && countdown) { setLeft(countdown); setAnnounce(`Runs in ${countdown} seconds. You can cancel until it runs.`); }
  }

  // Move focus to the next sensible place after a transition, if focus was in the panel (or got lost).
  const prevState = React.useRef(state);
  React.useEffect(() => {
    if (prevState.current === state) return;
    prevState.current = state;
    const lost = document.activeElement === document.body || document.activeElement === null;
    if (!hadFocus.current && !lost) return;
    const target = {
      "needs-review": approveBlocked ? editRef : approveRef, approving: null, approved: cancelRef, rejected: decidedRef, expired: requestRef,
      "rejected-check": overrideEntryRef, override: reasonRef, "override-ready": reasonRef, overridden: signerRef, executed: resultRef,
    }[state];
    target?.current?.focus();
  }, [state, approveBlocked]);

  React.useEffect(() => {
    if (state !== "approved" || !countdown) return;
    let n = countdown;
    const t = window.setInterval(() => {
      n -= 1;
      setLeft(n);
      if (n <= 0) { window.clearInterval(t); setAnnounce("Running now."); onRun?.(); }
    }, 1000);
    return () => window.clearInterval(t);
    // onRun identity shouldn't restart the countdown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, countdown]);

  const act = (fn?: () => void) => () => { setActed(true); fn?.(); };
  const badgeState = state === "approved" && edited ? "edited" : BADGE[state];
  const draw = drawSignature ?? drawNow;

  return (
    <section
      aria-labelledby={titleId}
      data-state={state}
      onFocus={() => { hadFocus.current = true; }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) hadFocus.current = false; }}
      onKeyDown={(e) => { if (e.key === "Escape" && rejecting) { e.preventDefault(); setRejecting(false); } }}
      className={cn("font-cs-sans flex w-full max-w-[var(--cs-panel-review)] min-w-0 flex-col gap-cs-4 rounded-md bg-surface-raised p-cs-6 max-md:p-cs-5 inset-ring inset-ring-border-subtle shadow-raised", className)}
      {...rest}
    >
      <div className="flex flex-wrap items-center gap-cs-2">
        <DecisionBadge state={badgeState} />
        <span className="text-data-xs font-cs-mono text-text-secondary">{actor} · {time}</span>
        {state === "needs-review" || state === "approving" ? (expiry ? <span className="text-data-xs font-cs-mono text-status-attention-fg">{expiry}</span> : null) : state === "expired" && expiredAt ? <span className="text-data-xs font-cs-mono text-text-tertiary">{expiredAt}</span> : null}
      </div>
      <H id={titleId} className="text-heading-3 text-text-primary">{title}</H>
      <p className="text-body-m text-text-secondary">{explanation}</p>

      {details?.length ? (
        <dl className="flex flex-col">
          {details.map((d) => (
            <div key={d.key} className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-cs-3 py-cs-1-5 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
              <dt className="text-body-s text-text-tertiary">{d.key}</dt>
              <dd className="min-w-0 text-data-s font-cs-mono text-text-primary">{d.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {toolCall && !showOverride && state !== "overridden" ? (
        <div className="flex flex-col gap-cs-1-5">
          <span className="text-label-s text-text-secondary">Tool call · {toolCall.name} · input</span>
          <CodeBlock code={typeof toolCall.input === "string" ? toolCall.input : JSON.stringify(toolCall.input, null, 2)} label={`${toolCall.name} input`} />
        </div>
      ) : null}

      {/* ---- needs review / approving ---- */}
      {state === "needs-review" || state === "approving" ? (
        <>
          {consequence ? <p className="text-caption text-text-tertiary">{consequence}</p> : null}
          {rejecting ? (
            <div className="flex flex-col gap-cs-2 rounded-sm bg-surface-inset p-cs-4 inset-ring inset-ring-border-subtle">
              <p className="text-label-m text-text-primary">Reject this proposal</p>
              <Input ref={rejectReasonRef} id={reasonFieldId} label="Reason (optional)" mono={false} hint="Saved in the audit trail and sent back to the copilot." value={rejectText} onChange={(e) => setRejectText(e.target.value)} />
              <div className="flex flex-wrap gap-cs-2">
                <Button variant="secondary" label="Reject" onClick={act(() => onReject?.(rejectText.trim()))} />
                <Button variant="ghost" label="Back" onClick={() => { pendingFocus.current = firstActionRef; setRejecting(false); }} />
              </div>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-cs-2">
            {approveBlocked ? (
              <Button
                ref={approveRef}
                variant="secondary"
                label="Approve"
                aria-disabled
                aria-describedby={unavailableId}
                data-unavailable
                className="cursor-not-allowed bg-surface-hover text-text-disabled enabled:hover:bg-surface-hover enabled:active:bg-surface-hover"
                onClick={() => undefined}
              />
            ) : (
              <Button ref={approveRef} variant="primary" label={state === "approving" ? "Approving…" : "Approve"} loading={state === "approving"} disabled={rejecting} onClick={act(onApprove)} />
            )}
            <Button ref={editRef} variant={approveBlocked ? "primary" : "secondary"} label="Edit before running" disabled={state === "approving" || rejecting} onClick={act(onEdit)} />
            {!rejecting ? <Button variant="secondary" label="Reject" disabled={state === "approving"} onClick={() => { pendingFocus.current = rejectReasonRef; setRejecting(true); }} /> : null}
          </div>
          {approveBlocked ? <p id={unavailableId} className="text-caption text-text-secondary">Approve is unavailable: {approveUnavailable}</p> : null}
        </>
      ) : null}

      {/* ---- approved (countdown) / executed ---- */}
      {state === "approved" || state === "executed" ? (
        <>
          {edited && diff ? diff : null}
          {signedBy && signedAt ? (
            <CountersignStroke signedBy={signedBy} signedAt={signedAt} draw={draw} signerRef={state === "approved" ? signerRef : undefined} signerText={<span className="inline-flex items-center gap-cs-1-5"><Glyph state={edited ? "edited" : "approved"} size={16} />{edited ? `Edited and approved by ${signedBy.name}` : `Approved by ${signedBy.name}`}</span>} />
          ) : null}
          {state === "approved" ? (
            <>
              <p className="text-caption text-text-tertiary">{countdown ? (left > 0 ? `Runs in ${left} s. You can cancel until it runs.` : "Running now.") : consequence}</p>
              <div className="flex flex-wrap gap-cs-2">
                <Button ref={cancelRef} variant="secondary" label="Cancel before it runs" disabled={!!countdown && left <= 0} onClick={act(onCancel)} />
              </div>
            </>
          ) : (
            <>
              <p ref={resultRef} tabIndex={-1} className="text-caption text-text-tertiary outline-none">{result}</p>
              {onViewTimeline || onOpenRaw ? (
                <div className="flex flex-wrap gap-cs-2 [&>[data-variant=ghost]:first-child]:-ml-cs-4">
                  {onViewTimeline ? <Button variant="ghost" label="View in timeline" onClick={onViewTimeline} /> : null}
                  {onOpenRaw ? <Button variant="ghost" label="Open raw call" onClick={onOpenRaw} /> : null}
                </div>
              ) : null}
            </>
          )}
        </>
      ) : null}

      {/* ---- rejected ---- */}
      {state === "rejected" ? (
        <>
          <p ref={decidedRef} tabIndex={-1} className="text-label-m text-text-primary outline-none">Rejected by {rejectedBy}{rejectedAt ? ` · ${rejectedAt}` : ""}</p>
          {rejectReason ? <p className="text-body-s text-text-secondary">Reason: {rejectReason}</p> : null}
          <p className="text-caption text-text-tertiary">{consequence ?? "Nothing ran. The copilot was told why."}</p>
        </>
      ) : null}

      {/* ---- expired ---- */}
      {state === "expired" ? (
        <>
          <p className="text-body-m text-text-primary">{consequence ?? "Expired with no review. Nothing ran."}</p>
          <div className="flex flex-wrap gap-cs-2">
            <Button ref={requestRef} variant="secondary" label="Request review again" onClick={act(onRequestReview)} />
          </div>
        </>
      ) : null}

      {/* ---- override (policy option, off by default) ---- */}
      {showOverride ? (
        <div className="flex flex-col gap-cs-2 rounded-sm bg-surface-inset p-cs-4 inset-ring inset-ring-border-subtle">
          {!overrideOpen ? (
            <>
              <p className="text-label-m text-text-primary">Policy allows an override</p>
              <p className="text-caption text-text-tertiary">You can approve this anyway with a written reason. The rejection stays on the record.</p>
              <div>
                <Button ref={overrideEntryRef} variant="secondary" label="Override…" onClick={() => { pendingFocus.current = reasonRef; setOverrideOpen(true); }} />
              </div>
            </>
          ) : (
            <>
              <p className="text-label-m text-text-primary">Override this rejection</p>
              <p className="text-caption text-text-tertiary">Policy allows overrides for this rule. Your reason is saved with your name and the time; the rejection stays visible.</p>
              <Input ref={reasonRef} label="Reason (required)" mono={false} required placeholder="Why is this safe to run?" value={reason} onChange={(e) => setReason(e.target.value)} aria-describedby={!reasonReady ? hintId : undefined} />
              <div className="flex flex-wrap gap-cs-2">
                <Button
                  variant="secondary"
                  label="Override and approve"
                  aria-disabled={!reasonReady || undefined}
                  aria-describedby={!reasonReady ? hintId : undefined}
                  data-unavailable={!reasonReady || undefined}
                  className={cn(!reasonReady && "cursor-not-allowed bg-surface-hover text-text-disabled enabled:hover:bg-surface-hover enabled:active:bg-surface-hover")}
                  onClick={() => { if (!reasonReady) return; setActed(true); onOverride?.(reason.trim()); }}
                />
                <Button variant="secondary" label="Keep rejected" onClick={() => { pendingFocus.current = overrideEntryRef; setOverrideOpen(false); setReason(""); onKeepRejected?.(); }} />
              </div>
              {!reasonReady ? <p id={hintId} className="text-caption text-text-secondary">Write a reason to enable Override and approve.</p> : null}
            </>
          )}
        </div>
      ) : null}

      {/* ---- overridden: marker, original rejection kept, reason, countersign ---- */}
      {state === "overridden" ? (
        <>
          {signedBy ? <div><Badge label={`Overridden · ${signedBy.name}`} /></div> : null}
          <p className="flex items-center gap-cs-1-5 text-body-s text-text-tertiary" data-original-rejection="">
            <span aria-hidden="true" className="flex items-center gap-cs-1"><Glyph state="rejected" size={12} className="text-text-tertiary" /><ChevronRight className="size-3 text-text-secondary" strokeWidth={1.5} absoluteStrokeWidth /></span>
            {original ?? `Original: Rejected by ${actor}, kept on the record`}
          </p>
          {overrideReason ? <p className="text-body-s text-text-secondary">Reason: {overrideReason}</p> : null}
          {signedBy && signedAt ? (
            <CountersignStroke signedBy={signedBy} signedAt={signedAt} draw={draw} signerRef={signerRef} signerText={<span className="inline-flex items-center gap-cs-1-5"><Glyph state="approved" size={16} />Approved by {signedBy.name}, overriding {actor}</span>} />
          ) : null}
        </>
      ) : null}

      <span role="status" aria-live="polite" className="sr-only">{announce}</span>
    </section>
  );
}

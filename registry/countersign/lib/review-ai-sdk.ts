import type { AnyDecisionState } from "@/registry/countersign/lib/decision";
import { runOnce, status, type Authorized, type RequestContent, type Review, type ReviewStore } from "@/registry/countersign/lib/review";

/*
 * Connects the review core to the AI SDK's tool approvals. Tested with ai 7.1.1. No dependency on the package: these
 * functions work on the shape of its tool parts.
 *
 * What the AI SDK can't do, so this doesn't pretend to:
 * - Run an edited input. An approval is yes or no, and changed input is refused. Use Send back: the tool call is
 *   denied with the question, and the agent's next call becomes a new version.
 * - Wait for two people. Hold the answer until responseFor() returns one.
 * - Keep approvals safe by itself. Chat history comes from the browser, so an approval in it can be forged. Wrap the
 *   tool in guarded(): it asks your own store, not the chat, whether people signed.
 * - Approvals don't reach subagents or tools that run at the model provider.
 */

/** The parts of an AI SDK tool part this file reads. */
export type ToolPart = { state: string; preliminary?: boolean; errorText?: string; approval?: { id: string; approved?: boolean; isAutomatic?: boolean; reason?: string; requestReason?: string } };

const SENT_BACK = "Sent back: ";

/**
 * The AI SDK's status as a Countersign state, and who decided. Only `by: "person"` may ever get a stroke, and then
 * only from a signature in your store: an automatic approval is the policy's.
 */
export function partState(part: ToolPart): { state: AnyDecisionState; by: "person" | "policy" | null; reason?: string } {
  const a = part.approval, by = a ? (a.isAutomatic ? "policy" : "person") : null;
  switch (part.state) {
    case "approval-requested": return a?.isAutomatic ? { state: "proposed", by: null } : { state: "needs-review", by: null, reason: a?.requestReason };
    case "approval-responded": return a?.approved ? { state: "approved", by, reason: a.reason } : denied(a?.reason, by);
    case "output-available": return part.preliminary ? { state: "approved", by } : { state: "executed", by, reason: a?.reason };
    case "output-error": return a?.approved ? { state: "not-executed", by, reason: part.errorText } : { state: "unavailable", by: null, reason: part.errorText };
    case "output-denied": return denied(a?.reason, by);
    default: return { state: "proposed", by: null }; // input-streaming, input-available
  }
}
const denied = (reason: string | undefined, by: "person" | "policy" | null): ReturnType<typeof partState> => (reason?.startsWith(SENT_BACK) ? { state: "sent-back", by, reason: reason.slice(SENT_BACK.length) } : { state: "rejected", by, reason });

/** The answer for addToolApprovalResponse, or null while people are still deciding. */
export function responseFor(review: Review, approvalId: string, now: string): { id: string; approved: boolean; reason?: string } | null {
  const { state } = status(review, now);
  const last = review.events[review.events.length - 1];
  if (state === "approved") return { id: approvalId, approved: true };
  if (state === "sent-back" && last.type === "sent-back") return { id: approvalId, approved: false, reason: `${SENT_BACK}${last.question}` };
  if (state === "rejected" && last.type === "rejected") return { id: approvalId, approved: false, reason: last.reason ?? "Rejected. Don't try it again." };
  if (state === "expired") return { id: approvalId, approved: false, reason: "Nobody finished signing in time. Nothing ran." };
  return null;
}

/**
 * Wrap a tool's execute. It goes through runOnce(), so it checks your own store just before the action, whatever the
 * chat history says, and records the outcome. When it's refused it throws the reason, so the model and the UI both see
 * why nothing ran.
 */
export function guarded<I, R, O>(o: {
  /** Your own store. Never the chat messages. */
  store: ReviewStore;
  /** Which request this tool call is for. One id per real-world action, such as the invoice. */
  id: (input: I, toolCallId: string) => string;
  /** Rebuild the request from its source. Put what you look up (the account, not only the supplier id) in action.input. */
  load: (input: I) => RequestContent | Promise<RequestContent>;
  /** Reserve the request id once, for good (a unique row in your database). */
  claim: (key: string) => boolean | Promise<boolean>;
  /** Gets action.input exactly as it was signed, frozen. */
  run: (resolved: R, ctx: Authorized) => O | Promise<O>;
  describe?: (output: O) => string;
  now?: () => string;
  onUnsaved?: (info: { id: string; revision: number; outcome: string; error: unknown }) => void;
}) {
  return async (input: I, { toolCallId }: { toolCallId: string }): Promise<O> => {
    const done = await runOnce<R, O>(o.store, o.id(input, toolCallId), { load: () => o.load(input), claim: o.claim, run: o.run, describe: o.describe, now: o.now, onUnsaved: o.onUnsaved });
    if (!done.ok) throw new Error(done.reason);
    return done.output;
  };
}

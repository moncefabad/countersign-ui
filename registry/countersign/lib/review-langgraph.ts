import { Command, interrupt } from "@langchain/langgraph";
import { status, type Review, type ReviewStore } from "@/registry/countersign/lib/review";

/*
 * Connects the review core to LangGraph's interrupt() and Command({ resume }). Tested with @langchain/langgraph 1.7.5.
 * The panels, the store and authorize() are the same as with the AI SDK.
 *
 * How a graph uses it: three nodes.
 *   1. propose: make the request and save it with store.save(review, 0). Saving with 0 does nothing the second time, so
 *      it's safe if the node runs again.
 *   2. review: waitForPeople() and nothing before it. LangGraph runs a paused node again from the top when it resumes, so
 *      anything above the interrupt runs twice: a notification, a payment, a new request id.
 *   3. act: runOnce() with your store. It checks the signatures (or the permission) again and claims the request, so the
 *      action runs once even if the node runs again.
 *
 * What LangGraph can't do, so this doesn't pretend to:
 * - Keep the resume value safe. Whoever calls invoke(new Command({ resume })) chooses it, so it's only a wake-up call:
 *   waitForPeople() reads your store, never the value.
 * - Run an edited input from the resume value. LangGraph allows it, but nobody signed that value. Change the request with
 *   revise(), and people sign the new version.
 * - Pause without a checkpointer. Use a durable one in production; MemorySaver forgets on restart.
 * - Survive a try/catch around interrupt(). It pauses by throwing; catching it breaks the pause.
 */

/** The value the graph pauses with. Your server finds it in result.__interrupt__ and shows the request it names. */
export type ReviewPause = { countersign: "review"; requestId: string };

/** What people decided, read from your store. `by: "permission"` means a standing permission approved it: no stroke. */
export type ReviewDecision = { requestId: string; state: "approved" | "rejected" | "sent-back" | "expired"; by: "person" | "permission" | null; reason?: string };

/** What's decided, or null while people are still deciding. */
export function decisionOf(review: Review, now: string): ReviewDecision | null {
  const s = status(review, now), id = review.id;
  const last = <T extends Review["events"][number]["type"]>(t: T) => review.events.findLast((e) => e.type === t) as Extract<Review["events"][number], { type: T }> | undefined;
  const by = s.permit && !s.signatures.length ? "permission" : "person";
  switch (s.state) {
    case "approved": case "executed": case "not-executed": return { requestId: id, state: "approved", by };
    case "rejected": return { requestId: id, state: "rejected", by: "person", reason: last("rejected")?.reason };
    case "sent-back": return { requestId: id, state: "sent-back", by: "person", reason: last("sent-back")?.question };
    case "expired": return { requestId: id, state: "expired", by: null, reason: "Nobody finished signing in time. Nothing ran." };
    default: return null;
  }
}

/**
 * Pause until people decide, then return what they decided. Call it first in a node of its own. It reads your store
 * each time it wakes, and pauses again if nobody has decided yet.
 */
export async function waitForPeople(store: ReviewStore, requestId: string, o: { now?: () => string } = {}): Promise<ReviewDecision> {
  const now = o.now ?? (() => new Date().toISOString());
  for (;;) {
    const review = await store.load(requestId);
    if (!review) throw new Error(`There's no request ${requestId} in the store. Save it in an earlier node, before the pause.`);
    const decided = decisionOf(review, now());
    if (decided) return decided;
    interrupt<ReviewPause>({ countersign: "review", requestId }); // what it returns is ignored on purpose
  }
}

/** The requests a graph result is paused on. Pass what invoke() returned. */
export function pausedOn(result: unknown): string[] {
  const list = (result as { __interrupt__?: { value?: unknown }[] } | null)?.__interrupt__ ?? [];
  return list.flatMap((i) => { const v = i.value as Partial<ReviewPause> | undefined; return v?.countersign === "review" && typeof v.requestId === "string" ? [v.requestId] : []; });
}

/** The Command that wakes the graph once people have decided, or null while they're still deciding. */
export function resumeFor(review: Review, now: string): Command<ReviewDecision, Record<string, never>, never> | null {
  const d = decisionOf(review, now);
  return d && new Command<ReviewDecision, Record<string, never>, never>({ resume: d }); // no update, no goto: it only wakes the graph
}

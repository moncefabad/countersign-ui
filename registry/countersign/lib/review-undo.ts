import { isHuman, type AgentActor } from "@/registry/countersign/lib/decision";
import { current, openReview, recordRun, reject, runOnce, sign, status, update, type Authorized, type PermitRef, type RequestContent, type Refusal, type Review, type ReviewEvent, type ReviewStore, type Signer } from "@/registry/countersign/lib/review";

/*
 * Undo: reverse an action that ran, as its own request.
 *
 * - Only when the policy says it can be undone (policy.undo, which the signer saw) and your app gives an undo action.
 *   Otherwise undoView() says "none" and there's no button, ever. Never a fake one.
 * - The undo is its own request, with its own record, run through runOnce(). The original stays Executed. It's tagged
 *   "Undone by Sam Reyes" only once the undo has really run. If the undo fails, that's recorded and said plainly, and
 *   the original still stays Executed.
 * - The app sets the time window, in policy.undo.minutes. After it there's no Undo, with the reason.
 * - Who can undo: a person who signed it, or the owner of the permission that approved it. Nobody else.
 * - Two undos at once: the undo request is created once (save with 0), so only one runs. A failed undo can be tried
 *   again; each try is a new request with a new id, because the first one may have half happened.
 * - An undo left behind by a server that stopped never blocks the next one: saved but not signed, it's closed; signed
 *   but never claimed, it's claimed and closed, so it can't run later. Only one that was claimed (it may have run) says
 *   "busy": find out what happened first.
 */

export type UndoView =
  | { state: "none" }
  | { state: "available"; until: string; /** What the undo will do, shown before the person confirms. */ does?: string }
  | { state: "running"; by: string }
  | { state: "done"; by: string; at: string; undo: string }
  | { state: "failed"; by: string; at: string; error: string; /** Another try is allowed now. */ retry: boolean; until: string; does?: string }
  | { state: "too-late"; reason: string }
  | { state: "not-yours"; reason: string };

const minutes = (n: number) => (n % 1440 === 0 ? `${n / 1440} ${n === 1440 ? "day" : "days"}` : n % 60 === 0 ? `${n / 60} ${n === 60 ? "hour" : "hours"}` : `${n} ${n === 1 ? "minute" : "minutes"}`);
const ranAt = (r: Review) => r.events.find((e): e is Extract<ReviewEvent, { type: "executed" }> => e.type === "executed");
const undoneOf = (r: Review) => r.events.find((e): e is Extract<ReviewEvent, { type: "undone" }> => e.type === "undone");
const failedOf = (r: Review) => r.events.findLast((e): e is Extract<ReviewEvent, { type: "undo-failed" }> => e.type === "undo-failed");

/** Who may undo it: the people who signed what ran, or the owner of the permission that approved it. */
function undoers(r: Review): { ids: string[]; names: string[]; permit?: PermitRef } {
  const s = status(r, ranAt(r)?.at ?? new Date(0).toISOString());
  if (s.permit && !s.signatures.length) return { ids: [s.permit.owner.id], names: [s.permit.owner.name], permit: s.permit };
  return { ids: s.signatures.map((x) => x.by.id), names: s.signatures.map((x) => x.by.name) };
}
const both = (names: string[]) => names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}` : names[0];

/**
 * What one person can do about undoing a request. `running`: pass true while an undo you started hasn't come back, or
 * use undoRunning() to look in your store. `does`: what the undo will do, in words ("Takes $18.00 back from the
 * customer's card."). The panel shows it before the person confirms; pass the same words as `consequence` in undo().
 */
export function undoView(review: Review, viewer: Signer, now: string, o: { running?: boolean; does?: string } = {}): UndoView {
  const ran = ranAt(review), done = undoneOf(review);
  const v = ran && review.versions.find((x) => x.revision === ran.revision)?.content.policy.undo; // what the signer saw
  if (!ran || !v) return { state: "none" };
  if (done) return { state: "done", by: done.by.name, at: done.at, undo: done.undo };
  const until = new Date(Date.parse(ran.at) + v.minutes * 60_000).toISOString();
  if (o.running) return { state: "running", by: viewer.name };
  const failed = failedOf(review), open = Date.parse(now) < Date.parse(until);
  const who = undoers(review);
  if (failed) return { state: "failed", by: failed.by.name, at: failed.at, error: failed.error, retry: open && who.ids.includes(viewer.id), until, ...(o.does && { does: o.does }) };
  if (!open) return { state: "too-late", reason: `Can’t undo after ${minutes(v.minutes)}.` };
  if (!who.ids.includes(viewer.id)) return { state: "not-yours", reason: who.permit ? `Only ${who.names[0]} can undo it: they own the permission that approved it.` : `Only ${both(who.names)}, who signed it, can undo it.` };
  return { state: "available", until, ...(o.does && { does: o.does }) };
}

/** The id of the n-th undo of a request. */
export const undoId = (requestId: string, n: number) => `undo:${requestId}:${n}`;

/**
 * Is an undo running now, in your store? Only one that was signed less than `staleAfterMs` ago (default 2 minutes) and
 * hasn't finished. One that was saved but never signed, or signed and then left by a server that stopped, isn't: the
 * next undo() closes it and starts again.
 */
export async function undoRunning(store: ReviewStore, requestId: string, o: { now?: string; staleAfterMs?: number } = {}): Promise<boolean> {
  const now = o.now ?? new Date().toISOString(), stale = o.staleAfterMs ?? 120_000;
  for (let n = 1; ; n++) {
    const u = await store.load(undoId(requestId, n));
    if (!u) return false;
    const s = status(u, now);
    if (s.state === "approved" && Date.parse(now) - Date.parse(s.signatures[0]?.at ?? now) < stale) return true;
  }
}

export type UndoResult = { ok: true; undo: string; output: unknown } | Refusal | { ok: false; code: "undo-failed"; reason: string; undo: string };

/**
 * Undo a request that ran. Call it on your server.
 * - `content` describes the undo request from the original: its action and input ("refunds.reverse"), and what to show.
 *   Put what it will do in `consequence` ("Takes $18.00 back from the customer's card."), the words the person confirmed:
 *   pressing Confirm undo is their signature on this request, so it should cover what they were shown.
 *   It's also used to rebuild it just before it runs, like load() in runOnce().
 * - `claim` and `run` are as in runOnce(). The undo request gets its own record in the same store.
 */
export async function undo<O>(store: ReviewStore, requestId: string, o: {
  by: Signer;
  content: (original: Review) => Pick<RequestContent, "action"> & Partial<Pick<RequestContent, "facts" | "consequence" | "amount">>;
  claim: (key: string) => boolean | Promise<boolean>;
  run: (input: unknown, ctx: Authorized) => O | Promise<O>;
  describe?: (output: O) => string;
  now?: () => string;
  proposedBy?: AgentActor;
}): Promise<UndoResult> {
  const now = o.now ?? (() => new Date().toISOString());
  const refuse = (code: Refusal["code"], reason: string): Refusal => ({ ok: false, code, reason });
  if (!isHuman(o.by) || typeof o.by.id !== "string" || !o.by.id) return refuse("not-a-person", "Only a signed-in person can undo something.");
  const original = await store.load(requestId);
  if (!original) return refuse("not-found", "There's no request with this id.");
  const tag = (e: ReviewEvent) => update(store, requestId, (r) => (undoneOf(r) ? { ok: true, review: r } : { ok: true, review: { ...r, events: [...r.events, e] } })).catch(() => undefined);
  const first = undoView(original, o.by, now());
  if (first.state === "none") return refuse("closed", "This can’t be undone: it hasn’t run, or its policy doesn’t say it can be undone.");
  if (first.state === "too-late" || first.state === "not-yours") return refuse(first.state === "too-late" ? "too-late" : "not-allowed", first.reason);
  let n = 1;
  for (; ; n++) { // earlier tries: finished, failed, or left behind by a server that stopped
    const u = await store.load(undoId(requestId, n));
    if (!u) break;
    const s = status(u, now());
    if (s.state === "executed") { // the tag may have been lost to a store failure: put it back
      const ran = u.events.find((e) => e.type === "executed"), who = s.signatures[0]?.by;
      if (ran && who) await tag({ type: "undone", at: ran.at, by: who, undo: u.id });
      return refuse("already-ran", "It was already undone.");
    }
    if (s.closed) continue; // it failed, or it was closed because it never started
    if (s.state === "needs-review") { // saved, never signed: it can't run, so close it and go on
      await update(store, u.id, (r) => reject(r, { by: o.by, at: now(), revision: current(r).revision, reason: "It never started: the server stopped before it was signed." })).catch(() => undefined);
      if (status((await store.load(u.id))!, now()).state === "needs-review") return refuse("busy", "It’s being undone right now.");
      continue;
    }
    // Signed but not finished. If nobody claimed it, it never ran, and claiming it now means it never can.
    if (s.state === "approved" && (await o.claim(u.id)) === true) {
      await update(store, u.id, (r) => recordRun(r, { revision: current(r).revision, at: now(), error: "It never started: the server stopped before it ran." })).catch(() => undefined);
      continue;
    }
    return refuse("busy", "It’s being undone right now. If a server stopped while it ran, find out whether it happened before trying again.");
  }
  const view = undoView(original, o.by, now());
  if (view.state === "none") return refuse("closed", "This can’t be undone: it hasn’t run, or its policy doesn’t say it can be undone.");
  if (view.state === "done") return refuse("already-ran", `${view.by} already undid it.`);
  if (view.state === "too-late" || view.state === "not-yours") return refuse(view.state === "too-late" ? "too-late" : "not-allowed", view.reason);
  if (view.state === "failed" && !view.retry) return refuse("too-late", "The time to undo it is over.");

  const made = o.content(original), shownTo = current(original).content;
  const content: RequestContent = {
    title: `Undo: ${shownTo.title}`, action: made.action, facts: made.facts ?? shownTo.facts, ...(made.consequence && { consequence: made.consequence }), ...(made.amount && { amount: made.amount }),
    policy: { name: "Undo", signatures: 1, risk: "normal" },
  };
  const id = undoId(requestId, n);
  const fresh = await openReview({ id, proposedBy: o.proposedBy ?? { kind: "agent", name: original.proposedBy.name }, content, at: now() });
  if ((await store.save(fresh, 0)) !== true) return refuse("busy", "Someone else started undoing it at the same moment.");
  // Pressing Undo is the signature on the undo request.
  const signed = await update(store, id, (r) => sign(r, { by: o.by, at: now(), revision: 1, fingerprint: current(r).fingerprint }));
  if (!signed.ok) return signed;
  const by = { kind: "person" as const, name: o.by.name, id: o.by.id };
  try {
    const done = await runOnce<unknown, O>(store, id, { load: () => ({ ...content, action: o.content(original).action }), claim: o.claim, run: o.run, describe: o.describe, now });
    if (!done.ok) { await tag({ type: "undo-failed", at: now(), by, undo: id, error: done.reason }); return { ok: false, code: "undo-failed", reason: `The undo didn’t run: ${done.reason}`, undo: id }; }
    await tag({ type: "undone", at: now(), by, undo: id });
    return { ok: true, undo: id, output: done.output };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await tag({ type: "undo-failed", at: now(), by, undo: id, error });
    return { ok: false, code: "undo-failed", reason: `The undo didn’t run: ${error}. It stays Executed.`, undo: id };
  }
}

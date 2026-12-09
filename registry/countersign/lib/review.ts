import { isHuman, type AgentActor, type AnyDecisionState, type HumanActor } from "@/registry/countersign/lib/decision";

// Types only: projects without @types/node (Vite's default) don't know `process`. Bundlers replace process.env.NODE_ENV.
declare const process: { env: { NODE_ENV?: string } };

/*
 * Review core: a signature says who signed, what they were shown, and what it covers.
 *
 * Plain TypeScript, no framework. Keep one Review per request in your own store, on the server. Every function
 * returns a new Review or a refusal with a reason in plain words; nothing is changed in place. The state is worked
 * out from the events, never stored.
 *
 * The rules, enforced here and not only in the UI:
 * - A signature covers one exact version. Any change makes a new version, and older signatures stop counting,
 *   even if the request later changes back.
 * - Two signatures come from two different people, and neither is the person who asked for it.
 * - Only a person signs. An agent, a check or a system is refused, even from JavaScript.
 * - High-risk requests need their key fact answered. A new or changed key fact needs a confirmation.
 * - authorize() runs last, on your server, just before the action. It rebuilds the request from its source and
 *   refuses if anything the signers were shown is different now. A request runs once, whatever its version.
 *
 * The safe way to use it: update() for every change, and runOnce() to run it. update() saves only if nobody else has
 * saved since it read, so a rejection can't be lost to a signature made at the same moment. runOnce() calls
 * authorize(), runs the action and records what happened.
 *
 * What this is not: the fingerprint detects changes, it doesn't prove who signed. People are told apart by the id
 * your app gives them, so your sign-in decides what that's worth. "Called the number on file" is the person's own
 * statement. And without authorize() on the server, nothing here is enforced.
 */

// ---------- types ----------

/** A person your app has signed in. The id is how the core tells two people apart. */
export type Signer = HumanActor & { readonly id: string };

/** One thing on screen. `key: true` marks the key fact, hidden until the question is answered. */
export type Fact = { label: string; value: string; key?: true };

/** A real alternative from your own data (the supplier's accounts, your databases). Never an invented decoy. */
export type Choice = { value: string; label: string; note?: string };
/** How a new value was confirmed. `confirms: false` is "Not confirmed": it can be sent back, not approved. */
export type Confirmation = { value: string; label: string; confirms: boolean };

export type KeyFact = {
  /** Asked before the answer is on screen: "Which account should this pay?" */
  question: string;
  /** What the request would really do. One of `choices`, unless it's new. */
  value: string;
  choices: Choice[];
  /** The value is new or has changed, so a matching pick isn't enough: ask how it was confirmed. */
  changed?: { title: string; from: string; to: string; source: string; question: string; confirmations: Confirmation[] };
};

/** Everything the person is shown, and what would run. All of it goes into the fingerprint. */
export type RequestContent = {
  /** Say what it does, without giving away the key fact. */
  title: string;
  /** Exactly what runs: the tool and its input (plain JSON), with looked-up values such as the bank account filled in. */
  action: { name: string; input: unknown };
  facts: Fact[];
  /** "A payment can't be recalled once the bank accepts it." */
  consequence?: string;
  /**
   * Set by your app's policy, never by the model. High risk (permanent or large) needs a key fact.
   * `undo` (new in 0.4): the action can be undone for this many minutes after it runs, and your app has an undo action.
   * It's part of what the person signs, so leave it out unless the undo really exists. See lib/review-undo.
   */
  policy: { name: string; signatures: 1 | 2; risk: "normal" | "high"; undo?: { minutes: number } };
  keyFact?: KeyFact;
  /** New in 0.3, both optional. What your app's rule said about this request. Only requests that passed one can be reviewed as a group. */
  check?: { rule: string; passed: boolean };
  /** In the currency's smallest unit: 3850 is $38.50. Groups add these up, so the total is always what was signed. */
  amount?: { value: number; currency: string };
};

export type Version = { revision: number; fingerprint: string; content: RequestContent };

/** What the person answered. `picked` is a choice's value, or "not-sure" to see the facts first. */
export type Answer = { picked?: string; firstPick?: string; confirmation?: string };

export type Signature = {
  by: Signer;
  at: string;
  covers: { requestId: string; revision: number; fingerprint: string };
  answer?: Answer;
  /** Signed as part of a group (lib/review-group), and whether the person opened this one. */
  group?: { id: string; opened: boolean };
};

/** The standing permission that approved a request, as it was at that moment. See lib/review-permission. */
export type PermitRef = { id: string; version: number; fingerprint: string; title: string; owner: { name: string; id: string } };

export type ReviewEvent =
  | { type: "proposed"; at: string; by: string }
  | { type: "changed"; at: string; by: string; revision: number; what: string; reply?: string }
  | { type: "signed"; at: string; signature: Signature }
  | { type: "withdrawn"; at: string; by: Signer; revision: number }
  | { type: "rejected"; at: string; by: Signer; revision: number; reason?: string }
  | { type: "sent-back"; at: string; by: Signer; revision: number; question: string }
  | { type: "executed"; at: string; revision: number; result: string }
  | { type: "not-executed"; at: string; revision: number; error: string }
  // New in 0.4. A permission approved this version: no person signed it, so no stroke.
  | { type: "permitted"; at: string; revision: number; fingerprint: string; permission: PermitRef }
  // The permission couldn't approve it, or stopped covering it before it ran. It's back with people, and says why.
  | { type: "not-permitted"; at: string; revision: number; permission: { id: string; version: number; title: string }; reason: string }
  // New in 0.4. An undo ran (or failed) as its own request. The request itself stays Executed. See lib/review-undo.
  | { type: "undone"; at: string; by: Signer; undo: string }
  | { type: "undo-failed"; at: string; by: Signer; undo: string; error: string };

export type Review = {
  id: string;
  proposedBy: AgentActor;
  /** The person the agent is acting for. They can't sign it. */
  requestedBy?: Signer;
  /** ISO time. After this nobody can sign and nothing runs. */
  expiresAt?: string;
  versions: Version[];
  events: ReviewEvent[];
};

export type RefusalCode = "not-a-person" | "no-id" | "requester" | "already-signed" | "old-version" | "changed" | "key-fact" | "not-confirmed" | "expired" | "closed" | "waiting" | "nothing-to-withdraw" | "too-late" | "already-ran" | "empty" | "busy" | "not-found" | "permission" | "not-allowed";
export type Refusal = { ok: false; code: RefusalCode; reason: string };
export type Outcome = { ok: true; review: Review } | Refusal;

const no = (code: RefusalCode, reason: string): Refusal => ({ ok: false, code, reason });

// ---------- fingerprint ----------

/** JSON with sorted keys, so the same content always gives the same text. Throws on anything JSON would lose. */
export function canonical(value: unknown): string {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`A request can't contain ${value}: it has no JSON form.`);
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${Array.from(value, canonical).join(",")}]`;
  if (typeof value === "object" && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
    const o = value as Record<string, unknown>;
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(",")}}`;
  }
  throw new Error(`A request can only contain plain JSON (text, numbers, true or false, lists and objects), not ${value === undefined ? "undefined" : Object.prototype.toString.call(value)}.`);
}

/** SHA-256 of the request id and everything the person is shown. It detects changes; it doesn't prove identity. */
export async function fingerprint(id: string, content: RequestContent): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical({ id, content })));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Developer mistakes throw when the request is made, not when somebody signs it. */
function checkContent(c: RequestContent) {
  if (c.policy.signatures !== 1 && c.policy.signatures !== 2) throw new Error("policy.signatures must be 1 or 2.");
  if (c.policy.risk === "high" && !c.keyFact) throw new Error("A high-risk request needs a keyFact to ask about.");
  const k = c.keyFact;
  if (!k) return;
  if (k.changed) {
    if (!k.changed.confirmations.some((x) => !x.confirms)) throw new Error("keyFact.changed.confirmations needs a choice with confirms: false, such as “Not confirmed”.");
    return; // a changed value is shown straight away, so nothing is hidden
  }
  if (!k.choices.some((x) => x.value === k.value)) throw new Error("keyFact.value isn't one of keyFact.choices. A value that's new or unknown has to be described in keyFact.changed, so people are asked how it was confirmed.");
  const leak = process.env.NODE_ENV === "production" ? null : givesAwayAnswer(c);
  if (leak) console.warn(`Countersign: ${leak}`);
}

/**
 * Does something on screen give away the key fact before it's asked about? Returns what, or null. Warns in development;
 * use it in your own tests. It never stops a request, because real data can match by chance (an account "Main", a
 * supplier on Main Street). It looks for the answer's whole label, so an invoice INV-4410 doesn't match "Ending 4410".
 */
export function givesAwayAnswer(c: RequestContent): string | null {
  const k = c.keyFact, label = k?.choices.find((x) => x.value === k.value)?.label.trim().toLowerCase();
  if (!k || k.changed || !label) return null;
  const has = (text: string | undefined) => ` ${(text ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `.includes(` ${label.replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `);
  const where = has(c.title) ? "the title" : has(c.consequence) ? "the consequence" : c.facts.find((f) => !f.key && has(f.value))?.label;
  return where ? `the answer to “${k.question}” is already in ${where}. If that's a fact, mark it key: true.` : null;
}

const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
async function version(id: string, revision: number, content: RequestContent): Promise<Version> {
  checkContent(content);
  const own = copy(content);
  return { revision, content: own, fingerprint: await fingerprint(id, content) };
}

// ---------- making and changing a request ----------

export async function openReview(r: { id: string; proposedBy: AgentActor; requestedBy?: Signer; expiresAt?: string; content: RequestContent; at: string }): Promise<Review> {
  if (r.expiresAt !== undefined && Number.isNaN(Date.parse(r.expiresAt))) throw new Error(`expiresAt isn't a date: ${r.expiresAt}`);
  return { id: r.id, proposedBy: r.proposedBy, requestedBy: r.requestedBy, expiresAt: r.expiresAt, versions: [await version(r.id, 1, r.content)], events: [{ type: "proposed", at: r.at, by: r.proposedBy.name }] };
}

/**
 * The request changed: a person edited it, the agent answered, or the data behind it moved. Makes a new version that
 * nobody has signed. Returns the same review when nothing the person is shown is different, unless it was sent back.
 */
export async function revise(review: Review, change: { content: RequestContent; by: string; what: string; reply?: string; at: string }): Promise<Outcome> {
  const s = status(review, change.at);
  if (s.closed) return no("closed", `This request is already ${s.word}, so it can't change.`);
  const next = await version(review.id, current(review).revision + 1, change.content);
  if (next.fingerprint === current(review).fingerprint && s.state !== "sent-back") return { ok: true, review };
  return { ok: true, review: { ...review, versions: [...review.versions, next], events: [...review.events, { type: "changed", at: change.at, by: change.by, revision: next.revision, what: change.what, reply: change.reply }] } };
}

/** The newest version. */
export const current = (review: Review): Version => review.versions[review.versions.length - 1];

type RunEvent = Extract<ReviewEvent, { type: "executed" | "not-executed" }>;
const runOf = (review: Review) => review.events.find((e): e is RunEvent => e.type === "executed" || e.type === "not-executed");
/** The version to show: the one that ran, even if the request changed during the run. Otherwise the newest. */
const shown = (review: Review): Version => { const run = runOf(review); return (run && review.versions.find((v) => v.revision === run.revision)) ?? current(review); };

// ---------- state ----------

export type ReviewStatus = {
  state: AnyDecisionState; closed: boolean; word: string; needed: 1 | 2; signatures: Signature[]; voided: Signature[];
  /** New in 0.4. The permission that approved this version (or the version that ran). No person signed it. */
  permit?: PermitRef & { at: string };
  /** New in 0.4. Why a permission didn't approve it, or stopped covering it. It's with people now. */
  notPermitted?: { reason: string; at: string; permission: { id: string; version: number; title: string } };
};

/**
 * Why this request can't be reviewed as part of a group, or null. A group is for small, ordinary requests that passed the
 * same rule. Anything high-risk, or that needs a second person or its own question, is reviewed on its own.
 */
export function aloneBecause(c: RequestContent): string | null {
  if (c.policy.signatures !== 1) return "It needs two signatures";
  if (c.policy.risk !== "normal") return "It’s high risk";
  if (c.keyFact) return "It has its own question to answer";
  if (!c.check) return "It has no check result";
  if (c.check.passed !== true) return "It didn’t pass the check";
  if (c.amount && !(Number.isSafeInteger(c.amount.value) && c.amount.value >= 0 && /^[A-Z]{3}$/.test(c.amount.currency))) return "Its amount can’t be added up";
  return null;
}

/** Why this signature doesn't count, or null. `before` is the signatures already counted. */
function flaw(review: Review, sig: Signature, before: Signature[]): Refusal | null {
  const v = current(review);
  if (!isHuman(sig.by)) return no("not-a-person", "Only a person can sign. Agents, checks and systems can't.");
  if (typeof sig.by.id !== "string" || !sig.by.id) return no("no-id", "The signer needs an id from your sign-in, so two people can be told apart.");
  if (sig.covers.requestId !== review.id || sig.covers.revision !== v.revision) return no("old-version", `This signature is for version ${sig.covers.revision}. The request is now at version ${v.revision}.`);
  if (sig.covers.fingerprint !== v.fingerprint) return no("changed", "What was signed isn't what this version says.");
  if (review.requestedBy && review.requestedBy.id === sig.by.id) return no("requester", `${sig.by.name} asked for this, so someone else has to sign it.`);
  if (before.some((b) => b.by.id === sig.by.id)) return no("already-signed", `${sig.by.name} has already signed. The second signature has to come from someone else.`);
  const alone = sig.group && aloneBecause(v.content);
  if (alone) return no("waiting", `${alone}, so it can't be signed as part of a group.`);
  const k = v.content.keyFact;
  if (k?.changed) {
    const c = k.changed.confirmations.find((x) => x.value === sig.answer?.confirmation);
    if (!c) return no("key-fact", `Answer “${k.changed.question}” first.`);
    if (!c.confirms) return no("not-confirmed", "It isn't confirmed, so it can't be approved yet. Send it back and ask.");
  } else if (k && sig.answer?.picked !== k.value && sig.answer?.picked !== "not-sure") {
    return no("key-fact", sig.answer?.picked ? "The answer doesn't match the request, so nothing was signed." : `Answer “${k.question}” first.`);
  }
  return null;
}

export function status(review: Review, now: string): ReviewStatus {
  const v = current(review);
  const live: Signature[] = [], voided: Signature[] = [];
  let state: AnyDecisionState = "needs-review", at = 1;
  let permit: ReviewStatus["permit"], notPermitted: ReviewStatus["notPermitted"], ranPermit: ReviewStatus["permit"];
  const run0 = runOf(review);
  for (const e of review.events) {
    if (e.type === "undone" || e.type === "undo-failed") continue; // the request stays as it was
    if (e.type === "permitted") {
      // Counts only for the version it names, with that version's fingerprint, before anybody signed. authorize() asks the permission again.
      const fits = e.revision === at && e.revision === v.revision && e.fingerprint === v.fingerprint && state === "needs-review" && !live.length;
      if (run0 && e.revision === run0.revision) ranPermit = { ...e.permission, at: e.at };
      if (fits) { permit = { ...e.permission, at: e.at }; notPermitted = undefined; state = "approved"; }
      continue;
    }
    if (e.type === "not-permitted") { if (e.revision === at && permit) { permit = undefined; state = "needs-review"; } if (e.revision === at) notPermitted = { reason: e.reason, at: e.at, permission: e.permission }; continue; }
    if (e.type === "changed") { voided.push(...live.splice(0)); state = "needs-review"; at = e.revision; permit = undefined; notPermitted = undefined; }
    // Earlier versions are history. For the current one every signature is checked again, so an event added by hand counts for nothing.
    else if (e.type === "signed") { if (at < v.revision || !flaw(review, e.signature, live)) live.push(e.signature); }
    else if (e.type === "withdrawn") { const i = live.findIndex((s) => s.by.id === e.by.id); if (i > -1) live.splice(i, 1); }
    else if (e.type !== "proposed") state = e.type;
  }
  const run = runOf(review);
  if (run) { // it ran: what counts is what was signed for that version, whatever happened to the request meanwhile
    const all = [...voided, ...live], ran = all.filter((x) => x.covers.revision === run.revision);
    return { state: run.type, closed: true, word: run.type === "executed" ? "done" : "finished with an error", needed: shown(review).content.policy.signatures, signatures: ran, voided: all.filter((x) => !ran.includes(x)), ...(ranPermit && !ran.length && { permit: ranPermit }) };
  }
  const needed = v.content.policy.signatures;
  if (state === "needs-review" && live.length >= needed) state = "approved";
  const ended = state === "rejected";
  if (!ended && review.expiresAt && !(Date.parse(now) < Date.parse(review.expiresAt))) state = "expired"; // an unreadable date counts as expired
  const word = state === "rejected" || state === "expired" ? state : "open";
  return { state, closed: ended || state === "expired", word, needed, signatures: live, voided, ...(permit && { permit }), ...(notPermitted && { notPermitted }) };
}

// ---------- what a person can do ----------

type Act = { by: Signer; revision: number; at: string };

function guard(review: Review, a: Act, open: AnyDecisionState[]): Refusal | null {
  if (!isHuman(a.by)) return no("not-a-person", "Only a person can do this. Agents, checks and systems can't.");
  if (typeof a.by.id !== "string" || !a.by.id) return no("no-id", "The person needs an id from your sign-in.");
  const s = status(review, a.at);
  if (s.state === "expired") return no("expired", "This request has expired. Nothing ran.");
  if (a.revision !== current(review).revision) return no("old-version", `You were looking at version ${a.revision}. The request is now at version ${current(review).revision}.`);
  if (!open.includes(s.state)) return no(s.closed ? "closed" : s.state === "sent-back" ? "waiting" : "too-late", s.closed ? `This request is already ${s.word}.` : s.state === "sent-back" ? "It was sent back, and it's waiting for the agent." : s.permit ? `The permission ${s.permit.title} approved it. It hasn't run yet, so it can still be rejected.` : "It has every signature it needs.");
  return null;
}
const add = (review: Review, e: ReviewEvent): Outcome => ({ ok: true, review: { ...review, events: [...review.events, e] } });

/** Sign the version the person was shown. Pass back the revision and fingerprint from the view they had open. */
export function sign(review: Review, a: Act & { fingerprint: string; answer?: Answer; group?: Signature["group"] }): Outcome {
  const g = guard(review, a, ["needs-review"]);
  if (g) return g.code === "too-late" && status(review, a.at).signatures.some((s) => s.by.id === a.by.id) ? no("already-signed", `${a.by.name} has already signed.`) : g;
  const signature: Signature = { by: { kind: "person", name: a.by.name, id: a.by.id }, at: a.at, covers: { requestId: review.id, revision: a.revision, fingerprint: a.fingerprint }, answer: a.answer && copy(a.answer), ...(a.group && { group: { id: a.group.id, opened: a.group.opened === true } }) };
  return flaw(review, signature, status(review, a.at).signatures) ?? add(review, { type: "signed", at: a.at, signature });
}

/** Take a signature back, until the last one is in. */
export function withdraw(review: Review, a: Act): Outcome {
  const g = guard(review, a, ["needs-review"]);
  if (g) return g.code === "too-late" ? no("too-late", "The last signature is in, so it can't be withdrawn any more.") : g;
  if (!status(review, a.at).signatures.some((s) => s.by.id === a.by.id)) return no("nothing-to-withdraw", `${a.by.name} hasn't signed this version.`);
  return add(review, { type: "withdrawn", at: a.at, by: a.by, revision: a.revision });
}

/** Say no. Also works on a request a permission approved, until it runs: a person can always stop automation. */
export function reject(review: Review, a: Act & { reason?: string }): Outcome {
  return guard(review, a, status(review, a.at).permit ? ["needs-review", "approved"] : ["needs-review"]) ?? add(review, { type: "rejected", at: a.at, by: a.by, revision: a.revision, reason: a.reason?.trim() || undefined });
}

/** Ask a question or for a change. Not a rejection: the agent's answer comes back through revise() as a new version. */
export function sendBack(review: Review, a: Act & { question: string }): Outcome {
  if (!a.question.trim()) return no("empty", "Write what you need to know, or what should change.");
  return guard(review, a, ["needs-review"]) ?? add(review, { type: "sent-back", at: a.at, by: a.by, revision: a.revision, question: a.question.trim() });
}

// ---------- the last check ----------

export type Authorized = { ok: true; /** Frozen. Run exactly this; don't look anything up again. */ input: unknown; /** The request id. Pass it on as the idempotency key if the other side takes one. */ key: string; /** The version that runs. recordRun() needs it. */ revision: number; signatures: Signature[]; /** New in 0.4. The permission it runs under, instead of signatures. */ permit?: PermitRef };

/**
 * New in 0.4. Asks the permission, at the moment of running, whether it still covers this request, and takes one use if
 * it does, in one save. lib/review-permission makes one: permissionsIn(store). Return a reason when it doesn't.
 */
export type PermissionCheck = (use: { permission: PermitRef; requestId: string; revision: number; fingerprint: string; content: RequestContent; now: string }) => Promise<{ ok: true } | { ok: false; reason: string }>;

/**
 * Call this on your server, in the same place that runs the action, just before it runs.
 * - `review` comes from your own store, never from the browser.
 * - `load` rebuilds the request from its source: look the supplier, the account and the amounts up again.
 * - `claim` reserves the request id once, for good (a unique row in your database). Return false if it's already taken.
 *   It's the id, not the version, so a change that lands during a run can't start a second one.
 * - `permissions` (new in 0.4) is needed when a standing permission approved it: its limits, end date and pause are
 *   checked now, at the moment of running, and one use is taken in the same save. Two requests can't both fit under the
 *   last $20. Without it, a request a permission approved doesn't run.
 * Then save the outcome with recordRun(). runOnce() does all of it.
 */
export async function authorize(review: Review, o: { now: string; load: () => RequestContent | Promise<RequestContent>; claim: (key: string) => boolean | Promise<boolean>; revision?: number; permissions?: PermissionCheck }): Promise<Authorized | Refusal> {
  const v = current(review), s = status(review, o.now);
  if (o.revision !== undefined && o.revision !== v.revision) return no("old-version", `Version ${o.revision} was replaced by version ${v.revision}. Signatures for the old one don't count.`);
  if (s.state === "executed" || s.state === "not-executed") return no("already-ran", "This already ran. It won't run twice.");
  if (s.state === "expired") return no("expired", "This request has expired. Nothing ran.");
  if (s.state === "rejected") return no("closed", "This request was rejected. Nothing ran.");
  if (s.state !== "approved") return no("waiting", s.state === "sent-back" ? "It was sent back, and it's waiting for the agent." : `It has ${s.signatures.length} of ${s.needed} signatures. Nothing ran.`);
  const now = copy(await o.load());
  if ((await fingerprint(review.id, now)) !== v.fingerprint || (await fingerprint(review.id, v.content)) !== v.fingerprint) return no("changed", s.permit ? "Something changed after the permission approved it, so it didn't run." : "Something changed after it was signed, so it didn't run. It needs to be signed again.");
  if (s.permit && !s.signatures.length) {
    if (!o.permissions) return no("permission", `The permission ${s.permit.title} approved this, and its limits have to be checked as it runs. Pass permissions to authorize() or runOnce(). It didn't run.`);
    // Before the claim: if the permission says no, people can still review it and run it.
    const use = await o.permissions({ permission: s.permit, requestId: review.id, revision: v.revision, fingerprint: v.fingerprint, content: now, now: o.now });
    if (!use.ok) return no("permission", use.reason);
  }
  if ((await o.claim(review.id)) !== true) return no("already-ran", "This already ran, or it's running now. It won't run twice.");
  return { ok: true, input: freeze(now.action.input), key: review.id, revision: v.revision, signatures: s.signatures, ...(s.permit && !s.signatures.length && { permit: s.permit }) };
}

function freeze<T>(v: T): T {
  if (v && typeof v === "object") { Object.values(v).forEach(freeze); Object.freeze(v); }
  return v;
}

/**
 * Record what happened after authorize() said yes, for success and for failure. Pass the newest stored review (use
 * update()) and the revision from authorize(): the request may have changed, or even been rejected, during the run,
 * and none of that is lost. The first outcome stands.
 */
export function recordRun(review: Review, r: { revision: number; at: string } & ({ result: string } | { error: string })): Outcome {
  if (runOf(review)) return { ok: true, review };
  if (!review.versions.some((v) => v.revision === r.revision)) return no("not-found", `There's no version ${r.revision} of this request.`);
  return add(review, "error" in r ? { type: "not-executed", at: r.at, revision: r.revision, error: r.error } : { type: "executed", at: r.at, revision: r.revision, result: r.result });
}

// ---------- the safe way ----------

export type ReviewStore = {
  load: (id: string) => Review | undefined | Promise<Review | undefined>;
  /**
   * Save only if the stored review still has `expected` events (0: it doesn't exist yet), in one step, and say whether
   * it saved. In SQL: UPDATE reviews SET data = ?, events = ? WHERE id = ? AND events = expected.
   */
  save: (review: Review, expected: number) => boolean | Promise<boolean>;
};

/**
 * Every change goes through here: read, change, save if nobody else saved first, otherwise read again and retry. So
 * when two people act at once, the second one's action is judged against what the first one did.
 */
export async function update(store: ReviewStore, id: string, change: (review: Review) => Outcome | Promise<Outcome>, tries = 10): Promise<Outcome> {
  for (let i = 0; i < tries; i++) {
    const review = await store.load(id);
    if (!review) return no("not-found", "There's no request with this id.");
    const next = await change(review);
    if (!next.ok || next.review === review || (await store.save(next.review, review.events.length)) === true) return next;
  }
  return no("busy", "Other people are changing this request right now. Nothing was saved. Try again.");
}

/**
 * Check, run and record, once. Returns the output, or a refusal if it didn't run. If the action throws, the failure is
 * recorded and the error thrown again. A failed run isn't retried, because the other side may have acted: find out,
 * then make a new request with a new id.
 */
export async function runOnce<R, O>(store: ReviewStore, id: string, o: {
  load: () => RequestContent | Promise<RequestContent>;
  claim: (key: string) => boolean | Promise<boolean>;
  /** Gets action.input exactly as it was signed, frozen. Looking things up again here reopens the gap. */
  run: (input: R, ctx: Authorized) => O | Promise<O>;
  /** The outcome in words, for the history: "Paid to the account ending 4410". */
  describe?: (output: O) => string;
  now?: () => string;
  /** It ran, but the outcome couldn't be saved. The output is still returned. Default: console.error. */
  onUnsaved?: (info: { id: string; revision: number; outcome: string; error: unknown }) => void;
  /** New in 0.4. Needed for requests a standing permission approved: permissionsIn(store) from lib/review-permission. */
  permissions?: PermissionCheck;
}): Promise<{ ok: true; output: O } | Refusal> {
  const now = o.now ?? (() => new Date().toISOString());
  const review = await store.load(id);
  if (!review) return no("not-found", "Nobody has reviewed this, so it didn't run.");
  const yes = await authorize(review, { now: now(), load: o.load, claim: o.claim, permissions: o.permissions });
  if (!yes.ok) {
    // The permission doesn't cover it any more: it goes to people, with the reason. It never waits for the permission to come back.
    if (yes.code === "permission" && o.permissions) await update(store, id, (r) => backToPeople(r, yes.reason, now())).catch(() => undefined);
    return yes;
  }
  // From here it may have run, so a problem while saving must never look like "it didn't run", or hide the real error.
  const record = async (r: { result: string } | { error: string }) => {
    let error: unknown;
    try {
      const saved = await update(store, id, (x) => recordRun(x, { revision: yes.revision, at: now(), ...r }), 50);
      if (saved.ok) return;
      error = new Error(saved.reason);
    } catch (e) { error = e; }
    const info = { id, revision: yes.revision, outcome: "error" in r ? r.error : r.result, error };
    if (o.onUnsaved) o.onUnsaved(info); else console.error("Countersign: this ran, but its outcome wasn't saved.", info);
  };
  let output: O;
  try {
    output = await o.run(yes.input as R, yes);
  } catch (e) {
    await record({ error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
  let result = "Done";
  try { result = o.describe?.(output) ?? result; } catch { /* the wording failed, not the action */ }
  await record({ result });
  return { ok: true, output };
}

/** A permission can't approve this version, or stopped covering it: people review it, and the reason is kept. */
export function backToPeople(review: Review, reason: string, at: string): Outcome {
  const s = status(review, at), v = current(review);
  const p = s.permit ?? review.events.findLast((e): e is Extract<ReviewEvent, { type: "permitted" }> => e.type === "permitted" && e.revision === v.revision)?.permission;
  if (s.closed || !p || s.notPermitted?.reason === reason && !s.permit) return { ok: true, review };
  return add(review, { type: "not-permitted", at, revision: v.revision, permission: { id: p.id, version: p.version, title: p.title }, reason });
}

/** For tests and demos: saves like a database would, in one step. */
export function memoryStore(...reviews: Review[]): ReviewStore {
  const all = new Map(reviews.map((r) => [r.id, r]));
  return { load: (id) => all.get(id), save: (r, expected) => ((all.get(r.id)?.events.length ?? 0) === expected ? (all.set(r.id, r), true) : false) };
}

/** For tests and demos. In production use a unique row in your database. */
export function memoryClaims() {
  const taken = new Set<string>();
  return (key: string) => (taken.has(key) ? false : (taken.add(key), true));
}

// ---------- what one person may see ----------

export type HistoryItem = { id: string; /** A decision state, or undefined for an event such as a signature. */ state?: AnyDecisionState; text: string; meta: string; at: string };

export type ReviewView = {
  id: string;
  revision: number;
  fingerprint: string;
  state: AnyDecisionState;
  content: RequestContent;
  proposedBy: string;
  requestedBy?: string;
  expiresAt?: string;
  needed: 1 | 2;
  /** How many signatures count now. */
  signed: number;
  /** The viewer has signed this version. */
  mine: boolean;
  /** Signatures that count, in order. Empty until this person has decided, so nobody leans on a colleague's name. */
  signatures: { name: string; at: string; confirmation?: string; /** "in a group, not opened" */ how?: string }[];
  voided: { name: string; at: string; revision: number }[];
  /** Why this person can't sign, in plain words. */
  blocked?: string;
  /** The question the last person sent back, and the agent's reply. */
  question?: string;
  reply?: string;
  outcome?: string;
  /** New in 0.4. The permission that approved it. No person signed it, so there's no stroke. */
  permit?: { title: string; owner: string; version: number; at: string };
  /** New in 0.4. Why a permission didn't approve it. A person decides now. */
  notPermitted?: string;
  history: HistoryItem[];
};

/**
 * What to send to one person's browser. Until they've decided, it says "1 of 2 signed" but not who: the names
 * aren't hidden by the UI, they aren't in the data.
 */
export function viewFor(review: Review, viewer: Signer, now: string): ReviewView {
  const v = shown(review), s = status(review, now);
  const mine = s.signatures.some((x) => x.by.id === viewer.id);
  const decided = mine || s.state !== "needs-review";
  const blocked = s.state !== "needs-review" || mine ? undefined : review.requestedBy?.id === viewer.id ? "You asked for this, so someone else has to sign it." : undefined;
  const counted = new Set(s.signatures);
  const said = (x: Signature) => review.versions.find((y) => y.revision === x.covers.revision)?.content.keyFact?.changed?.confirmations.find((c) => c.value === x.answer?.confirmation)?.label;
  const how = (x: Signature) => (x.group ? `in a group, ${x.group.opened ? "opened" : "not opened"}` : undefined);
  const back = review.events.findLast((e) => e.type === "sent-back"), last = review.events.findLast((e) => e.type === "changed");
  const end = review.events.findLast((e) => e.type === "executed" || e.type === "not-executed" || e.type === "rejected");
  let n = 0;
  const history = review.events.map((e, i): HistoryItem => {
    const item = (text: string, meta: string, state?: AnyDecisionState): HistoryItem => ({ id: `${review.id}-${i}`, state, text, meta, at: e.at });
    switch (e.type) {
      case "proposed": n = 0; return item(`Proposed by ${e.by}`, `version 1${review.requestedBy ? ` · asked for by ${review.requestedBy.name}` : ""}`, "proposed");
      case "changed": n = 0; return item(e.what, `version ${e.revision} · ${e.by}`);
      case "signed": {
        const at = `version ${e.signature.covers.revision}`;
        if (e.signature.covers.revision !== v.revision) return item(`${e.signature.by.name} signed ${at}`, "no longer counts");
        n += 1;
        const said1 = said(e.signature);
        if (!decided) return item(`${n} of ${s.needed} signed`, at);
        return item(`${e.signature.by.name} signed`, counted.has(e.signature) ? `${at} · ${n} of ${s.needed}${said1 ? ` · ${said1.toLowerCase()}` : ""}${e.signature.group ? ` · ${how(e.signature)}` : ""}` : `${at} · withdrawn`, counted.has(e.signature) && n === s.needed ? "approved" : undefined);
      }
      case "withdrawn": n = Math.max(0, n - 1); return item(decided ? `${e.by.name} withdrew the signature` : "A signature was withdrawn", `version ${e.revision}`);
      case "rejected": return item(`Rejected by ${e.by.name}`, `version ${e.revision}${e.reason ? ` · ${e.reason}` : ""}`, "rejected");
      case "sent-back": return item(`Sent back by ${e.by.name}`, `version ${e.revision} · “${e.question}”`, "sent-back");
      case "executed": return item("Executed", e.result, "executed");
      case "not-executed": return item("Approved, not executed", e.error, "not-executed");
      case "permitted": return item(`Approved by the permission ${e.permission.title}, owned by ${e.permission.owner.name}`, `version ${e.revision} · not by a person · permission version ${e.permission.version}`, "approved");
      case "not-permitted": return item(`The permission ${e.permission.title} didn’t approve it`, `version ${e.revision} · ${e.reason}`);
      case "undone": return item(`Undone by ${e.by.name}`, `It stays Executed. The undo has its own record: ${e.undo}`);
      case "undo-failed": return item(`The undo didn’t run`, `${e.by.name} tried · ${e.error} · it stays Executed`);
    }
  });
  return {
    id: review.id, revision: v.revision, fingerprint: v.fingerprint, state: s.state, content: v.content, proposedBy: review.proposedBy.name, requestedBy: review.requestedBy?.name, expiresAt: review.expiresAt,
    needed: s.needed, signed: s.signatures.length, mine, blocked,
    signatures: decided ? s.signatures.map((x) => ({ name: x.by.name, at: x.at, confirmation: said(x), ...(x.group && { how: how(x) }) })) : [],
    voided: s.voided.map((x) => ({ name: x.by.name, at: x.at, revision: x.covers.revision })),
    question: back?.type === "sent-back" ? back.question : undefined, reply: last?.type === "changed" ? last.reply : undefined,
    outcome: end?.type === "executed" ? end.result : end?.type === "not-executed" ? end.error : end?.type === "rejected" ? end.reason : undefined,
    ...(s.permit && { permit: { title: s.permit.title, owner: s.permit.owner.name, version: s.permit.version, at: s.permit.at } }),
    ...(s.notPermitted && s.state === "needs-review" && { notPermitted: s.notPermitted.reason }),
    history: history.reverse(),
  };
}

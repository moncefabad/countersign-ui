import { isHuman, type AgentActor, type AnyDecisionState, type HumanActor } from "@/registry/countersign/lib/decision";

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
 *   refuses if anything the signers were shown is different now.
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
  /** Set by your app's policy, never by the model. High risk (permanent or large) needs a key fact. */
  policy: { name: string; signatures: 1 | 2; risk: "normal" | "high" };
  keyFact?: KeyFact;
};

export type Version = { revision: number; fingerprint: string; content: RequestContent };

/** What the person answered. `picked` is a choice's value, or "not-sure" to see the facts first. */
export type Answer = { picked?: string; firstPick?: string; confirmation?: string };

export type Signature = {
  by: Signer;
  at: string;
  covers: { requestId: string; revision: number; fingerprint: string };
  answer?: Answer;
};

export type ReviewEvent =
  | { type: "proposed"; at: string; by: string }
  | { type: "changed"; at: string; by: string; revision: number; what: string; reply?: string }
  | { type: "signed"; at: string; signature: Signature }
  | { type: "withdrawn"; at: string; by: Signer; revision: number }
  | { type: "rejected"; at: string; by: Signer; revision: number; reason?: string }
  | { type: "sent-back"; at: string; by: Signer; revision: number; question: string }
  | { type: "executed"; at: string; revision: number; result: string }
  | { type: "not-executed"; at: string; revision: number; error: string };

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

export type RefusalCode = "not-a-person" | "no-id" | "requester" | "already-signed" | "old-version" | "changed" | "key-fact" | "not-confirmed" | "expired" | "closed" | "waiting" | "nothing-to-withdraw" | "too-late" | "already-ran" | "empty";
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
  const target = k.choices.find((x) => x.value === k.value);
  if (!target || k.choices.length < 2) throw new Error("keyFact.choices needs the real value and at least one real alternative. If the value is new, describe it in keyFact.changed.");
  const shown = [c.title, c.consequence ?? "", ...c.facts.filter((f) => !f.key).flatMap((f) => [f.label, f.value])].join("\n").toLowerCase();
  if (shown.includes(target.label.toLowerCase()) || shown.includes(k.value.toLowerCase())) throw new Error(`“${target.label}” is the answer to “${k.question}”, so it can't be in the title, the consequence or an ordinary fact. Mark that fact key: true.`);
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

export const current = (review: Review): Version => review.versions[review.versions.length - 1];

// ---------- state ----------

export type ReviewStatus = { state: AnyDecisionState; closed: boolean; word: string; needed: 1 | 2; signatures: Signature[]; voided: Signature[] };

/** Why this signature doesn't count, or null. `before` is the signatures already counted. */
function flaw(review: Review, sig: Signature, before: Signature[]): Refusal | null {
  const v = current(review);
  if (!isHuman(sig.by)) return no("not-a-person", "Only a person can sign. Agents, checks and systems can't.");
  if (typeof sig.by.id !== "string" || !sig.by.id) return no("no-id", "The signer needs an id from your sign-in, so two people can be told apart.");
  if (sig.covers.requestId !== review.id || sig.covers.revision !== v.revision) return no("old-version", `This signature is for version ${sig.covers.revision}. The request is now at version ${v.revision}.`);
  if (sig.covers.fingerprint !== v.fingerprint) return no("changed", "What was signed isn't what this version says.");
  if (review.requestedBy && review.requestedBy.id === sig.by.id) return no("requester", `${sig.by.name} asked for this, so someone else has to sign it.`);
  if (before.some((b) => b.by.id === sig.by.id)) return no("already-signed", `${sig.by.name} has already signed. The second signature has to come from someone else.`);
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
  for (const e of review.events) {
    if (e.type === "changed") { voided.push(...live.splice(0)); state = "needs-review"; at = e.revision; }
    // Earlier versions are history. For the current one every signature is checked again, so an event added by hand counts for nothing.
    else if (e.type === "signed") { if (at < v.revision || !flaw(review, e.signature, live)) live.push(e.signature); }
    else if (e.type === "withdrawn") { const i = live.findIndex((s) => s.by.id === e.by.id); if (i > -1) live.splice(i, 1); }
    else if (e.type !== "proposed") state = e.type;
  }
  const needed = v.content.policy.signatures;
  if (state === "needs-review" && live.length >= needed) state = "approved";
  const ended = state === "rejected" || state === "executed" || state === "not-executed";
  if (!ended && review.expiresAt && !(Date.parse(now) < Date.parse(review.expiresAt))) state = "expired"; // an unreadable date counts as expired
  const word = { rejected: "rejected", executed: "done", "not-executed": "finished with an error", expired: "expired" }[state as string] ?? "open";
  return { state, closed: ended || state === "expired", word, needed, signatures: live, voided };
}

// ---------- what a person can do ----------

type Act = { by: Signer; revision: number; at: string };

function guard(review: Review, a: Act, open: AnyDecisionState[]): Refusal | null {
  if (!isHuman(a.by)) return no("not-a-person", "Only a person can do this. Agents, checks and systems can't.");
  if (typeof a.by.id !== "string" || !a.by.id) return no("no-id", "The person needs an id from your sign-in.");
  const s = status(review, a.at);
  if (s.state === "expired") return no("expired", "This request has expired. Nothing ran.");
  if (a.revision !== current(review).revision) return no("old-version", `You were looking at version ${a.revision}. The request is now at version ${current(review).revision}.`);
  if (!open.includes(s.state)) return no(s.closed ? "closed" : s.state === "sent-back" ? "waiting" : "too-late", s.closed ? `This request is already ${s.word}.` : s.state === "sent-back" ? "It was sent back, and it's waiting for the agent." : "It has every signature it needs.");
  return null;
}
const add = (review: Review, e: ReviewEvent): Outcome => ({ ok: true, review: { ...review, events: [...review.events, e] } });

/** Sign the version the person was shown. Pass back the revision and fingerprint from the view they had open. */
export function sign(review: Review, a: Act & { fingerprint: string; answer?: Answer }): Outcome {
  const g = guard(review, a, ["needs-review"]);
  if (g) return g.code === "too-late" && status(review, a.at).signatures.some((s) => s.by.id === a.by.id) ? no("already-signed", `${a.by.name} has already signed.`) : g;
  const signature: Signature = { by: { kind: "person", name: a.by.name, id: a.by.id }, at: a.at, covers: { requestId: review.id, revision: a.revision, fingerprint: a.fingerprint }, answer: a.answer && copy(a.answer) };
  return flaw(review, signature, status(review, a.at).signatures) ?? add(review, { type: "signed", at: a.at, signature });
}

/** Take a signature back, until the last one is in. */
export function withdraw(review: Review, a: Act): Outcome {
  const g = guard(review, a, ["needs-review"]);
  if (g) return g.code === "too-late" ? no("too-late", "The last signature is in, so it can't be withdrawn any more.") : g;
  if (!status(review, a.at).signatures.some((s) => s.by.id === a.by.id)) return no("nothing-to-withdraw", `${a.by.name} hasn't signed this version.`);
  return add(review, { type: "withdrawn", at: a.at, by: a.by, revision: a.revision });
}

export function reject(review: Review, a: Act & { reason?: string }): Outcome {
  return guard(review, a, ["needs-review"]) ?? add(review, { type: "rejected", at: a.at, by: a.by, revision: a.revision, reason: a.reason?.trim() || undefined });
}

/** Ask a question or for a change. Not a rejection: the agent's answer comes back through revise() as a new version. */
export function sendBack(review: Review, a: Act & { question: string }): Outcome {
  if (!a.question.trim()) return no("empty", "Write what you need to know, or what should change.");
  return guard(review, a, ["needs-review"]) ?? add(review, { type: "sent-back", at: a.at, by: a.by, revision: a.revision, question: a.question.trim() });
}

// ---------- the last check ----------

export type Authorized = { ok: true; /** Frozen. Run exactly this; don't look anything up again. */ input: unknown; key: string; signatures: Signature[] };

/**
 * Call this on your server, in the same place that runs the action, just before it runs.
 * - `review` comes from your own store, never from the browser.
 * - `load` rebuilds the request from its source: look the supplier, the account and the amounts up again.
 * - `claim` reserves the key once, for good (a unique row in your database). Return false if it's already taken.
 */
export async function authorize(review: Review, o: { now: string; load: () => RequestContent | Promise<RequestContent>; claim: (key: string) => boolean | Promise<boolean>; revision?: number }): Promise<Authorized | Refusal> {
  const v = current(review), s = status(review, o.now);
  if (o.revision !== undefined && o.revision !== v.revision) return no("old-version", `Version ${o.revision} was replaced by version ${v.revision}. Signatures for the old one don't count.`);
  if (s.state === "executed" || s.state === "not-executed") return no("already-ran", "This already ran. It won't run twice.");
  if (s.state === "expired") return no("expired", "This request has expired. Nothing ran.");
  if (s.state === "rejected") return no("closed", "This request was rejected. Nothing ran.");
  if (s.state !== "approved") return no("waiting", s.state === "sent-back" ? "It was sent back, and it's waiting for the agent." : `It has ${s.signatures.length} of ${s.needed} signatures. Nothing ran.`);
  const now = copy(await o.load());
  if ((await fingerprint(review.id, now)) !== v.fingerprint || (await fingerprint(review.id, v.content)) !== v.fingerprint) return no("changed", "Something changed after it was signed, so it didn't run. It needs to be signed again.");
  const key = `${review.id}:${v.revision}`;
  if (!(await o.claim(key))) return no("already-ran", "This already ran. It won't run twice.");
  return { ok: true, input: freeze(now.action.input), key, signatures: s.signatures };
}

function freeze<T>(v: T): T {
  if (v && typeof v === "object") { Object.values(v).forEach(freeze); Object.freeze(v); }
  return v;
}

/** Record what happened after authorize() said yes. */
export const recordRun = (review: Review, r: { at: string; result: string } | { at: string; error: string }): Review => ({
  ...review,
  events: [...review.events, "error" in r ? { type: "not-executed", at: r.at, revision: current(review).revision, error: r.error } : { type: "executed", at: r.at, revision: current(review).revision, result: r.result }],
});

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
  signatures: { name: string; at: string; confirmation?: string }[];
  voided: { name: string; at: string; revision: number }[];
  /** Why this person can't sign, in plain words. */
  blocked?: string;
  /** The question the last person sent back, and the agent's reply. */
  question?: string;
  reply?: string;
  outcome?: string;
  history: HistoryItem[];
};

/**
 * What to send to one person's browser. Until they've decided, it says "1 of 2 signed" but not who: the names
 * aren't hidden by the UI, they aren't in the data.
 */
export function viewFor(review: Review, viewer: Signer, now: string): ReviewView {
  const v = current(review), s = status(review, now);
  const mine = s.signatures.some((x) => x.by.id === viewer.id);
  const decided = mine || s.state !== "needs-review";
  const blocked = s.state !== "needs-review" || mine ? undefined : review.requestedBy?.id === viewer.id ? "You asked for this, so someone else has to sign it." : undefined;
  const counted = new Set(s.signatures);
  const said = (x: Signature) => review.versions.find((y) => y.revision === x.covers.revision)?.content.keyFact?.changed?.confirmations.find((c) => c.value === x.answer?.confirmation)?.label;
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
        if (e.signature.covers.revision < v.revision) return item(`${e.signature.by.name} signed ${at}`, "no longer counts");
        n += 1;
        const said1 = said(e.signature);
        if (!decided) return item(`${n} of ${s.needed} signed`, at);
        return item(`${e.signature.by.name} signed`, counted.has(e.signature) ? `${at} · ${n} of ${s.needed}${said1 ? ` · ${said1.toLowerCase()}` : ""}` : `${at} · withdrawn`, counted.has(e.signature) && n === s.needed ? "approved" : undefined);
      }
      case "withdrawn": n = Math.max(0, n - 1); return item(decided ? `${e.by.name} withdrew the signature` : "A signature was withdrawn", `version ${e.revision}`);
      case "rejected": return item(`Rejected by ${e.by.name}`, `version ${e.revision}${e.reason ? ` · ${e.reason}` : ""}`, "rejected");
      case "sent-back": return item(`Sent back by ${e.by.name}`, `version ${e.revision} · “${e.question}”`, "sent-back");
      case "executed": return item("Executed", e.result, "executed");
      case "not-executed": return item("Approved, not executed", e.error, "not-executed");
    }
  });
  return {
    id: review.id, revision: v.revision, fingerprint: v.fingerprint, state: s.state, content: v.content, proposedBy: review.proposedBy.name, requestedBy: review.requestedBy?.name, expiresAt: review.expiresAt,
    needed: s.needed, signed: s.signatures.length, mine, blocked,
    signatures: decided ? s.signatures.map((x) => ({ name: x.by.name, at: x.at, confirmation: said(x) })) : [],
    voided: s.voided.map((x) => ({ name: x.by.name, at: x.at, revision: x.covers.revision })),
    question: back?.type === "sent-back" ? back.question : undefined, reply: last?.type === "changed" ? last.reply : undefined,
    outcome: end?.type === "executed" ? end.result : end?.type === "not-executed" ? end.error : end?.type === "rejected" ? end.reason : undefined,
    history: history.reverse(),
  };
}

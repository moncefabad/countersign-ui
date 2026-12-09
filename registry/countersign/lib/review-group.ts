import { isHuman, type AnyDecisionState } from "@/registry/countersign/lib/decision";
import { aloneBecause, current, runOnce, sendBack, sign, status, update, type Authorized, type Fact, type RequestContent, type Review, type ReviewStore, type Signer } from "@/registry/countersign/lib/review";

/*
 * Group review: approve many ordinary requests at once, after opening a few picked at random.
 *
 * What the sample is for: noticing that a RULE is wrong, when many requests are bad for the same reason. It's not for
 * finding one bad request. Opening 3 of 11 shows you a single bad one 27% of the time, and one of five bad ones 88% of
 * the time. chanceToNotice() works it out for your own numbers. A group is never "safe" or "checked".
 *
 * The rules, held here and not only in the UI:
 * - High-risk requests, two-person requests and requests without a passed check can't be in a group.
 * - Who's in the group, and which ones to open, is decided once and stored. The same request content is never grouped
 *   twice, so reloading, taking an item out or starting again can't get an easier sample.
 * - Everybody gets the same sample, and has to open and answer it themselves. One answer that doesn't fit the rule
 *   stops the group for everyone. So does rejecting or sending back a sampled request on its own.
 * - The decision is one save on the group, so two people can't decide it differently at the same moment.
 * - Each request gets its own signature for its own version, and runs through runOnce(). If the server stops halfway,
 *   call finishGroup() or runGroup(): they finish what was decided, and nothing is signed or run twice.
 * - What happened is read from the requests themselves, so the record only counts what was really signed.
 *
 * An approval counts from the moment it's saved on the group, before the signatures are. Say Sam approves, the store fails
 * before the signatures are saved, and Dana then rejects a sampled request on its own. That request isn't signed and
 * doesn't run. The others still do once finishGroup() or runGroup() picks them up, because the approval came first. The
 * same rejection before the approval would have stopped the whole group.
 *
 * What it can't do: know whether the person read the evidence, or answered correctly. If your app can read the evidence itself, fix the rule
 * instead of asking a person.
 */

// ---------- types ----------

/** One answer to the question about the evidence. `fits`: it agrees with the rule. "I can't tell" is added for you. */
export type GroupAnswer = { value: string; label: string; fits: boolean };
export const CANT_TELL = { value: "cant-tell", label: "I can’t tell" } as const;

export type GroupItem = { id: string; title: string; revision: number; fingerprint: string; amount?: { value: number; currency: string } };
type Why = { at: string; by: Signer };
export type GroupEvent =
  | { type: "picked"; at: string; ids: string[] }
  | ({ type: "opened"; id: string; evidence: Fact[] } & Why)
  | ({ type: "answered"; id: string; value: string } & Why)
  | ({ type: "approved"; ids: string[]; opened: string[] } & Why)
  | ({ type: "sent-back"; reason: string } & Why)
  | ({ type: "split" } & Why);

export type Group = {
  id: string;
  /** What they have in common: "parcel not delivered". */
  rule: string;
  noun: { one: string; many: string };
  /** Asked about each opened request's evidence. */
  question: string;
  answers: GroupAnswer[];
  /** How many to open. */
  open: number;
  items: GroupItem[];
  /** Not in the group, and why. */
  apart: { id: string; title: string; reason: string; amount?: GroupItem["amount"] }[];
  events: GroupEvent[];
};

/** Like ReviewStore: save only if the stored group still has `expected` events (0: it doesn't exist yet), in one step. */
export type GroupStore = { load: (id: string) => Group | undefined | Promise<Group | undefined>; save: (group: Group, expected: number) => boolean | Promise<boolean> };
export type Stores = { groups: GroupStore; reviews: ReviewStore };

export type GroupRefusal = { ok: false; code: "not-a-person" | "not-found" | "too-few" | "busy" | "closed" | "stopped" | "not-in-group" | "no-evidence" | "not-opened" | "sample" | "empty"; reason: string };
export type GroupOutcome = { ok: true; group: Group } | GroupRefusal;
const no = (code: GroupRefusal["code"], reason: string): GroupRefusal => ({ ok: false, code, reason });

// ---------- numbers ----------

/** The chance that opening `opened` of `items` at random shows at least one of the `wrong` ones. 0 to 1. */
export function chanceToNotice({ items, wrong, opened }: { items: number; wrong: number; opened: number }): number {
  let miss = 1;
  for (let i = 0; i < Math.min(opened, items); i++) miss *= Math.max(0, items - wrong - i) / (items - i);
  return 1 - miss;
}

/** A whole number from 0 to n - 1, each equally likely. */
function randomBelow(n: number): number {
  const limit = Math.floor(2 ** 32 / n) * n, one = new Uint32Array(1);
  do crypto.getRandomValues(one); while (one[0] >= limit);
  return one[0] % n;
}
function pick(from: string[], n: number): string[] {
  const left = [...from], out: string[] = [];
  while (out.length < n && left.length) out.push(...left.splice(randomBelow(left.length), 1));
  return out;
}

/** "$412.50", or undefined when there's nothing to add up. */
export function totalOf(items: { amount?: GroupItem["amount"] }[]): string | undefined {
  const first = items[0]?.amount;
  if (!first || items.some((i) => i.amount?.currency !== first.currency)) return undefined;
  const f = new Intl.NumberFormat("en-US", { style: "currency", currency: first.currency });
  return f.format(items.reduce((n, i) => n + i.amount!.value, 0) / 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2));
}
export const countOf = (n: number, noun: Group["noun"]) => `${n} ${n === 1 ? noun.one : noun.many}`;

// ---------- making a group ----------

/**
 * Make a group, once, on your server. Call it where requests arrive, not when a page loads.
 * `requests` are the ones meant for this group, such as today's refunds. Don't pass the whole queue.
 * `setApart` is your own rule for the odd ones: return the reason ("3 times the usual amount"), or nothing.
 * `claim` is the one you use for runOnce(): it reserves a key once, for good. If the server stops while this runs, the
 * requests it had claimed are reviewed one by one.
 */
export async function openGroup(stores: Stores, o: { id: string; rule: string; noun?: Group["noun"]; question: string; answers: GroupAnswer[]; open: number; requests: string[]; setApart?: (review: Review) => string | null | undefined; claim: (key: string) => boolean | Promise<boolean>; at: string }): Promise<GroupOutcome> {
  if (!Number.isInteger(o.open) || o.open < 1) throw new Error("open must be a whole number, 1 or more.");
  if (!o.answers.some((a) => a.fits) || !o.answers.some((a) => !a.fits)) throw new Error("answers needs at least one that fits the rule and one that doesn't. A plain “Looks fine” isn't a question.");
  if (new Set([...o.answers.map((a) => a.value), CANT_TELL.value]).size !== o.answers.length + 1) throw new Error("Every answer needs its own value.");
  const there = await stores.groups.load(o.id);
  if (there) return { ok: true, group: there };

  const apart: Group["apart"] = [], fit: GroupItem[] = [], actions: string[] = [];
  for (const id of new Set(o.requests)) {
    const r = await stores.reviews.load(id);
    if (!r) continue;
    const { content, revision, fingerprint } = current(r), s = status(r, o.at);
    const reason = s.state !== "needs-review" || s.signatures.length ? "Somebody already decided on it, or it expired" : aloneBecause(content) ?? (content.check!.rule !== o.rule ? `It passed a different rule: ${content.check!.rule}` : null) ?? o.setApart?.(r);
    const item = { id, title: content.title, ...(content.amount && { amount: content.amount }) };
    if (reason) apart.push({ ...item, reason }); else { fit.push({ ...item, revision, fingerprint }); actions.push(`${content.action.name} ${content.amount?.currency ?? ""}`); }
  }
  // One action and one currency per group: the most common one stays, and the rest are set apart.
  const most = actions.reduce<string | undefined>((a, b) => (a === undefined || actions.filter((x) => x === b).length > actions.filter((x) => x === a).length ? b : a), undefined);
  const same = fit.filter((item, i) => actions[i] === most || (apart.push({ id: item.id, title: item.title, amount: item.amount, reason: "A different action or currency" }), false));
  if (same.length < 2) return no("too-few", "There aren’t two requests that can be reviewed together.");
  if ((await o.claim(`group:${o.id}`)) !== true) { const g = await stores.groups.load(o.id); return g ? { ok: true, group: g } : no("busy", "This group is being made right now. If that never finishes, use a new id."); }
  const items: GroupItem[] = [];
  for (const item of same) {
    if ((await o.claim(`group:${item.fingerprint}`)) === true) items.push(item);
    else apart.push({ id: item.id, title: item.title, amount: item.amount, reason: "It was in a group before" });
  }
  if (items.length < 2) return no("too-few", "These have been in a group before, so they’re reviewed one by one.");
  const group: Group = { id: o.id, rule: o.rule, noun: o.noun ?? { one: "request", many: "requests" }, question: o.question, answers: o.answers.map(({ value, label, fits }) => ({ value, label, fits })), open: o.open, items, apart, events: [{ type: "picked", at: o.at, ids: pick(items.map((i) => i.id), o.open) }] };
  return (await stores.groups.save(group, 0)) === true ? { ok: true, group } : no("busy", "The group couldn’t be saved. Its requests are reviewed one by one.");
}

// ---------- what's true now ----------

type Decision = Extract<GroupEvent, { type: "approved" | "sent-back" | "split" }>;
const decisionOf = (g: Group) => g.events.find((e): e is Decision => e.type === "approved" || e.type === "sent-back" || e.type === "split");
const picksOf = (g: Group) => g.events.flatMap((e) => (e.type === "picked" ? e.ids : []));
/** This person's answers. If they open it again and the evidence is different, the old answer stops counting. */
function answersBy(g: Group, by: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const e of g.events) if (e.type === "answered" && e.by.id === by) out.set(e.id, e.value); else if (e.type === "opened" && e.by.id === by) out.delete(e.id);
  return out;
}
const openedBy = (g: Group, by: string) => new Map(g.events.flatMap((e) => (e.type === "opened" && e.by.id === by ? [[e.id, e.evidence] as const] : [])));
const labelOf = (g: Group, value: string) => (value === CANT_TELL.value ? CANT_TELL.label : g.answers.find((a) => a.value === value)?.label ?? value);
const signatureOf = (g: Group, r: Review | undefined) => r?.events.flatMap((e) => (e.type === "signed" && e.signature.group?.id === g.id ? [e.signature] : []))[0];

/** Why an item isn't in the group any more, or null. Worked out from the request itself. */
function leftBecause(item: GroupItem, r: Review | undefined, now: string): string | null {
  if (!r) return "It no longer exists";
  const no1 = r.events.find((e) => (e.type === "rejected" || e.type === "sent-back") && e.revision === item.revision);
  if (no1?.type === "rejected") return `${no1.by.name} rejected it`;
  if (no1?.type === "sent-back") return `${no1.by.name} sent it back`;
  if (current(r).revision !== item.revision || current(r).fingerprint !== item.fingerprint) return "It changed";
  const s = status(r, now);
  if (s.signatures.length) return `${s.signatures[0].by.name} signed it on its own`;
  return s.state === "expired" ? "It expired" : s.state === "needs-review" ? null : "It was already decided";
}

type Now = { group: Group; reviews: Map<string, Review | undefined>; left: Map<string, string> };
async function look(stores: Stores, group: Group, now: string): Promise<Now> {
  const reviews = new Map(await Promise.all(group.items.map(async (i) => [i.id, await stores.reviews.load(i.id)] as const)));
  return { group, reviews, left: new Map(group.items.flatMap((i) => { const why = signatureOf(group, reviews.get(i.id)) ? null : leftBecause(i, reviews.get(i.id), now); return why ? [[i.id, why] as const] : []; })) };
}

/** Why it can't be approved together any more: an answer that doesn't fit, or a sampled request somebody turned down. */
function stopOf({ group, reviews }: Now): string | null {
  for (const e of group.events) {
    if (e.type !== "answered" || group.answers.some((a) => a.value === e.value && a.fits)) continue;
    const title = group.items.find((i) => i.id === e.id)?.title;
    return e.value === CANT_TELL.value ? `${e.by.name} couldn’t tell for “${title}”.` : `${e.by.name} answered “${labelOf(group, e.value)}” for “${title}”.`;
  }
  for (const id of picksOf(group)) {
    const item = group.items.find((i) => i.id === id)!;
    const e = reviews.get(id)?.events.find((x) => (x.type === "rejected" || x.type === "sent-back") && x.revision === item.revision);
    if (e?.type === "rejected" || e?.type === "sent-back") return `${e.by.name} ${e.type === "rejected" ? "rejected" : "sent back"} “${item.title}”, which was in the sample.`;
  }
  return null;
}

/**
 * What this person has to open and answer. The picks count in the order they were made, so nobody can skip one. One that
 * left the group only counts if this person had already answered it; otherwise its replacement does. Anything else they
 * chose to open needs an answer too.
 */
function sampleFor({ group, left }: Now, by: string): string[] {
  const mine = answersBy(group, by), need: string[] = [];
  for (const id of picksOf(group)) if (need.length < group.open && (!left.has(id) || mine.has(id))) need.push(id);
  return [...new Set([...need, ...[...openedBy(group, by).keys()].filter((id) => !left.has(id) || mine.has(id))])];
}

/** Load the group and its requests. If a sampled request has left, pick its replacement at random and store that. */
async function fresh(stores: Stores, id: string, now: string): Promise<Now | GroupRefusal> {
  for (let i = 0; i < 20; i++) {
    const group = await stores.groups.load(id);
    if (!group) return no("not-found", "There’s no group with this id.");
    const seen = await look(stores, group, now);
    const picks = picksOf(group), rest = group.items.map((x) => x.id).filter((x) => !picks.includes(x) && !seen.left.has(x));
    const missing = Math.min(group.open + picks.filter((x) => seen.left.has(x)).length - picks.length, rest.length);
    if (decisionOf(group) || missing <= 0) return seen;
    const next: Group = { ...group, events: [...group.events, { type: "picked", at: now, ids: pick(rest, missing) }] };
    if ((await stores.groups.save(next, group.events.length)) === true) return { ...seen, group: next };
  }
  return no("busy", "Other people are working on this group right now. Try again.");
}

/** Judge a change against what's stored now, and save it only if nobody else saved first. */
async function change(stores: Stores, id: string, by: Signer, now: string, make: (seen: Now) => GroupEvent | GroupRefusal | null): Promise<GroupOutcome> {
  if (!isHuman(by) || typeof (by as Signer).id !== "string" || !(by as Signer).id) return no("not-a-person", "Only a signed-in person can do this. Agents, checks and systems can’t.");
  for (let i = 0; i < 20; i++) {
    const seen = await fresh(stores, id, now);
    if ("ok" in seen) return seen;
    const e = make(seen);
    if (!e) return { ok: true, group: seen.group };
    if ("ok" in e) return e;
    const next: Group = { ...seen.group, events: [...seen.group.events, e] };
    if ((await stores.groups.save(next, seen.group.events.length)) === true) return { ok: true, group: next };
  }
  return no("busy", "Other people are working on this group right now. Nothing was saved. Try again.");
}
const who = (by: Signer): Signer => ({ kind: "person", name: by.name, id: by.id });
const closed = (g: Group): GroupRefusal | null => {
  const d = decisionOf(g);
  return d ? no("closed", d.type === "approved" ? `${d.by.name} already approved these.` : d.type === "sent-back" ? `${d.by.name} already sent these back.` : `${d.by.name} chose to review these one by one.`) : null;
};

// ---------- what a person can do ----------

/**
 * Open one request and keep what was shown. `evidence` looks it up now, at the source (ask the carrier). Don't pass on
 * what the rule already used: if that was wrong, the person would be shown the same mistake.
 */
export async function openItem(stores: Stores, id: string, a: { by: Signer; item: string; at: string; evidence: (review: Review) => Fact[] | Promise<Fact[]> }): Promise<GroupOutcome> {
  const review = await stores.reviews.load(a.item);
  let evidence: Fact[] = [];
  try { if (review) evidence = (await a.evidence(review)).map((f) => ({ label: String(f.label), value: String(f.value ?? "Not logged") })); } catch { /* refused below */ }
  return change(stores, id, a.by, a.at, ({ group, left }) => {
    const item = group.items.find((i) => i.id === a.item);
    if (!item) return no("not-in-group", "That request isn’t in this group.");
    const gone = closed(group) ?? (left.has(a.item) ? no("not-in-group", `“${item.title}” left the group. ${left.get(a.item)}.`) : null);
    if (gone) return gone;
    if (!evidence.length) return no("no-evidence", "The evidence couldn’t be loaded, so this can’t be answered yet. Try again.");
    return JSON.stringify(openedBy(group, a.by.id).get(a.item)) === JSON.stringify(evidence) ? null : { type: "opened", at: a.at, by: who(a.by), id: a.item, evidence };
  });
}

/** Answer the question about a request this person opened. They can correct an answer until the group is decided or stopped. */
export function answerItem(stores: Stores, id: string, a: { by: Signer; item: string; answer: string; at: string }): Promise<GroupOutcome> {
  return change(stores, id, a.by, a.at, (seen) => {
    const { group, left } = seen, item = group.items.find((i) => i.id === a.item);
    if (!item) return no("not-in-group", "That request isn’t in this group.");
    if (a.answer !== CANT_TELL.value && !group.answers.some((x) => x.value === a.answer)) return no("sample", "That isn’t one of the answers.");
    const gone = closed(group) ?? (left.has(a.item) ? no("not-in-group", `“${item.title}” left the group. ${left.get(a.item)}.`) : null);
    if (gone) return gone;
    if (!openedBy(group, a.by.id).has(a.item)) return no("not-opened", "Open it first.");
    if (answersBy(group, a.by.id).get(a.item) === a.answer) return null;
    const stop = stopOf(seen);
    return stop ? no("stopped", `${stop} These can’t be approved together any more.`) : { type: "answered", at: a.at, by: who(a.by), id: a.item, value: a.answer };
  });
}

/** Sign `items`: the ones still ticked on the person's screen. Anything that left the group meanwhile isn't signed. */
export async function signGroup(stores: Stores, id: string, a: { by: Signer; items: string[]; at: string }): Promise<GroupOutcome> {
  const done = await change(stores, id, a.by, a.at, (seen) => {
    const { group, left, reviews } = seen, d = decisionOf(group);
    if (d?.type === "approved" && d.by.id === a.by.id) return null; // again, after a lost connection: finish it
    const stranger = a.items.find((x) => !group.items.some((i) => i.id === x));
    if (stranger) return no("not-in-group", `“${stranger}” isn’t in this group, so nothing was signed.`);
    const stop = closed(group) ? null : stopOf(seen);
    if (d || stop) return closed(group) ?? no("stopped", `${stop} These can’t be approved together any more.`);
    const mine = answersBy(group, a.by.id), sample = sampleFor(seen, a.by.id), open = sample.filter((x) => !mine.has(x)).length, chose = sample.some((x) => !picksOf(group).includes(x));
    if (open) return no("sample", `Open and answer ${open === sample.length && !chose ? `the ${countOf(open, group.noun)} picked at random` : `${open} more`} first.`);
    const ids = [...new Set(a.items)].filter((x) => !left.has(x) && reviews.get(x)?.requestedBy?.id !== a.by.id);
    if (!ids.length) return no("empty", "There’s nothing left to sign here.");
    return { type: "approved", at: a.at, by: who(a.by), ids, opened: sample };
  });
  return done.ok ? settle(stores, done.group, a.at) : done;
}

/** Send every request in the group back to the agent, with the reason. Works on a stopped group too. */
export async function sendBackGroup(stores: Stores, id: string, a: { by: Signer; reason: string; at: string }): Promise<GroupOutcome> {
  if (!a.reason.trim()) return no("empty", "Write what’s wrong, or what should change.");
  const done = await change(stores, id, a.by, a.at, ({ group }) => { const d = decisionOf(group); return d?.type === "sent-back" && d.by.id === a.by.id ? null : closed(group) ?? { type: "sent-back", at: a.at, by: who(a.by), reason: a.reason.trim() }; });
  return done.ok ? settle(stores, done.group, a.at) : done;
}

/** Give up on the group: every request is reviewed on its own. */
export const splitGroup = (stores: Stores, id: string, a: { by: Signer; at: string }): Promise<GroupOutcome> => change(stores, id, a.by, a.at, ({ group }) => closed(group) ?? { type: "split", at: a.at, by: who(a.by) });

/** After a crash, or when the store failed for some requests: save the decision on the ones that don't have it yet. */
export async function finishGroup(stores: Stores, id: string, now: string): Promise<GroupOutcome> {
  const group = await stores.groups.load(id);
  return group ? settle(stores, group, now) : no("not-found", "There’s no group with this id.");
}

/** Carry out the decision on each request. Safe to repeat. A request that can't be saved now is left for the next call. */
async function settle(stores: Stores, group: Group, now: string): Promise<GroupOutcome> {
  const d = decisionOf(group);
  if (!d || d.type === "split") return { ok: true, group };
  for (const item of group.items) {
    if (d.type === "approved" && !d.ids.includes(item.id)) continue;
    try {
      await update(stores.reviews, item.id, (r) => {
        if (signatureOf(group, r) || leftBecause(item, r, now)) return { ok: true, review: r };
        const act = { by: d.by, at: d.at, revision: item.revision };
        return d.type === "approved" ? sign(r, { ...act, fingerprint: item.fingerprint, group: { id: group.id, opened: d.opened.includes(item.id) } }) : sendBack(r, { ...act, question: d.reason });
      });
    } catch { /* the store failed for this one; groupView() shows it as not saved yet */ }
  }
  return { ok: true, group };
}

/**
 * Run every request this group signed, one at a time, each through runOnce(). Call it again after a crash: what already
 * ran doesn't run twice. `results` has one line per request, so a failure is never lost in a total.
 */
export async function runGroup<R, O>(stores: Stores, id: string, o: { load: (requestId: string) => RequestContent | Promise<RequestContent>; claim: (key: string) => boolean | Promise<boolean>; run: (input: R, ctx: Authorized) => O | Promise<O>; describe?: (output: O) => string; now?: () => string }): Promise<{ ok: true; results: { id: string; ok: boolean; reason?: string }[] } | GroupRefusal> {
  const now = o.now ?? (() => new Date().toISOString());
  const group = await stores.groups.load(id);
  if (!group) return no("not-found", "There’s no group with this id.");
  const d = decisionOf(group);
  if (d?.type !== "approved") return no("sample", "Nobody has approved this group, so nothing ran.");
  await settle(stores, group, now());
  const results: { id: string; ok: boolean; reason?: string }[] = [];
  for (const requestId of d.ids) {
    try {
      if (!signatureOf(group, await stores.reviews.load(requestId))) { results.push({ id: requestId, ok: false, reason: "It wasn’t signed, so it didn’t run." }); continue; }
      const r = await runOnce<R, O>(stores.reviews, requestId, { ...o, now, load: () => o.load(requestId) });
      results.push(r.ok ? { id: requestId, ok: true } : { id: requestId, ok: false, reason: r.reason });
    } catch (e) { results.push({ id: requestId, ok: false, reason: e instanceof Error ? e.message : String(e) }); }
  }
  return { ok: true, results };
}

/** For tests and demos. */
export function memoryGroups(): GroupStore {
  const all = new Map<string, Group>();
  return { load: (id) => all.get(id), save: (g, expected) => ((all.get(g.id)?.events.length ?? 0) === expected ? (all.set(g.id, g), true) : false) };
}

// ---------- what one person may see ----------

export type GroupViewItem = { id: string; title: string; amount?: GroupItem["amount"]; amountText?: string };
export type GroupView = {
  id: string;
  /** open: to review. stopped: an answer didn't fit. saving: decided, but not saved on every request yet. */
  state: "open" | "stopped" | "saving" | "signed" | "sent-back" | "split" | "empty";
  rule: string;
  noun: Group["noun"];
  proposedBy: string;
  question: string;
  answers: { value: string; label: string }[];
  /** What this person opens. Only their own answers: a colleague's aren't in the data until the group is stopped. */
  sample: (GroupViewItem & { evidence?: Fact[]; answer?: string; left?: string; /** Opened by this person, not picked at random. */ chosen?: true })[];
  /** What a signature would cover now, if nothing is unticked. After the decision: what was really signed. */
  items: (GroupViewItem & { state: AnyDecisionState; note?: string })[];
  /** Set apart when the group was made. They're reviewed on their own, so each has its own state. */
  apart: (GroupViewItem & { reason: string; state: AnyDecisionState })[];
  /** Dropped out since the group was made, and why. */
  left: (GroupViewItem & { reason: string })[];
  /** Approved, but the signature isn't saved yet. */
  unsaved: number;
  stopped?: string;
  /** "Sam Reyes signed 11 refunds, $412.50 in total, and opened 3" */
  record?: string;
  decidedBy?: { name: string; me: boolean; at: string };
  reason?: string;
};

/** What to send to one person's browser. Returns a refusal if the group doesn't exist. */
export async function groupView(stores: Stores, id: string, viewer: Signer, now: string): Promise<GroupView | GroupRefusal> {
  const seen = await fresh(stores, id, now);
  if ("ok" in seen) return seen;
  const { group, reviews, left } = seen, d = decisionOf(group), stop = d ? null : stopOf(seen);
  const line = (i: { id: string; title: string; amount?: GroupItem["amount"] }): GroupViewItem => ({ id: i.id, title: i.title, amount: i.amount, amountText: totalOf([i]) });
  const own = (i: GroupItem) => !d && reviews.get(i.id)?.requestedBy?.id === viewer.id;
  const signed = group.items.filter((i) => signatureOf(group, reviews.get(i.id)));
  const waiting = d?.type === "split" ? [] : group.items.filter((i) => !signed.includes(i) && !left.has(i.id) && (d?.type !== "approved" || d.ids.includes(i.id)));
  const shown = d?.type === "approved" ? signed : d ? group.items.filter((i) => !left.has(i.id) || d.type === "sent-back") : group.items.filter((i) => !left.has(i.id) && !own(i));
  const mine = answersBy(group, viewer.id), opened = openedBy(group, viewer.id);
  const total = totalOf(signed);
  const apart = await Promise.all(group.apart.map(async (x) => { const r = await stores.reviews.load(x.id); return { ...line(x), reason: x.reason, state: r ? status(r, now).state : ("unavailable" as const) }; }));
  return {
    id: group.id, rule: group.rule, noun: group.noun, question: group.question,
    proposedBy: [...reviews.values()].find(Boolean)?.proposedBy.name ?? "",
    state: d ? (d.type !== "split" && waiting.length ? "saving" : d.type === "approved" ? "signed" : d.type) : stop ? "stopped" : shown.length ? "open" : "empty",
    answers: [...group.answers.map(({ value, label }) => ({ value, label })), CANT_TELL],
    sample: sampleFor(seen, viewer.id).map((x) => { const i = group.items.find((y) => y.id === x)!, a = mine.get(x); return { ...line(i), evidence: opened.get(x), answer: a && labelOf(group, a), left: left.get(x), ...(!picksOf(group).includes(x) && { chosen: true as const }) }; }),
    items: shown.map((i) => {
      const r = reviews.get(i.id), s = r && status(r, now), end = r?.events.findLast((e) => e.type === "executed" || e.type === "not-executed");
      const voided = d?.type === "approved" && r && !end && !s!.signatures.some((x) => x.group?.id === group.id);
      return { ...line(i), state: s?.state ?? "unavailable", note: voided ? "It changed after it was signed, so it won’t run" : end?.type === "executed" ? end.result : end?.type === "not-executed" ? end.error : undefined };
    }),
    apart,
    left: d?.type === "sent-back" ? [] : group.items.flatMap((i) => {
      const asked = reviews.get(i.id)?.requestedBy?.id;
      const reason = left.get(i.id) ?? (own(i) ? "You asked for it, so someone else has to sign it" : d?.type === "approved" && !d.ids.includes(i.id) ? (asked === d.by.id ? `${d.by.name} asked for it, so someone else has to sign it` : `${d.by.name} took it out`) : null);
      return reason ? [{ ...line(i), reason }] : [];
    }),
    unsaved: d ? waiting.length : 0,
    stopped: stop ?? undefined,
    record: d?.type === "approved" ? `${d.by.name} signed ${countOf(signed.length, group.noun)}${total ? `, ${total} in total,` : ""} and opened ${d.opened.length}` : undefined,
    decidedBy: d && { name: d.by.name, me: d.by.id === viewer.id, at: d.at },
    reason: d?.type === "sent-back" ? d.reason : undefined,
  };
}

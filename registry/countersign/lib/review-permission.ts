import { isHuman } from "@/registry/countersign/lib/decision";
import { aloneBecause, canonical, current, status, update, type Outcome, type PermissionCheck, type PermitRef, type RequestContent, type ReviewEvent, type ReviewStore, type Signer } from "@/registry/countersign/lib/review";

/*
 * Standing permission: one person lets an agent do one kind of action, within limits, until a date, without asking each time.
 *
 * The risk is a rubber stamp signed once. So:
 * - It covers one action that passed one rule, with limits (the largest single amount, the total and the number of uses)
 *   and an end date at most 30 days after it's signed. There's no "always allow".
 * - The owner signs the permission itself, with the normal stroke. The requests it approves get no stroke, and say so:
 *   "Approved by the permission Late refunds under $50, owned by Sam Reyes".
 * - It never covers permanent (high-risk) actions, two-person actions, requests with a key fact to confirm, or requests
 *   whose check failed or is missing. Those go to people, with the reason.
 * - The limits are checked by authorize(), at the moment of running, and a use is taken in the same save. Two requests
 *   at once can't both fit under the last $20. Over a limit, ended, paused or revoked: the request goes to people, saying
 *   why. It never fails quietly and never waits for the permission to come back.
 * - A change is a new version that the owner signs again. The version in force stays in force until then. Each use keeps
 *   the version that approved it, and every use, of every version, counts toward the current limits: signing again
 *   doesn't reset them.
 * - Anyone can pause it, for the next request. Only the owner can resume, change or revoke it. A revoked permission
 *   stays revoked. A request that had already started finishes, and its record says it started before the pause.
 * - A use counts from the moment it starts, even if the action then fails, because the other side may have acted.
 *
 * What it can't do: know that your rule is right. A permission is only as good as the check it relies on. Before
 * signing, previewPermission() replays it on past requests, which is a look at the past, not a promise.
 */

// ---------- types ----------

export type PermissionTerms = {
  /** "Late refunds under $50" */
  title: string;
  /** The action.name it covers: "refunds.issue". One action. */
  action: string;
  /** The check rule a request must have passed: "Parcel not delivered after 10 days". */
  rule: string;
  /**
   * Amounts are in the currency's smallest unit, like RequestContent.amount: 5000 is $50.00. With a currency, a request
   * needs an amount in it, and both perUse and total are required. Without one, only the number of uses limits it.
   */
  limits: { uses: number; currency?: string; perUse?: number; total?: number };
  /** ISO time. At most 30 days after it's signed. */
  endsAt: string;
  owner: Signer;
  /** "refund", "refunds". Default: "request", "requests". */
  noun?: { one: string; many: string };
};

export type PermissionVersion = { version: number; fingerprint: string; terms: PermissionTerms; drafted: { at: string; by: string } };

export type PermissionEvent =
  | { type: "signed"; at: string; by: Signer; version: number; fingerprint: string }
  | { type: "paused"; at: string; by: Signer; reason?: string }
  | { type: "resumed"; at: string; by: Signer }
  | { type: "revoked"; at: string; by: Signer; reason?: string }
  /** Taken by authorize() just before the action runs. One per request, whatever its revision. */
  | { type: "used"; at: string; version: number; request: string; revision: number; fingerprint: string; title: string; amount?: number };

export type Permission = { id: string; versions: PermissionVersion[]; events: PermissionEvent[] };

/** Like ReviewStore: save only if the stored permission still has `expected` events and versions in total (0: new). */
export type PermissionStore = { load: (id: string) => Permission | undefined | Promise<Permission | undefined>; save: (permission: Permission, expected: number) => boolean | Promise<boolean> };

export type PermissionRefusal = { ok: false; code: "not-a-person" | "not-owner" | "old-version" | "changed" | "too-long" | "ended" | "revoked" | "not-paused" | "already-signed" | "busy" | "not-found" | "unchanged"; reason: string };
export type PermissionOutcome = { ok: true; permission: Permission } | PermissionRefusal;
const no = (code: PermissionRefusal["code"], reason: string): PermissionRefusal => ({ ok: false, code, reason });

export const MAX_DAYS = 30;
const DAY = 86_400_000;
const size = (p: Permission) => p.versions.length + p.events.length;

// ---------- words ----------

const nounOf = (t: PermissionTerms) => t.noun ?? { one: "request", many: "requests" };
/** "$50.00", from the smallest unit. */
export function moneyOf(value: number, currency: string): string {
  const f = new Intl.NumberFormat("en-US", { style: "currency", currency });
  return f.format(value / 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2));
}
/** "8 January". Pass your app's time zone; the default is the runtime's. */
export const dayOf = (iso: string, timeZone?: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone }).format(new Date(iso));
const timeOf = (iso: string, timeZone?: string) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }).format(new Date(iso));

// ---------- making and changing ----------

/** Developer mistakes throw when the permission is drafted, not when somebody signs it. */
function checkTerms(t: PermissionTerms) {
  if (!t.title?.trim() || !t.action?.trim() || !t.rule?.trim()) throw new Error("A permission needs a title, one action and the rule a request must have passed.");
  if (Number.isNaN(Date.parse(t.endsAt))) throw new Error(`endsAt isn't a date: ${t.endsAt}`);
  const l = t.limits, whole = (n: unknown) => Number.isSafeInteger(n) && (n as number) > 0;
  if (!whole(l.uses)) throw new Error("limits.uses must be a whole number, 1 or more. There's no unlimited permission.");
  if (l.currency !== undefined) {
    if (!/^[A-Z]{3}$/.test(l.currency)) throw new Error("limits.currency must be a three-letter code such as USD.");
    if (!whole(l.perUse) || !whole(l.total)) throw new Error("With a currency, limits.perUse and limits.total are both required, in the smallest unit (5000 is $50.00).");
    if (l.perUse! > l.total!) throw new Error("limits.perUse can't be more than limits.total.");
  } else if (l.perUse !== undefined || l.total !== undefined) throw new Error("Amount limits need limits.currency.");
  if (!isHuman(t.owner) || !t.owner.id) throw new Error("The owner must be a signed-in person, with an id.");
}

/** SHA-256 of the permission id, version and terms. It detects changes; it doesn't prove who signed. */
export async function permissionFingerprint(id: string, version: number, terms: PermissionTerms): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical({ id, version, terms })));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const own = (t: PermissionTerms): PermissionTerms => ({ ...copy(t), owner: { kind: "person", name: t.owner.name, id: t.owner.id } });
async function versionOf(id: string, version: number, terms: PermissionTerms, by: string, at: string): Promise<PermissionVersion> {
  checkTerms(terms);
  const t = own(terms);
  return { version, terms: t, fingerprint: await permissionFingerprint(id, version, t), drafted: { at, by } };
}

/** A draft. Nothing is covered until the owner signs it. Save it with store.save(permission, 0). */
export async function draftPermission(o: { id: string; terms: PermissionTerms; by: string; at: string }): Promise<Permission> {
  return { id: o.id, versions: [await versionOf(o.id, 1, o.terms, o.by, o.at)], events: [] };
}

/** A change is a new version, which the owner signs again. The version in force stays in force until then. */
export async function changePermission(p: Permission, o: { terms: PermissionTerms; by: string; at: string }): Promise<PermissionOutcome> {
  const s = permissionStatus(p, o.at);
  if (s.state === "revoked") return no("revoked", "It was revoked, so it can't change. Draft a new one.");
  const newest = p.versions[p.versions.length - 1];
  if (s.terms && o.terms.limits.currency !== s.terms.limits.currency) throw new Error("A permission can't change its currency. Draft a new one.");
  const next = await versionOf(p.id, newest.version + 1, o.terms, o.by, o.at);
  if (canonical(next.terms) === canonical(newest.terms)) return no("unchanged", "Nothing changed.");
  return { ok: true, permission: { ...p, versions: [...p.versions, next] } };
}

/** The owner signs the newest version they were shown. Pass back its version and fingerprint. */
export function signPermission(p: Permission, a: { by: Signer; version: number; fingerprint: string; at: string }): PermissionOutcome {
  if (!isHuman(a.by) || typeof a.by.id !== "string" || !a.by.id) return no("not-a-person", "Only a signed-in person can sign. Agents, checks and systems can't.");
  const v = p.versions[p.versions.length - 1];
  if (a.version !== v.version) return no("old-version", `You were looking at version ${a.version}. It's now at version ${v.version}.`);
  if (a.fingerprint !== v.fingerprint) return no("changed", "What was signed isn't what this version says.");
  if (v.terms.owner.id !== a.by.id) return no("not-owner", `${v.terms.owner.name} owns it, so only they can sign it.`);
  if (p.events.some((e) => e.type === "revoked")) return no("revoked", "It was revoked. Draft a new one.");
  if (p.events.some((e) => e.type === "signed" && e.version === v.version)) return no("already-signed", "This version is already signed.");
  const left = Date.parse(v.terms.endsAt) - Date.parse(a.at);
  if (!(left > 0)) return no("ended", "Its end date has passed. Pick a later one.");
  if (left > MAX_DAYS * DAY) return no("too-long", `It can last ${MAX_DAYS} days at most from when it's signed. Pick an earlier end date.`);
  return { ok: true, permission: { ...p, events: [...p.events, { type: "signed", at: a.at, by: { kind: "person", name: a.by.name, id: a.by.id }, version: v.version, fingerprint: v.fingerprint }] } };
}

/** Anyone signed in can pause it. It takes effect for the next request; one that already started finishes. */
export function pausePermission(p: Permission, a: { by: Signer; at: string; reason?: string }): PermissionOutcome {
  if (!isHuman(a.by) || !a.by.id) return no("not-a-person", "Only a signed-in person can pause it.");
  const s = permissionStatus(p, a.at);
  if (s.state === "paused") return { ok: true, permission: p };
  if (s.state === "revoked" || s.state === "ended") return no(s.state, s.reason!);
  return { ok: true, permission: { ...p, events: [...p.events, { type: "paused", at: a.at, by: { kind: "person", name: a.by.name, id: a.by.id }, reason: a.reason?.trim() || undefined }] } };
}

/** Only the owner. The limits and the end date stay as they were. */
export function resumePermission(p: Permission, a: { by: Signer; at: string }): PermissionOutcome {
  const s = permissionStatus(p, a.at);
  if (!isHuman(a.by) || !a.by.id) return no("not-a-person", "Only a signed-in person can resume it.");
  if (s.terms && s.terms.owner.id !== a.by.id) return no("not-owner", `Only ${s.terms.owner.name}, who owns it, can resume it.`);
  if (s.state === "revoked" || s.state === "ended") return no(s.state, s.reason!);
  if (s.state !== "paused") return no("not-paused", "It isn't paused.");
  return { ok: true, permission: { ...p, events: [...p.events, { type: "resumed", at: a.at, by: { kind: "person", name: a.by.name, id: a.by.id } }] } };
}

/** Only the owner. For good: it can't be turned back on. */
export function revokePermission(p: Permission, a: { by: Signer; at: string; reason?: string }): PermissionOutcome {
  const s = permissionStatus(p, a.at), owner = (s.terms ?? p.versions[p.versions.length - 1].terms).owner;
  if (!isHuman(a.by) || !a.by.id) return no("not-a-person", "Only a signed-in person can revoke it.");
  if (owner.id !== a.by.id) return no("not-owner", `Only ${owner.name}, who owns it, can revoke it. Anyone can pause it.`);
  if (s.state === "revoked") return { ok: true, permission: p };
  return { ok: true, permission: { ...p, events: [...p.events, { type: "revoked", at: a.at, by: { kind: "person", name: a.by.name, id: a.by.id }, reason: a.reason?.trim() || undefined }] } };
}

/** Every change goes through here, like update(): saved only if nobody else saved first, otherwise judged again. */
export async function updatePermission(store: PermissionStore, id: string, change: (p: Permission) => PermissionOutcome | Promise<PermissionOutcome>, tries = 20): Promise<PermissionOutcome> {
  for (let i = 0; i < tries; i++) {
    const p = await store.load(id);
    if (!p) return no("not-found", "There's no permission with this id.");
    const next = await change(p);
    if (!next.ok || next.permission === p || (await store.save(next.permission, size(p))) === true) return next;
  }
  return no("busy", "Other people are changing this permission right now. Nothing was saved. Try again.");
}

// ---------- what's true now ----------

export type PermissionState = "draft" | "in-force" | "paused" | "used-up" | "ended" | "revoked";
export type PermissionStatus = {
  state: PermissionState;
  /** The signed version in force (or that was, once it ended). Undefined for a draft. */
  version?: PermissionVersion;
  terms?: PermissionTerms;
  signed?: { by: Signer; at: string };
  used: { count: number; amount: number };
  /** Why it doesn't cover anything right now, in plain words. Undefined while it's in force. */
  reason?: string;
  paused?: { by: Signer; at: string; reason?: string };
  revoked?: { by: Signer; at: string; reason?: string };
  /** A newer version waits for the owner's signature. */
  draft?: PermissionVersion;
};

export function permissionStatus(p: Permission, now: string, timeZone?: string): PermissionStatus {
  const signed = p.events.findLast((e): e is Extract<PermissionEvent, { type: "signed" }> => e.type === "signed");
  const version = signed && p.versions.find((v) => v.version === signed.version && v.fingerprint === signed.fingerprint);
  const uses = p.events.filter((e): e is Extract<PermissionEvent, { type: "used" }> => e.type === "used");
  const used = { count: uses.length, amount: uses.reduce((n, u) => n + (u.amount ?? 0), 0) };
  const newest = p.versions[p.versions.length - 1];
  const draft = !version || newest.version > version.version ? newest : undefined;
  const revoked = p.events.find((e): e is Extract<PermissionEvent, { type: "revoked" }> => e.type === "revoked");
  const pause = p.events.findLast((e): e is Extract<PermissionEvent, { type: "paused" | "resumed" }> => e.type === "paused" || e.type === "resumed");
  const base = { used, ...(draft && { draft }), ...(signed && { signed: { by: signed.by, at: signed.at } }) };
  const r = (by: Signer, at: string, reason?: string) => ({ by, at, ...(reason && { reason }) });
  if (revoked) return { ...base, state: "revoked", version, terms: version?.terms, revoked: r(revoked.by, revoked.at, revoked.reason), reason: `${revoked.by.name} revoked the permission at ${timeOf(revoked.at, timeZone)}, ${dayOf(revoked.at, timeZone)}.` };
  if (!version) return { ...base, state: "draft", reason: "The permission isn't signed yet." };
  const t = version.terms, l = t.limits;
  if (!(Date.parse(now) < Date.parse(t.endsAt))) return { ...base, state: "ended", version, terms: t, reason: `The permission ended on ${dayOf(t.endsAt, timeZone)}.` };
  if (pause?.type === "paused") return { ...base, state: "paused", version, terms: t, paused: r(pause.by, pause.at, pause.reason), reason: `${pause.by.name} paused the permission at ${timeOf(pause.at, timeZone)}.` };
  if (used.count >= l.uses) return { ...base, state: "used-up", version, terms: t, reason: `The permission has been used ${used.count} of ${l.uses} times.` };
  if (l.total !== undefined && used.amount >= l.total) return { ...base, state: "used-up", version, terms: t, reason: `The permission's ${moneyOf(l.total, l.currency!)} is used up.` };
  return { ...base, state: "in-force", version, terms: t };
}

/**
 * Why these terms can't cover this request, or null. Checks what the request is (action, rule, risk, check, amount), not
 * how much is left. The reason is written to stand on its own in a person's queue.
 */
export function outsideBecause(c: RequestContent, t: PermissionTerms): string | null {
  const n = nounOf(t);
  if (c.action.name !== t.action) return `It’s a different action (${c.action.name}), so the permission can’t approve it.`;
  if (c.policy.signatures !== 1) return "It needs two people, so a permission can’t approve it.";
  if (c.policy.risk !== "normal") return "It’s high risk, so a permission can’t approve it.";
  if (c.keyFact) return "It has a key fact to confirm, so a person has to look.";
  if (!c.check) return "It has no check result, so the permission can’t be used.";
  if (c.check.passed !== true) return "It didn’t pass the check, so the permission can’t be used.";
  if (c.check.rule !== t.rule) return `It passed a different rule (${c.check.rule}), so the permission can’t be used.`;
  const alone = aloneBecause(c); // the same limits on amounts as a group
  if (alone) return `${alone}, so the permission can’t be used.`;
  const l = t.limits;
  if (l.currency) {
    if (!c.amount) return "It has no amount, so the permission’s limits can’t be checked.";
    if (c.amount.currency !== l.currency) return `It’s in ${c.amount.currency}, and the permission’s limits are in ${l.currency}.`;
    if (c.amount.value > l.perUse!) return `It’s ${moneyOf(c.amount.value, l.currency)}, over the ${moneyOf(l.perUse!, l.currency)} limit for one ${n.one}.`;
  }
  return null;
}

/** Why the permission can't take one more use for this amount, or null. */
function overBecause(s: PermissionStatus, amount: number | undefined): string | null {
  const l = s.terms!.limits;
  if (s.used.count + 1 > l.uses) return `The permission has been used ${s.used.count} of ${l.uses} times.`;
  if (l.total !== undefined && s.used.amount + (amount ?? 0) > l.total) return `The permission has ${moneyOf(l.total - s.used.amount, l.currency!)} left of ${moneyOf(l.total, l.currency!)}, and this is ${moneyOf(amount ?? 0, l.currency!)}.`;
  return null;
}

/** Everything that stops it covering this request now, or null. */
function refuseBecause(s: PermissionStatus, c: RequestContent): string | null {
  return (s.state === "in-force" || s.state === "used-up" ? null : s.reason!) ?? outsideBecause(c, s.terms!) ?? overBecause(s, c.amount?.value);
}
const later = (reason: string) => `${reason} A person has to review it.`;

const refOf = (p: Permission, v: PermissionVersion): PermitRef => ({ id: p.id, version: v.version, fingerprint: v.fingerprint, title: v.terms.title, owner: { name: v.terms.owner.name, id: v.terms.owner.id } });

// ---------- using it ----------

/**
 * When a request arrives: does the permission cover it? If yes, it's marked approved by the permission (no stroke). If
 * not, it stays with people and the reason is kept. Either way nothing is taken yet: authorize() checks the limits again
 * as it runs, and takes the use then. Safe to call again. Once a version is with people it stays with them, even if the
 * limits are raised later.
 */
export async function applyPermission(stores: { reviews: ReviewStore; permissions: PermissionStore }, requestId: string, permissionId: string, now: string, timeZone?: string): Promise<Outcome & { permitted?: boolean; reason?: string }> {
  const p = await stores.permissions.load(permissionId);
  if (!p) return { ok: false, code: "not-found", reason: "There's no permission with this id." };
  let said: { permitted: boolean; reason?: string } = { permitted: false };
  const done = await update(stores.reviews, requestId, (r) => {
    const s = status(r, now), v = current(r), ps = permissionStatus(p, now, timeZone);
    if (s.closed || s.permit) { said = { permitted: !!s.permit }; return { ok: true, review: r }; }
    if (s.state !== "needs-review" || s.signatures.length) { said = { permitted: false, reason: "People are already reviewing it." }; return { ok: true, review: r }; }
    // Once it's with people, it stays with them for this version: a raised limit mustn't approve it from under someone reading it.
    if (s.notPermitted) { said = { permitted: false, reason: s.notPermitted.reason }; return { ok: true, review: r }; }
    const why = ps.version ? refuseBecause(ps, v.content) : ps.reason!;
    const permission = ps.version ? refOf(p, ps.version) : { id: p.id, version: 0, fingerprint: "", title: p.versions[0].terms.title, owner: { name: p.versions[0].terms.owner.name, id: p.versions[0].terms.owner.id } };
    if (why) {
      said = { permitted: false, reason: later(why) };
      const e: ReviewEvent = { type: "not-permitted", at: now, revision: v.revision, permission: { id: permission.id, version: permission.version, title: permission.title }, reason: later(why) };
      return { ok: true, review: { ...r, events: [...r.events, e] } };
    }
    said = { permitted: true };
    return { ok: true, review: { ...r, events: [...r.events, { type: "permitted", at: now, revision: v.revision, fingerprint: v.fingerprint, permission }] } };
  });
  return done.ok ? { ...done, ...said } : done;
}

/** What onUse is told, after a use is taken and saved. */
export type PermissionUse = { permission: { id: string; title: string; version: number; owner: { name: string; id: string } }; request: string; title: string; amount?: number; at: string; used: { count: number; amount: number }; limits: PermissionTerms["limits"] };

/**
 * The check authorize() calls at the moment of running: pass `permissions: permissionsIn(store)` to runOnce(). It
 * takes one use in the same save as the check, so two requests can't both fit under what's left.
 *
 * Asked again for a request that already has a use (the server stopped after taking it, and runOnce() is retried), the
 * use isn't counted twice, but everything else is checked again: paused, revoked, ended, a newly signed version, and
 * that it's the same revision and content the use was taken for. A use for an older revision doesn't cover a newer one.
 *
 * `onUse` (optional) is called after each new use is saved: tell the owner, or collect them for a daily summary.
 * Countersign sends nothing itself. An error in it is caught and doesn't stop the request.
 */
export function permissionsIn(store: PermissionStore, options?: string | { timeZone?: string; onUse?: (use: PermissionUse) => void | Promise<void> }): PermissionCheck {
  const o = typeof options === "string" ? { timeZone: options } : options ?? {}, timeZone = o.timeZone;
  return async ({ permission: ref, requestId, revision, fingerprint, content, now }) => {
    for (let i = 0; i < 50; i++) {
      const p = await store.load(ref.id);
      if (!p) return { ok: false, reason: later("The permission no longer exists.") };
      const taken = p.events.find((e): e is Extract<PermissionEvent, { type: "used" }> => e.type === "used" && e.request === requestId);
      const s = permissionStatus(p, now, timeZone);
      if (s.version && (s.version.version !== ref.version || s.version.fingerprint !== ref.fingerprint) && s.state !== "revoked") return { ok: false, reason: later(`The permission changed to version ${s.version.version} after it approved this.`) };
      // An earlier use only means it isn't counted again. Paused, revoked, ended and what the request is are always checked.
      const why = !s.version ? s.reason! : (s.state === "in-force" || s.state === "used-up" ? null : s.reason!) ?? outsideBecause(content, s.terms!) ?? (taken ? null : overBecause(s, content.amount?.value));
      if (why) return { ok: false, reason: later(why) };
      if (taken) return taken.revision === revision && taken.fingerprint === fingerprint ? { ok: true } : { ok: false, reason: later(`It changed after the permission took a use for version ${taken.revision}, and one use covers one version.`) };
      const use: PermissionEvent = { type: "used", at: now, version: s.version!.version, request: requestId, revision, fingerprint, title: content.title, ...(content.amount && { amount: content.amount.value }) };
      if ((await store.save({ ...p, events: [...p.events, use] }, size(p))) === true) {
        if (o.onUse) {
          const t = s.terms!;
          try { await o.onUse({ permission: { id: p.id, title: t.title, version: s.version!.version, owner: { name: t.owner.name, id: t.owner.id } }, request: requestId, title: content.title, ...(content.amount && { amount: content.amount.value }), at: now, used: { count: s.used.count + 1, amount: s.used.amount + (content.amount?.value ?? 0) }, limits: t.limits }); } catch { /* the request isn't stopped by a failed message */ }
        }
        return { ok: true };
      }
    }
    return { ok: false, reason: later("The permission is too busy to check right now.") };
  };
}

/** For tests and demos: saves like a database would, in one step. */
export function memoryPermissions(...all: Permission[]): PermissionStore {
  const m = new Map(all.map((p) => [p.id, p]));
  return { load: (id) => m.get(id), save: (p, expected) => { const now = m.get(p.id); if ((now ? size(now) : 0) !== expected) return false; m.set(p.id, p); return true; } };
}

// ---------- before signing: what it would have done ----------

/** A past request, from your own records. `laterSentBack`: it was approved, and later found wrong. Say why. */
export type PastRequest = { id: string; at: string; content: RequestContent; laterSentBack?: string };
export type Preview = {
  /** What it would have approved, the ones later sent back first, then in time order. */
  covered: (PastRequest & { amountText?: string })[];
  count: number;
  total?: string;
  laterSentBack: number;
  /** What it wouldn't have covered, by reason. */
  outside: { reason: string; count: number }[];
  from: string;
  to: string;
  /** "Last 30 days, this would have approved 23 refunds, $611.00. 5 of them were later sent back." */
  summary: string;
  /** Always shown with it. */
  caveat: string;
};

/**
 * Replay a draft on past requests the app passes in, in time order, with its limits: once the total or the uses run out,
 * the rest aren't covered. It says what would have happened, not what will.
 */
export function previewPermission(terms: PermissionTerms, past: PastRequest[], o: { now: string; days?: number }): Preview {
  checkTerms(terms);
  const days = o.days ?? MAX_DAYS, from = new Date(Date.parse(o.now) - days * DAY).toISOString();
  const n = nounOf(terms), l = terms.limits;
  const inWindow = past.filter((x) => x.at >= from && x.at <= o.now).sort((a, b) => a.at.localeCompare(b.at));
  const covered: Preview["covered"] = [], outside = new Map<string, number>();
  let count = 0, amount = 0;
  for (const x of inWindow) {
    const why = outsideBecause(x.content, terms) ?? (count + 1 > l.uses ? "The uses would have run out." : l.total !== undefined && amount + (x.content.amount?.value ?? 0) > l.total ? "The total would have run out." : null);
    if (why) { const key = why.replace(/^It’s [^,]+, over/, "Over"); outside.set(key, (outside.get(key) ?? 0) + 1); continue; }
    count += 1; amount += x.content.amount?.value ?? 0;
    covered.push({ ...x, ...(x.content.amount && { amountText: moneyOf(x.content.amount.value, x.content.amount.currency) }) });
  }
  covered.sort((a, b) => Number(!!b.laterSentBack) - Number(!!a.laterSentBack));
  const bad = covered.filter((x) => x.laterSentBack).length, total = l.currency ? moneyOf(amount, l.currency) : undefined;
  const words = (k: number) => `${k} ${k === 1 ? n.one : n.many}`;
  return {
    covered, count, total, laterSentBack: bad, from, to: o.now,
    outside: [...outside].map(([reason, c]) => ({ reason, count: c })).sort((a, b) => b.count - a.count),
    summary: `Last ${days} days, this would have approved ${words(count)}${total ? `, ${total}` : ""}.${bad ? ` ${bad === count ? (bad === 1 ? "It was" : "All of them were") : `${bad} of them ${bad === 1 ? "was" : "were"}`} later sent back.` : ""}`,
    caveat: "This replays the limits on past requests. It’s a look at the past, not a promise: new requests may not look like these.",
  };
}

// ---------- what one person may see ----------

export type PermissionView = {
  id: string;
  state: PermissionState;
  title: string;
  /** "Used 12 of 50 · $380.00 of $500.00 · ends 8 January" */
  usage: string;
  /** 0 to 1: the limit that's closest to running out. */
  fullest: number;
  /** "$20.00 and 3 uses left", when a limit is close. */
  near?: string;
  covers: string;
  each?: string;
  owner: string;
  version?: number;
  signed?: { name: string; at: string; version: number };
  /** Why it isn't covering anything now. */
  reason?: string;
  paused?: { name: string; at: string; reason?: string };
  revoked?: { name: string; at: string; reason?: string };
  /** A changed version waiting for the owner's signature. */
  draft?: { version: number; fingerprint: string; terms: PermissionTerms };
  /** What this person may do. */
  can: { sign: boolean; pause: boolean; resume: boolean; revoke: boolean; change: boolean };
  uses: { request: string; title: string; at: string; version: number; amountText?: string; /** "Started before it was paused, finished after" */ note?: string }[];
};

/**
 * What one person may see and do. `finishedAt` tells it when each request finished (from your review store), so a request
 * that started before a pause or a revoke and finished after it says so.
 */
export function permissionView(p: Permission, viewer: Signer, now: string, timeZone?: string, o: { finishedAt?: (requestId: string) => string | undefined } = {}): PermissionView {
  const s = permissionStatus(p, now, timeZone), t = s.terms ?? p.versions[p.versions.length - 1].terms, l = t.limits;
  const owner = viewer.id === t.owner.id;
  const money = (v: number) => moneyOf(v, l.currency!);
  const ends = s.state === "ended" ? `ended ${dayOf(t.endsAt, timeZone)}` : `ends ${dayOf(t.endsAt, timeZone)}`;
  const usage = [`Used ${s.used.count} of ${l.uses}`, ...(l.total !== undefined ? [`${money(s.used.amount)} of ${money(l.total)}`] : []), ...(s.state === "revoked" ? [] : [ends])].join(" · ");
  const fullest = Math.min(1, Math.max(s.used.count / l.uses, l.total ? s.used.amount / l.total : 0));
  const leftUses = l.uses - s.used.count, leftMoney = l.total !== undefined ? l.total - s.used.amount : undefined;
  const near = s.state === "in-force" && (leftUses <= Math.max(1, Math.ceil(l.uses * 0.1)) || (leftMoney !== undefined && leftMoney <= Math.max(l.perUse!, l.total! * 0.1)))
    ? [leftMoney !== undefined ? `${money(leftMoney)}` : null, `${leftUses} ${leftUses === 1 ? "use" : "uses"} left`].filter(Boolean).join(" and ") : undefined;
  const stops = p.events.filter((e): e is Extract<PermissionEvent, { type: "paused" | "revoked" }> => e.type === "paused" || e.type === "revoked");
  const r = (x?: { by: Signer; at: string; reason?: string }) => x && { name: x.by.name, at: x.at, ...(x.reason && { reason: x.reason }) };
  const live = s.state === "in-force" || s.state === "used-up" || s.state === "paused";
  return {
    id: p.id, state: s.state, title: t.title, usage, fullest, ...(near && { near }),
    covers: `${t.action} that passed “${t.rule}”`, ...(l.perUse !== undefined && { each: `Up to ${money(l.perUse)}` }), owner: t.owner.name,
    ...(s.version && { version: s.version.version }),
    ...(s.signed && s.version && { signed: { name: s.signed.by.name, at: s.signed.at, version: s.version.version } }),
    ...(s.reason && { reason: s.reason }), ...(s.paused && { paused: r(s.paused) }), ...(s.revoked && { revoked: r(s.revoked) }),
    ...(s.draft && { draft: { version: s.draft.version, fingerprint: s.draft.fingerprint, terms: s.draft.terms } }),
    can: { sign: owner && !!s.draft && s.state !== "revoked", pause: live && s.state !== "paused", resume: owner && s.state === "paused", revoke: owner && s.state !== "revoked", change: owner && s.state !== "revoked" },
    uses: p.events.flatMap((e) => {
      if (e.type !== "used") return [];
      const end = o.finishedAt?.(e.request), stop = end && stops.find((x) => x.at > e.at && x.at < end);
      return [{ request: e.request, title: e.title, at: e.at, version: e.version, ...(e.amount !== undefined && l.currency && { amountText: money(e.amount) }), ...(stop && { note: `Started before it was ${stop.type === "paused" ? "paused" : "revoked"} at ${timeOf(stop.at, timeZone)}, and finished after` }) }];
    }).reverse(),
  };
}

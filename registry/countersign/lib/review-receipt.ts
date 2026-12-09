import type { AnyDecisionState } from "@/registry/countersign/lib/decision";
import { canonical, fingerprint, status, viewFor, type RequestContent, type Review, type ReviewEvent, type Signer } from "@/registry/countersign/lib/review";
import { permissionFingerprint, type Permission, type PermissionTerms } from "@/registry/countersign/lib/review-permission";

/*
 * Receipt: a record of one request, to print or export as JSON. It's a record, not legal proof.
 *
 * It says who signed and when, what they were shown (the facts and checks of that exact version), what the signature
 * covers, the key fact they picked, and the whole timeline, with withdrawn signatures and signatures that no longer count.
 * For a request a permission approved, it names the permission, its terms at that moment, and who signed the permission.
 *
 * verifyReceipt() works the fingerprints out again from the JSON. It detects changes, not who signed. The fingerprints
 * cover what was shown and what each signature covers; names, times and the timeline aren't in them, and anyone who
 * edits the content and the fingerprint together gets a receipt that matches itself. Pass your store's copy of the
 * request (`review`) to compare everything, or at least its fingerprint. Your sign-in decides what a name is worth.
 *
 * Format: `format: "countersign-receipt"`, `version: 1`. New fields may be added; existing ones won't change meaning.
 */

export const RECEIPT_NOTE = "This is a record, not legal proof. The fingerprint detects changes; it doesn’t prove who signed.";

export type ReceiptSignature = {
  name: string; id: string; at: string; revision: number; fingerprint: string;
  /** counts: part of the decision. withdrawn: taken back. older version: the request changed after it. */
  status: "counts" | "withdrawn" | "older version";
  /** The key fact they were asked, and what they answered. */
  keyFact?: { question: string; picked?: string; confirmation?: string };
  group?: { id: string; opened: boolean };
};

export type Receipt = {
  format: "countersign-receipt";
  version: 1;
  note: string;
  exportedAt: string;
  request: { id: string; proposedBy: string; requestedBy?: string; expiresAt?: string };
  /** Every version, with exactly what was shown. */
  versions: { revision: number; fingerprint: string; content: RequestContent }[];
  /** The version that was decided: the one that ran, or the newest. */
  decision: { state: AnyDecisionState; revision: number; fingerprint: string };
  signatures: ReceiptSignature[];
  /** The permission that approved it, as it was. No person signed the request itself. */
  permission?: { id: string; version: number; fingerprint: string; title: string; owner: { name: string; id: string }; terms?: PermissionTerms; signed?: { name: string; id: string; at: string }; use?: number; /** It started before the permission was paused or revoked, and finished after. */ note?: string };
  outcome?: { state: "executed" | "not-executed"; at: string; revision: number; text: string };
  undo?: { state: "done" | "failed"; at: string; by: string; id: string; error?: string };
  timeline: { at: string; text: string; meta: string; state?: AnyDecisionState }[];
};

/** Make the receipt. Pass the permission from your store when one approved it, so its terms are included. */
export function receiptOf(review: Review, o: { now: string; permission?: Permission }): Receipt {
  const s = status(review, o.now);
  const run = review.events.find((e): e is Extract<ReviewEvent, { type: "executed" | "not-executed" }> => e.type === "executed" || e.type === "not-executed");
  const decided = (run && review.versions.find((v) => v.revision === run.revision)) ?? review.versions[review.versions.length - 1];
  const counted = new Set(s.signatures);
  const signatures: ReceiptSignature[] = review.events.flatMap((e) => {
    if (e.type !== "signed") return [];
    const sig = e.signature, v = review.versions.find((x) => x.revision === sig.covers.revision), k = v?.content.keyFact;
    const picked = k && sig.answer?.picked !== undefined ? (k.choices.find((c) => c.value === sig.answer!.picked)?.label ?? (sig.answer.picked === "not-sure" ? "Not sure, looked at the facts first" : sig.answer.picked)) : undefined;
    const confirmation = k?.changed?.confirmations.find((c) => c.value === sig.answer?.confirmation)?.label;
    return [{
      name: sig.by.name, id: sig.by.id, at: sig.at, revision: sig.covers.revision, fingerprint: sig.covers.fingerprint,
      status: counted.has(sig) ? "counts" : sig.covers.revision === decided.revision ? "withdrawn" : "older version",
      ...(k && { keyFact: { question: k.changed ? k.changed.question : k.question, ...(picked && { picked }), ...(confirmation && { confirmation }) } }),
      ...(sig.group && { group: sig.group }),
    }];
  });
  const witness: Signer = s.signatures[0]?.by ?? { kind: "person", name: "", id: "\u0000receipt" };
  const history = viewFor(review, witness, o.now).history.slice().reverse().map(({ at, text, meta, state }) => ({ at, text, meta, ...(state && { state }) }));
  const permitEvent = review.events.findLast((e): e is Extract<ReviewEvent, { type: "permitted" }> => e.type === "permitted" && e.revision === decided.revision);
  const ref = s.permit ?? permitEvent?.permission;
  let permission: Receipt["permission"];
  if (ref && !s.signatures.length) {
    const p = o.permission && o.permission.id === ref.id ? o.permission : undefined;
    const v = p?.versions.find((x) => x.version === ref.version && x.fingerprint === ref.fingerprint);
    const signedBy = p?.events.find((e): e is Extract<Permission["events"][number], { type: "signed" }> => e.type === "signed" && e.version === ref.version);
    const uses = p?.events.filter((e) => e.type === "used") ?? [];
    const use = uses.findIndex((e) => e.type === "used" && e.request === review.id);
    const started = use > -1 ? uses[use].at : undefined;
    const stop = started && run && p?.events.find((e): e is Extract<Permission["events"][number], { type: "paused" | "revoked" }> => (e.type === "paused" || e.type === "revoked") && e.at > started && e.at < run.at);
    permission = { id: ref.id, version: ref.version, fingerprint: ref.fingerprint, title: ref.title, owner: ref.owner, ...(v && { terms: v.terms }), ...(signedBy && { signed: { name: signedBy.by.name, id: signedBy.by.id, at: signedBy.at } }), ...(use > -1 && { use: use + 1 }), ...(stop && { note: `It started before ${stop.by.name} ${stop.type === "paused" ? "paused" : "revoked"} the permission, and finished after.` }) };
  }
  const done = review.events.find((e): e is Extract<ReviewEvent, { type: "undone" }> => e.type === "undone");
  const failed = review.events.findLast((e): e is Extract<ReviewEvent, { type: "undo-failed" }> => e.type === "undo-failed");
  return {
    format: "countersign-receipt", version: 1, note: RECEIPT_NOTE, exportedAt: o.now,
    request: { id: review.id, proposedBy: review.proposedBy.name, ...(review.requestedBy && { requestedBy: review.requestedBy.name }), ...(review.expiresAt && { expiresAt: review.expiresAt }) },
    versions: review.versions.map((v) => ({ revision: v.revision, fingerprint: v.fingerprint, content: JSON.parse(JSON.stringify(v.content)) as RequestContent })),
    decision: { state: s.state, revision: decided.revision, fingerprint: decided.fingerprint },
    signatures,
    ...(permission && { permission }),
    ...(run && { outcome: { state: run.type, at: run.at, revision: run.revision, text: run.type === "executed" ? run.result : run.error } }),
    ...(done ? { undo: { state: "done" as const, at: done.at, by: done.by.name, id: done.undo } } : failed ? { undo: { state: "failed" as const, at: failed.at, by: failed.by.name, id: failed.undo, error: failed.error } } : {}),
    timeline: history,
  };
}

/** Said whenever a receipt was only checked against itself. */
export const SELF_ONLY = "Anyone who edits the file can work its fingerprints out again, so this only shows the file agrees with itself.";

export type ReceiptCheck = {
  ok: boolean;
  /** "store": compared with your own record (its copy, or its fingerprint). "self": only the file against itself. */
  against: "store" | "self";
  /**
   * Against your store: "Matches the version that was signed" (or "Matches your records, but nothing was signed").
   * Only the file: "Consistent with itself. Not checked against your records." Either way, "Doesn’t match" with problems.
   */
  text: string;
  /** Why a self-check proves so little, when that's all it was. */
  why?: string;
  /** What doesn't match, in plain words. */
  problems: string[];
  note: string;
};

/**
 * Work the fingerprints out again from the receipt's own content. On its own that only shows the file agrees with itself:
 * whoever edits it can recompute the fingerprints. Pass your store's copy (`review`), or at least the decided version's
 * `fingerprint`, to check it against your records; only then does it say "Matches the version that was signed".
 */
export async function verifyReceipt(input: unknown, o: { fingerprint?: string; review?: Review; permission?: Permission } = {}): Promise<ReceiptCheck> {
  const problems: string[] = [];
  const against = o.review || o.fingerprint !== undefined ? "store" : "self";
  const fail = (p: string): ReceiptCheck => ({ ok: false, against, text: "Doesn’t match", problems: [p], note: RECEIPT_NOTE });
  let r: Receipt;
  try { r = (typeof input === "string" ? JSON.parse(input) : input) as Receipt; } catch { return fail("It isn’t valid JSON."); }
  if (!r || r.format !== "countersign-receipt" || r.version !== 1 || !Array.isArray(r.versions) || !r.decision || !r.request?.id) return fail("It isn’t a Countersign receipt, format 1.");
  for (const v of r.versions) {
    let fp = "";
    try { fp = await fingerprint(r.request.id, v.content); } catch { /* not plain JSON */ }
    if (fp !== v.fingerprint) problems.push(`Version ${v.revision} was changed after its fingerprint was made.`);
  }
  const decided = r.versions.find((v) => v.revision === r.decision.revision);
  if (!decided) problems.push(`There’s no version ${r.decision.revision} in it.`);
  else if (decided.fingerprint !== r.decision.fingerprint) problems.push("The decided version’s fingerprint isn’t the one recorded for it.");
  for (const s of r.signatures ?? []) if (s.status === "counts" && (s.revision !== r.decision.revision || s.fingerprint !== r.decision.fingerprint)) problems.push(`${s.name}’s signature covers something else than the decided version.`);
  if (r.permission?.terms) {
    let fp = "";
    try { fp = await permissionFingerprint(r.permission.id, r.permission.version, r.permission.terms); } catch { /* not plain JSON */ }
    if (fp !== r.permission.fingerprint) problems.push("The permission’s terms were changed after it was signed.");
  }
  if (o.fingerprint !== undefined && o.fingerprint !== r.decision.fingerprint) problems.push("Its fingerprint isn’t the one in your store.");
  if (o.review) { // everything, names and times included, against your own record as it was when the receipt was made
    const fresh = receiptOf(o.review, { now: r.exportedAt, permission: o.permission }) as Record<string, unknown>, got = r as unknown as Record<string, unknown>;
    const words: Record<string, string> = { request: "who asked", versions: "what was shown", decision: "the decision", signatures: "the signatures", permission: "the permission", outcome: "what ran", undo: "the undo", timeline: "the timeline" };
    for (const k of Object.keys(words)) { let same = false; try { same = canonical(fresh[k] ?? null) === canonical(got[k] ?? null); } catch { /* not plain JSON */ } if (!same) problems.push(`Different from your store: ${words[k]}.`); }
  }
  const signed = (r.signatures ?? []).some((s) => s.status === "counts") || !!r.permission;
  if (problems.length) return { ok: false, against, text: "Doesn’t match", problems, note: RECEIPT_NOTE };
  if (against === "self") return { ok: true, against, text: "Consistent with itself. Not checked against your records.", why: SELF_ONLY, problems, note: RECEIPT_NOTE };
  return { ok: true, against, text: signed ? "Matches the version that was signed" : "Matches your records, but nothing was signed", problems, note: RECEIPT_NOTE };
}

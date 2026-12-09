import { agent } from "@/registry/countersign/lib/decision";
import { current, fingerprint, memoryClaims, memoryStore, openReview, revise, runOnce, sign, update, withdraw, type Outcome, type Review, type Signer } from "@/registry/countersign/lib/review";
import { applyPermission, draftPermission, memoryPermissions, permissionsIn, signPermission } from "@/registry/countersign/lib/review-permission";
import { RECEIPT_NOTE, receiptOf, verifyReceipt, type Receipt } from "@/registry/countersign/lib/review-receipt";
import { undo } from "@/registry/countersign/lib/review-undo";
import { DANA, SAM, at, newPayment, paymentContent } from "@/docs/demos/payment-data";

const must = (o: Outcome): Review => { if (!o.ok) throw new Error(o.reason); return o.review; };
const LEE: Signer = { kind: "person", name: "Lee Park", id: "u-lee" };

/** The payment story: Lee signs then withdraws, Sam signs version 1, the account changes, Sam and Dana sign version 2, it's paid. */
async function payment(): Promise<Review> {
  let r = await newPayment();
  const signAs = (by: Signer, n: number, answer: { picked?: string; confirmation?: string }) => { r = must(sign(r, { by, at: at(n), revision: current(r).revision, fingerprint: current(r).fingerprint, answer })); };
  signAs(LEE, 1, { picked: "4410" });
  r = must(withdraw(r, { by: LEE, at: at(2), revision: 1 }));
  signAs(SAM, 3, { picked: "4410" });
  r = must(await revise(r, { content: paymentContent("7731"), by: "Supplier record", what: "Bank account changed", at: at(4) }));
  signAs(SAM, 5, { confirmation: "phone" });
  signAs(DANA, 6, { confirmation: "portal" });
  const store = memoryStore(r);
  await runOnce(store, r.id, { load: () => paymentContent("7731"), claim: memoryClaims(), run: () => "ok", describe: () => "Paid to the account ending 7731", now: () => at(7) });
  return (await store.load(r.id))!;
}

describe("what's in a receipt", () => {
  it("who signed, what they were shown, what it covers, the key fact, and the whole timeline", async () => {
    const r = receiptOf(await payment(), { now: at(8) });
    expect(r).toMatchObject({ format: "countersign-receipt", version: 1, note: RECEIPT_NOTE, request: { id: "pay-INV-2207", proposedBy: "Payables agent", requestedBy: "Priya Nair" }, decision: { state: "executed", revision: 2 }, outcome: { state: "executed", text: "Paid to the account ending 7731" } });
    expect(r.versions.map((v) => v.revision)).toEqual([1, 2]);
    expect(r.versions[1].content.facts).toContainEqual({ label: "Account", value: "Ending 7731", key: true });
    expect(r.signatures.map((s) => [s.name, s.revision, s.status])).toEqual([["Lee Park", 1, "older version"], ["Sam Reyes", 1, "older version"], ["Sam Reyes", 2, "counts"], ["Dana Okafor", 2, "counts"]]);
    expect(r.signatures[2].keyFact).toEqual({ question: "This account is new. How was it confirmed?", confirmation: "Called the number on file" });
    expect(r.signatures[1].keyFact).toEqual({ question: "Which account should this pay?", picked: "Ending 4410" });
    expect(r.timeline.map((t) => t.text)).toEqual(["Proposed by Payables agent", "Lee Park signed version 1", "Lee Park withdrew the signature", "Sam Reyes signed version 1", "Bank account changed", "Sam Reyes signed", "Dana Okafor signed", "Executed"]);
    expect(JSON.parse(JSON.stringify(r))).toEqual(r); // plain JSON
  });

  it("a withdrawn signature on the decided version is marked withdrawn", async () => {
    let r = await newPayment();
    r = must(sign(r, { by: SAM, at: at(1), revision: 1, fingerprint: current(r).fingerprint, answer: { picked: "4410" } }));
    r = must(withdraw(r, { by: SAM, at: at(2), revision: 1 }));
    expect(receiptOf(r, { now: at(3) }).signatures[0].status).toBe("withdrawn");
  });

  it("for a request a permission approved: the permission, its terms then, who signed it, which use, and the undo", async () => {
    const SIGNED = "2026-12-09T09:12:00.000Z";
    let p = await draftPermission({ id: "late", terms: { title: "Late refunds under $50", action: "refunds.issue", rule: "Parcel not delivered after 10 days", limits: { uses: 50, currency: "USD", perUse: 5000, total: 50000 }, endsAt: "2027-01-08T09:12:00.000Z", owner: SAM }, by: "Sam Reyes", at: SIGNED });
    p = (signPermission(p, { by: SAM, version: 1, fingerprint: p.versions[0].fingerprint, at: SIGNED }) as { permission: typeof p }).permission;
    const content = { title: "Refund order 7712", action: { name: "refunds.issue", input: { order: 7712 } }, facts: [{ label: "Order", value: "7712" }], policy: { name: "Refunds", signatures: 1 as const, risk: "normal" as const, undo: { minutes: 1440 } }, check: { rule: "Parcel not delivered after 10 days", passed: true }, amount: { value: 3850, currency: "USD" } };
    const stores = { reviews: memoryStore(await openReview({ id: "refund-7712", proposedBy: agent("Refund agent"), content, at: "2026-12-09T15:30:12.000Z" })), permissions: memoryPermissions(p) }, claim = memoryClaims();
    await applyPermission(stores, "refund-7712", "late", "2026-12-09T15:30:12.000Z");
    await runOnce(stores.reviews, "refund-7712", { load: () => content, claim, run: () => "ok", describe: () => "Refunded $38.50 to the card ending 0417", now: () => "2026-12-09T15:31:04.000Z", permissions: permissionsIn(stores.permissions) });
    await undo(stores.reviews, "refund-7712", { by: SAM, claim, content: () => ({ action: { name: "refunds.reverse", input: { order: 7712 } } }), run: () => "ok", now: () => "2026-12-09T15:40:22.000Z" });
    const r = receiptOf((await stores.reviews.load("refund-7712"))!, { now: "2026-12-09T15:42:00.000Z", permission: (await stores.permissions.load("late"))! });
    expect(r.signatures).toEqual([]);
    expect(r.permission).toMatchObject({ title: "Late refunds under $50", version: 1, owner: { name: "Sam Reyes" }, signed: { name: "Sam Reyes", at: SIGNED }, use: 1, terms: { limits: { perUse: 5000 } } });
    expect(r.undo).toMatchObject({ state: "done", by: "Sam Reyes", id: "undo:refund-7712:1" });
    expect(r.timeline.map((t) => t.text)).toEqual(["Proposed by Refund agent", "Approved by the permission Late refunds under $50, owned by Sam Reyes", "Executed", "Undone by Sam Reyes"]);
    expect(await verifyReceipt(r)).toMatchObject({ ok: true, against: "self", text: "Consistent with itself. Not checked against your records." });
    expect(await verifyReceipt(r, { review: (await stores.reviews.load("refund-7712"))!, permission: (await stores.permissions.load("late"))! })).toMatchObject({ ok: true, against: "store", text: "Matches the version that was signed" });
    const edited: Receipt = JSON.parse(JSON.stringify(r)); edited.permission!.terms!.limits.perUse = 500000;
    expect(await verifyReceipt(edited)).toMatchObject({ ok: false, problems: ["The permission’s terms were changed after it was signed."] });
  });
});

describe("checking a receipt, and editing one by hand", () => {
  it("on its own, an untouched receipt is only consistent with itself, and says why; against your store it matches", async () => {
    const stored = await payment(), r = receiptOf(stored, { now: at(8) });
    const self = await verifyReceipt(JSON.stringify(r));
    expect(self).toMatchObject({ ok: true, against: "self", text: "Consistent with itself. Not checked against your records.", problems: [] });
    expect(self.why).toBe("Anyone who edits the file can work its fingerprints out again, so this only shows the file agrees with itself.");
    expect(self.note).toContain("doesn’t prove who signed");
    expect(await verifyReceipt(r, { review: stored })).toMatchObject({ ok: true, against: "store", text: "Matches the version that was signed" });
    expect(await verifyReceipt(r, { fingerprint: r.decision.fingerprint })).toMatchObject({ ok: true, against: "store", text: "Matches the version that was signed" });
  });

  it("changing what was shown doesn't match", async () => {
    const r: Receipt = JSON.parse(JSON.stringify(receiptOf(await payment(), { now: at(8) })));
    r.versions[1].content.facts[0].value = "$4,800.00";
    expect(await verifyReceipt(r)).toMatchObject({ ok: false, text: "Doesn’t match", problems: ["Version 2 was changed after its fingerprint was made."] });
  });

  it("making an old signature count doesn't match", async () => {
    const r: Receipt = JSON.parse(JSON.stringify(receiptOf(await payment(), { now: at(8) })));
    r.signatures[0].status = "counts";
    expect((await verifyReceipt(r)).problems).toEqual(["Lee Park’s signature covers something else than the decided version."]);
  });

  it("someone who changes the content and the fingerprint together gets a receipt that matches itself; your store's fingerprint catches it", async () => {
    const real = receiptOf(await payment(), { now: at(8) }), r: Receipt = JSON.parse(JSON.stringify(real));
    const v = r.versions[1];
    (v.content.action.input as { account: string }).account = "9999";
    v.fingerprint = await fingerprint(r.request.id, v.content);
    r.decision.fingerprint = v.fingerprint;
    for (const s of r.signatures) if (s.status === "counts") s.fingerprint = v.fingerprint;
    expect(await verifyReceipt(r)).toMatchObject({ ok: true }); // the limit, said plainly in the docs
    expect(await verifyReceipt(r, { fingerprint: real.decision.fingerprint })).toMatchObject({ ok: false, problems: ["Its fingerprint isn’t the one in your store."] });
  });

  it("names, times and the timeline aren't in the fingerprints; your store's copy catches a change to them", async () => {
    const stored = await payment(), r: Receipt = JSON.parse(JSON.stringify(receiptOf(stored, { now: at(8) })));
    expect(await verifyReceipt(r, { review: stored })).toMatchObject({ ok: true }); // untouched: matches your record too
    r.signatures[2].name = "Someone Else";
    r.timeline = r.timeline.filter((t) => !t.text.startsWith("Lee Park"));
    expect(await verifyReceipt(r)).toMatchObject({ ok: true }); // found while trying to break it: the limit, said in the docs
    expect(await verifyReceipt(r, { review: stored })).toMatchObject({ ok: false, problems: ["Different from your store: the signatures.", "Different from your store: the timeline."] });
  });

  it("anything that isn't a receipt doesn't match", async () => {
    expect(await verifyReceipt("{not json")).toMatchObject({ ok: false, problems: ["It isn’t valid JSON."] });
    expect(await verifyReceipt({ format: "something-else" })).toMatchObject({ ok: false, problems: ["It isn’t a Countersign receipt, format 1."] });
    const r: Receipt = JSON.parse(JSON.stringify(receiptOf(await payment(), { now: at(8) })));
    r.decision.revision = 9;
    expect((await verifyReceipt(r)).problems).toContain("There’s no version 9 in it.");
  });

  it("a request nobody signed matches, and says nothing was signed", async () => {
    const r = await newPayment();
    expect(await verifyReceipt(receiptOf(r, { now: at(1) }), { review: r })).toMatchObject({ ok: true, against: "store", text: "Matches your records, but nothing was signed" });
  });
});

it("works on a review saved through update(), as apps keep them", async () => {
  const store = memoryStore(await newPayment());
  await update(store, "pay-INV-2207", (r) => sign(r, { by: SAM, at: at(1), revision: 1, fingerprint: current(r).fingerprint, answer: { picked: "4410" } }));
  const r = receiptOf((await store.load("pay-INV-2207"))!, { now: at(2) });
  expect(r.decision.state).toBe("needs-review");
  expect(r.timeline.at(-1)!.text).toBe("Sam Reyes signed");
});

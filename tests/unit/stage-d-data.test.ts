import { readFileSync } from "node:fs";
import { agent } from "@/registry/countersign/lib/decision";
import { current, memoryClaims, memoryStore, openReview, revise, runOnce, sign, withdraw, type Outcome, type Review, type Signer } from "@/registry/countersign/lib/review";
import { applyPermission, draftPermission, memoryPermissions, permissionsIn, previewPermission, signPermission } from "@/registry/countersign/lib/review-permission";
import { receiptOf, verifyReceipt } from "@/registry/countersign/lib/review-receipt";
import { undo } from "@/registry/countersign/lib/review-undo";
import { DANA, SAM, at, newPayment, paymentContent } from "@/docs/demos/payment-data";
import { content, NOW, past, startTerms } from "@/docs/demos/permission-data";

// The docs examples show fixed data (docs/examples/stage-d-data.json). This makes it again with the real core, so the
// examples can't drift from what the code does. To update it, write `made` to the file.
const must = (o: Outcome): Review => { if (!o.ok) throw new Error(o.reason); return o.review; };
it("the docs examples' receipts and preview are what the core makes", async () => {
  const LEE: Signer = { kind: "person", name: "Lee Park", id: "u-lee" };
  let r = await newPayment();
  const s = (by: Signer, n: number, answer: object) => { r = must(sign(r, { by, at: at(n), revision: current(r).revision, fingerprint: current(r).fingerprint, answer })); };
  s(LEE, 1, { picked: "4410" }); r = must(withdraw(r, { by: LEE, at: at(2), revision: 1 })); s(SAM, 3, { picked: "4410" });
  r = must(await revise(r, { content: paymentContent("7731"), by: "Supplier record", what: "Bank account changed", at: at(4) }));
  s(SAM, 5, { confirmation: "phone" }); s(DANA, 6, { confirmation: "portal" });
  const store = memoryStore(r); await runOnce(store, r.id, { load: () => paymentContent("7731"), claim: memoryClaims(), run: () => "ok", describe: () => "Paid to the account ending 7731", now: () => at(7) });
  const payment = receiptOf((await store.load(r.id))!, { now: at(8) });
  const terms = { ...startTerms(), title: "Late refunds under $50", limits: { uses: 50, currency: "USD", perUse: 5000, total: 50000 } };
  let p = await draftPermission({ id: "late-refunds", terms, by: "Sam Reyes", at: NOW });
  p = (signPermission(p, { by: SAM, version: 1, fingerprint: p.versions[0].fingerprint, at: NOW }) as { permission: typeof p }).permission;
  const T = (m: number) => new Date(Date.parse(NOW) + m * 60000).toISOString();
  const stores = { reviews: memoryStore(await openReview({ id: "refund-7720", proposedBy: agent("Support agent"), content: content(7720, 1800), at: T(3) })), permissions: memoryPermissions(p) }, claim = memoryClaims();
  await applyPermission(stores, "refund-7720", "late-refunds", T(3));
  await runOnce(stores.reviews, "refund-7720", { load: () => content(7720, 1800), claim, now: () => T(3.5), permissions: permissionsIn(stores.permissions), run: () => "ok", describe: () => "Refunded $18.00 to the card" });
  await undo(stores.reviews, "refund-7720", { by: SAM, claim, now: () => T(12), content: () => ({ action: { name: "refunds.reverse", input: { order: 7720 } } }), run: () => "ok" });
  const refund = receiptOf((await stores.reviews.load("refund-7720"))!, { now: T(13), permission: (await stores.permissions.load("late-refunds"))! });
  const made = JSON.parse(JSON.stringify({ payment, refund, preview: previewPermission(terms, past, { now: NOW }), terms }));
  expect(made).toEqual(JSON.parse(readFileSync("docs/examples/stage-d-data.json", "utf8")));
  for (const x of [payment, refund]) expect((await verifyReceipt(x)).ok).toBe(true);
});

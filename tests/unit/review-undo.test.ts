import { agent } from "@/registry/countersign/lib/decision";
import { current, memoryClaims, memoryStore, openReview, runOnce, sign, status, update, viewFor, type RequestContent, type Review, type ReviewStore, type Signer } from "@/registry/countersign/lib/review";
import { applyPermission, draftPermission, memoryPermissions, permissionsIn, signPermission } from "@/registry/countersign/lib/review-permission";
import { undo, undoId, undoRunning, undoView } from "@/registry/countersign/lib/review-undo";

const SAM: Signer = { kind: "person", name: "Sam Reyes", id: "u-sam" }, DANA: Signer = { kind: "person", name: "Dana Okafor", id: "u-dana" };
const T0 = "2026-12-09T15:30:00.000Z", at = (min: number) => new Date(Date.parse(T0) + min * 60_000).toISOString();
const refund = (undoable = true): RequestContent => ({ title: "Refund order 7712", action: { name: "refunds.issue", input: { order: 7712, cents: 3850 } }, facts: [{ label: "Order", value: "7712" }], policy: { name: "Refunds", signatures: 1, risk: "normal", ...(undoable && { undo: { minutes: 1440 } }) }, check: { rule: "Parcel not delivered after 10 days", passed: true }, amount: { value: 3850, currency: "USD" } });

async function ran(o: { undoable?: boolean; by?: Signer } = {}) {
  const store = memoryStore(await openReview({ id: "refund-7712", proposedBy: agent("Refund agent"), content: refund(o.undoable ?? true), at: T0 }));
  await update(store, "refund-7712", (r) => sign(r, { by: o.by ?? SAM, at: at(1), revision: 1, fingerprint: current(r).fingerprint }));
  const claim = memoryClaims();
  await runOnce(store, "refund-7712", { load: () => refund(o.undoable ?? true), claim, run: () => "ok", describe: () => "Refunded $38.50 to the card ending 0417", now: () => at(2) });
  return { store, claim };
}
const reverse = (store: ReviewStore, claim: (k: string) => boolean, by: Signer, now: string, run: () => unknown = () => "reversed") =>
  undo(store, "refund-7712", { by, claim, now: () => now, content: () => ({ action: { name: "refunds.reverse", input: { order: 7712 } } }), run, describe: () => "Refund reversed" });
const original = async (store: ReviewStore) => (await store.load("refund-7712"))!;

it("there's no Undo unless the policy says so, and nothing before it runs", async () => {
  const { store, claim } = await ran({ undoable: false });
  expect(undoView(await original(store), SAM, at(3))).toEqual({ state: "none" });
  expect(await reverse(store, claim, SAM, at(3))).toMatchObject({ ok: false, code: "closed" });
  const fresh = await openReview({ id: "x", proposedBy: agent("Refund agent"), content: refund(), at: T0 });
  expect(undoView(fresh, SAM, at(3))).toEqual({ state: "none" });
});

it("the signer can undo: the undo is its own request, and the original stays Executed, tagged once it ran", async () => {
  const { store, claim } = await ran();
  expect(undoView(await original(store), SAM, at(3))).toEqual({ state: "available", until: at(2 + 1440) });
  const out = await reverse(store, claim, SAM, at(3));
  expect(out).toMatchObject({ ok: true, undo: "undo:refund-7712:1" });
  const r = await original(store);
  expect(status(r, at(4)).state).toBe("executed");
  expect(viewFor(r, SAM, at(4)).history[0]).toMatchObject({ text: "Undone by Sam Reyes" });
  expect(undoView(r, SAM, at(4))).toMatchObject({ state: "done", by: "Sam Reyes", undo: "undo:refund-7712:1" });
  const u = (await store.load(undoId("refund-7712", 1)))!;
  expect(status(u, at(4))).toMatchObject({ state: "executed", signatures: [{ by: { name: "Sam Reyes" } }] });
  expect(current(u).content).toMatchObject({ title: "Undo: Refund order 7712", action: { name: "refunds.reverse" } });
  expect(await reverse(store, claim, SAM, at(5))).toMatchObject({ ok: false, code: "already-ran" });
});

it("someone else can't undo it, and is told who can", async () => {
  const { store, claim } = await ran();
  expect(undoView(await original(store), DANA, at(3))).toEqual({ state: "not-yours", reason: "Only Sam Reyes, who signed it, can undo it." });
  expect(await reverse(store, claim, DANA, at(3))).toMatchObject({ ok: false, code: "not-allowed" });
  expect(await reverse(store, claim, agent("Refund agent") as unknown as Signer, at(3))).toMatchObject({ ok: false, code: "not-a-person" });
  expect(status(await original(store), at(4)).state).toBe("executed");
  expect(await store.load(undoId("refund-7712", 1))).toBeUndefined();
});

it("after the app's window, there's no Undo, with the reason", async () => {
  const { store, claim } = await ran();
  expect(undoView(await original(store), SAM, at(2 + 1440))).toEqual({ state: "too-late", reason: "Can’t undo after 1 day." });
  expect(await reverse(store, claim, SAM, at(2 + 1440))).toMatchObject({ ok: false, code: "too-late" });
});

it("a failed undo says so plainly, the original stays Executed, and a second try is a new request", async () => {
  const { store, claim } = await ran();
  const out = await reverse(store, claim, SAM, at(3), () => { throw new Error("The card ending 0417 is closed"); });
  expect(out).toMatchObject({ ok: false, code: "undo-failed", undo: "undo:refund-7712:1" });
  expect(!out.ok && out.reason).toBe("The undo didn’t run: The card ending 0417 is closed. It stays Executed.");
  const r = await original(store);
  expect(status(r, at(4)).state).toBe("executed");
  expect(undoView(r, SAM, at(4))).toMatchObject({ state: "failed", error: "The card ending 0417 is closed", retry: true });
  expect(undoView(r, DANA, at(4))).toMatchObject({ state: "failed", retry: false });
  expect(viewFor(r, SAM, at(4)).history[0].text).toBe("The undo didn’t run");
  expect(await reverse(store, claim, SAM, at(5))).toMatchObject({ ok: true, undo: "undo:refund-7712:2" });
  expect(status((await store.load("undo:refund-7712:1"))!, at(6)).state).toBe("not-executed");
});

it("two undos at once: one runs, the other is refused", async () => {
  const { store, claim } = await ran();
  const runs: string[] = [];
  const out = await Promise.all([reverse(store, claim, SAM, at(3), () => runs.push("a")), reverse(store, claim, SAM, at(3), () => runs.push("b"))]);
  expect(out.filter((x) => x.ok)).toHaveLength(1);
  expect(runs).toHaveLength(1);
  expect(out.find((x) => !x.ok)).toMatchObject({ code: "busy" });
});

it("the permission's owner can undo what it approved; others can't", async () => {
  let p = await draftPermission({ id: "late", terms: { title: "Late refunds under $50", action: "refunds.issue", rule: "Parcel not delivered after 10 days", limits: { uses: 50, currency: "USD", perUse: 5000, total: 50000 }, endsAt: "2027-01-08T09:12:00.000Z", owner: SAM }, by: "Sam Reyes", at: "2026-12-09T09:12:00.000Z" });
  const s = signPermission(p, { by: SAM, version: 1, fingerprint: p.versions[0].fingerprint, at: "2026-12-09T09:12:00.000Z" });
  if (!s.ok) throw new Error(s.reason);
  p = s.permission;
  const stores = { reviews: memoryStore(await openReview({ id: "refund-7712", proposedBy: agent("Refund agent"), content: refund(), at: T0 })), permissions: memoryPermissions(p) }, claim = memoryClaims();
  await applyPermission(stores, "refund-7712", "late", at(1));
  expect(await runOnce(stores.reviews, "refund-7712", { load: () => refund(), claim, run: () => "ok", now: () => at(2), permissions: permissionsIn(stores.permissions) })).toMatchObject({ ok: true });
  const r: Review = (await stores.reviews.load("refund-7712"))!;
  expect(undoView(r, DANA, at(3))).toEqual({ state: "not-yours", reason: "Only Sam Reyes can undo it: they own the permission that approved it." });
  expect(await reverse(stores.reviews, claim, DANA, at(3))).toMatchObject({ ok: false, code: "not-allowed" });
  expect(await reverse(stores.reviews, claim, SAM, at(3))).toMatchObject({ ok: true });
});

it("if the tag on the original was lost, the next try puts it back and runs nothing", async () => {
  const { store, claim } = await ran();
  await reverse(store, claim, SAM, at(3));
  const r = await original(store);
  await store.save({ ...r, events: r.events.filter((e) => e.type !== "undone") }, r.events.length); // a store that lost the last write
  expect(undoView(await original(store), SAM, at(4)).state).toBe("available");
  const runs: string[] = [];
  expect(await reverse(store, claim, SAM, at(4), () => runs.push("again"))).toMatchObject({ ok: false, code: "already-ran" });
  expect(runs).toEqual([]);
  expect(undoView(await original(store), SAM, at(5)).state).toBe("done");
});

describe("an undo left behind by a server that stopped never blocks the next one", () => {
  const leftBehind = async (store: ReviewStore, signed: boolean) => {
    const u = await openReview({ id: undoId("refund-7712", 1), proposedBy: agent("Refund agent"), content: { ...refund(false), title: "Undo: Refund order 7712", action: { name: "refunds.reverse", input: { order: 7712 } }, policy: { name: "Undo", signatures: 1, risk: "normal" } }, at: at(3) });
    await store.save(u, 0);
    if (signed) await update(store, u.id, (r) => sign(r, { by: SAM, at: at(3), revision: 1, fingerprint: current(r).fingerprint }));
  };
  it("saved but never signed: it isn't running, and the next undo closes it and runs", async () => {
    const { store, claim } = await ran();
    await leftBehind(store, false);
    expect(await undoRunning(store, "refund-7712", { now: at(4) })).toBe(false);
    const runs: string[] = [];
    expect(await reverse(store, claim, SAM, at(5), () => runs.push("x"))).toMatchObject({ ok: true, undo: "undo:refund-7712:2" });
    expect(runs).toHaveLength(1);
    expect(status((await store.load(undoId("refund-7712", 1)))!, at(6))).toMatchObject({ state: "rejected", closed: true });
  });
  it("signed but never run: running for a moment, then not; the next undo claims it so it can never run, and runs once", async () => {
    const { store, claim } = await ran();
    await leftBehind(store, true);
    expect(await undoRunning(store, "refund-7712", { now: at(3.5) })).toBe(true); // it may really be running
    expect(await undoRunning(store, "refund-7712", { now: at(6) })).toBe(false); // after 2 minutes, it's stale
    const runs: string[] = [];
    expect(await reverse(store, claim, SAM, at(6), () => runs.push("x"))).toMatchObject({ ok: true, undo: "undo:refund-7712:2" });
    expect(runs).toHaveLength(1);
    expect(status((await store.load(undoId("refund-7712", 1)))!, at(7)).state).toBe("not-executed");
    expect(await runOnce(store, undoId("refund-7712", 1), { load: async () => current((await store.load(undoId("refund-7712", 1)))!).content, claim, run: () => runs.push("late"), now: () => at(8) })).toMatchObject({ ok: false });
    expect(runs).toHaveLength(1); // the old one can't run later
  });
  it("claimed but never finished: it may have run, so it says busy instead of running a second undo", async () => {
    const { store, claim } = await ran();
    await leftBehind(store, true);
    claim(undoId("refund-7712", 1)); // the server took the claim, then stopped
    const out = await reverse(store, claim, SAM, at(6));
    expect(out).toMatchObject({ ok: false, code: "busy" });
    expect(!out.ok && out.reason).toContain("find out whether it happened");
  });
});

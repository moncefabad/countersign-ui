import { agent } from "@/registry/countersign/lib/decision";
import { authorize, current, fingerprint, memoryClaims, memoryStore, openReview, reject, revise, runOnce, status, update, viewFor, type RequestContent, type Review, type ReviewStore, type Signer } from "@/registry/countersign/lib/review";
import { applyPermission, changePermission, draftPermission, memoryPermissions, pausePermission, permissionStatus, permissionView, permissionsIn, previewPermission, resumePermission, revokePermission, signPermission, updatePermission, type Permission, type PermissionStore, type PermissionTerms } from "@/registry/countersign/lib/review-permission";

const SAM: Signer = { kind: "person", name: "Sam Reyes", id: "u-sam" }, DANA: Signer = { kind: "person", name: "Dana Okafor", id: "u-dana" };
const T0 = "2026-12-09T09:12:00.000Z", at = (min: number) => new Date(Date.parse(T0) + min * 60_000).toISOString();
const RULE = "Parcel not delivered after 10 days";
const TERMS: PermissionTerms = { title: "Late refunds under $50", action: "refunds.issue", rule: RULE, limits: { uses: 50, currency: "USD", perUse: 5000, total: 50000 }, endsAt: "2027-01-08T09:12:00.000Z", owner: SAM, noun: { one: "refund", many: "refunds" } };
const refund = (n: number, cents: number, more: Partial<RequestContent> = {}): RequestContent => ({ title: `Refund order ${n}`, action: { name: "refunds.issue", input: { order: n, cents } }, facts: [{ label: "Order", value: String(n) }], policy: { name: "Refunds", signatures: 1, risk: "normal", undo: { minutes: 1440 } }, check: { rule: RULE, passed: true }, amount: { value: cents, currency: "USD" }, ...more });

/** Async and copying, like a real database: every load and save waits a little, so parallel runs interleave. */
function jittery<T extends { id: string }>(inner: { load: (id: string) => T | undefined | Promise<T | undefined>; save: (x: T, expected: number) => boolean | Promise<boolean> }) {
  const wait = () => new Promise((r) => setTimeout(r, Math.random() * 3));
  return { load: async (id: string) => { await wait(); const x = await inner.load(id); return x && (JSON.parse(JSON.stringify(x)) as T); }, save: async (x: T, expected: number) => { await wait(); return inner.save(JSON.parse(JSON.stringify(x)) as T, expected); } };
}

async function setup(o: { terms?: Partial<PermissionTerms>; requests?: [number, number, Partial<RequestContent>?][]; slow?: boolean } = {}) {
  const terms = { ...TERMS, ...o.terms };
  let p = await draftPermission({ id: "late", terms, by: "Sam Reyes", at: T0 });
  const signed = signPermission(p, { by: SAM, version: 1, fingerprint: p.versions[0].fingerprint, at: T0 });
  if (!signed.ok) throw new Error(signed.reason);
  p = signed.permission;
  const reviews = await Promise.all((o.requests ?? [[7712, 3850]]).map(([n, c, more]) => openReview({ id: `refund-${n}`, proposedBy: agent("Refund agent"), content: refund(n, c, more), at: at(10) })));
  const raw = { reviews: memoryStore(...reviews), permissions: memoryPermissions(p) };
  const stores: { reviews: ReviewStore; permissions: PermissionStore } = o.slow ? { reviews: jittery(raw.reviews), permissions: jittery(raw.permissions) } : raw;
  const claim = memoryClaims(), ran: string[] = [];
  const run = (id: string, now = at(20), permissions = permissionsIn(stores.permissions, "UTC")) => runOnce(stores.reviews, id, { load: async () => current((await stores.reviews.load(id))!).content, claim, now: () => now, permissions, run: (input: { order: number }) => { ran.push(`refund-${input.order}`); return "ok"; }, describe: () => "Refunded" });
  const review = async (id: string) => (await stores.reviews.load(id))!;
  const perm = async () => (await stores.permissions.load("late"))!;
  const apply = (id: string, now = at(11)) => applyPermission(stores, id, "late", now, "UTC");
  return { stores, claim, ran, run, review, perm, apply };
}
const used = async (s: Awaited<ReturnType<typeof setup>>) => permissionStatus(await s.perm(), at(30)).used;

describe("making and signing a permission", () => {
  it("has one action, limits and an end date; there's no unlimited permission", async () => {
    const bad = (limits: PermissionTerms["limits"]) => draftPermission({ id: "x", terms: { ...TERMS, limits }, by: "x", at: T0 });
    await expect(bad({ uses: 0 })).rejects.toThrow("There's no unlimited permission");
    await expect(bad({ uses: 10, currency: "USD", perUse: 5000 })).rejects.toThrow("both required");
    await expect(bad({ uses: 10, perUse: 5000 })).rejects.toThrow("need limits.currency");
    await expect(bad({ uses: 10, currency: "USD", perUse: 9000, total: 5000 })).rejects.toThrow("can't be more");
    await expect(draftPermission({ id: "x", terms: { ...TERMS, endsAt: "Friday" }, by: "x", at: T0 })).rejects.toThrow("isn't a date");
    await expect(draftPermission({ id: "x", terms: { ...TERMS, owner: agent("Refund agent") as unknown as Signer }, by: "x", at: T0 })).rejects.toThrow("signed-in person");
  });

  it("only the owner signs, the version they were shown, for 30 days at most", async () => {
    const p = await draftPermission({ id: "late", terms: TERMS, by: "Refund agent", at: T0 }), fp = p.versions[0].fingerprint;
    expect(signPermission(p, { by: DANA, version: 1, fingerprint: fp, at: T0 })).toMatchObject({ ok: false, code: "not-owner" });
    expect(signPermission(p, { by: agent("Refund agent") as unknown as Signer, version: 1, fingerprint: fp, at: T0 })).toMatchObject({ ok: false, code: "not-a-person" });
    expect(signPermission(p, { by: SAM, version: 1, fingerprint: "0".repeat(64), at: T0 })).toMatchObject({ ok: false, code: "changed" });
    expect(signPermission(p, { by: SAM, version: 1, fingerprint: fp, at: "2026-12-01T00:00:00Z" })).toMatchObject({ ok: false, code: "too-long" }); // 38 days
    expect(signPermission(p, { by: SAM, version: 1, fingerprint: fp, at: "2027-01-09T00:00:00Z" })).toMatchObject({ ok: false, code: "ended" });
    const ok = signPermission(p, { by: SAM, version: 1, fingerprint: fp, at: T0 });
    expect(ok.ok && permissionStatus(ok.permission, at(1)).state).toBe("in-force");
    expect(ok.ok && signPermission(ok.permission, { by: SAM, version: 1, fingerprint: fp, at: T0 })).toMatchObject({ code: "already-signed" });
  });
});

describe("what it covers", () => {
  it("a request it covers is approved by the permission, with no signature, and says whose permission it is", async () => {
    const s = await setup();
    expect(await s.apply("refund-7712")).toMatchObject({ ok: true, permitted: true });
    const r = await s.review("refund-7712"), st = status(r, at(12));
    expect(st).toMatchObject({ state: "approved", signatures: [], permit: { title: "Late refunds under $50", owner: { name: "Sam Reyes" } } });
    const v = viewFor(r, DANA, at(12));
    expect(v.permit).toMatchObject({ title: "Late refunds under $50", owner: "Sam Reyes", version: 1 });
    expect(v.signatures).toEqual([]);
    expect(v.history[0].text).toBe("Approved by the permission Late refunds under $50, owned by Sam Reyes");
    expect(await s.run("refund-7712")).toMatchObject({ ok: true });
    expect(status(await s.review("refund-7712"), at(21))).toMatchObject({ state: "executed", signatures: [], permit: { title: "Late refunds under $50" } });
    expect(await used(s)).toEqual({ count: 1, amount: 3850 });
  });

  it("never covers permanent, two-person, key-fact or unchecked requests; they go to people with the reason", async () => {
    const k = { question: "Which card?", value: "a", choices: [{ value: "a", label: "Ending 0417" }] };
    const cases: [Partial<RequestContent>, string][] = [
      [{ policy: { name: "Refunds", signatures: 1, risk: "high" }, keyFact: k }, "It’s high risk, so a permission can’t approve it."],
      [{ policy: { name: "Refunds", signatures: 2, risk: "normal" } }, "It needs two people"],
      [{ keyFact: k }, "It has a key fact to confirm"],
      [{ check: undefined }, "It has no check result"],
      [{ check: { rule: RULE, passed: false } }, "It didn’t pass the check"],
      [{ check: { rule: "Damaged on arrival", passed: true } }, "It passed a different rule (Damaged on arrival)"],
      [{ action: { name: "refunds.issue_store_credit", input: {} } }, "It’s a different action"],
      [{ amount: undefined }, "It has no amount"],
      [{ amount: { value: 3000, currency: "EUR" } }, "It’s in EUR"],
    ];
    const s = await setup({ requests: cases.map(([more], i) => [8000 + i, 3000, more]) });
    for (const [i, [, reason]] of cases.entries()) {
      const id = `refund-${8000 + i}`, out = await s.apply(id);
      expect(out, reason).toMatchObject({ ok: true, permitted: false });
      expect(out.reason).toContain(reason);
      expect(out.reason).toMatch(/A person has to review it\.$/);
      const r = await s.review(id);
      expect(status(r, at(12)).state).toBe("needs-review");
      expect(viewFor(r, SAM, at(12)).notPermitted).toBe(out.reason);
      // a careless developer forces it through anyway: authorize() still won't run it without a permit
      expect(await s.run(id)).toMatchObject({ ok: false, code: "waiting" });
    }
    expect(s.ran).toEqual([]);
  });

  it("over the limit for one request, it says by how much", async () => {
    const s = await setup({ requests: [[7719, 6200]] });
    expect((await s.apply("refund-7719")).reason).toBe("It’s $62.00, over the $50.00 limit for one refund. A person has to review it.");
  });

  it("a change to the request after the permission approved it puts it back with people", async () => {
    const s = await setup();
    await s.apply("refund-7712");
    await update(s.stores.reviews, "refund-7712", (r) => revise(r, { content: refund(7712, 4900), by: "Refund agent", what: "Amount changed", at: at(12) }));
    expect(status(await s.review("refund-7712"), at(13)).state).toBe("needs-review");
    expect(await s.run("refund-7712")).toMatchObject({ ok: false, code: "waiting" });
  });

  it("a person can still reject what a permission approved, until it runs", async () => {
    const s = await setup();
    await s.apply("refund-7712");
    const r = await update(s.stores.reviews, "refund-7712", (x) => reject(x, { by: DANA, at: at(12), revision: 1, reason: "Customer called: it arrived" }));
    expect(r.ok).toBe(true);
    expect(await s.run("refund-7712")).toMatchObject({ ok: false, code: "closed" });
    expect(await used(s)).toEqual({ count: 0, amount: 0 });
  });
});

describe("the limits are checked as it runs, not when it arrives", () => {
  it("two requests at once can't both fit under the last $20", async () => {
    const s = await setup({ terms: { limits: { uses: 50, currency: "USD", perUse: 5000, total: 5000 } }, requests: [[1, 3000], [2, 1500], [3, 1500]], slow: true });
    for (const id of ["refund-1", "refund-2", "refund-3"]) expect((await s.apply(id)).permitted).toBe(true); // all fit when they arrive
    expect(await s.run("refund-1")).toMatchObject({ ok: true }); // $20.00 left
    const both = await Promise.all([s.run("refund-2"), s.run("refund-3")]);
    expect(both.filter((x) => x.ok)).toHaveLength(1);
    const lost = both.find((x) => !x.ok)!;
    expect(lost).toMatchObject({ code: "permission" });
    expect(!lost.ok && lost.reason).toBe("The permission has $5.00 left of $50.00, and this is $15.00. A person has to review it.");
    expect(await used(s)).toEqual({ count: 2, amount: 4500 });
    // it went back to people, saying why, and didn't wait for the permission
    const back = (await s.review(both[0].ok ? "refund-3" : "refund-2"));
    expect(status(back, at(21))).toMatchObject({ state: "needs-review", notPermitted: { reason: !lost.ok && lost.reason } });
  });

  it("30 requests in parallel never go over the total or the number of uses", async () => {
    const requests = Array.from({ length: 30 }, (_, i) => [i + 1, 1500] as [number, number]);
    const s = await setup({ terms: { limits: { uses: 5, currency: "USD", perUse: 5000, total: 10000 } }, requests, slow: true });
    for (const [n] of requests) await s.apply(`refund-${n}`);
    const out = await Promise.all(requests.map(([n]) => s.run(`refund-${n}`)));
    expect(out.filter((x) => x.ok)).toHaveLength(5);
    expect(new Set(s.ran).size).toBe(5);
    expect(await used(s)).toEqual({ count: 5, amount: 7500 });
    for (const x of out.filter((y) => !y.ok)) expect(!x.ok && x.reason).toMatch(/used 5 of 5 times|A person has to review it/);
  }, 30_000);

  it("the same request asked twice takes one use, and runs once", async () => {
    const s = await setup({ slow: true });
    await s.apply("refund-7712");
    const out = await Promise.all([s.run("refund-7712"), s.run("refund-7712"), s.run("refund-7712")]);
    expect(out.filter((x) => x.ok)).toHaveLength(1);
    expect(s.ran).toEqual(["refund-7712"]);
    expect(await used(s)).toEqual({ count: 1, amount: 3850 });
  });

  it("a careless developer who leaves out the permission check gets nothing run", async () => {
    const s = await setup();
    await s.apply("refund-7712");
    const r = await runOnce(s.stores.reviews, "refund-7712", { load: async () => current(await s.review("refund-7712")).content, claim: s.claim, run: () => "ran", now: () => at(20) });
    expect(r).toMatchObject({ ok: false, code: "permission" });
    expect(!r.ok && r.reason).toContain("Pass permissions");
    expect(await used(s)).toEqual({ count: 0, amount: 0 });
  });

  it("a permit written into the store by hand runs nothing", async () => {
    const s = await setup();
    const forged = (r: Review, id: string, fp: string): Review => ({ ...r, events: [...r.events, { type: "permitted", at: at(11), revision: 1, fingerprint: fp, permission: { id, version: 1, fingerprint: "f".repeat(64), title: "Anything", owner: { name: "Sam Reyes", id: "u-sam" } } }] });
    const r = await s.review("refund-7712"), fp = current(r).fingerprint;
    // a permit for another fingerprint doesn't even count as approved
    expect(status(forged(r, "late", "0".repeat(64)), at(12)).state).toBe("needs-review");
    // one for a permission that doesn't exist, or for a version that was never signed, doesn't run
    for (const [id, why] of [["nope", "no longer exists"], ["late", "changed to version 1"]]) {
      const store = memoryStore(forged(r, id, fp));
      const out = await runOnce(store, "refund-7712", { load: () => current(r).content, claim: memoryClaims(), run: () => "ran", now: () => at(20), permissions: permissionsIn(s.stores.permissions) });
      expect(out).toMatchObject({ ok: false, code: "permission" });
      expect(!out.ok && out.reason).toContain(why);
    }
  });
});

it("once a request is with people, a raised limit doesn't approve it from under them", async () => {
  const s = await setup({ terms: { limits: { uses: 10, currency: "USD", perUse: 5000, total: 5000 } }, requests: [[1, 4000], [2, 2000]] });
  await s.apply("refund-1"); await s.apply("refund-2");
  await s.run("refund-1");
  expect(await s.run("refund-2")).toMatchObject({ ok: false, code: "permission" }); // $10.00 left: it goes to people
  await updatePermission(s.stores.permissions, "late", (p) => changePermission(p, { terms: { ...TERMS, limits: { uses: 10, currency: "USD", perUse: 5000, total: 9000 } }, by: "Sam Reyes", at: at(25) }));
  const v2 = (await s.perm()).versions[1];
  await updatePermission(s.stores.permissions, "late", (p) => signPermission(p, { by: SAM, version: 2, fingerprint: v2.fingerprint, at: at(26) }));
  // found while trying to break it: applying again used to approve it while Dana was reading it
  expect(await s.apply("refund-2", at(27))).toMatchObject({ permitted: false, reason: "The permission has $10.00 left of $50.00, and this is $20.00. A person has to review it." });
  expect(status(await s.review("refund-2"), at(27)).state).toBe("needs-review");
});

describe("paused, revoked, ended, changed", () => {
  it("anyone can pause it; the next request goes to people; one already running finishes and says so", async () => {
    const s = await setup({ requests: [[1, 1000], [2, 1000]], slow: true });
    await s.apply("refund-1"); await s.apply("refund-2");
    let release!: () => void;
    const running = runOnce(s.stores.reviews, "refund-1", { load: async () => current(await s.review("refund-1")).content, claim: s.claim, now: () => at(20), permissions: permissionsIn(s.stores.permissions, "UTC"), run: () => new Promise<string>((r) => { release = () => r("ok"); }) });
    while (!release) await new Promise((r) => setTimeout(r, 2));
    expect((await updatePermission(s.stores.permissions, "late", (p) => pausePermission(p, { by: DANA, at: at(21) }))).ok).toBe(true);
    release();
    expect(await running).toMatchObject({ ok: true }); // it had started: it finishes
    const next = await s.run("refund-2", at(22));
    expect(!next.ok && next.reason).toBe("Dana Okafor paused the permission at 09:33. A person has to review it.");
    const finishedAt = (id: string) => (id === "refund-1" ? at(21.5) : undefined);
    const v = permissionView(await s.perm(), SAM, at(23), "UTC", { finishedAt });
    expect(v.uses[0]).toMatchObject({ request: "refund-1", note: "Started before it was paused at 09:33, and finished after" });
    expect(permissionView(await s.perm(), SAM, at(23), "UTC").uses[0].note).toBeUndefined(); // without the finish time it doesn't guess
    expect(v).toMatchObject({ state: "paused", can: { resume: true, pause: false } });
    expect(permissionView(await s.perm(), DANA, at(23), "UTC").can.resume).toBe(false);
  });

  it("only the owner resumes or revokes; revoked stays revoked", async () => {
    const s = await setup();
    const P = (f: (p: Permission) => ReturnType<typeof resumePermission>) => updatePermission(s.stores.permissions, "late", f);
    expect(await P((p) => revokePermission(p, { by: DANA, at: at(1) }))).toMatchObject({ ok: false, code: "not-owner" });
    await P((p) => pausePermission(p, { by: DANA, at: at(1) }));
    expect(await P((p) => resumePermission(p, { by: DANA, at: at(2) }))).toMatchObject({ ok: false, code: "not-owner" });
    expect(await P((p) => resumePermission(p, { by: SAM, at: at(2) }))).toMatchObject({ ok: true });
    expect(await P((p) => revokePermission(p, { by: SAM, at: at(3), reason: "The carrier feed is down again." }))).toMatchObject({ ok: true });
    expect(await P((p) => resumePermission(p, { by: SAM, at: at(4) }))).toMatchObject({ ok: false, code: "revoked" });
    expect(await P((p) => pausePermission(p, { by: SAM, at: at(4) }))).toMatchObject({ ok: false, code: "revoked" });
    expect((await s.apply("refund-7712", at(5))).reason).toBe("Sam Reyes revoked the permission at 09:15, 9 December. A person has to review it.");
  });

  it("after its end date, requests go to people, even ones it approved earlier", async () => {
    const s = await setup();
    await s.apply("refund-7712");
    const out = await s.run("refund-7712", "2027-01-08T10:00:00.000Z");
    expect(!out.ok && out.reason).toBe("The permission ended on 8 January. A person has to review it.");
    expect(status(await s.review("refund-7712"), "2027-01-08T10:00:00.000Z").state).toBe("needs-review");
  });

  it("a change is a new version the owner signs; until then the old one stays in force; old uses keep their version and still count", async () => {
    const s = await setup({ requests: [[1, 4000], [2, 1000], [3, 1000]] });
    await s.apply("refund-1"); expect(await s.run("refund-1")).toMatchObject({ ok: true });
    const changed = await updatePermission(s.stores.permissions, "late", (p) => changePermission(p, { terms: { ...TERMS, limits: { ...TERMS.limits, perUse: 4500, total: 4500 } }, by: "Sam Reyes", at: at(25) }));
    expect(changed.ok).toBe(true);
    await s.apply("refund-2", at(26)); // approved by version 1, still in force
    expect(status(await s.review("refund-2"), at(26)).permit?.version).toBe(1);
    const p = await s.perm(), v2 = p.versions[1];
    expect(permissionView(p, SAM, at(26)).draft?.version).toBe(2);
    expect((await updatePermission(s.stores.permissions, "late", (x) => signPermission(x, { by: SAM, version: 2, fingerprint: v2.fingerprint, at: at(27) }))).ok).toBe(true);
    // approved under version 1, run after version 2 was signed: back to people
    const r2 = await s.run("refund-2", at(28));
    expect(!r2.ok && r2.reason).toBe("The permission changed to version 2 after it approved this. A person has to review it.");
    // the $40.00 used under version 1 counts toward version 2's $45.00
    expect((await s.apply("refund-3", at(29))).reason).toContain("The permission has $5.00 left of $45.00, and this is $10.00.");
    expect((await s.perm()).events.find((e) => e.type === "used")).toMatchObject({ version: 1, request: "refund-1" });
  });
});

describe("the server stops after taking a use, before the claim, and runOnce() is retried", () => {
  // Found in review: an existing use returned ok without checking anything else, so a refund could run after a revoke.
  async function crashed() {
    const s = await setup();
    await s.apply("refund-7712");
    const r = await s.review("refund-7712");
    await expect(authorize(r, { now: at(20), load: () => current(r).content, claim: () => { throw new Error("the server stopped"); }, permissions: permissionsIn(s.stores.permissions) })).rejects.toThrow("the server stopped");
    expect(await used(s)).toEqual({ count: 1, amount: 3850 }); // the use was taken, nothing ran
    return s;
  }
  const P = (s: Awaited<ReturnType<typeof setup>>, f: Parameters<typeof updatePermission>[2]) => updatePermission(s.stores.permissions, "late", f);
  it("revoked: it doesn't run", async () => {
    const s = await crashed();
    await P(s, (p) => revokePermission(p, { by: SAM, at: at(21) }));
    const out = await s.run("refund-7712", at(22));
    expect(!out.ok && out.reason).toBe("Sam Reyes revoked the permission at 09:33, 9 December. A person has to review it.");
    expect(s.ran).toEqual([]);
  });
  it("paused: it doesn't run", async () => {
    const s = await crashed();
    await P(s, (p) => pausePermission(p, { by: DANA, at: at(21) }));
    expect(await s.run("refund-7712", at(22))).toMatchObject({ ok: false, code: "permission" });
    expect(s.ran).toEqual([]);
  });
  it("past its end date: it doesn't run", async () => {
    const s = await crashed();
    const out = await s.run("refund-7712", "2027-01-08T10:00:00.000Z");
    expect(!out.ok && out.reason).toContain("The permission ended on 8 January.");
    expect(s.ran).toEqual([]);
  });
  it("a new version signed meanwhile: it doesn't run", async () => {
    const s = await crashed();
    await P(s, (p) => changePermission(p, { terms: { ...TERMS, limits: { ...TERMS.limits, uses: 10 } }, by: "Sam Reyes", at: at(21) }));
    const v2 = (await s.perm()).versions[1];
    await P(s, (p) => signPermission(p, { by: SAM, version: 2, fingerprint: v2.fingerprint, at: at(21) }));
    const out = await s.run("refund-7712", at(22));
    expect(!out.ok && out.reason).toContain("changed to version 2");
    expect(s.ran).toEqual([]);
  });
  it("the request revised and approved again: the old use doesn't cover the new version", async () => {
    const s = await crashed();
    await update(s.stores.reviews, "refund-7712", (r) => revise(r, { content: refund(7712, 4900), by: "Refund agent", what: "Amount changed", at: at(21) }));
    expect(await s.apply("refund-7712", at(21))).toMatchObject({ permitted: true }); // version 2 fits the permission
    const out = await runOnce(s.stores.reviews, "refund-7712", { load: async () => current(await s.review("refund-7712")).content, claim: s.claim, now: () => at(22), permissions: permissionsIn(s.stores.permissions, "UTC"), run: () => { s.ran.push("v2"); return "ok"; } });
    expect(!out.ok && out.reason).toBe("It changed after the permission took a use for version 1, and one use covers one version. A person has to review it.");
    expect(s.ran).toEqual([]);
    expect(status(await s.review("refund-7712"), at(22)).state).toBe("needs-review");
  });
  it("nothing changed: the retry runs, and the use isn't counted twice", async () => {
    const s = await crashed();
    expect(await s.run("refund-7712", at(22))).toMatchObject({ ok: true });
    expect(await used(s)).toEqual({ count: 1, amount: 3850 });
  });
});

describe("onUse", () => {
  it("is told about each new use after it's saved, and a failing one doesn't stop the request", async () => {
    const s = await setup({ requests: [[1, 1000], [2, 2000]] });
    const told: string[] = [];
    for (const [id, fail] of [["refund-1", false], ["refund-2", true]] as const) {
      await s.apply(id);
      const out = await runOnce(s.stores.reviews, id, { load: async () => current(await s.review(id)).content, claim: s.claim, now: () => at(20), run: () => "ok", permissions: permissionsIn(s.stores.permissions, { timeZone: "UTC", onUse: (u) => { told.push(`${u.permission.owner.name}: ${u.title}, used ${u.used.count} of ${u.limits.uses}, ${u.used.amount}`); if (fail) throw new Error("mail is down"); } }) });
      expect(out.ok).toBe(true);
    }
    expect(told).toEqual(["Sam Reyes: Refund order 1, used 1 of 50, 1000", "Sam Reyes: Refund order 2, used 2 of 50, 3000"]);
  });
});

describe("before signing: what it would have done", () => {
  const past = (n: number, day: number, cents: number, more: Partial<RequestContent> = {}, bad?: string) => ({ id: `p${n}`, at: new Date(Date.parse(T0) - day * 86_400_000).toISOString(), content: refund(n, cents, more), laterSentBack: bad });
  it("replays the limits in time order, lists the ones later sent back first, and says it's the past", () => {
    const list = [past(1, 20, 2400), past(2, 9, 4600, {}, "Carrier says delivered 1 Dec"), past(3, 8, 6200), past(4, 7, 3000, { check: undefined }), past(5, 6, 1800), past(6, 40, 1000), past(7, 5, 3100, {}, "Carrier says delivered 2 Dec")];
    const p = previewPermission(TERMS, list, { now: T0 });
    expect(p.summary).toBe("Last 30 days, this would have approved 4 refunds, $119.00. 2 of them were later sent back.");
    expect(p.covered.map((x) => x.id)).toEqual(["p2", "p7", "p1", "p5"]);
    expect(p.outside).toEqual(expect.arrayContaining([{ reason: "Over the $50.00 limit for one refund.", count: 1 }, { reason: "It has no check result, so the permission can’t be used.", count: 1 }]));
    expect(p.caveat).toContain("not a promise");
    const tight = previewPermission({ ...TERMS, limits: { uses: 2, currency: "USD", perUse: 5000, total: 50000 } }, list, { now: T0 });
    expect(tight.count).toBe(2);
    expect(tight.outside).toEqual(expect.arrayContaining([{ reason: "The uses would have run out.", count: 2 }]));
  });
});

describe("what people see", () => {
  it("shows the usage everywhere it matters", async () => {
    const s = await setup({ requests: Array.from({ length: 12 }, (_, i) => [i + 1, i < 11 ? 3200 : 2800] as [number, number]) });
    for (let i = 1; i <= 12; i++) { await s.apply(`refund-${i}`); await s.run(`refund-${i}`); }
    const v = permissionView(await s.perm(), DANA, at(30), "UTC");
    expect(v.usage).toBe("Used 12 of 50 · $380.00 of $500.00 · ends 8 January");
    expect(v.fullest).toBeCloseTo(0.76);
    expect(v.can).toEqual({ sign: false, pause: true, resume: false, revoke: false, change: false });
    expect(v.signed).toMatchObject({ name: "Sam Reyes", version: 1 });
  });
  it("says when a limit is near", async () => {
    const s = await setup({ terms: { limits: { uses: 50, currency: "USD", perUse: 5000, total: 10000 } }, requests: [[1, 4000], [2, 4000]] });
    for (const id of ["refund-1", "refund-2"]) { await s.apply(id); await s.run(id); }
    expect(permissionView(await s.perm(), SAM, at(30), "UTC").near).toBe("$20.00 and 48 uses left");
  });
});

it("an undo window in the policy is part of what's signed, and leaving it out changes nothing", async () => {
  const base = refund(1, 1000, { policy: { name: "Refunds", signatures: 1, risk: "normal" } });
  expect(await fingerprint("x", base)).not.toBe(await fingerprint("x", refund(1, 1000)));
  expect(await fingerprint("x", { ...base, policy: { ...base.policy, undo: undefined } })).toBe(await fingerprint("x", base));
});

it("authorize() alone, with a permit and the check, takes the use before the claim", async () => {
  const s = await setup();
  await s.apply("refund-7712");
  const r = await s.review("refund-7712");
  const taken: string[] = [];
  const yes = await authorize(r, { now: at(20), load: () => current(r).content, claim: (k) => (taken.push(k), true), permissions: permissionsIn(s.stores.permissions) });
  expect(yes).toMatchObject({ ok: true, signatures: [], permit: { id: "late", version: 1 } });
  expect(taken).toEqual(["refund-7712"]);
  expect(await used(s)).toEqual({ count: 1, amount: 3850 });
});

it("fingerprints made by v0.3 are the same now", async () => {
  // Computed by v0.3.1's lib/review.ts, installed from the live registry, in the v0.3 → v0.4 upgrade test.
  const v3: RequestContent = { title: "Refund order 7712", action: { name: "refunds.issue", input: { order: 7712, cents: 3850 } }, facts: [{ label: "Order", value: "7712" }], policy: { name: "Refunds under $60", signatures: 1, risk: "normal" }, check: { rule: "parcel not delivered", passed: true }, amount: { value: 3850, currency: "USD" } };
  expect(await fingerprint("refund-7712", v3)).toBe("5a47c910e3382a213d65c0a5399819f98de89cebb0c1e3b792b78fb88edc00cd");
});

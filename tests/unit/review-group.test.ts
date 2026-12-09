import { agent } from "@/registry/countersign/lib/decision";
import { current, fingerprint, memoryClaims, memoryStore, openReview, reject, revise, sendBack, sign, status, update, viewFor, type RequestContent, type Review, type ReviewStore, type Signer } from "@/registry/countersign/lib/review";
import { answerItem, chanceToNotice, finishGroup, groupView, memoryGroups, openGroup, openItem, runGroup, sendBackGroup, signGroup, splitGroup, totalOf, type Group, type GroupStore, type GroupView, type Stores } from "@/registry/countersign/lib/review-group";

const SAM: Signer = { kind: "person", name: "Sam Reyes", id: "u-sam" }, DANA: Signer = { kind: "person", name: "Dana Okafor", id: "u-dana" };
const at = "2026-12-10T10:00:00Z", RULE = "parcel not delivered";
const refund = (n: number, more: Partial<RequestContent> = {}): RequestContent => ({ title: `Refund order ${n}`, action: { name: "refunds.issue", input: { order: n } }, facts: [{ label: "Order", value: String(n) }], policy: { name: "Refunds under $60", signatures: 1, risk: "normal" }, check: { rule: RULE, passed: true }, amount: { value: 1000 + n, currency: "USD" }, ...more });
const make = (id: string, content: RequestContent, more: { requestedBy?: Signer; expiresAt?: string } = {}) => openReview({ id, proposedBy: agent("Support agent"), content, at, ...more });
const ASK = { rule: RULE, noun: { one: "refund", many: "refunds" }, question: "What does the carrier’s record say?", answers: [{ value: "lost", label: "Lost", fits: true }, { value: "returned", label: "Returned", fits: true }, { value: "delivered", label: "Delivered", fits: false }], open: 3, at };

async function setup(n = 8, o: { extra?: Review[]; open?: number; setApart?: (r: Review) => string | undefined } = {}) {
  const reviews = [...await Promise.all(Array.from({ length: n }, (_, i) => make(`r${i + 1}`, refund(i + 1)))), ...(o.extra ?? [])];
  const stores: Stores = { reviews: memoryStore(...reviews), groups: memoryGroups() }, claim = memoryClaims();
  const opened = await openGroup(stores, { ...ASK, open: o.open ?? 3, id: "g", requests: reviews.map((r) => r.id), setApart: o.setApart, claim });
  if (!opened.ok) throw new Error(opened.reason);
  const g = async () => (await stores.groups.load("g"))!, view = async (who = SAM, now = at) => { const v = await groupView(stores, "g", who, now); if ("ok" in v) throw new Error(v.reason); return v; };
  return { stores, claim, g, view, review: async (id: string) => (await stores.reviews.load(id))!, ids: reviews.map((r) => r.id) };
}
type S = Awaited<ReturnType<typeof setup>>;
const open = (s: S, item: string, by = SAM) => openItem(s.stores, "g", { by, item, at, evidence: () => [{ label: "Carrier", value: "Lost" }] });
const answer = (s: S, item: string, value = "lost", by = SAM) => answerItem(s.stores, "g", { by, item, answer: value, at });
const doSample = async (s: S, by = SAM) => { for (const x of (await s.view(by)).sample) if (!x.answer) { expect((await open(s, x.id, by)).ok).toBe(true); expect((await answer(s, x.id, "lost", by)).ok).toBe(true); } };
const approve = (s: S, by = SAM, items = s.ids) => signGroup(s.stores, "g", { by, items, at });
const run = (s: S, paid: string[] = [], bad?: string) => runGroup(s.stores, "g", { load: async (id) => current(await s.review(id)).content, claim: s.claim, now: () => at, run: (_: unknown, ctx) => { if (ctx.key === bad) throw new Error("The card is closed"); paid.push(ctx.key); return "ok"; }, describe: () => "Refunded" });
const picked = (g: Group) => g.events.flatMap((e) => (e.type === "picked" ? e.ids : []));
const others = async (s: S) => { const p = picked(await s.g()); return s.ids.filter((x) => !p.includes(x)); };
const code = (r: { ok: boolean; code?: string }) => r.code;
const edit = (s: S, id: string, content: RequestContent) => update(s.stores.reviews, id, (r) => revise(r, { content, by: "agent", what: "Changed", at }));
const alone = (s: S, id: string, by: Signer, what: "sign" | "reject" | "back") => update(s.stores.reviews, id, (r) => { const a = { by, at, revision: current(r).revision }; return what === "sign" ? sign(r, { ...a, fingerprint: current(r).fingerprint }) : what === "reject" ? reject(r, a) : sendBack(r, { ...a, question: "Why?" }); });

describe("v0.2 stays valid", () => {
  it("fingerprints made by v0.2 are the same now", async () => {
    // Computed with the v0.2 release (0427c88), before check and amount existed.
    expect(await fingerprint("INV", { title: "Pay", action: { name: "pay", input: { amount: 48000, memo: "a" } }, facts: [{ label: "Memo", value: "a" }], policy: { name: "p", signatures: 1, risk: "normal" } })).toBe("ee4493d2eaa42c7d7ca7570a900002777107ad3ebf32b2f7876cf45225cb4df2");
    expect(await fingerprint("INV", { title: "Pay $48,000.00 to Ostrel Packaging", action: { name: "payments.send", input: { account: "4410" } }, facts: [{ label: "Account", value: "Ending 4410", key: true }], consequence: "Can’t be recalled.", policy: { name: "Payments over $25,000", signatures: 2, risk: "high" }, keyFact: { question: "Which account?", value: "4410", choices: [{ value: "4410", label: "Ending 4410" }] } })).toBe("1ebe3483ab590eb6631fd6f03070dc4d58f5f086d77aabc3b750dc786c283d72");
  });
  it("a check result or an amount is part of what's signed", async () => {
    const a = await fingerprint("x", refund(1));
    expect(await fingerprint("x", refund(1, { amount: { value: 9999, currency: "USD" } }))).not.toBe(a);
    expect(await fingerprint("x", refund(1, { check: { rule: RULE, passed: false } }))).not.toBe(a);
  });
});

describe("who can be in a group", () => {
  it("high-risk, two-person, unchecked, failed and keyed requests are set apart, with the reason", async () => {
    const keyFact = { question: "Which?", value: "a", choices: [{ value: "a", label: "A" }] };
    const extra = await Promise.all([
      make("two", refund(90, { policy: { name: "p", signatures: 2, risk: "normal" } })), make("high", refund(91, { policy: { name: "p", signatures: 1, risk: "high" }, keyFact })),
      make("none", refund(92, { check: undefined })), make("failed", refund(93, { check: { rule: RULE, passed: false } })), make("key", refund(94, { keyFact })),
      make("rule", refund(95, { check: { rule: "other", passed: true } })), make("negative", refund(96, { amount: { value: -500000, currency: "USD" } })), make("float", refund(97, { amount: { value: 0.1, currency: "USD" } })),
      make("eur", refund(98, { amount: { value: 1, currency: "EUR" } })), make("odd", refund(99)), make("late", refund(100), { expiresAt: at }), make("deploy", refund(101, { action: { name: "deploy", input: {} } })),
    ]);
    const s = await setup(4, { extra, setApart: (r) => (r.id === "odd" ? "3 times the usual amount" : undefined) }), g = await s.g();
    expect(g.items.map((i) => i.id)).toEqual(["r1", "r2", "r3", "r4"]);
    expect(Object.fromEntries(g.apart.map((a) => [a.id, a.reason]))).toEqual({ two: "It needs two signatures", high: "It’s high risk", none: "It has no check result", failed: "It didn’t pass the check", key: "It has its own question to answer", rule: "It passed a different rule: other", negative: "Its amount can’t be added up", float: "Its amount can’t be added up", eur: "A different action or currency", odd: "3 times the usual amount", late: "Somebody already decided on it, or it expired", deploy: "A different action or currency" });
  });
  it("a request that isn't in the group can't be slipped in, and a group signature on a two-person request counts for nothing", async () => {
    const pay = await make("pay", refund(48, { policy: { name: "p", signatures: 2, risk: "normal" } })), s = await setup(5, { extra: [pay] });
    await doSample(s);
    expect(code(await approve(s, SAM, [...s.ids, "pay"]))).toBe("not-in-group");
    expect((await s.g()).events.some((e) => e.type === "approved")).toBe(false);
    expect(sign(pay, { by: SAM, at, revision: 1, fingerprint: current(pay).fingerprint, group: { id: "g", opened: true } })).toMatchObject({ ok: false, reason: expect.stringContaining("can't be signed as part of a group") });
  });
  it("a question with only one possible outcome is a developer mistake", async () => {
    const s = await setup(2);
    await expect(openGroup(s.stores, { ...ASK, id: "x", requests: s.ids, claim: s.claim, answers: [{ value: "ok", label: "Looks fine", fits: true }] })).rejects.toThrow("Looks fine");
    for (const n of [0, 1.5, NaN]) await expect(openGroup(s.stores, { ...ASK, id: "x", requests: s.ids, claim: s.claim, open: n })).rejects.toThrow("whole number");
  });
});

describe("the sample can't be made easier", () => {
  it("reloading, asking again with the same id, or a new id, never picks again", async () => {
    const s = await setup(), first = picked(await s.g());
    await s.view(); await s.view(DANA);
    const again = await openGroup(s.stores, { ...ASK, id: "g", requests: s.ids, claim: s.claim });
    expect(again.ok && picked(again.group)).toEqual(first);
    expect(code(await openGroup(s.stores, { ...ASK, id: "g2", requests: s.ids, claim: s.claim }))).toBe("too-few");
    expect(new Set(first).size).toBe(3);
  });
  it("sending a group back and answering “no change” doesn't get a new sample", async () => {
    const s = await setup(4);
    await sendBackGroup(s.stores, "g", { by: SAM, reason: "Delivered?", at });
    for (const id of s.ids) expect((await edit(s, id, current(await s.review(id)).content)).ok).toBe(true);
    expect((await s.review("r1")).versions).toHaveLength(2);
    expect(code(await openGroup(s.stores, { ...ASK, id: "g2", requests: s.ids, claim: s.claim }))).toBe("too-few");
  });
  it("unticking sampled items doesn't skip them, and an opened extra needs an answer too", async () => {
    const s = await setup(), p = picked(await s.g()), rest = await others(s);
    expect(code(await approve(s, SAM, rest))).toBe("sample");
    await doSample(s);
    await open(s, rest[0]);
    expect(code(await approve(s, SAM, rest.slice(1)))).toBe("sample");
    await answer(s, rest[0]);
    expect((await approve(s, SAM, rest)).ok).toBe(true);
    expect((await s.view()).record).toBe(`Sam Reyes signed 5 refunds, ${totalOf((await s.g()).items.filter((i) => rest.includes(i.id)))} in total, and opened 4`);
    expect((await s.view()).left.map((l) => l.reason)).toEqual(p.map(() => "Sam Reyes took it out"));
  });
  it("no answering without opening, no approving without answering, and no evidence means no answer", async () => {
    const s = await setup(), [p] = picked(await s.g());
    expect(code(await answer(s, p))).toBe("not-opened");
    expect(code(await openItem(s.stores, "g", { by: SAM, item: p, at, evidence: () => { throw new Error("feed down"); } }))).toBe("no-evidence");
    expect(code(await openItem(s.stores, "g", { by: SAM, item: p, at, evidence: () => [] }))).toBe("no-evidence");
    expect(code(await answer(s, p))).toBe("not-opened");
    await open(s, p);
    expect(code(await answer(s, p, "looks-fine"))).toBe("sample");
    expect(await approve(s)).toMatchObject({ code: "sample", reason: "Open and answer the 3 refunds picked at random first." });
  });
  it("opening it again with different evidence clears the old answer", async () => {
    const s = await setup(), [p] = picked(await s.g());
    await doSample(s); await open(s, p); // same evidence: the answer stays
    expect((await s.view()).sample.every((x) => x.answer)).toBe(true);
    await openItem(s.stores, "g", { by: SAM, item: p, at, evidence: () => [{ label: "Carrier", value: "Delivered" }] });
    expect(code(await approve(s))).toBe("sample");
  });
  it("a value missing from the evidence says so", async () => {
    const s = await setup(), [p] = picked(await s.g());
    await openItem(s.stores, "g", { by: SAM, item: p, at, evidence: () => [{ label: "Signed for", value: null as unknown as string }] });
    expect((await s.view()).sample[0].evidence).toEqual([{ label: "Signed for", value: "Not logged" }]);
  });
  it("a request the person opened themselves is marked as chosen, and isn't counted as picked at random", async () => {
    const s = await setup(), [extra] = await others(s);
    await open(s, extra);
    const v = await s.view();
    expect(v.sample.filter((x) => x.chosen).map((x) => x.id)).toEqual([extra]);
    expect(v.sample.filter((x) => !x.chosen)).toHaveLength(3);
    expect(await approve(s)).toMatchObject({ code: "sample", reason: "Open and answer 4 more first." });
  });
  it("each person answers for themselves, on the same sample, without seeing the other's answers", async () => {
    const s = await setup();
    await doSample(s, DANA);
    const v = await s.view(SAM);
    expect(v.sample.map((x) => x.id)).toEqual((await s.view(DANA)).sample.map((x) => x.id));
    expect(v.sample.every((x) => !x.answer && !x.evidence)).toBe(true);
    expect(JSON.stringify(v.answers)).not.toContain("fits");
    expect(code(await approve(s, SAM))).toBe("sample");
    expect((await approve(s, DANA)).ok).toBe(true);
  });
  it("every item is equally likely to be picked", async () => {
    const seen = new Map<string, number>();
    for (let i = 0; i < 600; i++) for (const id of picked(await (await setup(6, { open: 2 })).g())) seen.set(id, (seen.get(id) ?? 0) + 1);
    for (const n of seen.values()) { expect(n).toBeGreaterThan(130); expect(n).toBeLessThan(270); } // 200 expected, more than 6 standard deviations
    expect(seen.size).toBe(6);
  });
  it("only a signed-in person can do any of it", async () => {
    const s = await setup(), bot = { kind: "agent", name: "Bot", id: "b" } as unknown as Signer, p = picked(await s.g())[0];
    for (const by of [bot, { ...SAM, id: "" }]) for (const r of [await open(s, p, by), await answer(s, p, "lost", by), await approve(s, by), await sendBackGroup(s.stores, "g", { by, at, reason: "x" }), await splitGroup(s.stores, "g", { by, at })]) expect(code(r)).toBe("not-a-person");
  });
});

describe("a wrong one stops the group", () => {
  for (const value of ["delivered", "cant-tell"]) it(`“${value}” stops it for everyone, for good`, async () => {
    const s = await setup(), p = picked(await s.g());
    await doSample(s, DANA);
    await open(s, p[0]); await answer(s, p[0], value);
    expect((await s.view(DANA)).state).toBe("stopped");
    expect((await s.view(DANA)).stopped).toContain("Sam Reyes");
    expect(code(await answer(s, p[0], "lost"))).toBe("stopped");
    for (const by of [SAM, DANA]) expect(code(await approve(s, by))).toBe("stopped");
    expect(code(await run(s))).toBe("sample");
  });
  it("an answer can be corrected from fitting to not fitting", async () => {
    const s = await setup(), p = picked(await s.g());
    await doSample(s); await answer(s, p[0], "delivered");
    expect((await s.view()).state).toBe("stopped");
  });
  for (const what of ["reject", "back"] as const) it(`turning a sampled request down on its own (${what}) stops the group too, even after the agent changes it`, async () => {
    const s = await setup(), p = picked(await s.g());
    await open(s, p[0]); await alone(s, p[0], SAM, what);
    expect((await s.view()).state).toBe("stopped");
    if (what === "back") { await edit(s, p[0], refund(1, { title: "New" })); expect((await s.view()).state).toBe("stopped"); }
    expect(code(await approve(s))).toBe("stopped");
  });
  it("then it can be sent back with a reason, or split", async () => {
    const a = await setup(4), b = await setup(4);
    for (const s of [a, b]) { const p = picked(await s.g()); await open(s, p[0]); await answer(s, p[0], "delivered"); }
    expect(code(await sendBackGroup(a.stores, "g", { by: SAM, reason: "  ", at }))).toBe("empty");
    await sendBackGroup(a.stores, "g", { by: SAM, reason: "One was delivered", at });
    for (const id of a.ids) expect(status(await a.review(id), at).state).toBe("sent-back");
    expect(await a.view()).toMatchObject({ state: "sent-back", reason: "One was delivered", unsaved: 0 });
    expect(code(await run(a))).toBe("sample");
    expect(code(await sendBackGroup(a.stores, "g", { by: DANA, reason: "Me too", at }))).toBe("closed");
    await splitGroup(b.stores, "g", { by: SAM, at });
    for (const id of b.ids) expect(status(await b.review(id), at).state).toBe("needs-review");
    expect((await alone(b, "r1", DANA, "sign")).ok).toBe(true);
    expect((await b.view()).state).toBe("split");
  });
});

describe("items that change while somebody is looking", () => {
  it("changed, expired, decided or deleted: it drops out with the reason, and isn't signed", async () => {
    const s = await setup(6, { open: 1, extra: [await make("soon", refund(70), { expiresAt: "2026-12-10T11:00:00Z" }), await make("mine", refund(71), { requestedBy: SAM })] });
    const free = (await others(s)).filter((x) => /^r/.test(x));
    await edit(s, free[0], refund(1, { amount: { value: 999999, currency: "USD" } }));
    await alone(s, free[1], DANA, "sign"); await alone(s, free[2], DANA, "reject");
    const later = "2026-12-10T12:00:00Z", v = await s.view(SAM, later);
    const why = Object.fromEntries(v.left.map((l) => [l.id, l.reason]));
    expect(why).toEqual({ [free[0]]: "It changed", [free[1]]: "Dana Okafor signed it on its own", [free[2]]: "Dana Okafor rejected it", soon: "It expired", mine: "You asked for it, so someone else has to sign it" });
    for (const x of v.sample) { await openItem(s.stores, "g", { by: SAM, item: x.id, at: later, evidence: () => [{ label: "Carrier", value: "Lost" }] }); await answerItem(s.stores, "g", { by: SAM, item: x.id, answer: "lost", at: later }); }
    expect((await signGroup(s.stores, "g", { by: SAM, items: s.ids, at: later })).ok).toBe(true); // a stale screen still lists all 8
    const end = await s.view(SAM, later);
    expect(end).toMatchObject({ state: "signed", unsaved: 0 });
    expect((await s.g()).events.findLast((e) => e.type === "approved")).toMatchObject({ ids: end.items.map((i) => i.id) });
    expect(end.items).toHaveLength(3);
    expect(end.record).toContain("Sam Reyes signed 3 refunds,");
    expect(status(await s.review("mine"), later).signatures).toHaveLength(0);
  });
  it("a sampled item that leaves is replaced at random, once, for everyone; an answer already given still counts", async () => {
    const s = await setup(), p = picked(await s.g());
    await doSample(s, SAM);
    await edit(s, p[0], refund(1, { title: "Changed" }));
    const [a, b] = await Promise.all([s.view(DANA), s.view(DANA)]);
    expect(a.sample.map((x) => x.id)).toEqual(b.sample.map((x) => x.id));
    expect(a.sample).toHaveLength(3);
    expect(picked(await s.g())).toHaveLength(4);
    expect(a.sample.map((x) => x.id)).not.toContain(p[0]);
    expect(code(await approve(s, DANA))).toBe("sample");
    expect((await approve(s, SAM)).ok).toBe(true);
    expect((await s.view()).items).toHaveLength(7);
  });
  it("nobody can skip a sampled item because another one left", async () => {
    const s = await setup(), p = picked(await s.g());
    await open(s, p[0]); await answer(s, p[0]);
    await edit(s, p[0], refund(1, { title: "Changed" }));
    await s.view();
    const extra = picked(await s.g())[3];
    for (const x of [p[2], extra]) { await open(s, x); await answer(s, x); } // three answers, but not p[1]
    expect(code(await approve(s))).toBe("sample");
  });
});

/** Runs `then` the first time this group is saved or a given request is saved. */
const hook = (store: ReviewStore, before: (r: Review, n: number) => unknown): ReviewStore => { let n = 0; return { load: store.load, save: async (r, e) => { await before(r, ++n); return store.save(r, e); } }; };

describe("things happening at once, and saves that fail", () => {
  it("Sam approves while Dana answers “Delivered”: one of them wins, never both", async () => {
    for (let i = 0; i < 20; i++) {
      const s = await setup(5), p = picked(await s.g());
      await doSample(s); await open(s, p[0], DANA);
      const [ok, stop] = await Promise.all(i % 2 ? [approve(s), answer(s, p[0], "delivered", DANA)] : [answer(s, p[0], "delivered", DANA), approve(s)].reverse() as [ReturnType<typeof approve>, ReturnType<typeof answer>]);
      expect([ok.ok, stop.ok].filter(Boolean)).toHaveLength(1);
      const signed = (await Promise.all(s.ids.map(s.review))).filter((r) => status(r, at).signatures.length).length;
      expect(signed).toBe(ok.ok ? 5 : 0);
    }
  });
  it("two people approve at once: one signature per request, all from the same person", async () => {
    const s = await setup(6);
    await doSample(s); await doSample(s, DANA);
    const r = await Promise.all([approve(s), approve(s, DANA), approve(s)]);
    const names = new Set((await Promise.all(s.ids.map(s.review))).flatMap((x) => x.events.flatMap((e) => (e.type === "signed" ? [e.signature.by.name] : []))));
    expect(names.size).toBe(1);
    expect(r.filter((x) => !x.ok).map(code)).toEqual(r.filter((x) => !x.ok).map(() => "closed"));
    for (const id of s.ids) expect((await s.review(id)).events.filter((e) => e.type === "signed")).toHaveLength(1);
  });
  it("an item changes while the signatures are being saved: the record counts only what was signed", async () => {
    const s = await setup(6, { open: 1 });
    await doSample(s);
    const slow: Stores = { groups: s.stores.groups, reviews: hook(s.stores.reviews, async (r, n) => { if (n === 1) await edit(s, s.ids.find((x) => x !== r.id)!, refund(1, { title: "Changed" })); }) };
    expect((await signGroup(slow, "g", { by: SAM, items: s.ids, at })).ok).toBe(true);
    const v = await s.view();
    expect(v.record).toContain("Sam Reyes signed 5 refunds");
    expect(v.left).toMatchObject([{ reason: "It changed" }]);
    expect(v.items).toHaveLength(5);
  });
  it("the server stops halfway: the screen says so, it can be finished, and nothing is signed or paid twice", async () => {
    const s = await setup(6);
    await doSample(s);
    let up = 3;
    const dying: Stores = { groups: s.stores.groups, reviews: { load: s.stores.reviews.load, save: (r, e) => { if (up-- <= 0) throw new Error("down"); return s.stores.reviews.save(r, e); } } };
    await signGroup(dying, "g", { by: SAM, items: s.ids, at });
    expect(await s.view()).toMatchObject({ state: "saving", unsaved: 3, record: expect.stringContaining("signed 3 refunds") });
    expect(code(await approve(s, DANA))).toBe("closed");
    await Promise.all([finishGroup(s.stores, "g", at), finishGroup(s.stores, "g", at), approve(s)]);
    expect(await s.view()).toMatchObject({ state: "signed", unsaved: 0, record: expect.stringContaining("signed 6 refunds") });
    const paid: string[] = [];
    await Promise.all([run(s, paid), run(s, paid), run(s, paid)]);
    expect(paid.sort()).toEqual([...s.ids].sort());
  });
  it("approved, then the store fails, then a sampled request is rejected: that one doesn't run, the others do, because the approval came first", async () => {
    const s = await setup(5), [p] = picked(await s.g()), paid: string[] = [];
    await doSample(s);
    const down: Stores = { groups: s.stores.groups, reviews: { load: s.stores.reviews.load, save: () => { throw new Error("down"); } } };
    expect((await signGroup(down, "g", { by: SAM, items: s.ids, at })).ok).toBe(true);
    expect(await s.view()).toMatchObject({ state: "saving", unsaved: 5 });
    expect((await alone(s, p, DANA, "reject")).ok).toBe(true);
    await run(s, paid);
    expect(paid.sort()).toEqual(s.ids.filter((x) => x !== p).sort());
    expect(status(await s.review(p), at)).toMatchObject({ state: "rejected", signatures: [] });
    expect(await s.view()).toMatchObject({ state: "signed", unsaved: 0, left: [{ id: p, reason: "Dana Okafor rejected it" }], record: expect.stringContaining("Sam Reyes signed 4 refunds") });
    const before = await setup(5), [q] = picked(await before.g()); // the same rejection first: the whole group stops
    await doSample(before); await alone(before, q, DANA, "reject");
    expect(code(await approve(before))).toBe("stopped");
  });
  it("finishing days later doesn't sign a request that expired meanwhile", async () => {
    const s = await setup(2, { open: 1, extra: [await make("soon", refund(70), { expiresAt: "2026-12-10T11:00:00Z" })] });
    await doSample(s);
    const down: Stores = { groups: s.stores.groups, reviews: { load: s.stores.reviews.load, save: () => { throw new Error("down"); } } };
    await signGroup(down, "g", { by: SAM, items: s.ids, at });
    await finishGroup(s.stores, "g", "2026-12-13T10:00:00Z");
    expect(status(await s.review("soon"), at).signatures).toHaveLength(0);
    expect((await s.view(SAM, "2026-12-13T10:00:00Z")).left).toMatchObject([{ id: "soon", reason: "It expired" }]);
  });
  it("one refund fails: it has its own result, the others run, and running again pays nobody twice", async () => {
    const s = await setup(5);
    await doSample(s); await approve(s);
    const paid: string[] = [], r = await run(s, paid, "r2");
    expect(r.ok && r.results.filter((x) => !x.ok)).toEqual([{ id: "r2", ok: false, reason: "The card is closed" }]);
    expect((await s.view()).items.find((i) => i.id === "r2")).toMatchObject({ state: "not-executed", note: "The card is closed" });
    await run(s, paid);
    expect(paid).toHaveLength(4);
  });
  it("the server stops after paying, before recording it: it isn't paid again, and the result says so", async () => {
    const s = await setup(3);
    await doSample(s); await approve(s); s.claim("r1"); // r1 was paid, and then the server went down
    const paid: string[] = [], r = await run(s, paid);
    expect(paid).toEqual(["r2", "r3"]);
    expect(r.ok && r.results[0]).toMatchObject({ id: "r1", ok: false, reason: expect.stringContaining("already ran, or it's running now") });
  });
  it("a request that changes after it was signed doesn't run, and says why", async () => {
    const s = await setup(4);
    await doSample(s); await approve(s); await edit(s, "r1", refund(1, { title: "Changed" }));
    const paid: string[] = []; await run(s, paid);
    expect(paid).toEqual(["r2", "r3", "r4"]);
    expect((await s.view()).items.find((i) => i.id === "r1")!.note).toBe("It changed after it was signed, so it won’t run");
  });
  it("the same group is made twice at the same moment: one group, one sample", async () => {
    const reviews = await Promise.all(Array.from({ length: 8 }, (_, i) => make(`r${i}`, refund(i)))), stores: Stores = { reviews: memoryStore(...reviews), groups: memoryGroups() }, claim = memoryClaims();
    const go = (id: string) => openGroup(stores, { ...ASK, id, requests: reviews.map((r) => r.id), claim });
    await Promise.all([go("g"), go("g"), go("g")]);
    expect((await stores.groups.load("g"))!.items).toHaveLength(8);
    const made = await Promise.all([go("a"), go("b")]);
    expect(made.map(code)).toEqual(["too-few", "too-few"]);
  });
  it("a request's own record says it was signed in a group, and whether it was opened", async () => {
    const s = await setup(4, { open: 1 }), [p] = picked(await s.g());
    await doSample(s); await approve(s);
    const meta = async (id: string) => viewFor(await s.review(id), DANA, at).history[0].meta;
    expect(await meta(p)).toBe("version 1 · 1 of 1 · in a group, opened");
    expect(await meta(s.ids.find((x) => x !== p)!)).toBe("version 1 · 1 of 1 · in a group, not opened");
  });
});

it("stress: 300 random mixes of people, changes and failing saves never break a rule", async () => {
  let seed = 7;
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {}); // runOnce() reports every failed save
  const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  for (let round = 0; round < 300; round++) {
    const s = await setup(5 + rnd(4), { open: 1 + rnd(3) }), paid: string[] = [];
    const flaky = <T extends { load: (id: string) => unknown; save: (x: never, e: number) => unknown }>(x: T): T => ({ ...x, load: async (id: string) => { for (let i = rnd(4); i--;) await null; const v = await x.load(id); return v && JSON.parse(JSON.stringify(v)); }, save: async (v: never, e: number) => { for (let i = rnd(4); i--;) await null; if (rnd(12) === 0) throw new Error("save failed"); return x.save(v, e); } });
    const bad: S = { ...s, stores: { reviews: flaky(s.stores.reviews), groups: flaky(s.stores.groups as GroupStore) } };
    const act = async () => {
      const by = rnd(2) ? SAM : DANA, id = s.ids[rnd(s.ids.length)], what = rnd(14);
      if (what < 5) { const v = (await groupView(bad.stores, "g", by, at)) as GroupView; const x = v.sample?.find((y) => !y.answer); if (x) { await open(bad, x.id, by); await answer(bad, x.id, rnd(12) ? "lost" : "delivered", by); } }
      else if (what < 8) await approve(bad, by, s.ids.filter(() => rnd(6)));
      else if (what < 10) await run(bad, paid, rnd(3) ? undefined : id);
      else if (what === 10) await edit(bad, id, refund(1, { title: `v${rnd(999)}` }));
      else if (what === 11) await alone(bad, id, by, rnd(2) ? "reject" : "sign");
      else if (what === 12) await finishGroup(bad.stores, "g", at);
      else if (!rnd(4)) await sendBackGroup(bad.stores, "g", { by, reason: "x", at });
    };
    for (let i = 0; i < 8; i++) await Promise.allSettled(Array.from({ length: 4 }, act));
    const g = await s.g(), d = g.events.filter((e) => ["approved", "sent-back", "split"].includes(e.type));
    expect(d.length).toBeLessThanOrEqual(1);
    expect(new Set(paid).size).toBe(paid.length);
    expect(new Set(picked(g)).size).toBe(picked(g).length);
    const yes = g.events.findIndex((e) => e.type === "approved"), e = g.events[yes];
    if (yes > -1) expect(g.events.some((x) => x.type === "answered" && x.value === "delivered")).toBe(false);
    for (const id of s.ids) {
      const inGroup = (await s.review(id)).events.flatMap((x) => (x.type === "signed" && x.signature.group ? [x.signature] : []));
      expect(inGroup.length).toBeLessThanOrEqual(1);
      for (const x of inGroup) { expect(e?.type === "approved" && e.ids.includes(id) && e.by.id === x.by.id).toBe(true); expect(x.covers.revision).toBe(1); }
    }
    if (e?.type === "approved") for (const x of e.opened) expect(g.events.slice(0, yes).some((y) => y.type === "answered" && y.id === x && y.by.id === e.by.id && y.value === "lost")).toBe(true);
  }
  quiet.mockRestore();
}, 30_000); // about 2 s alone; more when the machine is busy

it("the numbers are worked out", () => {
  const pct = (wrong: number) => [1, 2, 3, 4, 5].map((opened) => Math.round(chanceToNotice({ items: 11, wrong, opened }) * 100));
  expect(pct(1)).toEqual([9, 18, 27, 36, 45]);
  expect(pct(5)).toEqual([45, 73, 88, 95, 99]);
  expect(chanceToNotice({ items: 3, wrong: 1, opened: 9 })).toBe(1);
  expect(totalOf([{ amount: { value: 10, currency: "USD" } }, { amount: { value: 20, currency: "USD" } }])).toBe("$0.30");
  expect(totalOf([{ amount: { value: 500, currency: "JPY" } }])).toBe("¥500");
});

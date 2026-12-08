import { agent } from "@/registry/countersign/lib/decision";
import { authorize, current, givesAwayAnswer, memoryClaims, memoryStore, openReview, recordRun, reject, revise, runOnce, sendBack, sign, status, update, viewFor, type Outcome, type RequestContent, type Review, type ReviewStore, type Signer } from "@/registry/countersign/lib/review";
import { guarded } from "@/registry/countersign/lib/review-ai-sdk";

const SAM: Signer = { kind: "person", name: "Sam Reyes", id: "u-sam" }, DANA: Signer = { kind: "person", name: "Dana Okafor", id: "u-dana" };
const at = "2026-12-10T10:00:00Z", now = () => at;
const content = (memo: string, signatures: 1 | 2 = 1): RequestContent => ({ title: "Pay", action: { name: "pay", input: { amount: 48000, memo } }, facts: [{ label: "Memo", value: memo }], policy: { name: "p", signatures, risk: "normal" } });
const ok = (o: Outcome): Review => { if (!o.ok) throw new Error(o.reason); return o.review; };
const s = (r: Review, by: Signer, revision = current(r).revision) => sign(r, { by, at, revision, fingerprint: r.versions[revision - 1].fingerprint });
const open = (c = content("a")) => openReview({ id: "INV", proposedBy: agent("Payables agent"), content: c, at });
const change = (r: Review, memo = "b", n: 1 | 2 = 1) => revise(r, { content: content(memo, n), by: "x", what: "Memo changed", at });
const stored = async (store: ReviewStore) => (await store.load("INV"))!;

/** A store where the first `n` readers all get their copy before any of them saves: people acting at the same moment. */
function atOnce(store: ReviewStore, n: number): ReviewStore {
  let waiting: (() => void)[] = [], reads = 0;
  return { save: store.save, load: async (id) => { const r = await store.load(id); if (++reads <= n) await new Promise<void>((go) => { waiting.push(go); if (reads === n) { waiting.forEach((w) => w()); waiting = []; } }); return r; } };
}

describe("a request runs once, whatever its version", () => {
  it("a change that lands during the first run can't start a second one", async () => {
    const claim = memoryClaims();
    const v1 = ok(s(await open(), SAM));
    expect((await authorize(v1, { now: at, load: () => content("a"), claim })).ok).toBe(true);
    const v2 = ok(s(ok(await change(v1)), SAM));
    expect(await authorize(v2, { now: at, load: () => content("b"), claim })).toMatchObject({ ok: false, code: "already-ran" });
  });
  it("a claim that forgets to answer true doesn't run", async () => {
    expect(await authorize(ok(s(await open(), SAM)), { now: at, load: () => content("a"), claim: (() => undefined) as never })).toMatchObject({ ok: false });
  });
  it("the outcome names the version that ran, and keeps everything that happened during the run", async () => {
    const store = memoryStore(ok(s(await open(), SAM)));
    const done = await runOnce(store, "INV", { load: () => content("a"), claim: memoryClaims(), now, describe: (x: string) => x, run: async () => {
      ok(await update(store, "INV", (r) => change(r))); // the data changes while the bank is busy,
      ok(await update(store, "INV", (r) => s(r, DANA))); // somebody signs the new version…
      return "Paid";
    } });
    expect(done).toEqual({ ok: true, output: "Paid" });
    const r = await stored(store);
    expect(r.events.map((e) => e.type)).toEqual(["proposed", "signed", "changed", "signed", "executed"]);
    expect(viewFor(r, SAM, at)).toMatchObject({ state: "executed", revision: 1, outcome: "Paid", content: { facts: [{ value: "a" }] }, signatures: [{ name: "Sam Reyes" }], voided: [{ name: "Dana Okafor", revision: 2 }] });
    expect(await change(r, "c")).toMatchObject({ ok: false, code: "closed" });
  });
  it("a rejection during the run doesn't hide that it ran, and isn't lost either", async () => {
    const store = memoryStore(ok(s(await open(), SAM)));
    await runOnce(store, "INV", { load: () => content("a"), claim: memoryClaims(), now, run: async () => { ok(await update(store, "INV", (r) => change(r))); ok(await update(store, "INV", (r) => reject(r, { by: DANA, at, revision: 2 }))); } });
    const r = await stored(store);
    expect(status(r, at).state).toBe("executed");
    expect(viewFor(r, SAM, at).history.map((h) => h.text)).toContain("Rejected by Dana Okafor");
  });
  it("the first outcome stands", async () => {
    const r = ok(recordRun(ok(s(await open(), SAM)), { revision: 1, at, result: "Paid" }));
    expect(ok(recordRun(r, { revision: 1, at, error: "late error" }))).toBe(r);
    expect(recordRun(await open(), { revision: 7, at, result: "Paid" })).toMatchObject({ ok: false, code: "not-found" });
  });
  it("records a failure, throws the action's own error, and doesn't run again", async () => {
    const store = memoryStore(ok(s(await open(), SAM))), claim = memoryClaims(), run = vi.fn(() => { throw new Error("Card closed"); });
    const go = () => runOnce(store, "INV", { load: () => content("a"), claim, now, run });
    await expect(go()).rejects.toThrow("Card closed");
    expect(viewFor(await stored(store), SAM, at)).toMatchObject({ state: "not-executed", outcome: "Card closed" });
    expect(await go()).toMatchObject({ ok: false, code: "already-ran" });
    expect(run).toHaveBeenCalledTimes(1);
  });
  it("if it ran but the outcome can't be saved, it still says it ran, and tells you", async () => {
    const good = memoryStore(ok(s(await open(), SAM))), onUnsaved = vi.fn();
    const execute = guarded({ store: { load: good.load, save: () => { throw new Error("Database down"); } }, id: () => "INV", load: () => content("a"), claim: memoryClaims(), now, run: () => "Paid", describe: () => { throw new Error("bad wording"); }, onUnsaved });
    expect(await execute({}, { toolCallId: "x" })).toBe("Paid");
    expect(onUnsaved).toHaveBeenCalledWith(expect.objectContaining({ id: "INV", revision: 1, outcome: "Done" }));
  });
});

describe("two people act at the same moment", () => {
  const race = async (n: 1 | 2, a: (r: Review) => Outcome | Promise<Outcome>, b: (r: Review) => Outcome | Promise<Outcome>) => { const store = memoryStore(await open(content("a", n))), both = atOnce(store, 2); const r = await Promise.all([update(both, "INV", a), update(both, "INV", b)]); return { r, state: status(await stored(store), at) }; };
  const no = (r: Review) => reject(r, { by: DANA, at, revision: 1 }), yes = (by: Signer) => (r: Review) => s(r, by, 1);

  it("reject against sign: the rejection stands when it's saved first", async () => {
    const { r, state } = await race(1, no, yes(SAM));
    expect(r[1]).toMatchObject({ ok: false, code: "closed", reason: "This request is already rejected." });
    expect(state.state).toBe("rejected");
  });
  it("sign against reject: with one signature needed the approval was first, and Dana is told; with two, the rejection wins", async () => {
    const one = await race(1, yes(SAM), no);
    expect(one.r[1]).toMatchObject({ ok: false, code: "too-late" });
    expect(one.state.state).toBe("approved");
    expect((await race(2, yes(SAM), no)).state.state).toBe("rejected");
  });
  it("two signatures at once: both are kept", async () => {
    const { r, state } = await race(2, yes(SAM), yes(DANA));
    expect(r.every((x) => x.ok)).toBe(true);
    expect(state).toMatchObject({ state: "approved", signatures: [{ by: SAM }, { by: DANA }] });
  });
  it("the same person twice at once: one signature", async () => {
    const { r, state } = await race(2, yes(SAM), yes(SAM));
    expect(r[1]).toMatchObject({ ok: false, code: "already-signed" });
    expect(state.signatures).toHaveLength(1);
  });
  it("a change against a signature: the signature never covers the new version, whichever is first", async () => {
    const first = await race(1, (r) => change(r), async (r) => { await new Promise((go) => setTimeout(go, 30)); return yes(SAM)(r); }); // making a version is async, so let it save first
    expect(first.r[1]).toMatchObject({ ok: false, code: "old-version" });
    const second = await race(1, yes(SAM), (r) => change(r));
    expect(second.r.every((x) => x.ok)).toBe(true);
    for (const x of [first, second]) expect(x.state).toMatchObject({ state: "needs-review", signatures: [] });
  });
  it("sent back against a signature: nothing runs", async () => {
    expect((await race(1, (r) => sendBack(r, { by: DANA, at, revision: 1, question: "Why?" }), yes(SAM))).state.state).toBe("sent-back");
  });
  it("gives up without saving when the store is always busy, and says when there's no request", async () => {
    const r = await open(), save = vi.fn(() => false);
    expect(await update({ load: () => r, save }, "INV", yes(SAM), 3)).toMatchObject({ ok: false, code: "busy" });
    expect(save).toHaveBeenCalledTimes(3);
    expect(await update(memoryStore(), "INV", yes(SAM))).toMatchObject({ ok: false, code: "not-found" });
    expect(memoryStore(r).save(r, 0)).toBe(false); // a new request can't replace one with the same id
  });
});

describe("a coincidence in real data can't stop a request", () => {
  const accounts = [{ value: "2096", label: "Ending 2096" }, { value: "4410", label: "Ending 4410" }];
  const pay = (x: Partial<RequestContent>, choices = accounts): RequestContent => ({ ...content("a", 2), policy: { name: "p", signatures: 2, risk: "high" }, keyFact: { question: "Which account?", value: "4410", choices }, ...x });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  beforeEach(() => warn.mockClear());

  it.each([
    ["an invoice called INV-4410", pay({ facts: [{ label: "Invoice", value: "INV-4410" }] }), false],
    ["an amount with the same digits", pay({ title: "Pay $4,410.00", facts: [{ label: "Amount", value: "4410" }] }), false],
    ["a longer number that starts the same", pay({ title: "Pending 44101" }), false],
    ["a supplier with one account on file", pay({}, [accounts[1]]), false],
    ["a supplier named like a label", pay({ title: "Pay Main Street Bakery" }, [{ value: "1", label: "Savings" }, { value: "4410", label: "Main" }]), true],
  ])("%s", async (_name, c, warns) => { await expect(open(c)).resolves.toBeDefined(); expect(warn).toHaveBeenCalledTimes(warns ? 1 : 0); });

  it("still catches the real mistake, in development and in your own tests", async () => {
    expect(givesAwayAnswer(pay({ title: "Pay the account ending 4410" }))).toContain("the title");
    expect(givesAwayAnswer(pay({ consequence: "It goes to “Ending 4410”." }))).toContain("the consequence");
    const bad = pay({ facts: [{ label: "Account", value: "Ending 4410" }] });
    expect(givesAwayAnswer(bad)).toBe("the answer to “Which account?” is already in Account. If that's a fact, mark it key: true.");
    await open(bad);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("mark it key: true"));
    expect(givesAwayAnswer(pay({ facts: [{ label: "Account", value: "Ending 4410", key: true }] }))).toBeNull();
  });
});

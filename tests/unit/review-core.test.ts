import { createHash, randomUUID } from "node:crypto";
import { authorize, canonical, current, fingerprint, memoryClaims, openReview, recordRun, reject, revise, sendBack, sign, status, viewFor, withdraw, type Outcome, type RequestContent, type Review, type Signer } from "@/registry/countersign/lib/review";
import { agent, check } from "@/registry/countersign/lib/decision";

// A signature says who signed, what they were shown, and what it covers.

const SAM: Signer = { kind: "person", name: "Sam Reyes", id: "u-sam" };
const DANA: Signer = { kind: "person", name: "Dana Okafor", id: "u-dana" };
const PRIYA: Signer = { kind: "person", name: "Priya Nair", id: "u-priya" };
const T = (m: number) => `2026-12-10T14:${String(m).padStart(2, "0")}:00Z`;

const ACCOUNTS = [{ value: "acc-2096", label: "Ending 2096" }, { value: "acc-4410", label: "Ending 4410" }];
const content = (account = "acc-4410", extra: Partial<RequestContent> = {}): RequestContent => ({
  title: "Pay $48,000.00 to Ostrel Packaging",
  action: { name: "payments.send", input: { supplier_id: "sup_118", invoice: "INV-2207" } }, // the input never names the account
  facts: [{ label: "Amount", value: "$48,000.00" }, { label: "Account", value: account, key: true }],
  policy: { name: "Payments over $25,000", signatures: 2, risk: "high" },
  keyFact: account === "acc-7731"
    ? { question: "Which account should this pay?", value: account, choices: ACCOUNTS, changed: { title: "The bank account changed", from: "ending 4410", to: "ending 7731", source: "From an email. Never paid before.", question: "This account is new. How was it confirmed?", confirmations: [{ value: "no", label: "Not confirmed", confirms: false }, { value: "phone", label: "Called the number on file", confirms: true }] } }
    : { question: "Which account should this pay?", value: account, choices: ACCOUNTS },
  ...extra,
});
const open = (c = content(), o: Partial<Parameters<typeof openReview>[0]> = {}) => openReview({ id: "pay-INV-2207", proposedBy: agent("Payables agent"), requestedBy: PRIYA, expiresAt: T(50), content: c, at: T(0), ...o });
const ok = (o: Outcome): Review => { if (!o.ok) throw new Error(`${o.code}: ${o.reason}`); return o.review; };
const s = (r: Review, by: Signer, m: number, answer: object = { picked: "acc-4410" }) => sign(r, { by, at: T(m), revision: current(r).revision, fingerprint: current(r).fingerprint, answer });
const both = async () => ok(s(ok(s(await open(), SAM, 1)), DANA, 2));
const run = (r: Review, o: Partial<Parameters<typeof authorize>[1]> = {}) => authorize(r, { now: T(5), load: () => content(), claim: memoryClaims(), ...o });
const change = async (r: Review, c = content("acc-7731"), m = 3) => ok(await revise(r, { content: c, by: "Supplier record", what: "Bank account changed", at: T(m) }));

describe("fingerprint", () => {
  it("is SHA-256 of the sorted content, whatever the key order", async () => {
    const c = content();
    const shuffled = JSON.parse(JSON.stringify(c, Object.keys(JSON.parse(JSON.stringify(c))).reverse().concat("name", "input", "invoice", "supplier_id", "value", "label", "key", "signatures", "risk", "question", "choices"))) as RequestContent;
    expect(await fingerprint("r", shuffled)).toBe(await fingerprint("r", c));
    expect(await fingerprint("r", c)).toBe(createHash("sha256").update(canonical({ id: "r", content: c })).digest("hex"));
  });
  it("changes when any part of what's shown, or the request id, changes", async () => {
    const base = await fingerprint("r", content());
    for (const x of [{ title: "Pay $48,000.01 to Ostrel Packaging" }, { consequence: "c" }, { facts: [] }, { action: { name: "payments.send", input: { supplier_id: "sup_119", invoice: "INV-2207" } } }, { policy: { name: "Payments over $25,000", signatures: 1 as const, risk: "high" as const } }]) expect(await fingerprint("r", content("acc-4410", x))).not.toBe(base);
    expect(await fingerprint("other", content())).not.toBe(base);
  });
  it("refuses values JSON would quietly lose", () => {
    for (const bad of [new Date(), NaN, Infinity, () => 1, new Map(), 1n, [undefined], Symbol("x")]) expect(() => canonical({ bad })).toThrow();
  });
});

describe("you sign what you were shown", () => {
  it("a changed request voids every signature, even when the tool input is the same", async () => {
    const r = await change(ok(s(await open(), SAM, 1)));
    expect(r.versions[0].content.action).toEqual(r.versions[1].content.action);
    expect(status(r, T(4))).toMatchObject({ state: "needs-review", signatures: [], voided: [{ by: SAM }] });
  });
  it("changing back doesn't bring the old signature back", async () => {
    const r = await change(await change(ok(s(await open(), SAM, 1))), content(), 4);
    expect(current(r).fingerprint).toBe(r.versions[0].fingerprint);
    expect(current(r).revision).toBe(3);
    expect(status(r, T(5)).signatures).toEqual([]);
  });
  it("signing from an old screen is refused, with the reason", async () => {
    const first = await open();
    const r = await change(first);
    expect(sign(r, { by: DANA, at: T(4), revision: 1, fingerprint: first.versions[0].fingerprint, answer: { picked: "acc-4410" } })).toMatchObject({ ok: false, code: "old-version", reason: "You were looking at version 1. The request is now at version 2." });
  });
  it("an update that changes nothing on screen keeps the signatures", async () => {
    const r = ok(s(await open(), SAM, 1));
    expect(ok(await revise(r, { content: content(), by: "x", what: "y", at: T(2) }))).toBe(r);
  });
  it("later changes to the caller's object don't reach the stored version", async () => {
    const c = content(); const r = await open(c); c.title = "Something else";
    expect(current(r).content.title).toBe("Pay $48,000.00 to Ostrel Packaging");
  });
});

describe("a second signature comes from a different person", () => {
  it("one signature isn't an approval; two are", async () => {
    const one = ok(s(await open(), SAM, 1));
    expect(status(one, T(2))).toMatchObject({ state: "needs-review", needed: 2 });
    expect(status(ok(s(one, DANA, 2)), T(3)).state).toBe("approved");
  });
  it("refuses the same person twice, the person who asked, and anyone without an id", async () => {
    const one = ok(s(await open(), SAM, 1));
    expect(s(one, SAM, 2)).toMatchObject({ code: "already-signed", reason: "Sam Reyes has already signed. The second signature has to come from someone else." });
    expect(s(one, { ...SAM, name: "Samuel R." }, 2)).toMatchObject({ code: "already-signed" }); // same id, new name
    expect(s(one, PRIYA, 2)).toMatchObject({ code: "requester" });
    expect(s(one, { ...DANA, id: "" }, 2)).toMatchObject({ code: "no-id" });
  });
  it("only a person signs, rejects or sends back, even from JavaScript", async () => {
    const r = await open();
    for (const by of [{ ...agent("Payables agent"), id: "a" }, { ...check("Payment policy"), id: "c" }, null, "Sam"]) {
      expect(s(r, by as unknown as Signer, 1)).toMatchObject({ code: "not-a-person" });
      expect(reject(r, { by: by as unknown as Signer, at: T(1), revision: 1 })).toMatchObject({ code: "not-a-person" });
      expect(sendBack(r, { by: by as unknown as Signer, at: T(1), revision: 1, question: "q" })).toMatchObject({ code: "not-a-person" });
    }
  });
  it("the first signer can withdraw until the second signs, then sign again", async () => {
    const one = ok(s(await open(), SAM, 1));
    const none = ok(withdraw(one, { by: SAM, at: T(2), revision: 1 }));
    expect(status(none, T(3)).signatures).toEqual([]);
    expect(withdraw(none, { by: SAM, at: T(3), revision: 1 })).toMatchObject({ code: "nothing-to-withdraw" });
    expect(withdraw(one, { by: DANA, at: T(2), revision: 1 })).toMatchObject({ code: "nothing-to-withdraw" });
    expect(status(ok(s(none, SAM, 4)), T(5)).signatures).toHaveLength(1);
    expect(withdraw(await both(), { by: SAM, at: T(3), revision: 1 })).toMatchObject({ code: "too-late" });
  });
  it("the second person can reject it; the first signature stays in the history", async () => {
    const r = ok(reject(ok(s(await open(), SAM, 1)), { by: DANA, at: T(2), revision: 1, reason: " Wrong invoice " }));
    expect(status(r, T(3))).toMatchObject({ state: "rejected", closed: true });
    expect(viewFor(r, DANA, T(3)).history.map((h) => h.text)).toEqual(["Rejected by Dana Okafor", "Sam Reyes signed", "Proposed by Payables agent"]);
    expect(await run(r)).toMatchObject({ ok: false, code: "closed" });
    expect(s(r, DANA, 4)).toMatchObject({ code: "closed" });
  });
  it("nobody in time: it expires, and one signature is never enough", async () => {
    const r = ok(s(await open(), SAM, 1));
    expect(status(r, T(50)).state).toBe("expired");
    expect(s(r, DANA, 51)).toMatchObject({ code: "expired", reason: "This request has expired. Nothing ran." });
    expect(await run(await both(), { now: T(50) })).toMatchObject({ code: "expired" });
  });
});

it("an unreadable date never means 'no expiry'", async () => {
  await expect(open(content(), { expiresAt: "next Friday-ish" })).rejects.toThrow("isn't a date");
  expect(await run(await both(), { now: "whenever" })).toMatchObject({ code: "expired" });
});

describe("the key fact", () => {
  it("needs an answer that matches, or 'not sure'", async () => {
    const r = await open();
    expect(s(r, SAM, 1, {})).toMatchObject({ code: "key-fact" });
    expect(s(r, SAM, 1, { picked: "acc-2096" })).toMatchObject({ code: "key-fact", reason: "The answer doesn't match the request, so nothing was signed." });
    expect(s(r, SAM, 1, { picked: "not-sure" }).ok).toBe(true);
    expect(status(ok(s(r, SAM, 1, { picked: "acc-4410", firstPick: "acc-2096" })), T(2)).signatures[0].answer).toEqual({ picked: "acc-4410", firstPick: "acc-2096" });
  });
  it("when it's new, matching isn't enough: it has to be confirmed, and the answer is saved", async () => {
    const r = await change(await open());
    expect(s(r, DANA, 4, { picked: "acc-7731" })).toMatchObject({ code: "key-fact" });
    expect(s(r, DANA, 4, { picked: "not-sure" })).toMatchObject({ code: "key-fact" });
    expect(s(r, DANA, 4, { confirmation: "no" })).toMatchObject({ code: "not-confirmed" });
    const signed = ok(s(r, DANA, 4, { confirmation: "phone" }));
    expect(viewFor(signed, DANA, T(5)).signatures).toEqual([{ name: "Dana Okafor", at: T(4), confirmation: "Called the number on file" }]);
  });
  it("developer mistakes throw when the request is made", async () => {
    await expect(open(content("acc-4410", { keyFact: undefined }))).rejects.toThrow("needs a keyFact");
    await expect(open(content("acc-4410", { title: "Pay the account ending 4410" }))).rejects.toThrow("is the answer to");
    await expect(open(content("acc-4410", { facts: [{ label: "Account", value: "Ending 4410" }] }))).rejects.toThrow("Mark that fact key: true");
    await expect(open(content("acc-4410", { keyFact: { question: "q", value: "acc-4410", choices: [ACCOUNTS[1]] } }))).rejects.toThrow("at least one real alternative");
    const k = content("acc-7731").keyFact!;
    await expect(open(content("acc-7731", { keyFact: { ...k, changed: { ...k.changed!, confirmations: [k.changed!.confirmations[1]] } } }))).rejects.toThrow("Not confirmed");
  });
});

describe("send back", () => {
  it("isn't a rejection: it waits, and the answer is a new version that nobody has signed", async () => {
    const asked = ok(sendBack(ok(s(await open(), SAM, 1)), { by: DANA, at: T(2), revision: 1, question: "Who asked for this?" }));
    expect(status(asked, T(3))).toMatchObject({ state: "sent-back", closed: false });
    expect(s(asked, DANA, 3)).toMatchObject({ code: "waiting" });
    expect(await run(asked)).toMatchObject({ code: "waiting" });
    const back = ok(await revise(asked, { content: content(), by: "Payables agent", what: "Answered, no change", reply: "Priya asked for it.", at: T(4) }));
    expect(current(back).revision).toBe(2); // even when nothing changed
    expect(viewFor(back, DANA, T(5))).toMatchObject({ state: "needs-review", signed: 0, question: "Who asked for this?", reply: "Priya asked for it.", voided: [{ name: "Sam Reyes", revision: 1 }] });
  });
  it("needs a question", async () => expect(sendBack(await open(), { by: DANA, at: T(2), revision: 1, question: "  " })).toMatchObject({ code: "empty" }));
});

describe("authorize: a careless developer tries to break each rule", () => {
  it("runs the signed input once, frozen", async () => {
    const r = await run(await both());
    expect(r).toMatchObject({ ok: true, key: "pay-INV-2207:1", input: { supplier_id: "sup_118", invoice: "INV-2207" } });
    expect(() => { (r as { input: { invoice: string } }).input.invoice = "INV-1"; }).toThrow(TypeError);
  });
  it("with one signature", async () => expect(await run(ok(s(await open(), SAM, 1)))).toMatchObject({ code: "waiting", reason: "It has 1 of 2 signatures. Nothing ran." }));
  it("when the bank account behind the same input has changed", async () => expect(await run(await both(), { load: () => content("acc-7731") })).toMatchObject({ code: "changed" }));
  it("running an old version", async () => expect(await run(await change(await both()), { revision: 1 })).toMatchObject({ code: "old-version", reason: "Version 1 was replaced by version 2. Signatures for the old one don't count." }));
  it("running it twice, in a row or at the same moment", async () => {
    const r = await both(), claim = memoryClaims();
    const at = await Promise.all([run(r, { claim }), run(r, { claim }), run(r, { claim })]);
    expect(at.filter((x) => x.ok)).toHaveLength(1);
    expect(await run(recordRun(r, { at: T(6), result: "Paid" }))).toMatchObject({ code: "already-ran", reason: "This already ran. It won't run twice." });
    expect(await run(recordRun(r, { at: T(6), error: "Bank timeout" }))).toMatchObject({ code: "already-ran" });
  });
  it("a refusal doesn't use up the one run", async () => {
    const r = await both(), claim = memoryClaims();
    expect((await run(r, { claim, load: () => content("acc-7731") })).ok).toBe(false);
    expect((await run(r, { claim })).ok).toBe(true);
  });
  it("adding signed events by hand: an agent, the same person, the requester, an old version, a wrong fingerprint", async () => {
    const one = ok(s(await open(), SAM, 1)), covers = { requestId: one.id, revision: 1, fingerprint: current(one).fingerprint }, answer = { picked: "acc-4410" };
    const forged = [{ by: { ...agent("Payables agent"), id: "a" }, covers }, { by: SAM, covers }, { by: PRIYA, covers }, { by: DANA, covers: { ...covers, revision: 0 } }, { by: DANA, covers: { ...covers, fingerprint: randomUUID() } }, { by: DANA, covers: { ...covers, requestId: "other" } }, { by: DANA, covers, answer: {} }];
    for (const f of forged) expect(await run({ ...one, events: [...one.events, { type: "signed", at: T(2), signature: { at: T(2), answer, ...f } as never }] })).toMatchObject({ ok: false, code: "waiting" });
  });
  it("an old signature added again after a change", async () => {
    const r = await change(ok(s(await open(), SAM, 1))); const old = r.events[1];
    expect(status({ ...r, events: [...r.events, old, old] }, T(5)).signatures).toEqual([]);
  });
  it("editing the stored content under the signatures", async () => {
    const r = await both(); const v = r.versions[0], evil = { ...v.content, action: { name: "payments.send", input: { invoice: "INV-9999" } } };
    expect(await run({ ...r, versions: [{ ...v, content: evil }] }, { load: () => evil })).toMatchObject({ code: "changed" });
  });
});

describe("the second signer decides alone", () => {
  it("sees 1 of 2 signed, and no name anywhere in the data", async () => {
    const v = viewFor(ok(s(await open(), SAM, 1)), DANA, T(2));
    expect(v).toMatchObject({ signed: 1, needed: 2, signatures: [] });
    expect(v.history[0]).toMatchObject({ text: "1 of 2 signed", meta: "version 1" });
    expect(JSON.stringify(v)).not.toContain("Sam");
    expect(JSON.stringify(v)).not.toContain("u-sam");
  });
  it("doesn't learn the name from a withdrawal either", async () => {
    const v = viewFor(ok(withdraw(ok(s(await open(), SAM, 1)), { by: SAM, at: T(2), revision: 1 })), DANA, T(3));
    expect(JSON.stringify(v)).not.toContain("Sam");
  });
  it("sees the names once they've signed; voided signatures always show the name", async () => {
    expect(viewFor(await both(), DANA, T(3)).signatures.map((x) => x.name)).toEqual(["Sam Reyes", "Dana Okafor"]);
    expect(viewFor(await change(ok(s(await open(), SAM, 1))), DANA, T(4)).voided).toEqual([{ name: "Sam Reyes", at: T(1), revision: 1 }]);
  });
  it("tells the person who asked why they can't sign", async () => expect(viewFor(await open(), PRIYA, T(1)).blocked).toBe("You asked for this, so someone else has to sign it."));
});

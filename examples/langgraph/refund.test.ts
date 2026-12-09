// A refund that waits for a person, with the real LangGraph and a scripted model: no API key, no network.
// Run it and read the log: npm run example:langgraph
import { Annotation, Command, END, MemorySaver, START, StateGraph } from "@langchain/langgraph";
import { AIMessageChunk } from "@langchain/core/messages";
import { FakeStreamingChatModel } from "@langchain/core/utils/testing";
import { agent } from "@/registry/countersign/lib/decision";
import { current, memoryClaims, memoryStore, openReview, reject, runOnce, sign, update, type RequestContent, type ReviewStore, type Signer } from "@/registry/countersign/lib/review";
import { applyPermission, draftPermission, memoryPermissions, permissionsIn, signPermission, type PermissionStore } from "@/registry/countersign/lib/review-permission";
import { pausedOn, resumeFor, waitForPeople, type ReviewDecision } from "@/registry/countersign/lib/review-langgraph";

const say = (...t: unknown[]) => process.env.EXAMPLE && console.log(...t);
const SAM: Signer = { kind: "person", name: "Sam Reyes", id: "u-sam" };
const now = () => "2026-12-09T15:31:00.000Z";
const refund = (order: number, cents: number): RequestContent => ({ title: `Refund order ${order}`, action: { name: "refunds.issue", input: { order, cents } }, facts: [{ label: "Order", value: String(order) }, { label: "Amount", value: `$${(cents / 100).toFixed(2)}` }], policy: { name: "Refunds", signatures: 1, risk: "normal" }, check: { rule: "Parcel not delivered after 10 days", passed: true }, amount: { value: cents, currency: "USD" } });

/** The model asks to refund order 7712. Scripted: it says the same thing every time. (Tool calls go in `chunks`: given as `responses`, this fake model drops them.) */
const model = () => new FakeStreamingChatModel({ chunks: [new AIMessageChunk({ content: "", tool_call_chunks: [{ name: "issue_refund", args: JSON.stringify({ order: 7712, cents: 3850 }), id: "call-1", index: 0, type: "tool_call_chunk" }] })] });

const State = Annotation.Root({
  order: Annotation<number | undefined>(),
  cents: Annotation<number | undefined>(),
  requestId: Annotation<string | undefined>(),
  decision: Annotation<ReviewDecision | undefined>(),
  result: Annotation<string | undefined>(),
});

/** Your app: the review store, the claims, the payment side, and a count of anything that would reach a person or a bank. */
function app(o: { permissions?: PermissionStore; careless?: boolean } = {}) {
  const store: ReviewStore = memoryStore(), claim = memoryClaims(), refunded: string[] = [], notified: string[] = [];
  const graph = new StateGraph(State)
    .addNode("model", async () => {
      const call = (await model().invoke("Refund order 7712, it never arrived")).tool_calls![0];
      return { order: call.args.order as number, cents: call.args.cents as number };
    })
    // 1. Make the request. save(review, 0) does nothing if it's already there, so running again is safe.
    .addNode("propose", async (s) => {
      const id = `refund-${s.order}`;
      await store.save(await openReview({ id, proposedBy: agent("Refund agent"), content: refund(s.order!, s.cents!), at: now() }), 0);
      if (o.permissions) await applyPermission({ reviews: store, permissions: o.permissions }, id, "late", now(), "UTC");
      if (!o.careless) notified.push(id); // a side effect in a node that never pauses: it runs once
      return { requestId: id };
    })
    // 2. Pause. Nothing above waitForPeople(): LangGraph runs this node again from the top when it resumes.
    .addNode("review", async (s) => {
      if (o.careless) notified.push(s.requestId!); // the mistake: this runs again on resume
      return { decision: await waitForPeople(store, s.requestId!, { now }) };
    })
    // 3. Act through runOnce(): it checks your store again and claims the request, so it runs once.
    .addNode("act", async (s) => {
      if (s.decision!.state !== "approved") return { result: `Nothing ran: ${s.decision!.state}${s.decision!.reason ? ` (${s.decision!.reason})` : ""}` };
      const done = await runOnce(store, s.requestId!, { load: () => refund(s.order!, s.cents!), claim, now, permissions: o.permissions && permissionsIn(o.permissions), run: (input: { order: number }) => { refunded.push(`order ${input.order}`); return "ok"; }, describe: () => "Refunded $38.50" });
      return { result: done.ok ? "Refunded" : `Nothing ran: ${done.reason}` };
    })
    .addEdge(START, "model").addEdge("model", "propose").addEdge("propose", "review").addEdge("review", "act").addEdge("act", END)
    .compile({ checkpointer: new MemorySaver() });
  return { store, graph, refunded, notified, config: { configurable: { thread_id: "t1" } } };
}

describe("LangGraph example: a refund that waits for a person", () => {
  it("pauses, ignores a forged resume, and refunds once after Sam signs", async () => {
    const a = app();
    let out = await a.graph.invoke({}, a.config);
    expect(pausedOn(out)).toEqual(["refund-7712"]);
    expect(a.refunded).toEqual([]);
    say("1. The model asks to refund order 7712. The graph pauses on interrupt(), waiting for a person.");

    out = await a.graph.invoke(new Command({ resume: { state: "approved", by: "person" } }), a.config);
    expect(pausedOn(out)).toEqual(["refund-7712"]);
    expect(a.refunded).toEqual([]);
    say("2. Someone resumes it with “approved” written by hand. The store has no signature, so it pauses again.");

    await update(a.store, "refund-7712", (r) => sign(r, { by: SAM, at: now(), revision: 1, fingerprint: current(r).fingerprint }));
    const wake = resumeFor((await a.store.load("refund-7712"))!, now());
    expect(wake).toBeInstanceOf(Command);
    out = await a.graph.invoke(wake!, a.config);
    expect(out.result).toBe("Refunded");
    expect(a.refunded).toEqual(["order 7712"]);
    expect(a.notified).toEqual(["refund-7712"]);
    say("3. Sam signs. resumeFor() wakes the graph, runOnce() checks the store again and refunds once.");
  });

  it("a careless node that does something before the pause does it twice", async () => {
    const a = app({ careless: true });
    await a.graph.invoke({}, a.config);
    await update(a.store, "refund-7712", (r) => sign(r, { by: SAM, at: now(), revision: 1, fingerprint: current(r).fingerprint }));
    await a.graph.invoke(resumeFor((await a.store.load("refund-7712"))!, now())!, a.config);
    expect(a.notified).toEqual(["refund-7712", "refund-7712"]); // sent twice
    expect(a.refunded).toEqual(["order 7712"]); // runOnce() still refunds once
    say("4. A node that notifies before waitForPeople() notifies twice: LangGraph runs it again on resume. runOnce() still refunds once.");
  });

  it("a rejection reaches the graph, and nothing runs", async () => {
    const a = app();
    await a.graph.invoke({}, a.config);
    await update(a.store, "refund-7712", (r) => reject(r, { by: SAM, at: now(), revision: 1, reason: "The carrier says it was delivered" }));
    const out = await a.graph.invoke(resumeFor((await a.store.load("refund-7712"))!, now())!, a.config);
    expect(out.result).toBe("Nothing ran: rejected (The carrier says it was delivered)");
    expect(a.refunded).toEqual([]);
  });

  it("a standing permission approves it without a pause, and without a signature", async () => {
    let p = await draftPermission({ id: "late", terms: { title: "Late refunds under $50", action: "refunds.issue", rule: "Parcel not delivered after 10 days", limits: { uses: 50, currency: "USD", perUse: 5000, total: 50000 }, endsAt: "2027-01-08T09:12:00.000Z", owner: SAM }, by: "Sam Reyes", at: "2026-12-09T09:12:00.000Z" });
    p = (signPermission(p, { by: SAM, version: 1, fingerprint: p.versions[0].fingerprint, at: "2026-12-09T09:12:00.000Z" }) as { permission: typeof p }).permission;
    const a = app({ permissions: memoryPermissions(p) });
    const out = await a.graph.invoke({}, a.config);
    expect(pausedOn(out)).toEqual([]);
    expect(out.decision).toMatchObject({ state: "approved", by: "permission" });
    expect(a.refunded).toEqual(["order 7712"]);
    say("5. With the permission Late refunds under $50 signed, the graph doesn't pause. authorize() takes one use as it runs.");
  });

  it("a request nobody saved is a developer mistake, said plainly", async () => {
    await expect(waitForPeople(memoryStore(), "nope")).rejects.toThrow("Save it in an earlier node");
  });
});

describe("every Countersign status has a LangGraph answer", () => {
  it("open: keep waiting; decided: approved (by a person or a permission), rejected, sent back or expired", async () => {
    const { decisionOf } = await import("@/registry/countersign/lib/review-langgraph");
    const { sendBack } = await import("@/registry/countersign/lib/review");
    const r = await openReview({ id: "r", proposedBy: agent("Refund agent"), content: refund(1, 1000), at: now(), expiresAt: "2026-12-09T16:00:00.000Z" });
    const ok = <T,>(o: { ok: boolean; review?: T }) => o.review!;
    expect(decisionOf(r, now())).toBeNull();
    expect(decisionOf(ok(sign(r, { by: SAM, at: now(), revision: 1, fingerprint: current(r).fingerprint })), now())).toMatchObject({ state: "approved", by: "person" });
    expect(decisionOf(ok(reject(r, { by: SAM, at: now(), revision: 1, reason: "No" })), now())).toMatchObject({ state: "rejected", reason: "No" });
    expect(decisionOf(ok(sendBack(r, { by: SAM, at: now(), revision: 1, question: "Which order?" })), now())).toMatchObject({ state: "sent-back", reason: "Which order?" });
    expect(decisionOf(r, "2026-12-09T16:00:00.000Z")).toMatchObject({ state: "expired", by: null });
  });
});

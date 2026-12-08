import { agent } from "@/registry/countersign/lib/decision";
import { current, memoryClaims, memoryStore, openReview, type Fact, type RequestContent, type Review } from "@/registry/countersign/lib/review";
import { groupView, memoryGroups, openGroup, runGroup, signGroup, totalOf, type GroupView, type Stores } from "@/registry/countersign/lib/review-group";
import { newPayment, SAM } from "@/docs/demos/payment-data";

// Fictional orders, people and carrier records. Nothing is sent or saved.
export const REFUND_AT = "2026-12-10T15:29:00.000Z";
const RULE = "parcel not delivered";

/** Order, cents, and what the carrier really recorded. The app's rule couldn't see this: its tracking feed was down. */
const ALIKE: [number, number, "lost" | "returned" | "delivered", string][] = [
  [7701, 1800, "lost", "29 Nov"], [7702, 5300, "delivered", "1 Dec, 11:32"], [7704, 4900, "returned", "3 Dec"], [7706, 4200, "lost", "30 Nov"],
  [7707, 3150, "delivered", "2 Dec, 09:47"], [7708, 2900, "lost", "28 Nov"], [7710, 4400, "delivered", "1 Dec, 16:05"], [7711, 2750, "returned", "2 Dec"],
  [7713, 3850, "delivered", "2 Dec, 14:10"], [7714, 4600, "lost", "1 Dec"], [7716, 3400, "delivered", "30 Nov, 12:21"],
];
const APART: [number, number, string][] = [[7703, 18000, "3 times the usual amount"], [7709, 3800, "Second refund this month"], [7712, 2400, ""]];
const SIGNED_FOR: Record<number, string> = { 7702: "R. Moss", 7707: "Front desk", 7710: "J. Lind", 7713: "T. Alba", 7716: "Neighbour, no. 14" };

export const TOTAL = ALIKE.length;
export const DELIVERED = ALIKE.filter((a) => a[2] === "delivered").map((a) => `refund-${a[0]}`);
export const deliveredTotal = totalOf(ALIKE.filter((a) => a[2] === "delivered").map((a) => ({ amount: { value: a[1], currency: "USD" } })))!;

const content = (order: number, cents: number, checked = true): RequestContent => ({
  title: `Refund order ${order}`,
  action: { name: "refunds.issue", input: { order, cents } },
  facts: [{ label: "Order", value: String(order) }, { label: "Amount", value: totalOf([{ amount: { value: cents, currency: "USD" } }])! }, { label: "Reason", value: "“It never arrived”" }],
  policy: { name: "Refunds under $60", signatures: 1, risk: "normal" },
  check: checked ? { rule: RULE, passed: true } : undefined,
  amount: { value: cents, currency: "USD" },
});

/** The carrier's own record, looked up when the refund is opened. */
export function carrierRecord(review: Review): Fact[] {
  const [order, , what, when] = ALIKE.find((a) => `refund-${a[0]}` === review.id)!;
  return what === "delivered" ? [{ label: "Carrier", value: `Delivered ${when}` }, { label: "Signed for", value: SIGNED_FOR[order] }, { label: "Customer", value: "“It never arrived”" }]
    : what === "lost" ? [{ label: "Carrier", value: `Lost in transit, ${when}` }, { label: "Signed for", value: "Nobody" }, { label: "Customer", value: "“It never arrived”" }]
    : [{ label: "Carrier", value: `Returned to you, ${when}` }, { label: "Signed for", value: "Your warehouse" }, { label: "Customer", value: "“It never arrived”" }];
}

export type Refunds = { stores: Stores; claim: (key: string) => boolean; id: string; ids: string[] };

/** A new group each time. The 3 to open are picked by the browser's secure random source. */
export async function newRefunds(more: Review[] = [], slipIn = false): Promise<Refunds> {
  const refunds = await Promise.all([...ALIKE.map(([o, c]) => [o, content(o, c)] as const), ...APART.map(([o, c, why]) => [o, content(o, c, !!why)] as const)].sort((a, b) => a[0] - b[0]).map(([o, c]) => openReview({ id: `refund-${o}`, proposedBy: agent("Support agent"), content: c, at: REFUND_AT })));
  const stores: Stores = { reviews: memoryStore(...refunds, ...more), groups: memoryGroups() }, claim = memoryClaims(), ids = [...refunds, ...more].map((r) => r.id);
  await openGroup(stores, {
    id: "refunds-10-dec", rule: RULE, noun: { one: "refund", many: "refunds" }, open: 3, requests: slipIn ? ids : refunds.map((r) => r.id), claim, at: REFUND_AT,
    setApart: (r) => APART.find((a) => `refund-${a[0]}` === r.id)?.[2],
    question: "What does the carrier’s record say?",
    answers: [{ value: "lost", label: "Lost", fits: true }, { value: "returned", label: "Returned", fits: true }, { value: "delivered", label: "Delivered", fits: false }],
  });
  return { stores, claim, id: "refunds-10-dec", ids };
}

export async function refundsView(r: Refunds, me = SAM): Promise<GroupView> {
  const v = await groupView(r.stores, r.id, me, REFUND_AT);
  if ("ok" in v) throw new Error(v.reason);
  return v;
}

/** `closed`: an order whose card was closed, so that refund fails. */
export const runRefunds = (r: Refunds, closed?: string) => runGroup(r.stores, r.id, { load: async (id) => current((await r.stores.reviews.load(id))!).content, claim: r.claim, now: () => REFUND_AT, run: (_, ctx) => { if (ctx.key === closed) throw new Error("the card is closed"); return ctx.key; }, describe: () => "Refunded" });

// ---------- try to cheat: each one runs the real core on its own copy ----------
export const REFUND_CHEATS: { id: string; label: string; attempt: () => Promise<{ ok: boolean; reason?: string }> }[] = [
  { id: "skip", label: "Skip the sample", attempt: async () => { const r = await newRefunds(); return signGroup(r.stores, r.id, { by: SAM, items: r.ids.filter((x) => ALIKE.some((a) => `refund-${a[0]}` === x)), at: REFUND_AT }); } },
  { id: "slip", label: "Slip in $48,000", attempt: async () => { const pay = await newPayment(), r = await newRefunds([pay], true), g = (await r.stores.groups.load(r.id))!; return g.items.some((i) => i.id === pay.id) ? { ok: true } : { ok: false, reason: `The payment was set apart. ${g.apart.find((a) => a.id === pay.id)!.reason}.` }; } },
];

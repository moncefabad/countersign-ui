import { agent } from "@/registry/countersign/lib/decision";
import { current, memoryClaims, memoryStore, openReview, type RequestContent, type Review, type ReviewStore } from "@/registry/countersign/lib/review";
import { memoryPermissions, type PastRequest, type PermissionStore, type PermissionTerms } from "@/registry/countersign/lib/review-permission";
import { SAM } from "@/docs/demos/payment-data";

// Fictional orders, people and carrier records. Nothing is sent or saved. Story time: Friday 11 December, 18:02, the
// day after the 14 refunds (/demos/refunds), when the tracking feed had been down.
export const NOW = "2026-12-11T18:02:00.000Z";
export const RULE = "parcel not delivered"; // the same rule as the 14 refunds
export const at = (min: number) => new Date(Date.parse(NOW) + min * 60_000).toISOString();
const day = (d: number, h = 11) => new Date(Date.UTC(2026, 10, 12 + d, h, 14)).toISOString(); // d = 0 is 12 Nov

export const content = (order: number, cents: number, checked = true): RequestContent => ({
  title: `Refund order ${order}`,
  action: { name: "refunds.issue", input: { order, cents } },
  facts: [{ label: "Order", value: String(order) }, { label: "Amount", value: `$${(cents / 100).toFixed(2)}` }, { label: "Reason", value: "“It never arrived”" }],
  consequence: "The money goes back to the customer’s card. It can be undone for 24 hours.",
  policy: { name: "Refunds under $60", signatures: 1, risk: "normal", undo: { minutes: 1440 } },
  ...(checked && { check: { rule: RULE, passed: true } }),
  amount: { value: cents, currency: "USD" },
});

/** Order, cents, day, and how it ended. The 5 from 10 December are the tracking outage: they were later sent back. */
const PAST: [number, number, number, string?][] = [
  [7601, 2200, 0], [7611, 7200, 3], [7617, 1850, 6], [7623, 9500, 9], [7629, 4450, 12], [7640, 1500, 17], [7651, 1250, 21], [7658, 2100, 24], [7666, 1700, 26],
  // 10 December, the 14 refunds
  [7701, 1800, 28], [7702, 5300, 28, "the carrier says delivered 1 Dec"], [7704, 4900, 28], [7706, 4200, 28], [7707, 3150, 28, "the carrier says delivered 2 Dec"],
  [7708, 2900, 28], [7710, 4400, 28, "the carrier says delivered 1 Dec"], [7711, 2750, 28], [7713, 3850, 28, "the carrier says delivered 2 Dec"], [7714, 4600, 28],
  [7716, 3400, 28, "the carrier says delivered 30 Nov"], [7703, 18000, 28], [7709, 3800, 28],
];
const UNCHECKED = new Set([7629, 7651, 7712]);
export const past: PastRequest[] = [...PAST, [7712, 2400, 28] as [number, number, number]].map(([o, c, d, bad]) => ({ id: `refund-${o}`, at: day(d, 9 + (o % 8)), content: content(o, c, !UNCHECKED.has(o)), ...(bad && { laterSentBack: bad }) }));

/** Loose on purpose: the guide asks the visitor to tighten it to "Late refunds under $50". */
export const startTerms = (): PermissionTerms => ({
  title: "Late refunds under $60", action: "refunds.issue", rule: RULE, noun: { one: "refund", many: "refunds" },
  limits: { uses: 60, currency: "USD", perUse: 6000, total: 60000 }, endsAt: at(30 * 1440), owner: SAM,
});
export const titleFor = (perUse: number) => `Late refunds under $${Math.round(perUse / 100)}`;
export const RANGES = { perUse: { min: 1000, max: 6000, step: 500 }, total: { min: 10000, max: 100000, step: 5000 }, uses: { min: 5, max: 100, step: 5 }, days: { min: 1, max: 30, step: 1 } };

/** The refunds that arrive after signing: 3 fit, one is over any limit you can pick, one has no carrier check. */
export const STREAM: [number, number, boolean][] = [[7720, 1800, true], [7721, 2650, true], [7722, 7240, true], [7723, 2200, false], [7724, 950, true]];

export type World = { reviews: ReviewStore; permissions: PermissionStore; claim: (key: string) => boolean };
export const newWorld = (): World => ({ reviews: memoryStore(), permissions: memoryPermissions(), claim: memoryClaims() });
export const arrive = (w: World, [order, cents, checked]: [number, number, boolean], n: number): Promise<Review> => openReview({ id: `refund-${order}`, proposedBy: agent("Support agent"), content: content(order, cents, checked), at: at(3 + n) }).then(async (r) => { await w.reviews.save(r, 0); return r; });
export const contentOf = async (w: World, id: string) => current((await w.reviews.load(id))!).content;

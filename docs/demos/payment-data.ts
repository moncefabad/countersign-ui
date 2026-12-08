import { agent } from "@/registry/countersign/lib/decision";
import { authorize, current, memoryClaims, memoryStore, openReview, revise, runOnce, sign, type Outcome, type RequestContent, type Review, type Signer } from "@/registry/countersign/lib/review";

// Fictional people, supplier and bank accounts. Nothing is sent or saved.
export const SAM: Signer = { kind: "person", name: "Sam Reyes", id: "u-sam" };
export const DANA: Signer = { kind: "person", name: "Dana Okafor", id: "u-dana" };
const PRIYA: Signer = { kind: "person", name: "Priya Nair", id: "u-priya" };

/** 14:41, 14:44, 14:47…: story time, so the demo reads the same at any hour. */
export const at = (n: number) => new Date(Date.UTC(2026, 11, 10, 14, 41 + n * 3)).toISOString();

const ON_FILE = [{ value: "2096", label: "Ending 2096", note: "Last used Aug 2025" }, { value: "4410", label: "Ending 4410", note: "Last 18 payments" }];

export function paymentContent(account: "4410" | "7731"): RequestContent {
  return {
    title: "Pay $48,000.00 to Ostrel Packaging",
    action: { name: "payments.send", input: { supplier: "sup_118", invoice: "INV-2207", amount: 48000, account } },
    facts: [
      { label: "Amount", value: "$48,000.00" },
      { label: "Pay to", value: "Ostrel Packaging" },
      { label: "Account", value: `Ending ${account}`, key: true },
      { label: "Invoice", value: "INV-2207 · matches the order" },
      { label: "Asked for by", value: "Priya Nair" },
    ],
    consequence: "A payment can’t be recalled once the bank accepts it.",
    policy: { name: "Payments over $25,000", signatures: 2, risk: "high" },
    keyFact: {
      question: "Which account should this pay?",
      value: account,
      choices: ON_FILE,
      changed: account === "7731" ? {
        title: "The bank account changed", from: "ending 4410", to: "ending 7731", source: "From an email. Never paid before.",
        question: "This account is new. How was it confirmed?",
        confirmations: [{ value: "no", label: "Not confirmed", confirms: false }, { value: "phone", label: "Called the number on file", confirms: true }, { value: "portal", label: "Supplier portal", confirms: true }],
      } : undefined,
    },
  };
}

export const newPayment = () => openReview({ id: "pay-INV-2207", proposedBy: agent("Payables agent"), requestedBy: PRIYA, content: paymentContent("4410"), at: at(0) });

// ---------- try to cheat: each one runs the real core on its own copy of the payment ----------
const must = (o: Outcome): Review => { if (!o.ok) throw new Error(o.reason); return o.review; };
const signAs = (r: Review, by: Signer, n: number) => sign(r, { by, at: at(n), revision: current(r).revision, fingerprint: current(r).fingerprint, answer: { picked: "4410" } });
const signedByBoth = async () => must(signAs(must(signAs(await newPayment(), SAM, 1)), DANA, 2));
const last = { now: () => at(4), load: () => paymentContent("4410") };

export const CHEATS: { id: string; label: string; attempt: () => Promise<{ ok: boolean; reason?: string }> }[] = [
  { id: "twice", label: "Sign twice as Sam", attempt: async () => signAs(must(signAs(await newPayment(), SAM, 1)), SAM, 2) },
  { id: "agent", label: "Sign as the agent", attempt: async () => signAs(await newPayment(), { kind: "agent", name: "Payables agent", id: "agent" } as unknown as Signer, 1) },
  { id: "old", label: "Run the old version", attempt: async () => authorize(must(await revise(await signedByBoth(), { content: paymentContent("7731"), by: "Supplier record", what: "Bank account changed", at: at(3) })), { now: at(4), load: last.load, claim: memoryClaims(), revision: 1 }) },
  { id: "again", label: "Run it twice", attempt: async () => { const r = await signedByBoth(), store = memoryStore(r), pay = { ...last, claim: memoryClaims(), run: () => "Paid" }; await runOnce(store, r.id, pay); return runOnce(store, r.id, pay); } },
];

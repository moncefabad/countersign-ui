import type { Metadata } from "next";
import Link from "next/link";
import { DocShell, PageHeader, Prose, SectionHeading } from "@/docs/site/shell";
import { CopyCommand } from "@/docs/site/copy-command";
import { GITHUB_URL } from "@/docs/site/content";
import { cn, focusRing } from "@/registry/countersign/lib/utils";

export const metadata: Metadata = { title: "Sign-off", description: "Two-person sign-off, requests that change after they're signed, and the check to run on your server." };

function Code({ children }: { children: string }) {
  return <pre tabIndex={0} className={cn("overflow-x-auto rounded-sm bg-surface-inset p-cs-3 text-code-m font-mono text-text-primary", focusRing)}><code>{children}</code></pre>;
}
const a = cn("rounded-sm text-accent-text underline", focusRing);

export default function SignOff() {
  return (
    <DocShell current="/sign-off">
      <PageHeader overline="Guides" title="Sign-off" lede="A signature says who signed, what they were shown, and what it covers.">
        <p className="text-body-m text-text-secondary"><Link href="/demos/payment" className={a}>Try it: can a fake bank account get paid?</Link></p>
      </PageHeader>

      <section aria-labelledby="when" className="flex flex-col gap-cs-4">
        <SectionHeading id="when" title="When to use it" sub="And when not to." />
        <Prose>
          <p><strong>Use it</strong> when an agent’s action is permanent or large, when the data behind a request can change before it runs, or when two people have to agree.</p>
          <p><strong>Don’t use it</strong> for small actions you can undo: the <Link href="/components/review-panel" className={a}>Review panel</Link> is quicker. A second signature on everything teaches people to sign without looking.</p>
        </Prose>
        <CopyCommand command="npx shadcn@latest add @countersign/sign-off-panel" />
      </section>

      <section aria-labelledby="server" className="flex flex-col gap-cs-4">
        <SectionHeading id="server" title="On your server" sub="The rules live here, not in the panel." />
        <Prose><p>Keep one review per request in your own store. Describe the request once, in a function you can call again later.</p></Prose>
        <Code>{`import { openReview, revise, runOnce, sign, update, viewFor, type RequestContent, type ReviewStore } from "@/lib/review";
import { agent } from "@/lib/decision";

async function payment(invoiceId: string): Promise<RequestContent> {
  const { amount, supplier } = await db.invoice(invoiceId); // looked up every time
  const { account, accounts } = supplier; // accounts: the ones you already trust
  return {
    title: \`Pay \${amount} to \${supplier.name}\`,
    action: { name: "payments.send", input: { invoiceId, amount, account: account.id } },
    facts: [
      { label: "Amount", value: amount },
      { label: "Account", value: account.label, key: true }, // hidden until answered
    ],
    policy: { name: "Payments over $25,000", signatures: 2, risk: "high" },
    keyFact: {
      question: "Which account should this pay?",
      value: account.id,
      choices: accounts.map((a) => ({ value: a.id, label: a.label })),
      // Not one you trust yet: show it at once, and ask how it was confirmed.
      changed: accounts.some((a) => a.id === account.id) ? undefined : {
        title: "The bank account is new", from: accounts[0]?.label ?? "none", to: account.label, source: account.source,
        question: "How was it confirmed?",
        confirmations: [
          { value: "no", label: "Not confirmed", confirms: false },
          { value: "phone", label: "Called the number on file", confirms: true },
        ],
      },
    },
  };
}

// Your store. save() must check and write in one step.
const store: ReviewStore = {
  load: (id) => db.reviews.find(id),
  save: (review, expected) => db.reviews.saveIf({ id: review.id, events: expected }, review), // true if it saved
};

// 1. The agent proposes it.
await store.save(await openReview({ id, proposedBy: agent("Payables agent"), requestedBy, content: await payment(invoiceId), at: now() }), 0);

// 2. Send each person only their own view. The first signer's name isn't in it.
const review = await store.load(id);
if (review) send(viewFor(review, user, now()));

// 3. Every change goes through update(): sign, reject, send back, withdraw, revise.
const signed = await update(store, id, (r) => sign(r, { by: user, at: now(), revision, fingerprint, answer }));
if (!signed.ok) show(signed.reason);

// 4. Check everything again, pay once, and record the outcome.
const paid = await runOnce(store, id, {
  load: () => payment(invoiceId),
  claim: (key) => db.claims.insertUnique(key), // true only the first time
  run: (input) => bank.pay(input),
  describe: (receipt) => \`Paid, reference \${receipt.id}\`,
});
if (!paid.ok) show(paid.reason);`}</Code>
        <Prose>
          <p><strong>Run the action through <code>runOnce()</code>, on the server.</strong> It calls <code>authorize()</code> just before the action and records what happened, whether it worked or failed. Without it nothing is enforced: the panel is only a screen.</p>
          <p><code>load</code> rebuilds the request from its source. If the supplier’s account changed after the last signature, the fingerprint is different and it won’t run, even when the agent’s tool input is the same.</p>
          <p><strong>Save through <code>update()</code>.</strong> If Dana rejects while Sam signs, a plain save keeps only the last one, and the rejection is lost. <code>update()</code> saves only if the review still has the number of events it read. Otherwise it reads again and judges the action against what’s there now. In SQL: <code>UPDATE reviews SET data = ?, events = ? WHERE id = ? AND events = ?</code>.</p>
          <p><code>claim</code> reserves the request id once and for good, such as a unique row in your database. A request runs once, whatever its version. If a run fails, or your server stops halfway, it won’t run again: find out what happened, then make a new request with a new id.</p>
          <p>When the data changes, call <code>revise()</code> inside <code>update()</code>. It makes a new version that nobody has signed.</p>
          <details>
            <summary className={cn("cursor-pointer rounded-sm text-text-primary", focusRing)}>Calling <code>authorize()</code> yourself</summary>
            <div className="pt-cs-3"><Code>{`const review = await store.load(id);
if (!review) return "Nobody has reviewed this.";
const yes = await authorize(review, { now: now(), load: () => payment(invoiceId), claim });
if (!yes.ok) return yes.reason;
let outcome: { result: string } | { error: string };
try { outcome = { result: \`Paid, reference \${(await bank.pay(yes.input)).id}\` }; }
catch (e) { outcome = { error: String(e) }; }
// The version that ran, saved onto the newest review: it may have changed during the run.
await update(store, id, (r) => recordRun(r, { revision: yes.revision, at: now(), ...outcome }));`}</Code></div>
          </details>
        </Prose>
      </section>

      <section aria-labelledby="panel" className="flex flex-col gap-cs-4">
        <SectionHeading id="panel" title="In the browser" sub="One person’s view, and what they did." />
        <Code>{`<SignOffPanel
  view={view}
  approveLabel="Approve payment"
  refusal={refusal}
  onSign={(signed) => post("/sign", signed)}        // revision, fingerprint, answer
  onWithdraw={(revision) => post("/withdraw", { revision })}
  onReject={(revision, reason) => post("/reject", { revision, reason })}
  onSendBack={(revision, question) => post("/send-back", { revision, question })}
/>`}</Code>
      </section>

      <section aria-labelledby="ai-sdk" className="flex flex-col gap-cs-4">
        <SectionHeading id="ai-sdk" title="With the AI SDK" sub="Tested with ai 7.1.1." />
        <CopyCommand command="npx shadcn@latest add @countersign/review-ai-sdk" />
        <Code>{`import { guarded, responseFor } from "@/lib/review-ai-sdk";

const payInvoice = tool({
  description: "Pay a supplier invoice",
  inputSchema,
  execute: guarded({
    store, // your own, never the chat
    id: (input) => input.invoiceId,
    load: (input) => payment(input.invoiceId),
    claim,
    run: (signed) => bank.pay(signed),
  }),
});

const agent = new ToolLoopAgent({ model, tools: { payInvoice }, toolApproval: { payInvoice: "user-approval" } });

// When people have decided, answer the SDK. Until then this is null.
const answer = responseFor(review, approvalId, now());
if (answer) addToolApprovalResponse(answer);`}</Code>
        <Prose>
          <p><strong>Approvals in the chat history can be forged.</strong> With <code>useChat</code> the history comes from the browser, so anyone can write “approved” into it. <code>guarded()</code> doesn’t trust it: it looks for signatures in your own store. Turn on the SDK’s <code>experimental_toolApprovalSecret</code> as well. It binds an approval to the tool input, but not to facts you look up elsewhere.</p>
          <p><strong>There’s no Edit.</strong> The AI SDK can’t run a changed input after an approval. Send back instead: the agent gets the question and proposes a new version.</p>
          <p>Automatic approvals belong to the policy, so they never get a stroke. Approvals don’t reach subagents or tools that run at the model provider.</p>
          <p>A complete example runs without an API key: <a href={`${GITHUB_URL}/tree/main/examples/ai-sdk`} className={a}>examples/ai-sdk</a>, with <code>npm run example:ai-sdk</code>.</p>
        </Prose>
      </section>

      <section aria-labelledby="limits" className="flex flex-col gap-cs-4">
        <SectionHeading id="limits" title="What it can’t do" sub="Read this before you rely on it." />
        <Prose>
          <p><strong>It doesn’t prove identity.</strong> People are told apart by the id your sign-in gives them. One person with two accounts is two people to Countersign.</p>
          <p><strong>It doesn’t prove anyone looked.</strong> It records what was on screen and what they answered. “Called the number on file” is that person’s statement, not evidence of a call.</p>
          <p><strong>It can’t lock your database.</strong> If your <code>save</code> ignores the number it’s given, two people acting at once can still overwrite each other, and a rejection can be lost.</p>
          <p><strong>It can’t stop what has started.</strong> A change or a rejection that lands after the last check doesn’t stop the payment. The record shows both.</p>
          <p><strong>The fingerprint detects changes.</strong> It isn’t a digital signature, and someone who can write to your database can rewrite the record.</p>
          <p><strong>The hidden answer isn’t secret.</strong> The key fact is in the page’s data, so a curious person can find it. It’s there to make people think, not to keep them out.</p>
        </Prose>
      </section>
    </DocShell>
  );
}

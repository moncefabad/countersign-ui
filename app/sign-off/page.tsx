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
        <Code>{`import { authorize, openReview, sign, viewFor, type RequestContent } from "@/lib/review";
import { agent } from "@/lib/decision";

async function payment(invoiceId: string): Promise<RequestContent> {
  const { amount, supplier } = await db.invoice(invoiceId); // looked up every time
  return {
    title: \`Pay \${amount} to \${supplier.name}\`,
    action: { name: "payments.send", input: { invoiceId, amount, account: supplier.account.id } },
    facts: [
      { label: "Amount", value: amount },
      { label: "Account", value: supplier.account.label, key: true }, // hidden until answered
    ],
    policy: { name: "Payments over $25,000", signatures: 2, risk: "high" },
    keyFact: {
      question: "Which account should this pay?",
      value: supplier.account.id,
      choices: supplier.accounts.map((a) => ({ value: a.id, label: a.label })),
    },
  };
}

// 1. The agent proposes it.
let review = await openReview({ id, proposedBy: agent("Payables agent"), requestedBy, content: await payment(invoiceId), at: now() });

// 2. Send each person only their own view. The first signer's name isn't in it.
viewFor(review, user, now());

// 3. Somebody signs the version they had open.
const signed = sign(review, { by: user, at: now(), revision, fingerprint, answer });
if (signed.ok) review = signed.review; // else show signed.reason

// 4. Just before paying: check everything again, then run exactly what comes back.
const yes = await authorize(review, { now: now(), load: () => payment(invoiceId), claim: db.claimOnce });
if (yes.ok) await bank.pay(yes.input);`}</Code>
        <Prose>
          <p><strong>You have to call <code>authorize()</code>, on the server, in the same place that runs the action.</strong> Without it nothing is enforced: the panel is only a screen.</p>
          <p><code>load</code> rebuilds the request from its source. If the supplier’s account changed after the last signature, the fingerprint is different and it won’t run, even when the agent’s tool input is the same.</p>
          <p><code>claim</code> must reserve the key once and for good, such as a unique row in your database. If your server stops after claiming and before paying, it won’t run by itself again: check with the bank before you retry.</p>
          <p>When the data changes, call <code>revise()</code>. It makes a new version that nobody has signed. Describe a new or changed key fact in <code>keyFact.changed</code>, and people are asked how it was confirmed.</p>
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
    review: (input) => db.review(input.invoiceId), // your store, never the chat
    load: (input) => payment(input.invoiceId),
    claim: db.claimOnce,
    run: (signed) => bank.pay(signed),
    save: db.saveReview,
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
          <p><strong>The fingerprint detects changes.</strong> It isn’t a digital signature, and someone who can write to your database can rewrite the record.</p>
          <p><strong>The hidden answer isn’t secret.</strong> The key fact is in the page’s data, so a curious person can find it. It’s there to make people think, not to keep them out.</p>
        </Prose>
      </section>
    </DocShell>
  );
}

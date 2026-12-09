import type { Metadata } from "next";
import Link from "next/link";
import { DocShell, PageHeader, Prose, SectionHeading } from "@/docs/site/shell";
import { Code } from "@/docs/site/code";
import { CopyCommand } from "@/docs/site/copy-command";
import { cn, focusRing } from "@/registry/countersign/lib/utils";

export const metadata: Metadata = { title: "Undo and receipt", description: "Undo as its own request, only when it's real. And a receipt to print or export: a record, not legal proof." };

const a = cn("rounded-sm text-accent-text underline", focusRing);

export default function UndoAndReceipt() {
  return (
    <DocShell current="/undo-and-receipt">
      <PageHeader overline="Guides" title="Undo and receipt" lede="Undo only when it’s real, as its own request. A receipt to print or export, which is a record, not legal proof.">
        <p className="text-body-m text-text-secondary"><Link href="/demos/permission" className={a}>Try both at the end of: Should the agent stop asking?</Link></p>
      </PageHeader>

      <section aria-labelledby="undo" className="flex flex-col gap-cs-4">
        <SectionHeading id="undo" title="Undo" sub="Never a fake one." />
        <Prose>
          <p><strong>There’s an Undo only when the policy says the action can be undone and your app gives an undo action.</strong> The window is part of the policy (<code>policy.undo.minutes</code>), so the signer saw it. Without both, there’s no button, ever.</p>
          <p><strong>The undo is its own request,</strong> with its own record, run through <code>runOnce()</code>. The original stays Executed. It’s tagged “Undone by Sam Reyes” only once the undo has really run. If the undo fails, that’s said plainly, and the original still stays Executed. Trying again makes a new undo request.</p>
          <p><strong>An undo doesn’t give back a standing permission’s use.</strong> The refund it undoes still counts toward the permission’s limits, because a use counts from the moment it starts.</p>
          <p><strong>Who can undo:</strong> a person who signed it, or the owner of the permission that approved it. Anyone else is told who can. After the window: “Can’t undo after 24 hours.”</p>
          <p><strong>Don’t use it</strong> for an action whose undo isn’t a real action in your system. A payment that can’t be recalled has no Undo.</p>
        </Prose>
        <Code>{`import { undo, undoView } from "@/lib/review-undo";

// In the request: policy: { name: "Refunds", signatures: 1, risk: "normal", undo: { minutes: 1440 } }

const does = "Takes $18.00 back from the customer’s card.";
const view = undoView(review, user, now(), { does }); // "available", "done", "failed", "too-late", "not-yours" or "none"

const out = await undo(reviews, requestId, {
  by: user,
  content: (original) => ({ action: { name: "refunds.reverse", input: { order: 7712 } }, consequence: does }),
  claim, // the one you use for runOnce()
  run: (input) => payments.reverse(input),
});
// out.ok, or out.reason: "Only Sam Reyes, who signed it, can undo it." / "The undo didn’t run: the card is closed. It stays Executed."

<SignOffPanel view={viewFor(review, user, now())} undo={view} onUndo={onUndo} onReceipt={showReceipt} />`}</Code>
        <Prose>
          <p><strong>Undo asks once.</strong> Pressing Undo shows what it will do (“Takes $18.00 back from the customer’s card.”), then Confirm undo, a neutral button, runs it. That press is the person’s signature on the undo request, so pass the same words as <code>does</code> to <code>undoView()</code> and as <code>consequence</code> to <code>undo()</code>. An undo left behind by a server that stopped never blocks the next one.</p>
          <p>Two undos at once: the undo request is created once, so only one runs and the other is told it’s busy. A pointer press on Undo in the first half second after it appears is ignored, so a double press on Approve can’t undo anything; the keyboard and a deliberate press always work.</p>
        </Prose>
      </section>

      <section aria-labelledby="receipt" className="flex flex-col gap-cs-4">
        <SectionHeading id="receipt" title="Receipt" sub="A print style and a JSON export. No receipt page." />
        <Prose>
          <p><strong>This is a record, not legal proof.</strong> It says who signed and when, what they were shown (the facts and checks of that exact version), what the signature covers, the key fact they picked, and the whole timeline, including withdrawn signatures and signatures that no longer count. For a request a permission approved, it names the permission, its terms at that moment, which use it was, and who signed the permission.</p>
          <p>Printed, it fits one A4 page for a normal request, in black and white. The glyphs keep their meaning by shape alone.</p>
        </Prose>
        <CopyCommand command="npx shadcn@latest add @countersign/receipt" />
        <Code>{`import { receiptOf, verifyReceipt } from "@/lib/review-receipt";

const receipt = receiptOf(review, { now: now(), permission }); // plain JSON: { format: "countersign-receipt", version: 1, … }

<Receipt receipt={receipt} /> // Print, Download JSON and Check the fingerprint

await verifyReceipt(json);
// { ok: true, text: "Consistent with itself. Not checked against your records." }: whoever edits the file can recompute it

await verifyReceipt(json, { review: fromYourStore });
// { ok: true, text: "Matches the version that was signed" }, or { ok: false, text: "Doesn’t match", problems: [...] }`}</Code>
        <Prose>
          <p><strong>verifyReceipt() detects changes, not who signed.</strong> It works the fingerprints out again from the receipt: if a fact was changed, or an old signature made to count, it says “Doesn’t match”. <strong>On its own, it only shows the file agrees with itself</strong>, because whoever edits the file can work the fingerprints out again: it says “Consistent with itself. Not checked against your records.” Pass your store’s copy (<code>review</code>), or at least its fingerprint, and only then does it say “Matches the version that was signed”. The fingerprints cover what was shown and what each signature covers; with <code>review</code>, names, times and the timeline are compared too.</p>
          <p>The format: <code>format</code>, <code>version</code>, <code>note</code>, <code>exportedAt</code>, <code>request</code>, <code>versions</code> (each with its content and fingerprint), <code>decision</code>, <code>signatures</code> (each “counts”, “withdrawn” or “older version”), <code>permission</code>, <code>outcome</code>, <code>undo</code> and <code>timeline</code>. New fields may be added; existing ones won’t change meaning. The JSON contains the request’s input: treat it like the request itself.</p>
        </Prose>
      </section>
    </DocShell>
  );
}

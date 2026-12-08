"use client";

/*
 * Supplier payment demo: one visitor plays both signers and changes the bank account in between.
 * The rules come from the real core (lib/review); here it runs in the browser, in an app it belongs on the server.
 */
import * as React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { authorize, memoryClaims, recordRun, reject, revise, sendBack, sign, status, viewFor, withdraw, type Outcome, type Review } from "@/registry/countersign/lib/review";
import { SignOffHistory, SignOffPanel } from "@/registry/countersign/ui/sign-off-panel";
import { Button } from "@/registry/countersign/ui/button";
import { at, CHEATS, DANA, paymentContent, SAM } from "@/docs/demos/payment-data";

export function PaymentDemo({ initial }: { initial: Review }) {
  const [run, setRun] = React.useState(0);
  return <Story key={run} initial={initial} onReset={() => setRun((n) => n + 1)} />;
}

function Story({ initial, onReset }: { initial: Review; onReset: () => void }) {
  const [review, setReview] = React.useState(initial);
  const [me, setMe] = React.useState(SAM);
  const [account, setAccount] = React.useState<"4410" | "7731">("4410"); // the supplier record, outside the request
  const [changed, setChanged] = React.useState(false);
  const [refusal, setRefusal] = React.useState<string>();
  const claim = React.useRef(memoryClaims());
  const now = at(review.events.length);
  const s = status(review, now), view = viewFor(review, me, now);
  const other = me === SAM ? DANA : SAM;

  const take = (o: Outcome) => { if (o.ok) { setReview(o.review); setRefusal(undefined); } else setRefusal(o.reason); };
  const changeAccount = async () => { setAccount("7731"); setChanged(true); take(await revise(review, { content: paymentContent("7731"), by: "from an email", what: "Bank account changed", at: now })); };

  // The agent answers a question, and the payment runs once both have signed.
  React.useEffect(() => {
    if (s.state !== "sent-back" && s.state !== "approved") return;
    const t = window.setTimeout(async () => {
      if (s.state === "sent-back") {
        setAccount("4410");
        take(await revise(review, { content: paymentContent("4410"), by: "Payables agent", what: account === "7731" ? "Old account put back" : "Answered, no change", reply: account === "7731" ? "Nobody confirmed the new account. I put the old one back." : "Priya asked for it. Nothing changed.", at: now }));
      } else {
        const yes = await authorize(review, { now, load: () => paymentContent(account), claim: claim.current });
        if (yes.ok) setReview((r) => { const done = recordRun(r, { revision: yes.revision, at: now, result: `Paid to the account ending ${(yes.input as { account: string }).account}` }); return done.ok ? done.review : r; });
        else setRefusal(yes.reason);
      }
    }, 1600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [review]);

  const toOther = { label: `Switch to ${other.name.split(" ")[0]}`, onClick: () => { setMe(other); setRefusal(undefined); } };
  const guide: { step: 1 | 2 | 3 | 4; text: string; next?: { label: string; onClick: () => void }; go?: boolean } =
    s.state === "executed" ? { step: 4, text: account === "4410" ? (changed ? "Paid to the right account. The change never got through." : "Paid. Both people signed the same version.") : "Paid to the new account. The record says who signed, and how they said it was confirmed.", next: { label: "Start again", onClick: onReset }, go: true }
    : s.state === "rejected" ? { step: 4, text: "Rejected. Nothing was paid.", next: { label: "Start again", onClick: onReset }, go: true }
    : s.state === "approved" ? { step: 4, text: "Two people signed the same version. One last check, then it pays." }
    : s.state === "sent-back" ? { step: 3, text: "Caught. The agent is answering." }
    : view.revision === 1 ? (view.mine ? { step: 2, text: "Now change the bank account, as if a fake email got through.", next: { label: "Change the bank account", onClick: changeAccount }, go: true } : me === SAM && view.signed === 0 ? { step: 1, text: "You’re Sam. Answer the question, then approve." } : { step: 1, text: `You’re ${me.name.split(" ")[0]}. Answer the question, then approve.`, next: toOther })
    : view.revision === 2 && changed ? (view.mine ? { step: 3, text: `You’ve signed the new account. ${other.name.split(" ")[0]} has to sign it too.`, next: toOther } : me === SAM && view.voided.some((v) => v.name === SAM.name) && view.signed === 0 ? { step: 3, text: "Sam’s signature stopped counting. Now be Dana.", next: toOther } : { step: 3, text: `You’re ${me.name.split(" ")[0]}. Would you approve this?`, next: toOther })
    : { step: 3, text: view.mine ? `Signed. Now sign it as ${other.name.split(" ")[0]}.` : me === DANA ? "The agent answered. Check version 3, and sign it as Dana." : "You’re Sam. Check it yourself, then sign.", next: view.mine ? toOther : undefined };

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-cs-4 px-cs-4 py-cs-6 md:px-cs-8">
      <header className="flex flex-col gap-cs-1">
        <div className="flex items-start justify-between gap-cs-3">
          <h1 className="text-heading-1 text-balance text-text-primary max-md:text-heading-2">Can a fake bank account get paid?</h1>
          <Button variant="ghost" size="sm" icon={RotateCcw} showIcon label="Reset" aria-label="Reset demo" className="-mr-cs-3 shrink-0" onClick={onReset} />
        </div>
        <p className="text-body-s text-pretty text-text-secondary">A $48,000 payment needs two signatures. You play both people, and the attacker. Everything here is fictional.</p>
      </header>

      <div data-guide="" className="flex min-h-14 flex-wrap items-center justify-between gap-x-cs-4 gap-y-cs-2 rounded-md bg-surface-raised px-cs-4 py-cs-2 inset-ring inset-ring-border-card max-md:sticky max-md:top-14 max-md:z-20 max-md:bg-surface-overlay">
        <p role="status" className="min-w-0 flex-1 basis-[200px] text-body-m text-pretty text-text-primary"><span className="text-text-tertiary">{guide.step === 4 ? "End" : `${guide.step} of 3`} · </span>{guide.text}</p>
        {guide.next ? <Button variant={guide.go ? "primary" : "secondary"} label={guide.next.label} onClick={guide.next.onClick} /> : null}
      </div>

      {/* Room for the tallest step, so the buttons below never slide under the pointer. */}
      <div className="grid items-start gap-cs-6 lg:min-h-[692px] lg:grid-cols-[minmax(0,680px)_minmax(0,1fr)]">
        <SignOffPanel
          key={me.id}
          titleAs="h2"
          aria-description={`Shown to ${me.name}`}
          view={view}
          approveLabel="Approve payment"
          refusal={refusal}
          onSign={({ revision, fingerprint, answer }) => take(sign(review, { by: me, at: now, revision, fingerprint, answer }))}
          onWithdraw={(revision) => take(withdraw(review, { by: me, at: now, revision }))}
          onReject={(revision, reason) => take(reject(review, { by: me, at: now, revision, reason }))}
          onSendBack={(revision, question) => take(sendBack(review, { by: me, at: now, revision, question }))}
        />
        <SignOffHistory titleAs="h2" items={view.history} />
      </div>

      <Cheats />
      <p className="max-w-[680px] text-body-s text-pretty text-text-tertiary">
        This page runs the checks in your browser. In a real app they run on your server, and your sign-in decides who “Sam” is. <Link href="/sign-off" className={cn("rounded-sm text-accent-text underline", focusRing)}>How it works, and what it can’t do</Link>
      </p>
    </div>
  );
}

function Cheats() {
  const [results, setResults] = React.useState<Record<string, string>>({});
  return (
    <section aria-labelledby="cheat" className="mt-cs-6 flex max-w-[680px] flex-col gap-cs-3">
      <div className="flex flex-col gap-cs-1">
        <h2 id="cheat" className="text-heading-3 text-text-primary">Try to cheat</h2>
        <p className="text-body-s text-text-secondary">Each button tries it for real, on a fresh copy of the payment.</p>
      </div>
      <ul className="flex flex-col gap-cs-2">
        {CHEATS.map((c) => (
          <li key={c.id} className="flex min-h-14 flex-wrap items-center gap-x-cs-4 gap-y-cs-2 rounded-md bg-surface-raised px-cs-4 py-cs-2 inset-ring inset-ring-border-card">
            <Button variant="secondary" label={c.label} className="w-[180px] max-md:w-full" onClick={async () => { const r = await c.attempt(); setResults((x) => ({ ...x, [c.id]: r.ok ? "It worked. That’s a bug: please report it." : `Refused. ${r.reason}` })); }} />
            <p role="status" className="min-w-0 flex-1 basis-[220px] text-body-s text-pretty text-text-primary">{results[c.id]}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

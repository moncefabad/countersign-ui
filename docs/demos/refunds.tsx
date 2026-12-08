"use client";

/*
 * 14 refunds. 3 are set apart, and 11 passed the same rule, but the tracking feed was down and 5 of those parcels had
 * arrived. The 3 to open are really random, so about 1 visit in 8 misses the problem, and the page says so.
 * The rules come from the real core (lib/review-group). Here it runs in the browser; in an app it belongs on the server.
 */
import * as React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { answerItem, chanceToNotice, openItem, sendBackGroup, signGroup, splitGroup, totalOf, type GroupOutcome, type GroupView } from "@/registry/countersign/lib/review-group";
import { GroupReviewPanel } from "@/registry/countersign/ui/group-review-panel";
import { Button } from "@/registry/countersign/ui/button";
import { SAM } from "@/docs/demos/payment-data";
import { Cheats } from "@/docs/demos/cheats";
import { Chance } from "@/docs/demos/chance";
import { carrierRecord, DELIVERED, newRefunds, REFUND_AT, REFUND_CHEATS, refundsView, runRefunds, TOTAL, type Refunds } from "@/docs/demos/refunds-data";

export function RefundsDemo() {
  const [run, setRun] = React.useState(0);
  return <Story key={run} onReset={() => setRun((n) => n + 1)} />;
}

const at = REFUND_AT, by = SAM, missed = Math.round((1 - chanceToNotice({ items: TOTAL, wrong: DELIVERED.length, opened: 3 })) * 100);

function Story({ onReset }: { onReset: () => void }) {
  const [refunds, setRefunds] = React.useState<Refunds>();
  const [view, setView] = React.useState<GroupView>();
  const [refusal, setRefusal] = React.useState<string>();
  // Made in the visitor's browser, so nobody shares a sample that was picked when the page was built.
  React.useEffect(() => { let on = true; void newRefunds().then(async (r) => { const v = await refundsView(r); if (on) { setRefunds(r); setView(v); } }); return () => { on = false; }; }, []);

  const act = async (o: Promise<GroupOutcome>) => { const r = await o; setRefusal(r.ok ? undefined : r.reason); setView(await refundsView(refunds!)); return r.ok; };
  const approve = async (items: string[]) => { if (await act(signGroup(refunds!.stores, refunds!.id, { by, items, at }))) window.setTimeout(async () => { await runRefunds(refunds!); setView(await refundsView(refunds!)); }, 1200); };

  const answered = view?.sample.filter((s) => s.answer).length ?? 0, ran = view?.items.some((i) => i.state === "executed");
  const stopped = view?.state === "stopped", end = stopped || ran || view?.state === "sent-back" || view?.state === "split";
  const paid = view?.items.filter((i) => i.state === "executed" && DELIVERED.includes(i.id)) ?? [], overlooked = view?.sample.find((s) => DELIVERED.includes(s.id) && s.answer !== "Delivered");
  const stopper = view?.sample.find((s) => s.answer === "Delivered" || s.answer === "I can’t tell"), arrived = !!stopper && DELIVERED.includes(stopper.id);
  const guide: [string, string] = !view ? ["1 of 2", "Picking 3 at random…"]
    : ran ? ["End", !paid.length ? "They ran, and none of them were wrong. You took out the bad ones." : overlooked ? `They ran, and ${paid.length} were wrong: ${totalOf(paid)} for parcels that had arrived. One of them was ${overlooked.title.replace("Refund ", "")}, which you opened.` : `They ran, and ${paid.length} were wrong: ${totalOf(paid)} for parcels that had arrived. None of the ones you opened showed it. With 3, that happens ${missed}% of the time.`]
    : stopped && arrived && stopper?.answer !== "Delivered" ? ["End", "Stopped. That parcel had arrived, and so had 4 of the others: the tracking feed was down."]
    : stopped && !arrived ? ["End", "Stopped. That parcel really hadn’t arrived, but 5 of the others had: the tracking feed was down."]
    : stopped ? ["Caught", "The tracking feed was down, so the rule was wrong. 5 of these 11 parcels had arrived."]
    : view.state === "sent-back" ? ["End", "Nothing was refunded. The agent has to check all 11 again."]
    : view.state === "split" ? ["End", "Nothing was refunded. Each one now needs its own decision."]
    : view.state === "signed" || view.state === "saving" ? ["End", "Signed. Now they run…"]
    : answered === view.sample.length ? ["2 of 2", "Would you approve the rest?"]
    : ["1 of 2", answered ? `${view.sample.length - answered} more to open.` : "Open the 3 picked refunds, and read what the carrier says."];

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-cs-4 px-cs-4 py-cs-6 md:px-cs-8">
      <header className="flex flex-col gap-cs-1">
        <div className="flex items-start justify-between gap-cs-3">
          <h1 className="text-heading-1 text-balance text-text-primary max-md:text-heading-2">14 refunds. Would you catch the bad ones?</h1>
          <Button variant="ghost" size="sm" icon={RotateCcw} showIcon label="Reset" aria-label="Reset demo" className="-mr-cs-3 shrink-0" onClick={onReset} />
        </div>
        <p className="text-body-s text-pretty text-text-secondary">An agent wants to send them all. 3 look odd, so they’re set apart. You’re Sam, and you decide on the other 11. Everything here is fictional.</p>
      </header>

      <div data-guide="" className="flex min-h-14 flex-wrap items-center justify-between gap-x-cs-4 gap-y-cs-2 rounded-md bg-surface-raised px-cs-4 py-cs-2 inset-ring inset-ring-border-card max-md:sticky max-md:top-14 max-md:z-20 max-md:bg-surface-overlay">
        <p role="status" className="min-w-0 flex-1 basis-[200px] text-body-m text-pretty text-text-primary"><span className="text-text-tertiary">{guide[0]} · </span>{guide[1]}</p>
        {end ? <div className="flex gap-cs-2"><Button variant="primary" label="See the odds" className="lg:hidden" onClick={() => { const h = document.getElementById("chance"); h?.scrollIntoView({ block: "center" }); h?.focus({ preventScroll: true }); }} /><Button variant="secondary" label="Try again" onClick={onReset} /></div> : null}
      </div>

      <div className="grid items-start gap-cs-6 lg:min-h-[560px] lg:grid-cols-[minmax(0,680px)_minmax(0,1fr)]">
        {view ? (
          <GroupReviewPanel
            titleAs="h2" view={view} refusal={refusal}
            onOpen={(item) => act(openItem(refunds!.stores, refunds!.id, { by, item, at, evidence: carrierRecord }))}
            onAnswer={(item, answer) => act(answerItem(refunds!.stores, refunds!.id, { by, item, answer, at }))}
            onSign={approve}
            onSendBack={(reason) => act(sendBackGroup(refunds!.stores, refunds!.id, { by, reason, at }))}
            onSplit={() => act(splitGroup(refunds!.stores, refunds!.id, { by, at }))}
          />
        ) : <div aria-hidden="true" className="h-[441px] rounded-md bg-surface-raised inset-ring inset-ring-border-card max-md:h-[560px]" />}
        <div className="flex min-w-0 flex-col gap-cs-6">
          {end ? <Chance items={TOTAL} wrong={DELIVERED.length} opened={3} /> : null}
          <Cheats cheats={REFUND_CHEATS} what="refunds" />
        </div>
      </div>
      <p className="max-w-[680px] text-body-s text-pretty text-text-tertiary">
        This page runs the rules in your browser. In a real app they run on your server, which also picks the sample. <Link href="/group-review" className={cn("rounded-sm text-accent-text underline", focusRing)}>How it works, and what it can’t do</Link>
      </p>
    </div>
  );
}

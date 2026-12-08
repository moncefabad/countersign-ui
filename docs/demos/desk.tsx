"use client";

/* The review desk with three kinds of work: a two-person payment, a group of refunds, and single requests. Fictional. */
import * as React from "react";
import { agent } from "@/registry/countersign/lib/decision";
import { openReview, reject, sendBack, sign, update, viewFor, withdraw, type Outcome, type RequestContent, type Review, type ReviewView } from "@/registry/countersign/lib/review";
import { answerItem, openItem, sendBackGroup, signGroup, splitGroup, type GroupOutcome, type GroupView } from "@/registry/countersign/lib/review-group";
import { GroupReviewPanel } from "@/registry/countersign/ui/group-review-panel";
import { SignOffPanel } from "@/registry/countersign/ui/sign-off-panel";
import { deskGroup, deskRequest, inGroups, ReviewDesk } from "@/registry/countersign/ui/review-desk";
import { Button } from "@/registry/countersign/ui/button";
import { newPayment, SAM } from "@/docs/demos/payment-data";
import { carrierRecord, newRefunds, REFUND_AT, refundsView, runRefunds, type Refunds } from "@/docs/demos/refunds-data";

const at = REFUND_AT, by = SAM;
const DROP: RequestContent = {
  title: "Drop column legacy_email", action: { name: "db.migrate", input: { database: "customers-production", sql: "ALTER TABLE customers DROP COLUMN legacy_email" } },
  facts: [{ label: "Column", value: "legacy_email" }, { label: "Database", value: "customers-production", key: true }, { label: "Last read", value: "41 days ago" }],
  consequence: "The data in this column can’t be brought back.", policy: { name: "Permanent changes", signatures: 1, risk: "high" },
  keyFact: { question: "Which database should this change?", value: "production", choices: [{ value: "production", label: "customers-production" }, { value: "staging", label: "customers-staging" }] },
};
const deploy = (version: string): RequestContent => ({ title: `Deploy web ${version}`, action: { name: "deploy", input: { version } }, facts: [{ label: "Version", value: version }, { label: "Tests", value: "412 passed" }], consequence: "Customers see it straight away. You can roll back.", policy: { name: "Deploys", signatures: 1, risk: "normal" } });
const ask = (id: string, name: string, content: RequestContent) => openReview({ id, proposedBy: agent(name), content, at });

type Data = { requests: ReviewView[]; group: GroupView };

export function DeskDemo() {
  const [refunds, setRefunds] = React.useState<Refunds>();
  const [ids, setIds] = React.useState<string[]>([]);
  const [data, setData] = React.useState<Data>();
  const [refusal, setRefusal] = React.useState<Record<string, string | undefined>>({});

  const look = async (r: Refunds, all: string[]) => { const requests = (await Promise.all(all.map((x) => r.stores.reviews.load(x)))).filter((x): x is Review => !!x).map((x) => viewFor(x, by, at)); setData({ requests, group: await refundsView(r) }); };
  React.useEffect(() => {
    let on = true;
    void (async () => {
      const more = await Promise.all([newPayment(), ask("drop", "Database agent", DROP), ask("deploy", "Release agent", deploy("4.18.0"))]), r = await newRefunds(more);
      if (on) { setRefunds(r); setIds(r.ids); await look(r, r.ids); }
    })();
    return () => { on = false; };
  }, []);

  const done = async (id: string, o: Outcome | GroupOutcome) => { setRefusal((x) => ({ ...x, [id]: o.ok ? undefined : o.reason })); await look(refunds!, ids); return o.ok; };
  const change = async (id: string, f: (r: Review) => Outcome) => !navigator.onLine ? setRefusal((x) => ({ ...x, [id]: "You’re offline. Nothing was sent." })) : done(id, await update(refunds!.stores.reviews, id, f));
  const arrive = async () => { const r = await ask(`deploy-${ids.length}`, "Release agent", deploy(`4.18.${ids.length - 16}`)); await refunds!.stores.reviews.save(r, 0); const all = [r.id, ...ids]; setIds(all); await look(refunds!, all); };

  const g = data?.group, hidden = g ? inGroups([g]) : new Set<string>();
  const signed = new Set(g && g.state !== "split" ? g.items.map((i) => i.id) : []); // they stay in the group's row
  const single = data?.requests.filter((v) => hidden.has(v.id) || !signed.has(v.id)) ?? [], row = (v: ReviewView) => ({ ...deskRequest(v), hidden: hidden.has(v.id) });
  const rows = data && g ? [...single.filter((v) => v.id.startsWith("pay")).map(row), deskGroup(g), ...single.filter((v) => !v.id.startsWith("pay")).map(row)] : [];
  // New deploys arrive at the top of the list, where they'd push every row down if the desk let them.
  const items = [...rows.filter((r) => r.id.startsWith("deploy-")), ...rows.filter((r) => !r.id.startsWith("deploy-"))];

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-cs-4 px-cs-4 py-cs-6 [--cs-desk-top:57px] md:px-cs-8">
      <h1 className="sr-only">Review desk demo</h1>
      <ReviewDesk
        className="min-h-[560px]"
        items={items} status={data ? "ready" : "loading"} asOf={data ? "15:29" : undefined}
        history={(id) => data?.requests.find((v) => v.id === id)?.history}
        renderItem={(id, { unavailable, open }) => {
          if (g && id === g.id) return (
            <GroupReviewPanel
              view={g} refusal={refusal[id]} unavailable={unavailable}
              onOpen={async (item) => done(id, await openItem(refunds!.stores, id, { by, item, at, evidence: carrierRecord }))}
              onAnswer={async (item, answer) => done(id, await answerItem(refunds!.stores, id, { by, item, answer, at }))}
              onSign={async (list) => { if (await done(id, await signGroup(refunds!.stores, id, { by, items: list, at }))) { await runRefunds(refunds!, "refund-7706"); await look(refunds!, ids); } }}
              onSendBack={async (reason) => done(id, await sendBackGroup(refunds!.stores, id, { by, reason, at }))}
              onReview={open}
              onSplit={async () => done(id, await splitGroup(refunds!.stores, id, { by, at }))}
            />
          );
          const view = data?.requests.find((v) => v.id === id);
          return view ? (
            <SignOffPanel
              view={view} refusal={refusal[id]} unavailable={unavailable}
              onSign={(s) => change(id, (r) => sign(r, { by, at, ...s }))}
              onWithdraw={(revision) => change(id, (r) => withdraw(r, { by, at, revision }))}
              onReject={(revision, reason) => change(id, (r) => reject(r, { by, at, revision, reason }))}
              onSendBack={(revision, question) => change(id, (r) => sendBack(r, { by, at, revision, question }))}
            />
          ) : null;
        }}
      />
      <div className="flex flex-wrap items-center gap-cs-3 text-body-s text-text-tertiary"><Button variant="secondary" size="sm" label="Add a new request" {...(refunds ? { onClick: arrive } : { disabled: true })} /><p>Everything here is fictional. Turn off your connection to see the offline state.</p></div>
    </div>
  );
}

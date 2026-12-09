import type { Metadata } from "next";
import Link from "next/link";
import { DocShell, PageHeader, Prose, SectionHeading } from "@/docs/site/shell";
import { Code } from "@/docs/site/code";
import { CopyCommand } from "@/docs/site/copy-command";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { chanceToNotice } from "@/registry/countersign/lib/review-group";

export const metadata: Metadata = { title: "Group review", description: "Approve many ordinary requests at once, after opening a few picked at random. What that can show you, and what it can’t." };

const a = cn("rounded-sm text-accent-text underline", focusRing);
const odds = (wrong: number, opened: number) => `${Math.round(chanceToNotice({ items: 11, wrong, opened }) * 100)}%`;

export default function GroupReview() {
  return (
    <DocShell current="/group-review">
      <PageHeader overline="Guides" title="Group review" lede="Approve many ordinary requests at once, after opening a few picked at random.">
        <p className="text-body-m text-text-secondary"><Link href="/demos/refunds" className={a}>Try it: 14 refunds. Would you catch the bad ones?</Link></p>
      </PageHeader>

      <section aria-labelledby="what" className="flex flex-col gap-cs-4">
        <SectionHeading id="what" title="What the sample is for" sub="Noticing that a rule is wrong." />
        <Prose>
          <p>Say 11 refunds passed the same rule. If the rule is wrong, many of them are bad for the same reason, and a few random ones are likely to show it: with 5 bad ones, opening 3 shows you at least one {odds(5, 3)} of the time.</p>
          <p><strong>It isn’t for finding one bad refund.</strong> With a single bad one, opening 3 finds it only {odds(1, 3)} of the time. So a group is never “safe” or “checked”.</p>
          <p><strong>Use it</strong> for small, ordinary requests that passed the same rule. <strong>Don’t use it</strong> for anything high-risk: those, requests that need two people and requests with no check result can’t be in a group at all.</p>
        </Prose>
        <CopyCommand command="npx shadcn@latest add @countersign/group-review-panel" />
      </section>

      <section aria-labelledby="server" className="flex flex-col gap-cs-4">
        <SectionHeading id="server" title="On your server" sub="The rules live here, not in the panel." />
        <Code>{`import { answerItem, groupView, openGroup, openItem, runGroup, sendBackGroup, signGroup, splitGroup } from "@/lib/review-group";

// In each request: check: { rule: "parcel not delivered", passed: true }, amount: { value: 3850, currency: "USD" }
const stores = { reviews, groups }; // both save only if nobody else saved first

// 1. Once, where requests arrive. It picks the sample and stores it.
await openGroup(stores, {
  id: "refunds-10-dec",
  requests: refundIds, // today's refunds, not your whole queue
  rule: "parcel not delivered",
  noun: { one: "refund", many: "refunds" },
  setApart: (r) => (isUnusual(r) ? "3 times the usual amount" : null),
  open: 3,
  question: "What does the carrier’s record say?",
  answers: [
    { value: "lost", label: "Lost", fits: true },
    { value: "returned", label: "Returned", fits: true },
    { value: "delivered", label: "Delivered", fits: false },
  ],
  claim, // the one you use for runOnce()
  at: now(),
});

// 2. What to send to one person's browser.
const view = await groupView(stores, id, user, now());

// 3. What they do. Each returns { ok: true } or a reason in plain words.
await openItem(stores, id, { by: user, item, at: now(), evidence: (r) => askTheCarrier(r) });
await answerItem(stores, id, { by: user, item, answer, at: now() });
await signGroup(stores, id, { by: user, items, at: now() });
await sendBackGroup(stores, id, { by: user, reason, at: now() });
await splitGroup(stores, id, { by: user, at: now() }); // review one by one

// 4. Run them, one at a time, each through runOnce().
const ran = await runGroup(stores, id, { load: refund, claim, run: (input) => payments.refund(input) });
if (ran.ok) for (const r of ran.results) if (!r.ok) report(r.id, r.reason);`}</Code>
        <Prose>
          <p><strong>Look the evidence up when it’s opened, at the source.</strong> If you show the data the rule used, and that data was wrong, the person sees the same mistake.</p>
          <p><strong>Ask what the evidence says.</strong> More than one answer should fit, so the right one isn’t always the same button. “I can’t tell” is always there, and it stops the group like a wrong answer does.</p>
          <p>People can open more than the sample. The panel counts those apart: “Open 3 picked at random, and 1 you chose”. Everything someone opens needs an answer before they can approve.</p>
          <p><strong>Everybody gets the same sample, and answers it themselves.</strong> One answer that doesn’t fit stops the group for everyone. So does rejecting a sampled request on its own.</p>
          <p><strong>Nobody can get an easier sample.</strong> It’s stored, and the same request content is never in two groups. If a sampled request leaves, its replacement is picked at random and stored too.</p>
          <p>If a request changes, expires or is decided by someone else, it leaves the group and the panel says why. If your server stops halfway, call <code>finishGroup()</code> or <code>runGroup()</code>: they finish what was decided, and nothing is signed or run twice.</p>
          <p><strong>An approval counts from the moment it’s saved on the group,</strong> before the signatures are. Say Sam approves 11 refunds, your store fails before the signatures are saved, and Dana then rejects one of the sampled refunds. That one doesn’t run. The other 10 still do when you finish the group, because the approval came first. If Dana had rejected it before the approval, the whole group would have stopped. To stop the others now, reject each one before you call <code>finishGroup()</code> or <code>runGroup()</code>.</p>
          <p>The group store works like the review store: <code>save(group, expected)</code> writes only if the stored group still has that many events.</p>
        </Prose>
      </section>

      <section aria-labelledby="desk" className="flex flex-col gap-cs-4">
        <SectionHeading id="desk" title="In a review desk" sub="One row for the whole group." />
        <CopyCommand command="npx shadcn@latest add @countersign/review-desk" />
        <Code>{`const hidden = inGroups(groups); // they're in a group's row

<ReviewDesk
  items={[...groups.map(deskGroup), ...requests.map((v) => ({ ...deskRequest(v), hidden: hidden.has(v.id) }))]}
  asOf="15:29"
  status={status} // "ready", "loading" or "outage"
  history={(id) => requests.find((v) => v.id === id)?.history}
  renderItem={(id, { unavailable, open }) => <Panel id={id} unavailable={unavailable} onReview={open} />}
/>`}</Code>
        <Prose><p><Link href="/demos/desk" className={a}>Open the desk demo</Link>. <code>deskRequest()</code> only uses the title, the agent and the amount, so a key fact doesn’t end up in the queue.</p></Prose>
      </section>

      <section aria-labelledby="limits" className="flex flex-col gap-cs-4">
        <SectionHeading id="limits" title="What it can’t do" sub="Read this before you rely on it." />
        <Prose>
          <p><strong>It can’t tell whether someone read the evidence, or answered correctly.</strong> It records what was shown and what they answered. “Your answers fit the rule” is about the answers, not the refunds.</p>
          <p><strong>It can’t replace a better rule.</strong> If your app can read the evidence itself, check all of them and skip the person.</p>
          <p><strong>It can’t recognise the same refund under a new id.</strong> An agent that proposes it again as a new request gets a new sample. Fix the rule after a group is stopped.</p>
          <p><strong>It can’t stop what’s already approved.</strong> If someone finds a problem after the approval, the requests may already be running.</p>
          <p><strong>It isn’t made for thousands.</strong> Requests are loaded, signed and run one at a time.</p>
        </Prose>
      </section>
    </DocShell>
  );
}

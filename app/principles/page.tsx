import type { Metadata } from "next";
import { DocShell, PageHeader } from "@/docs/site/shell";

export const metadata: Metadata = { title: "Principles", description: "The five Countersign principles, with what each means in practice." };

const P = [
  { t: "Show the working", s: "A decision is only as trustworthy as the numbers behind it, so every decision shows its rule, limit, actual value and margin.",
    means: ["never show “Rejected”, “Approved” or “Low confidence” on its own. The explanation card always names the rule and the numbers, and lists rules that weren’t checked as “not checked” rather than implying they passed;", "keep the raw record one click from any summary: the exact tool call, request and response, with timing and a copyable JSON view."],
    ex: ["Trading: “Rejected by Risk check · max trade size. $10,469 against a $10,000 limit, over by $469 (4.7%).” The row opens the raw request.", "Copilot: “Needs review · refund policy. $180.00 against a $100.00 auto-approve limit.” The tool-call card shows the refunds.issue input the copilot drafted."],
    code: "Explanation card requires all four cells for rule decisions; Tool-call card always offers Raw JSON." },
  { t: "A failure is never a decision", s: "When a system fails, Countersign says so with its own shape, label and colour. Silence, timeouts and errors are never drawn as a “no”.",
    means: ["give outages their own state: the diamond family (◇ Unavailable, ◆! Approved, not executed). The rejection cross is never used for one, even when the system correctly fails closed;", "end a run that hit any fault as “Completed with errors” with a count, never as “Completed”. Fault counts and rejection counts are always shown apart."],
    ex: ["Trading: the risk check times out from step 88. Nine steps show ◇ “Unavailable · no decision”, the tile reads “Rejected 0 · Unavailable 9”, and the banner says “Completed with errors”.", "Copilot: the model returns malformed JSON for email.send. The card says “Unavailable · no decision… This isn’t a rejection.” and offers Retry."],
    code: "A unit test renders every component that can show Unavailable and fails on rejection wording, the rejection glyph or the negative colour role." },
  { t: "Nothing happens off the record", s: "Every step has a state, an actor and a time, and every value says where it came from, including “nothing happened” and “we don’t know”.",
    means: ["give every step in the timeline a state and a one-line reason, including Held (“no action, already in a position”);", "label what isn’t plain observed fact: Simulated, Estimated, Stale · 14 min, Not logged. A value that was never recorded is never shown as 0, a dash or a blank."],
    ex: ["Trading: a 500-step run with zero trades says “No trades. Risk check rejected all 3 BUY signals: each was over the $10,000 cap.”", "Copilot: the audit trail reads Proposed by Ops copilot → Edited by Sam Reyes (refund $180.00 → $120.00) → Executed, 840 ms."],
    code: "Metric tile has a not-logged state and never renders 0 for a missing value; qualifiers are text tags, never colours." },
  { t: "The person has the last word", s: "Automation proposes, and a person can always step in before it runs, change it, or stop it, and that choice is recorded as theirs.",
    means: ["always offer the same three review actions in the same order: Approve, Edit before running, Reject. Edit shows a before/after diff, and the original proposal is kept;", "make anything still cancellable visibly cancellable until the moment it runs, and record overrides with the person, the time, the reason and the decision they overrode."],
    ex: ["Trading: an order over the review threshold waits as ◐ “Needs review”. The reviewer cuts quantity from 80 to 60.", "Copilot: db.migrate on production waits for review. Reject asks for an optional reason that’s saved in the trail."],
    code: "The countersign stroke’s signedBy accepts only a HumanActor: passing an agent is a TypeScript error. Override and approve stays unavailable until the reason has text." },
  { t: "Quiet until it matters", s: "The surface stays monochrome and still, so the few things that carry meaning, the decisions, the faults and one ion-blue live signal, are impossible to miss.",
    means: ["use colour as the third carrier of meaning, never the only one: every state has a shape, a label and a colour role. Ion blue is kept for focus, primary actions and the live “running” pulse, never for a status;", "keep motion for three moments: the countersign stroke, an audit line drawing to a new entry, a streaming row arriving. Reduced motion swaps them for a fade or an instant change."],
    ex: ["Trading: during a run, the only moving, coloured thing is the ion pulse inside the Running square.", "Copilot: a 40-row tool-call log is grey Geist Mono. The single ◐ Needs review row is the only one with a status colour."],
    code: "A unit test fails if any state label, badge or glyph uses an accent token; the only exception is the live pulse." },
];

export default function Principles() {
  return (
    <DocShell current="/principles">
      <PageHeader overline="Start" title="Principles" lede="Countersign is for interfaces where automation makes decisions and AI copilots propose them. When two options both look right, the principle decides. Each one is also enforced in code." />
      <ol className="flex list-none flex-col gap-cs-10 p-0">
        {P.map((p, i) => (
          <li key={p.t} className="grid gap-cs-4 md:grid-cols-[64px_minmax(0,1fr)]">
            <span className="text-metric-l font-mono text-text-tertiary">{String(i + 1).padStart(2, "0")}</span>
            <div className="flex max-w-[760px] flex-col gap-cs-3">
              <h2 className="text-heading-2 text-text-primary">{p.t}</h2>
              <p className="text-body-l text-text-primary">{p.s}</p>
              <p className="text-label-m text-text-secondary">This means we…</p>
              <ul className="flex list-disc flex-col gap-cs-1 pl-cs-5 text-body-m text-text-secondary">{p.means.map((m) => <li key={m}>{m}</li>)}</ul>
              <ul className="flex flex-col gap-cs-1 text-body-s text-text-secondary">{p.ex.map((m) => <li key={m}>{m}</li>)}</ul>
              <p className="rounded-sm bg-surface-inset px-cs-3 py-cs-2 text-body-s text-text-secondary shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]"><span className="text-label-s text-text-primary">In code · </span>{p.code}</p>
            </div>
          </li>
        ))}
      </ol>
    </DocShell>
  );
}

import type { Metadata } from "next";
import { DocShell, PageHeader, Prose, SectionHeading } from "@/docs/site/shell";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";
import { QualifierTag } from "@/registry/countersign/ui/badge";
import { DECISION, DECISION_STATES, RUN, RUN_STATES, ROLE_TEXT } from "@/registry/countersign/lib/decision";
import { ScrollX } from "@/docs/site/scroll-x";

export const metadata: Metadata = { title: "Decision-state vocabulary", description: "Every decision and run state with its glyph, label and colour role." };

const ACT: Record<string, string> = {
  proposed: "No. It’s routed straight to a check or a person", "needs-review": "Approve, Edit before running, Reject", approved: "Cancel, only until it runs", edited: "Cancel until it runs; view the diff",
  rejected: "View the reason. Override only if the policy allows it, with a reason", held: "No. View why", executed: "View the result; Undo where the tool supports it", expired: "Request review again",
  "not-executed": "Retry; open the raw call", unavailable: "Retry; check the system",
};
const RUN_WHEN: Record<string, string> = {
  ready: "Configured, not started", checking: "Pre-flight checks running or showing results", running: "Decisions are arriving", waiting: "Paused until a person acts", cancelled: "A person stopped it",
  completed: "Finished; every decision has a state; no faults", "completed-errors": "Finished, but at least one decision is Unavailable or Approved, not executed", stopped: "The system halted mid-run", "couldnt-start": "Failed before the first decision",
};

function Table({ head, children, caption }: { head: string[]; children: React.ReactNode; caption: string }) {
  return (
    <ScrollX label={caption} className="rounded-md inset-ring inset-ring-border-subtle">
      <table className="w-full min-w-[720px] border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <thead><tr className="bg-surface-raised shadow-[inset_0_-1px_0_var(--cs-border-default)]">{head.map((h) => <th key={h} scope="col" className="px-cs-3 py-cs-2 text-label-s font-normal text-text-secondary">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </ScrollX>
  );
}

export default function Vocabulary() {
  return (
    <DocShell current="/vocabulary">
      <PageHeader overline="Start" title="Decision-state vocabulary" lede="One set of words, shapes and colour roles for every decision, in any domain. The words here are the words on screen, in the screen-reader label and in the tests: they come from one file, lib/decision.ts." />
      <section aria-labelledby="frames" className="flex flex-col gap-cs-4">
        <SectionHeading id="frames" title="Three frames, three meanings" sub="The shape says what kind of thing happened." />
        <div className="grid gap-cs-3 sm:grid-cols-3">
          {([["Circle", "A decision was made, or is being made", "approved"], ["Diamond", "The system failed: no decision, or it didn’t run", "unavailable"], ["Square", "The run, not a single decision", "completed"]] as const).map(([t, d, g]) => (
            <div key={t} className="flex flex-col gap-cs-2 rounded-md bg-surface-raised p-panel-pad inset-ring inset-ring-border-subtle shadow-raised">
              <Glyph state={g} size={20} />
              <h3 className="text-heading-4 text-text-primary">{t}</h3>
              <p className="text-body-s text-text-secondary">{d}</p>
            </div>
          ))}
        </div>
        <Prose><p>Interface icons are never framed, so a close ✕ can’t be mistaken for Rejected. Next to a visible label a glyph is hidden from screen readers; without one, the element carries the label.</p></Prose>
      </section>
      <section aria-labelledby="decisions" className="flex flex-col gap-cs-4">
        <SectionHeading id="decisions" title="Decision states" sub="What happened to one proposed action." />
        <Table caption="Decision states" head={["Glyph 12 · 16 · 20", "State", "UI label", "Colour role", "Can the person act?"]}>
          {DECISION_STATES.map((s) => (
            <tr key={s} className="shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
              <td className="px-cs-3 py-cs-2"><span className="flex items-center gap-cs-2"><Glyph state={s} size={12} /><Glyph state={s} size={16} /><Glyph state={s} size={20} /></span></td>
              <th scope="row" className="px-cs-3 py-cs-2 text-data-s font-mono font-normal text-text-secondary">{s}</th>
              <td className={`px-cs-3 py-cs-2 text-label-s ${ROLE_TEXT[DECISION[s].role]}`}>{DECISION[s].label}</td>
              <td className="px-cs-3 py-cs-2 text-data-xs font-mono text-text-secondary">status/{DECISION[s].role}</td>
              <td className="px-cs-3 py-cs-2 text-body-s text-text-secondary">{ACT[s]}</td>
            </tr>
          ))}
        </Table>
        <div className="flex flex-wrap gap-cs-2">{DECISION_STATES.filter((s) => s !== "proposed").map((s) => <DecisionBadge key={s} state={s as Exclude<typeof s, "proposed">} />)}</div>
      </section>
      <section aria-labelledby="runs" className="flex flex-col gap-cs-4">
        <SectionHeading id="runs" title="Run states" sub="What happened to the job behind it." />
        <Table caption="Run states" head={["Glyph", "State", "UI label", "Colour role", "When"]}>
          {RUN_STATES.map((s) => (
            <tr key={s} className="shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
              <td className="px-cs-3 py-cs-2">{s === "ready" ? <span className="text-caption text-text-tertiary">none</span> : <Glyph state={s} size={16} />}</td>
              <th scope="row" className="px-cs-3 py-cs-2 text-data-s font-mono font-normal text-text-secondary">{s}</th>
              <td className={`px-cs-3 py-cs-2 text-label-s ${RUN[s].role === "neutral" || RUN[s].role === "none" ? "text-text-primary" : ROLE_TEXT[RUN[s].role]}`}>{RUN[s].label}</td>
              <td className="px-cs-3 py-cs-2 text-data-xs font-mono text-text-secondary">{s === "running" ? "status/neutral + accent/live pulse" : RUN[s].role === "none" ? "text/secondary" : `status/${RUN[s].role}`}</td>
              <td className="px-cs-3 py-cs-2 text-body-s text-text-secondary">{RUN_WHEN[s]}</td>
            </tr>
          ))}
        </Table>
      </section>
      <section aria-labelledby="qualifiers" className="flex flex-col gap-cs-4">
        <SectionHeading id="qualifiers" title="Qualifiers are not states" sub="They describe the evidence." />
        <Prose><p>Facts about the evidence behind a decision. Any number can apply. They never change the decision’s glyph or colour, and they’re shown as text tags.</p></Prose>
        <div className="flex flex-wrap gap-cs-2">
          <QualifierTag qualifier="simulated" /><QualifierTag qualifier="estimated" /><QualifierTag qualifier="stale" text="Stale · 14 min" /><QualifierTag qualifier="low-confidence" text="Confidence 0.58 · low" /><QualifierTag qualifier="flagged" text="Flagged · new payee" /><QualifierTag qualifier="not-logged" />
        </div>
      </section>
      <section aria-labelledby="actors" className="flex flex-col gap-cs-4">
        <SectionHeading id="actors" title="Who acted" sub="A check, an agent or a person." />
        <Prose>
          <p>Every state after Proposed names its actor: an automated check (“Risk check”), the agent (“Ops copilot”) or a person (“Sam Reyes”). In code these are four actor types: <code>HumanActor</code>, <code>AgentActor</code>, <code>CheckActor</code> and <code>SystemActor</code>.</p>
          <p><strong>The countersign stroke is human-only.</strong> It draws only when a person approves, approves an edit or overrides, and its <code>signedBy</code> prop accepts only a <code>HumanActor</code>: passing an agent is a TypeScript error.</p>
        </Prose>
      </section>
    </DocShell>
  );
}

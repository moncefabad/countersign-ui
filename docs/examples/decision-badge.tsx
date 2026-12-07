import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";
import { ALL_DECISION_STATES, type AnyDecisionState } from "@/registry/countersign/lib/decision";
import { Example } from "@/docs/site/doc-page";

const STATES = ALL_DECISION_STATES.filter((s) => s !== "proposed") as Exclude<AnyDecisionState, "proposed">[];

export default function DecisionBadgeExamples() {
  return (
    <>
      <Example title="Nine badge states, md" description="Glyph, the exact vocabulary label and the status role. Proposed is never a standalone badge: it appears only in the timeline and the tool-call card.">
        {STATES.map((s) => <DecisionBadge key={s} state={s} />)}
      </Example>
      <Example title="sm, for dense rows" description="The 12 px glyph drawing.">
        {STATES.map((s) => <DecisionBadge key={s} state={s} size="sm" />)}
      </Example>
      <Example title="Trading and qualifiers" description="Executed reads Bought or Sold with its own glyph. A qualifier sits beside the pill, never inside it, and screen readers hear it after the state.">
        <DecisionBadge state="executed" trade="buy" qualifier={{ qualifier: "simulated" }} />
        <DecisionBadge state="executed" trade="sell" qualifier={{ qualifier: "simulated" }} />
        <DecisionBadge state="approved" qualifier={{ qualifier: "low-confidence", text: "Confidence 0.58 · low" }} />
        <DecisionBadge state="approved" qualifier={{ qualifier: "flagged", text: "Flagged · new payee" }} />
      </Example>
    </>
  );
}

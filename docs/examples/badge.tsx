import { Badge, QualifierTag, type Qualifier } from "@/registry/countersign/ui/badge";
import { Example } from "@/docs/site/doc-page";

const Q: [Qualifier, string?][] = [["simulated"], ["estimated"], ["stale", "Stale · 14 min"], ["low-confidence", "Confidence 0.58 · low"], ["flagged"], ["not-logged"]];

export default function BadgeExamples() {
  return (
    <>
      <Example title="Badge" description="Neutral metadata. Never a decision state: use the Decision badge for that.">
        <Badge label="12 tool calls" />
        <Badge size="sm" label="12 tool calls" />
        <Badge label="Seed 1234" />
      </Example>
      <Example title="Qualifier tag" description="Marks evidence. Put the specifics in the text. Qualifiers have no colour: they aren't states.">
        {Q.map(([q, t]) => <QualifierTag key={q} qualifier={q} text={t} />)}
      </Example>
    </>
  );
}

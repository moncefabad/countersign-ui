import { ConfidenceIndicator } from "@/registry/countersign/ui/confidence-indicator";
import { Example } from "@/docs/site/doc-page";

export default function ConfidenceIndicatorExamples() {
  return (
    <>
      <Example title="band=high | medium | low" description="A number (two decimals at most), a 3-step meter and a band word. Defaults: ≥ 0.80 high, 0.50–0.79 medium, below 0.50 low. No colour: it’s evidence, not a state." className="flex-col flex-nowrap items-start">
        <ConfidenceIndicator value={0.82} />
        <ConfidenceIndicator value={0.64} />
        <ConfidenceIndicator value={0.38} />
      </Example>
      <Example title="In a key–value row" description="Hide the word when the row key already says Confidence.">
        <ConfidenceIndicator value={0.82} showLabel={false} />
      </Example>
    </>
  );
}

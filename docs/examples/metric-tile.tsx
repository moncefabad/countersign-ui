import { MetricTile } from "@/registry/countersign/ui/metric-tile";
import { Example } from "@/docs/site/doc-page";

export default function MetricTileExamples() {
  return (
    <>
      <Example title="size=md, three states" description="The delta has its reference and a true minus; it’s never green or red. A missing value reads Not logged with the reason, never 0. Loading is static." className="items-start">
        <MetricTile className="w-[240px]" label="Portfolio" value="$99,491" delta="−$509 since step 0" qualifier={{ qualifier: "simulated" }} />
        <MetricTile className="w-[240px]" label="Portfolio" state="not-logged" reason="The simulator sent no portfolio value for this run." qualifier={{ qualifier: "simulated" }} />
        <MetricTile className="w-[240px]" label="Portfolio" state="loading" qualifier={{ qualifier: "simulated" }} />
      </Example>
      <Example title="size=lg and counts by state" description="Fault counts and rejection counts are always shown apart." className="items-start">
        <MetricTile className="w-[300px]" size="lg" label="Customer lifetime value" value="$1,284" delta="method: 12-month average order × orders" qualifier={{ qualifier: "estimated" }} />
        <MetricTile className="w-[200px]" label="Rejected" value="0" delta="by Risk check" />
        <MetricTile className="w-[200px]" label="Unavailable" value="9" delta="no risk review · steps 88–96" />
      </Example>
    </>
  );
}

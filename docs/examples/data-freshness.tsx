import { DataFreshness } from "@/registry/countersign/ui/data-freshness";
import { Example } from "@/docs/site/doc-page";

export default function DataFreshnessExamples() {
  return (
    <Example title="status=live | updated | stale | unknown" description="Absolute time first, then the relative age. Live has the pulse (one per view, never per row; static under reduced motion). Unknown freshness is never shown as a time." className="flex-col flex-nowrap items-start">
      <DataFreshness status="live" detail="prices stream" time="14:05:12" />
      <DataFreshness status="updated" time="14:05:12" age="2 min ago" />
      <DataFreshness status="stale" age="14 min" time="13:51:02" />
      <DataFreshness status="unknown" />
    </Example>
  );
}

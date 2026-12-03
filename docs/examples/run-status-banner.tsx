import { RunStatusBanner } from "@/registry/countersign/ui/run-status-banner";
import { Example } from "@/docs/site/doc-page";

export default function RunStatusBannerExamples() {
  return (
    <Example title="All nine run states" description="One action each. Completed is never green and never shown when a step had a fault. Faults get the fault outline and are announced once as an alert; other changes are announced politely, never per step." className="flex-col flex-nowrap items-stretch">
      <RunStatusBanner state="ready" summary="Runs use synthetic prices, not market data." action={{ label: "Run" }} />
      <RunStatusBanner state="checking" summary="2 warnings before this run. You can still run." action={{ label: "Review warnings" }} />
      <RunStatusBanner state="running" summary="step 143 of 500 · 6 executed, 2 rejected" progress={{ current: 143, total: 500 }} action={{ label: "Cancel" }} />
      <RunStatusBanner state="waiting" summary="1 action needs you. The run continues after." action={{ label: "Review now" }} />
      <RunStatusBanner state="cancelled" summary="at step 143 of 500. Results so far are shown." action={{ label: "Run again" }} />
      <RunStatusBanner state="completed" summary="500 steps · 6 executed, 2 rejected" action={{ label: "Export" }} />
      <RunStatusBanner state="completed-errors" summary="9 steps had no risk review because Risk check was unavailable." action={{ label: "View problems" }} />
      <RunStatusBanner state="stopped" summary="at step 212: the simulator didn’t respond. Results to step 211 are kept." action={{ label: "Retry from step 212" }} />
      <RunStatusBanner state="couldnt-start" summary="Risk check isn’t responding. Check the service, then run again." action={{ label: "Run again" }} />
    </Example>
  );
}

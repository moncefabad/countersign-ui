import { OutageState } from "@/registry/countersign/ui/outage-state";
import { Button } from "@/registry/countersign/ui/button";
import { Example } from "@/docs/site/doc-page";

export default function OutageStateExamples() {
  return (
    <Example title="scope=panel" description="No decision because a system failed. The Unavailable diamond, slate and a dashed outline: never the rejection glyph, colour or word. Say “no decision” and “nothing ran”, then offer Retry and the service status.">
      <OutageState className="max-w-[560px]" body="Risk check hasn’t responded since 13:58:40. 9 proposals are waiting for a risk review; none were rejected and nothing ran." actions={<><Button variant="secondary" label="Retry all 9" /><Button variant="ghost" label="Service status" /></>} />
    </Example>
  );
}

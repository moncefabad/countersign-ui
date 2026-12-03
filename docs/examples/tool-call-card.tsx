import { ToolCallCard } from "@/registry/countersign/ui/tool-call-card";
import { Button } from "@/registry/countersign/ui/button";
import { Example } from "@/docs/site/doc-page";
import { REFUND_INPUT, REFUND_OUTPUT, json } from "@/docs/fixtures";

export default function ToolCallCardExamples() {
  return (
    <>
      <Example title="Collapsed and expanded" description="Enter toggles the disclosure (aria-expanded). Formatted input and output, with the raw JSON one tab away. JSON is never syntax-coloured: colour is reserved for states." className="flex-col flex-nowrap items-stretch">
        <ToolCallCard className="max-w-[560px]" tool="refunds.issue" status="executed" timing="840 ms" input={json(REFUND_INPUT)} output={json(REFUND_OUTPUT)} />
        <ToolCallCard className="max-w-[560px]" tool="refunds.issue" status="executed" timing="840 ms" input={json(REFUND_INPUT)} output={json(REFUND_OUTPUT)} defaultExpanded meta="started 14:05:12.180 · finished 14:05:13.020 · 840 ms" />
      </Example>
      <Example title="Error: Approved, not executed" description="Approved, but it didn’t run. A system fault (diamond, fault role), never a rejection. Retry and the raw call are one click away." className="flex-col flex-nowrap items-stretch">
        <ToolCallCard className="max-w-[560px]" tool="refunds.issue" status="not-executed" timing="312 ms" defaultExpanded input={json(REFUND_INPUT)}
          error={{ error: { code: "card_expired", http_status: 402, message: "The card on file has expired." } }}
          explanation="Approved, but it didn’t run: the card on file expired. Ask the customer for another payment method, then retry."
          actions={<><Button variant="secondary" label="Retry" /><Button variant="ghost" label="Open raw call" /></>} meta="started 14:06:40.108 · failed 14:06:40.420 · 312 ms" />
      </Example>
      <Example title="Unavailable and running" description="Unavailable: the copilot’s reply couldn’t be read, so nothing ran. Running: nothing is shown as done until the tool returns." className="flex-col flex-nowrap items-stretch">
        <ToolCallCard className="max-w-[560px]" tool="email.send" status="unavailable" timing="10.0 s" defaultExpanded error={{ error: "malformed_json", detail: "Unexpected token } at position 214" }} explanation="Unavailable · no decision. The copilot’s reply couldn’t be read, so nothing was sent. This isn’t a rejection." actions={<Button variant="secondary" label="Retry" />} />
        <ToolCallCard className="max-w-[560px]" tool="refunds.issue" status="running" timing="1.2 s so far" defaultExpanded />
      </Example>
    </>
  );
}

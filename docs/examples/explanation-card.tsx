import { ExplanationCard } from "@/registry/countersign/ui/explanation-card";
import { Button } from "@/registry/countersign/ui/button";
import { Example } from "@/docs/site/doc-page";
import { REJECTED_CHECKS } from "@/docs/fixtures";

export default function ExplanationCardExamples() {
  return (
    <>
      <Example title="outcome=rejected" description="Rule · limit · actual · margin, then every rule in order. Rules that didn’t run read Not checked, so nothing implies they passed." className="block">
        <ExplanationCard className="max-w-[640px]" outcome="rejected" subject="Step 177 · SELL 100 ORBT at $104.69" time="14:05:12" title="Rejected by Risk check · Max trade size"
          cells={{ rule: { value: "max_trade_size", sub: "rule 2 of 3" }, limit: { value: "$10,000", sub: "per trade" }, actual: { value: "$10,469", sub: "100 × $104.69" }, margin: { value: "+$469", sub: "4.7% over the limit", tone: "over" } }}
          checks={REJECTED_CHECKS} note="This SELL would have closed the position. The size cap applies to exits too, so the position stays open."
          actions={<><Button variant="ghost" label="Open raw call" /><Button variant="ghost" label="Show all rejected steps" /></>} />
      </Example>
      <Example title="outcome=approved" className="block">
        <ExplanationCard className="max-w-[640px]" outcome="approved" subject="Step 214 · BUY 60 ORBT at $151.20" time="14:06:02" title="Approved by Risk check · 3 of 3 rules passed"
          cells={{ rule: { value: "max_trade_size", sub: "deciding rule" }, limit: { value: "$10,000", sub: "per trade" }, actual: { value: "$9,072", sub: "60 × $151.20" }, margin: { value: "$928", sub: "9.3% under · headroom", tone: "under" } }}
          checks={[{ name: "1 · Enough cash", detail: "needs $9,072 · has $90,928", result: "passed" }, { name: "2 · Max trade size", detail: "$9,072 against $10,000", result: "passed" }, { name: "3 · Concentration", detail: "41.2% against a 50.0% limit", result: "passed" }]}
          note="Margins are computed from the proposal and the limits. Risk check returns values only for the rule that decided." actions={<Button variant="ghost" label="Open raw call" />} />
      </Example>
      <Example title="outcome=unavailable" description="No rules ran, so there are no cells and no rule rows: the type doesn’t accept them. It can’t look like a rejection." className="block">
        <ExplanationCard className="max-w-[640px]" outcome="unavailable" subject="Step 97 · BUY 60 ORBT proposed at $148.02" time="13:58:40" explanation="No decision. Risk check didn’t respond within 10 s, so nothing ran. This isn’t a rejection."
          note="No rules ran, so there are no rule rows. Steps 88–96 failed the same way." actions={<><Button variant="secondary" label="Retry step 97" /><Button variant="ghost" label="Open raw call" /></>} />
      </Example>
      <Example title="Narrow container" description="Under 600 px the cells wrap 2 × 2; under 480 px each rule row stacks its detail below. Container queries, so it adapts inside any panel." className="block">
        <ExplanationCard className="max-w-[360px]" outcome="rejected" subject="Step 177 · SELL 100 ORBT" time="14:05:12" title="Narrow: Rejected by Risk check · Max trade size"
          cells={{ rule: { value: "max_trade_size", sub: "rule 2 of 3" }, limit: { value: "$10,000", sub: "per trade" }, actual: { value: "$10,469", sub: "100 × $104.69" }, margin: { value: "+$469", sub: "4.7% over the limit", tone: "over" } }}
          checks={REJECTED_CHECKS} />
      </Example>
    </>
  );
}

"use client";
import { Input } from "@/registry/countersign/ui/input";
import { Example } from "@/docs/site/doc-page";

export default function InputExamples() {
  return (
    <>
      <Example title="Default with prefix, suffix and hint" description="Units go in the prefix or suffix; the value stays pure numbers in Mono. The hint is linked with aria-describedby." className="items-start">
        <div className="w-[280px]"><Input label="Max trade size" prefix="$" suffix="USD" unitLabel="US dollars" defaultValue="10,000" hint="Risk check rejects any single trade worth more than this." /></div>
        <div className="w-[280px]"><Input label="Timeout" suffix="ms" unitLabel="milliseconds" defaultValue="10000" hint="Calls slower than this count as Unavailable." /></div>
      </Example>
      <Example title="Error" description="The message says the rule, then the fix. The border alone never signals the error; aria-invalid is set." className="items-start">
        <div className="w-[280px]"><Input label="Max trade size" prefix="$" suffix="USD" defaultValue="0" error="Must be more than $0. Enter the largest trade you'll allow." /></div>
      </Example>
      <Example title="Disabled and read-only" className="items-start">
        <div className="w-[280px]"><Input label="Seed" defaultValue="1234" disabled hint="Fixed for this simulated run." /></div>
        <div className="w-[280px]"><Input label="Run ID" defaultValue="run_7f2e" readOnly hint="Copy it to share the run." /></div>
      </Example>
      <Example title="Text entry" className="items-start">
        <div className="w-[280px]"><Input label="Strategy name" mono={false} placeholder="Crossover 5/30" hint="Shown in the timeline and the audit trail." /></div>
      </Example>
    </>
  );
}

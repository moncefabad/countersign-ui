"use client";

import { PreflightCheck } from "@/registry/countersign/ui/preflight-check";
import { Example } from "@/docs/site/doc-page";
import { PREFLIGHT_BLOCKING, PREFLIGHT_WARNING } from "@/docs/fixtures";

export default function PreflightCheckExamples() {
  return (
    <>
      <Example title="result=warnings → fix-chosen (live)" description="Before a fix is chosen there’s only a neutral ghost Run anyway. Choosing a fix shows the new value with Undo, and the primary names it: “Run with quantity 66”. Maths in plain words, numbers in Geist Mono." className="block">
        <PreflightCheck className="max-w-[600px]" items={[PREFLIGHT_WARNING]} checkCount={4} runAnywayNote="Run anyway keeps your original quantity of 100." />
      </Example>
      <Example title="result=blocking" description="No run button until a fix is chosen; the reason says why." className="block">
        <PreflightCheck className="max-w-[600px]" items={[PREFLIGHT_BLOCKING]} checkCount={4} />
      </Example>
      <Example title="result=clear" className="block">
        <PreflightCheck className="max-w-[600px]" items={[]} checkCount={4} clearNote="Cash, trade size, concentration and SMA order are all within limits for this run." />
      </Example>
    </>
  );
}

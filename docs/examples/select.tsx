"use client";
import * as React from "react";
import { Select } from "@/registry/countersign/ui/select";
import { Example } from "@/docs/site/doc-page";

const POLICIES = [
  { value: "strict", label: "Strict", detail: "$5,000 cap" },
  { value: "default", label: "Default", detail: "$10,000 cap" },
  { value: "loose", label: "Loose", detail: "$25,000 cap" },
];

export default function SelectExamples() {
  const [value, setValue] = React.useState("default");
  return (
    <>
      <Example title="Default" description="Each option shows its consequential number. Open with Enter, Space or ↓; move with ↑/↓; Esc closes and returns focus." className="items-start">
        <div className="w-[280px]"><Select label="Risk policy" options={POLICIES} value={value} onValueChange={setValue} hint={`Selected: ${POLICIES.find((p) => p.value === value)?.detail}`} /></div>
      </Example>
      <Example title="Error and disabled" className="items-start">
        <div className="w-[280px]"><Select label="Risk policy" options={POLICIES} error="Choose a policy before running." /></div>
        <div className="w-[280px]"><Select label="Risk policy" options={POLICIES} defaultValue="strict" disabled /></div>
      </Example>
    </>
  );
}

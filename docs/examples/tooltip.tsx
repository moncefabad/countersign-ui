"use client";
import { Info } from "lucide-react";
import { Button, IconButton } from "@/registry/countersign/ui/button";
import { Tooltip } from "@/registry/countersign/ui/tooltip";
import { Example } from "@/docs/site/doc-page";

export default function TooltipExamples() {
  return (
    <Example title="Placement" description="Shows after 500 ms on hover and at once on focus. Esc dismisses. One sentence, never essential.">
      <Tooltip text="Value of the trade at execution: quantity × price."><IconButton icon={Info} aria-label="What is trade value?" /></Tooltip>
      <Tooltip text="Rules that didn't run are listed as Not checked." placement="bottom"><Button variant="ghost" label="Rule order" /></Tooltip>
    </Example>
  );
}

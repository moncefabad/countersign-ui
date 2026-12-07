"use client";
import { Check, Ellipsis, Pencil, RotateCcw } from "lucide-react";
import { Button, IconButton } from "@/registry/countersign/ui/button";
import { Example } from "@/docs/site/doc-page";

export default function ButtonExamples() {
  return (
    <>
      <Example title="Variants" description="One filled primary per view. Secondary and ghost are neutral. Destructive is neutral too, with the trash icon and an explicit verb; it always opens a destructive Dialog.">
        <Button variant="primary" label="Approve refund" />
        <Button variant="secondary" label="Edit before running" />
        <Button variant="ghost" label="Open raw call" />
        <Button variant="destructive" label="Delete strategy" />
      </Example>
      <Example title="Sizes" description="md is 34 px in Compact and 40 px in Comfortable; sm is 28 / 32 px.">
        <Button size="md" label="Run" />
        <Button size="sm" label="Run" />
        <Button size="sm" variant="secondary" label="Retry step 97" icon={RotateCcw} showIcon />
        <Button size="sm" variant="destructive" label="Delete strategy" />
      </Example>
      <Example title="States" description="Hover, focus-visible and pressed are live: hover, tab or press the buttons. Loading keeps the label and sets aria-busy; disabled is exempt from contrast.">
        <Button label="Approving…" loading />
        <Button label="Approve" disabled />
        <Button variant="secondary" label="Edit before running" disabled />
        <Button variant="secondary" label="Approved" icon={Check} showIcon />
      </Example>
      <Example title="Icon button" description="Every icon button needs an aria-label.">
        <IconButton icon={Ellipsis} aria-label="More actions" />
        <IconButton icon={Pencil} aria-label="Edit order 4815" variant="secondary" />
        <IconButton icon={Check} aria-label="Approve" variant="primary" />
        <IconButton icon={Ellipsis} aria-label="More actions" size="sm" />
        <IconButton icon={Ellipsis} aria-label="More actions (disabled)" disabled />
      </Example>
    </>
  );
}

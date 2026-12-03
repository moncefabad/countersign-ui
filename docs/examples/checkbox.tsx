"use client";
import * as React from "react";
import { Checkbox, Switch } from "@/registry/countersign/ui/checkbox";
import { Example } from "@/docs/site/doc-page";

export default function CheckboxExamples() {
  const [items, setItems] = React.useState([true, false]);
  const all = items.every(Boolean) ? true : items.some(Boolean) ? "mixed" : false;
  return (
    <>
      <Example title="Checkbox" description="Checked is monochrome: ion is reserved. The whole row is the 24 px target." className="flex-col flex-nowrap items-start">
        <Checkbox label="Notify the customer" />
        <Checkbox label="Notify the customer" defaultChecked />
        <Checkbox label="Notify the customer" checked="mixed" />
        <Checkbox label="Notify the customer" disabled />
        <Checkbox label="Notify the customer" defaultChecked disabled />
      </Example>
      <Example title="Mixed (select all)" className="flex-col flex-nowrap items-start">
        <Checkbox label="All 2 orders" checked={all} onCheckedChange={(c) => setItems(items.map(() => c === true))} />
        <div className="flex flex-col pl-cs-6">
          {["Order 4821", "Order 4830"].map((l, i) => (
            <Checkbox key={l} label={l} checked={items[i]} onCheckedChange={(c) => setItems(items.map((v, j) => (j === i ? c === true : v)))} />
          ))}
        </div>
      </Example>
      <Example title="Switch" description="For settings that apply immediately. The state is written (On / Off), never shown by position alone." className="flex-col flex-nowrap items-start">
        <Switch label="Auto-approve under $100" defaultOn />
        <Switch label="Auto-approve under $100" />
        <Switch label="Auto-approve under $100" defaultOn disabled />
      </Example>
    </>
  );
}

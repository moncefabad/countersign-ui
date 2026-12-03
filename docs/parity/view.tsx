"use client";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Ellipsis } from "lucide-react";
import { Button, IconButton } from "@/registry/countersign/ui/button";
import { Input } from "@/registry/countersign/ui/input";
import { Select } from "@/registry/countersign/ui/select";
import { Checkbox, Switch } from "@/registry/countersign/ui/checkbox";
import { Tab, Tabs, TabsList } from "@/registry/countersign/ui/tabs";
import { DataTable, type Column, type DecisionValue } from "@/registry/countersign/ui/data-table";
import { Dialog, DialogAction, DialogCancel, DialogClose } from "@/registry/countersign/ui/dialog";
import { SideDrawer, SideDrawerClose } from "@/registry/countersign/ui/side-drawer";
import { Tooltip } from "@/registry/countersign/ui/tooltip";
import { Toast, type ToastKind } from "@/registry/countersign/ui/toast";
import { Toast as ToastPrimitive } from "radix-ui";
import { Badge, QualifierTag, type Qualifier } from "@/registry/countersign/ui/badge";
import { Card } from "@/registry/countersign/ui/card";

// data-force="hover|focus-visible|active" is applied with CDP CSS.forcePseudoState by scripts/parity.mjs.
const STATES = ["default", "hover", "focus-visible", "active"] as const;
const force = (s: string) => (s === "default" ? {} : { "data-force": s });

function Specimen({ name, children, className = "" }: { name: string; children: React.ReactNode; className?: string }) {
  return <section data-specimen={name} className={`inline-flex bg-surface-base p-cs-6 ${className}`}>{children}</section>;
}

const POLICIES = [
  { value: "strict", label: "Strict", detail: "$5,000 cap" },
  { value: "default", label: "Default", detail: "$10,000 cap" },
  { value: "loose", label: "Loose", detail: "$25,000 cap" },
];

type Row = { id: string; time: string; decision: DecisionValue; action: string; amount: string | null };
const ROWS: Row[] = [
  { id: "1", time: "14:05:12", decision: { state: "executed", label: "Executed" }, action: "refunds.issue · order 4821", amount: "$240.00" },
  { id: "2", time: "14:04:58", decision: { state: "approved", label: "Approved" }, action: "db.migrate · 0042_add_index", amount: null },
  { id: "3", time: "14:04:31", decision: { state: "rejected", label: "Rejected" }, action: "orders.cancel · order 4822", amount: "$1,180.00" },
  { id: "4", time: "14:03:10", decision: { state: "held", label: "Held · no action" }, action: "refunds.issue · order 4822", amount: "$0.00" },
  { id: "5", time: "14:02:11", decision: { state: "needs-review", label: "Needs review" }, action: "refunds.issue · order 4821", amount: "$240.00" },
];
// Figma's width=fill example has a sixth row since Step 6 (the copilot demo needed six rows).
const ROWS_FILL: Row[] = [...ROWS, { id: "6", time: "14:01:52", decision: { state: "unavailable", label: "Unavailable · no decision" }, action: "email.send · reply couldn’t be read", amount: null }];
const COLS: Column<Row>[] = [
  { key: "time", header: "Time", kind: "mono", width: 110, sortable: true, value: (r) => r.time },
  { key: "decision", header: "Decision", kind: "decision", width: 180, sortable: true, value: (r) => r.decision },
  { key: "action", header: "Action", value: (r) => r.action },
  { key: "amount", header: "Amount", kind: "numeric", width: 140, sortable: true, value: (r) => r.amount },
];

const TOASTS: Record<ToastKind, { title: string; body: string; action?: string }> = {
  info: { title: "Copied", body: "Raw JSON for step 177 is on your clipboard." },
  executed: { title: "Executed · refunds.issue", body: "Refund of $240.00 on order #4821. 840 ms.", action: "View" },
  "not-executed": { title: "Approved, not executed", body: "refunds.issue returned 402 card_expired.", action: "Retry" },
  "needs-review": { title: "Needs review", body: "A refund of $240.00 is waiting. Expires in 28 min.", action: "Review" },
};

export function ParityView({ slug }: { slug: string }) {
  const q = useSearchParams();
  const open = q.get("open");
  return <div className="flex flex-col items-start gap-cs-6 p-cs-6">{render(slug, open)}</div>;
}

function render(slug: string, open: string | null) {
  switch (slug) {
    case "button":
      return (
        <>
          <Specimen name="Button">
            <div className="grid grid-cols-[repeat(12,auto)] items-center gap-x-cs-4 gap-y-cs-4">
              {(["primary", "secondary", "ghost", "destructive"] as const).flatMap((v) =>
                (["md", "sm"] as const).flatMap((size) => [
                  ...STATES.map((s) => <Button key={v + size + s} variant={v} size={size} label="Approve" {...force(s)} />),
                  <Button key={v + size + "d"} variant={v} size={size} label="Approve" disabled />,
                  <Button key={v + size + "l"} variant={v} size={size} label="Approve" loading />,
                ]),
              )}
            </div>
          </Specimen>
          <Specimen name="Icon button">
            <div className="grid grid-cols-[repeat(10,auto)] items-center gap-cs-4">
              {(["secondary", "ghost", "primary"] as const).flatMap((v) =>
                (["md", "sm"] as const).flatMap((size) => [
                  ...STATES.map((s) => <IconButton key={v + size + s} variant={v} size={size} icon={Ellipsis} aria-label="More" {...force(s)} />),
                  <IconButton key={v + size + "d"} variant={v} size={size} icon={Ellipsis} aria-label="More" disabled />,
                ]),
              )}
            </div>
          </Specimen>
        </>
      );
    case "input": {
      const common = { label: "Max trade size", prefix: "$", suffix: "USD", defaultValue: "10,000" };
      const hint = "Risk check rejects any single trade worth more than this.";
      return (
        <Specimen name="Input">
          <div className="grid grid-cols-[repeat(6,280px)] items-start gap-cs-6">
            <div className="w-[280px]"><Input {...common} hint={hint} /></div>
            <div className="w-[280px]" data-force-within="hover"><Input {...common} hint={hint} /></div>
            <div className="w-[280px]" data-force-input="focus-visible"><Input {...common} hint={hint} /></div>
            <div className="w-[280px]"><Input {...common} error="Must be more than $0. Enter the largest trade you'll allow." /></div>
            <div className="w-[280px]"><Input {...common} hint={hint} disabled /></div>
            <div className="w-[280px]"><Input {...common} hint="Set by the policy owner. Read-only." readOnly /></div>
          </div>
        </Specimen>
      );
    }
    case "select":
      return (
        <Specimen name="Select" className="min-h-[220px]">
          <div className="grid grid-cols-[repeat(6,280px)] items-start gap-cs-6">
            {["default", "hover", "focus-visible", "open", "error", "disabled"].map((s) => (
              <div key={s} className="w-[280px]" data-force-trigger={s === "hover" || s === "focus-visible" ? s : undefined}>
                <Select label="Risk policy" options={POLICIES} defaultValue="default" error={s === "error" ? "Choose a policy before running." : undefined} disabled={s === "disabled"} defaultOpen={s === "open" && open === "open"} />
              </div>
            ))}
          </div>
        </Specimen>
      );
    case "checkbox":
      return (
        <>
          <Specimen name="Checkbox">
            <div className="grid grid-cols-4 gap-x-cs-6 gap-y-cs-4">
              {([false, true, "mixed"] as const).flatMap((c) =>
                ["default", "hover", "focus-visible", "disabled"].map((s) => (
                  <div key={String(c) + s} data-force-control={s === "hover" || s === "focus-visible" ? s : undefined}>
                    <Checkbox label="Notify the customer" checked={c} disabled={s === "disabled"} />
                  </div>
                )),
              )}
            </div>
          </Specimen>
          <Specimen name="Switch">
            <div className="grid grid-cols-4 gap-x-cs-6 gap-y-cs-4">
              {[false, true].flatMap((on) =>
                ["default", "hover", "focus-visible", "disabled"].map((s) => (
                  <div key={String(on) + s} data-force-control={s === "hover" || s === "focus-visible" ? s : undefined}>
                    <Switch label="Auto-approve under $100" on={on} disabled={s === "disabled"} />
                  </div>
                )),
              )}
            </div>
          </Specimen>
        </>
      );
    case "tabs":
      return (
        <>
          <Specimen name="Tab">
            <Tabs value="sel">
              <TabsList aria-label="Tab states" className="gap-cs-6 shadow-none">
                <Tab value="a" label="Rejected" count={2} />
                <Tab value="b" label="Rejected" count={2} data-force="hover" />
                <Tab value="sel" label="Rejected" count={2} />
                <Tab value="c" label="Rejected" count={2} data-force="focus-visible" />
                <Tab value="d" label="Rejected" count={0} disabled />
              </TabsList>
            </Tabs>
          </Specimen>
          <Specimen name="Tabs">
            <Tabs value="timeline">
              <TabsList aria-label="Run views">
                <Tab value="timeline" label="Timeline" count={14} />
                <Tab value="rejected" label="Rejected" count={2} />
                <Tab value="problems" label="Problems" count={1} />
                <Tab value="raw" label="Raw messages" />
              </TabsList>
            </Tabs>
          </Specimen>
        </>
      );
    case "data-table":
      return (
        <Specimen name="Data table">
          <div className="flex w-[960px] flex-col gap-cs-10">
            <DataTable label="hug" columns={COLS.map((c) => (c.key === "action" ? { ...c, width: 290 } : c))} rows={ROWS} rowKey={(r) => r.id} width="hug" defaultSort={{ key: "time", direction: "descending" }} selectedKey="3" onSelect={() => {}} footer="5 of 12 tool calls" />
            <DataTable label="fill" columns={COLS} rows={ROWS_FILL} rowKey={(r) => r.id} width="fill" defaultSort={{ key: "time", direction: "descending" }} selectedKey="3" onSelect={() => {}} footer="6 of 12 tool calls" />
          </div>
        </Specimen>
      );
    case "dialog":
      return (
        <>
          <Dialog
            defaultOpen={open === "default"}
            title="Approve refund of $240.00?"
            body="refunds.issue runs once, for order #4821. A sent refund can't be recalled from here."
            actions={<><DialogClose asChild><Button variant="secondary" label="Cancel" /></DialogClose><DialogClose asChild><Button label="Approve refund" /></DialogClose></>}
          />
          <Dialog
            kind="destructive"
            defaultOpen={open === "destructive"}
            title="Delete strategy “Crossover 5/30”?"
            body="The strategy and its 14 simulated runs are removed for everyone. The audit records of past decisions are kept. This can't be undone."
            actions={<><DialogCancel asChild><Button variant="secondary" label="Cancel" /></DialogCancel><DialogAction asChild><Button variant="destructive" label="Delete strategy" /></DialogAction></>}
          />
        </>
      );
    case "side-drawer":
      return (
        <SideDrawer
          defaultOpen={open === "drawer"}
          title="Step 177 · Rejected"
          subtitle="run_7f2e · 14:05:12"
          footer={<><Button variant="ghost" label="Open raw call" /><SideDrawerClose asChild><Button variant="secondary" label="Close" /></SideDrawerClose></>}
        >
          <p className="text-body-m text-text-secondary">Drawer content: an explanation card, a tool-call card or a diff, in Compact density.</p>
        </SideDrawer>
      );
    case "tooltip":
      return (
        <div className="flex gap-cs-16 p-cs-16">
          <Tooltip text="Value of the trade at execution: quantity × price."><button data-tip="top" className="size-6">i</button></Tooltip>
          <Tooltip text="Value of the trade at execution: quantity × price." placement="bottom"><button data-tip="bottom" className="size-6">i</button></Tooltip>
        </div>
      );
    case "toast":
      return (
        <Specimen name="Toast" className="w-[1720px]">
          <ToastPrimitive.Provider label="Parity">
            {(Object.keys(TOASTS) as ToastKind[]).map((k) => (
              <Toast key={k} kind={k} className="shrink-0" title={TOASTS[k].title} body={TOASTS[k].body} duration={Infinity} action={TOASTS[k].action ? { label: TOASTS[k].action!, onClick: () => {} } : undefined} />
            ))}
            <ToastPrimitive.Viewport hotkey={[]} label="Parity" className="m-0 flex w-max list-none items-start gap-cs-6 p-0" />
          </ToastPrimitive.Provider>
        </Specimen>
      );
    case "badge": {
      const Q: Qualifier[] = ["simulated", "estimated", "stale", "low-confidence", "flagged", "not-logged"];
      return (
        <>
          <Specimen name="Badge"><div className="flex flex-col items-start gap-cs-3"><Badge label="12 tool calls" /><Badge size="sm" label="12 tool calls" /></div></Specimen>
          <Specimen name="Qualifier tag"><div className="flex gap-cs-4">{Q.map((q) => <QualifierTag key={q} qualifier={q} text={q === "stale" ? "Stale · 14 min" : q === "low-confidence" ? "Confidence 0.58 · low" : undefined} />)}</div></Specimen>
        </>
      );
    }
    case "card":
      return (
        <Specimen name="Card">
          <div className="flex gap-cs-6">
            {(["base", "raised", "inset"] as const).map((s) => (
              <Card key={s} surface={s} title="Explanation" className="w-[320px]">
                <p className="text-body-s text-text-secondary">Panels and cards sit on raised. Light mode adds the Elevation/Raised shadow.</p>
              </Card>
            ))}
          </div>
        </Specimen>
      );
  }
  return null;
}

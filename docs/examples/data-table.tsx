"use client";
import * as React from "react";
import { DataTable, type Column, type DecisionValue } from "@/registry/countersign/ui/data-table";
import { Example } from "@/docs/site/doc-page";

type Row = { id: string; time: string; decision: DecisionValue; action: string; amount: string | null; sortAmount: number };

// Fictional data: the Ops copilot review queue from the demo screens.
const ROWS: Row[] = [
  { id: "4821", time: "14:05:10", decision: { state: "needs-review", label: "Needs review" }, action: "refunds.issue · order 4821", amount: "$240.00", sortAmount: 240 },
  { id: "4815", time: "14:05:02", decision: { state: "edited", label: "Edited before running" }, action: "refunds.issue · order 4815 · ran 14:05:05", amount: "$180.00", sortAmount: 180 },
  { id: "e312", time: "14:04:58", decision: { state: "needs-review", label: "Needs review" }, action: "email.send · delay notice to 312 customers", amount: "312 emails", sortAmount: 0 },
  { id: "4830", time: "14:04:31", decision: { state: "needs-review", label: "Needs review" }, action: "orders.cancel · order 4830", amount: "$1,180.00", sortAmount: 1180 },
  { id: "0042", time: "13:40:02", decision: { state: "approved", label: "Approved" }, action: "db.migrate · 0042_add_index", amount: null, sortAmount: -1 },
];

const COLUMNS: Column<Row>[] = [
  { key: "time", header: "Time", kind: "mono", width: 110, sortable: true, value: (r) => r.time },
  { key: "decision", header: "Decision", kind: "decision", width: 180, sortable: true, value: (r) => r.decision },
  { key: "action", header: "Action", kind: "text", value: (r) => r.action },
  { key: "amount", header: "Amount", kind: "numeric", width: 140, sortable: true, value: (r) => r.amount, sortValue: (r) => r.sortAmount },
];

export default function DataTableExamples() {
  const [selected, setSelected] = React.useState<string | null>("4821");
  return (
    <>
      <Example title="width=fill, selectable" description="Fills its container: Time, Decision and Amount keep their widths, Action takes the rest. ↑/↓ move the selection, Enter opens. Selection is a soft fill, a short marker and aria-selected. The missing amount reads Not logged, never 0." className="block">
        <DataTable label="Review queue" columns={COLUMNS} rows={ROWS} rowKey={(r) => r.id} width="fill" defaultSort={{ key: "time", direction: "descending" }} selectedKey={selected} onSelect={setSelected} footer={`${ROWS.length} of 14 actions today · newest first`} />
      </Example>
      <Example title="width=hug" description="Fixed column widths (720 px), for narrow panels." className="block">
        <DataTable label="Tool calls" columns={COLUMNS.map((c) => (c.key === "action" ? { ...c, width: 290 } : c))} rows={ROWS.slice(0, 3)} rowKey={(r) => r.id} width="hug" footer="3 of 12 tool calls" />
      </Example>
      <Example title="Empty and loading" description="Loading rows are static: no shimmer." className="flex-col flex-nowrap items-stretch">
        <DataTable label="Rejected decisions" columns={COLUMNS} rows={[]} rowKey={(r) => r.id} width="fill" emptyMessage="No rejected decisions in this run." />
        <DataTable label="Loading decisions" columns={COLUMNS} rows={[]} rowKey={(r) => r.id} width="fill" loading />
      </Example>
    </>
  );
}

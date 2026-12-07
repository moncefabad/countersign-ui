import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { DataTable, type Column, type DecisionValue } from "@/registry/countersign/ui/data-table";

type Row = { id: string; time: string; decision: DecisionValue; action: string; amount: number | null };
const ROWS: Row[] = [
  { id: "a", time: "14:05:10", decision: { state: "needs-review", label: "Needs review" }, action: "refunds.issue · order 4821", amount: 240 },
  { id: "b", time: "14:05:02", decision: { state: "edited", label: "Edited before running" }, action: "refunds.issue · order 4815", amount: 180 },
  { id: "c", time: "13:40:02", decision: { state: "approved", label: "Approved" }, action: "db.migrate · 0042_add_index", amount: null },
];
const COLS: Column<Row>[] = [
  { key: "time", header: "Time", kind: "mono", width: 110, sortable: true, value: (r) => r.time },
  { key: "decision", header: "Decision", kind: "decision", width: 180, value: (r) => r.decision },
  { key: "action", header: "Action", value: (r) => r.action },
  { key: "amount", header: "Amount", kind: "numeric", width: 140, sortable: true, value: (r) => (r.amount === null ? null : `$${r.amount.toFixed(2)}`), sortValue: (r) => r.amount ?? -1 },
];

describe("DataTable", () => {
  it("renders a labelled table with header, rows and footer", () => {
    render(<DataTable label="Review queue" columns={COLS} rows={ROWS} rowKey={(r) => r.id} footer="3 of 14 actions today" />);
    const table = screen.getByRole("table", { name: "Review queue" });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(4);
    expect(within(table).getAllByRole("row")).toHaveLength(4);
    expect(table.parentElement!.parentElement).toHaveTextContent("3 of 14 actions today");
  });

  it("missing values read Not logged, never 0; numbers are Mono and right-aligned", () => {
    render(<DataTable label="q" columns={COLS} rows={ROWS} rowKey={(r) => r.id} />);
    expect(screen.getByText("Not logged")).toBeInTheDocument();
    const amount = screen.getByText("$240.00");
    expect(amount.className).toContain("font-cs-mono");
    expect(amount.parentElement!.parentElement!.className).toContain("justify-end");
  });

  it("decision cells show the glyph (hidden) and the state word", () => {
    const { container } = render(<DataTable label="q" columns={COLS} rows={ROWS} rowKey={(r) => r.id} />);
    expect(screen.getByText("Needs review")).toBeInTheDocument();
    const glyph = container.querySelector('[data-state-glyph="needs-review"]');
    expect(glyph).toHaveAttribute("aria-hidden", "true");
  });

  it("sorts by header button and exposes aria-sort", async () => {
    render(<DataTable label="q" columns={COLS} rows={ROWS} rowKey={(r) => r.id} />);
    const th = screen.getByRole("columnheader", { name: /Amount/ });
    expect(th).toHaveAttribute("aria-sort", "none");
    await userEvent.click(within(th).getByRole("button"));
    expect(th).toHaveAttribute("aria-sort", "ascending");
    let rows = screen.getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("Not logged");
    await userEvent.click(within(th).getByRole("button"));
    expect(th).toHaveAttribute("aria-sort", "descending");
    rows = screen.getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("$240.00");
    expect(screen.getByRole("columnheader", { name: "Action" })).not.toHaveAttribute("aria-sort");
  });

  it("selectable: grid role, aria-selected, ↑/↓ move and Enter activates", async () => {
    const onActivate = vi.fn();
    function T() {
      const [sel, setSel] = React.useState<string | null>("a");
      return <DataTable label="q" columns={COLS} rows={ROWS} rowKey={(r) => r.id} selectedKey={sel} onSelect={setSel} onActivate={onActivate} />;
    }
    render(<T />);
    expect(screen.getByRole("grid", { name: "q" })).toBeInTheDocument();
    const rows = () => screen.getAllByRole("row").slice(1);
    expect(rows()[0]).toHaveAttribute("aria-selected", "true");
    expect(rows()[0]).toHaveAttribute("tabindex", "0");
    expect(rows()[1]).toHaveAttribute("tabindex", "-1");
    rows()[0].focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(rows()[1]).toHaveFocus();
    expect(rows()[1]).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{Enter}");
    expect(onActivate).toHaveBeenCalledWith("b");
  });

  it("width fill vs hug", () => {
    const { container, rerender } = render(<DataTable label="q" columns={COLS} rows={ROWS} rowKey={(r) => r.id} width="fill" />);
    expect(container.firstChild).toHaveAttribute("data-width", "fill");
    expect(container.querySelector("table")!.style.width).toBe("100%");
    rerender(<DataTable label="q" columns={COLS.map((c) => ({ ...c, width: c.width ?? 290 }))} rows={ROWS} rowKey={(r) => r.id} width="hug" />);
    expect(container.querySelector("table")!.style.width).toBe("720px");
  });

  it("empty and loading rows", () => {
    const { rerender } = render(<DataTable label="q" columns={COLS} rows={[]} rowKey={(r) => r.id} emptyMessage="No rejected decisions in this run." />);
    expect(screen.getByText("No rejected decisions in this run.")).toBeInTheDocument();
    rerender(<DataTable label="q" columns={COLS} rows={[]} rowKey={(r) => r.id} loading />);
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading rows…")).toBeInTheDocument();
  });
});

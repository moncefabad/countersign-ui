"use client";
import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn, focusRing, mixed, scrollRegionProps, stateTransition, useOverflowX } from "@/registry/countersign/lib/utils";
import { Glyph } from "@/registry/countersign/ui/glyph";
import type { GlyphState } from "@/registry/countersign/lib/glyphs";

/*
 * Data table. Figma: Core › Table header cell (29:249), Table cell (29:265), Table row (29:322), Data table (57:395).
 * Data table width: hug (fixed column widths) | fill (fills the container; fixed columns keep their
 * widths and the column without a width takes the rest). Header cell: align, sort. Cell: kind.
 * Row: kind data | empty | loading, state default | hover | selected | focus.
 */
export type CellKind = "text" | "numeric" | "mono" | "decision" | "muted";
export type SortDirection = "ascending" | "descending";
export type DecisionValue = { state: GlyphState; label: string };

export type Column<Row> = {
  key: string;
  header: string;
  kind?: CellKind;
  /** Defaults to end for numeric, start otherwise. */
  align?: "start" | "end";
  /** Width in px. In width=fill, leave one column without a width: it takes the rest. */
  width?: number;
  sortable?: boolean;
  /** Read a cell value. Return null or undefined for a missing value: it shows as the muted "Not logged". */
  value: (row: Row) => string | number | DecisionValue | null | undefined;
  /** Comparable value for sorting (defaults to `value`). */
  sortValue?: (row: Row) => string | number;
};

export type DataTableProps<Row> = {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  /** Accessible name of the table, e.g. "Review queue". */
  label: string;
  width?: "hug" | "fill";
  sort?: { key: string; direction: SortDirection } | null;
  defaultSort?: { key: string; direction: SortDirection } | null;
  onSortChange?: (sort: { key: string; direction: SortDirection }) => void;
  /** Makes rows selectable (single selection, ↑/↓ to move, Enter to activate). */
  selectedKey?: string | null;
  onSelect?: (key: string) => void;
  onActivate?: (key: string) => void;
  /** Footer count. Keep it equal to the visible rows: "5 of 14 actions today". */
  footer?: React.ReactNode;
  emptyMessage?: string;
  loading?: boolean;
  className?: string;
};

const isDecision = (v: unknown): v is DecisionValue => typeof v === "object" && v !== null && "state" in v;

function Cell({ kind, value, align }: { kind: CellKind; value: ReturnType<Column<unknown>["value"]>; align: "start" | "end" }) {
  const missing = value === null || value === undefined;
  const k = missing ? "muted" : kind;
  return (
    <div className={cn("flex h-row-height items-center gap-inline-gap px-cell-pad-x", align === "end" && "justify-end")}>
      {k === "decision" && isDecision(value) ? (
        <>
          <Glyph state={value.state} size={12} />
          <span className="truncate text-label-s text-text-primary">{value.label}</span>
        </>
      ) : k === "muted" ? (
        <span className="text-body-s text-text-tertiary">{missing ? "Not logged" : String(value)}</span>
      ) : (
        <span className={cn("truncate text-text-primary", k === "numeric" || k === "mono" ? "text-data-s tabular-nums" : "text-body-s")}>{k === "numeric" || k === "mono" ? <span className="font-cs-mono">{String(value)}</span> : String(value)}</span>
      )}
    </div>
  );
}

export function DataTable<Row>({
  columns, rows, rowKey, label, width = "hug", sort: sortProp, defaultSort = null, onSortChange,
  selectedKey, onSelect, onActivate, footer, emptyMessage = "No rows.", loading = false, className,
}: DataTableProps<Row>) {
  const [innerSort, setInnerSort] = React.useState(defaultSort);
  const sort = sortProp === undefined ? innerSort : sortProp;
  const selectable = onSelect !== undefined || selectedKey !== undefined;
  const [focusKey, setFocusKey] = React.useState<string | null>(null);
  const rowRefs = React.useRef(new Map<string, HTMLTableRowElement>());

  const sorted = React.useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return rows;
    const get = col.sortValue ?? ((r: Row) => { const v = col.value(r); return isDecision(v) ? v.label : (v ?? ""); });
    const out = [...rows].sort((a, b) => { const x = get(a), y = get(b); return x < y ? -1 : x > y ? 1 : 0; });
    return sort.direction === "descending" ? out.reverse() : out;
  }, [rows, columns, sort]);

  const toggleSort = (key: string) => {
    const next = { key, direction: (sort?.key === key && sort.direction === "ascending" ? "descending" : "ascending") as SortDirection };
    if (sortProp === undefined) setInnerSort(next);
    onSortChange?.(next);
  };

  const keys = sorted.map(rowKey);
  const tabStop = focusKey && keys.includes(focusKey) ? focusKey : selectedKey && keys.includes(selectedKey) ? selectedKey : keys[0];
  const move = (from: string, delta: number) => {
    const i = Math.min(keys.length - 1, Math.max(0, keys.indexOf(from) + delta));
    const k = keys[i];
    setFocusKey(k);
    rowRefs.current.get(k)?.focus();
    onSelect?.(k);
  };
  const colStyle = (c: Column<Row>) => (c.width ? { width: c.width } : undefined);
  const tableWidth = width === "hug" ? columns.reduce((n, c) => n + (c.width ?? 160), 0) : undefined;

  const [scrollRef, overflows] = useOverflowX<HTMLDivElement>();
  return (
    <div className={cn("font-cs-sans overflow-hidden rounded-md bg-surface-raised p-cs-1-5 inset-ring inset-ring-border-card", width === "fill" ? "w-full" : "w-fit max-w-full", className)} data-width={width}>
      <div ref={scrollRef} {...scrollRegionProps(overflows, label)} className={cn("relative overflow-x-auto rounded-sm", focusRing, "focus-visible:-outline-offset-2")}>
        <table
          role={selectable ? "grid" : undefined}
          aria-label={label}
          aria-busy={loading || undefined}
          className="table-fixed border-collapse"
          style={{ width: tableWidth ?? "100%" }}
        >
          <colgroup>{columns.map((c) => <col key={c.key} style={colStyle(c)} />)}</colgroup>
          <thead>
            <tr>
              {columns.map((c) => {
                const align = c.align ?? (c.kind === "numeric" ? "end" : "start");
                const active = sort?.key === c.key;
                const SortIcon = !active ? ArrowUpDown : sort!.direction === "ascending" ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={c.sortable ? (active ? sort!.direction : "none") : undefined}
                    className={cn("h-row-height p-0 font-normal shadow-[inset_0_-1px_0_var(--cs-border-subtle)]", align === "end" ? "text-right" : "text-left")}
                  >
                    {c.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(c.key)}
                        className={cn("flex h-row-height w-full items-center gap-cs-1 px-cell-pad-x text-label-s", align === "end" && "justify-end", active ? "text-text-primary" : "text-text-secondary hover:text-text-primary", focusRing, "focus-visible:-outline-offset-2", stateTransition)}
                      >
                        {c.header}
                        <SortIcon aria-hidden="true" className={cn("size-4", active ? "text-text-primary" : "text-text-tertiary")} strokeWidth={1.5} absoluteStrokeWidth />
                      </button>
                    ) : (
                      <div className={cn("flex h-row-height items-center px-cell-pad-x text-label-s text-text-secondary", align === "end" && "justify-end")}>{c.header}</div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="p-0 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
                  {/* Static placeholders: loading rows never shimmer. */}
                  <div className="flex h-row-height items-center gap-cs-3 px-cell-pad-x">
                    {[80, 140, 220, 90].map((w) => <span key={w} aria-hidden="true" className="h-2 rounded-xs bg-surface-hover" style={{ width: w }} />)}
                    <span className="text-data-xs text-text-tertiary">Loading rows…</span>
                  </div>
                </td>
              </tr>
            ) : sorted.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-0 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
                  <div className="flex h-row-height items-center px-cell-pad-x text-body-s text-text-secondary">{emptyMessage}</div>
                </td>
              </tr>
            ) : (
              sorted.map((row) => {
                const k = rowKey(row);
                const selected = selectable && k === selectedKey;
                return (
                  <tr
                    key={k}
                    ref={(el) => { if (el) rowRefs.current.set(k, el); else rowRefs.current.delete(k); }}
                    aria-selected={selectable ? selected : undefined}
                    tabIndex={selectable ? (k === tabStop ? 0 : -1) : undefined}
                    data-state={selected ? "selected" : undefined}
                    onClick={selectable ? () => { setFocusKey(k); onSelect?.(k); } : undefined}
                    onKeyDown={selectable ? (e) => {
                      if (e.key === "ArrowDown") { e.preventDefault(); move(k, 1); }
                      else if (e.key === "ArrowUp") { e.preventDefault(); move(k, -1); }
                      else if (e.key === "Home") { e.preventDefault(); move(keys[0], 0); }
                      else if (e.key === "End") { e.preventDefault(); move(keys[keys.length - 1], 0); }
                      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect?.(k); onActivate?.(k); }
                    } : undefined}
                    className={cn(
                      "shadow-[inset_0_-1px_0_var(--cs-border-subtle)]",
                      selectable && "cursor-default [&:hover>td]:bg-surface-hover",
                      // Selected: a soft rounded fill, a short ion marker and aria-selected, so it's never colour alone.
                      selected && "[&>td]:bg-surface-selected [&:hover>td]:bg-surface-selected",
                      selectable && cn(focusRing, "focus-visible:-outline-offset-2"),
                      stateTransition,
                    )}
                  >
                    {columns.map((c, i) => (
                      <td key={c.key} role={selectable ? "gridcell" : undefined} className={cn("relative p-0", selectable && "first:rounded-l-sm last:rounded-r-sm", selected && i === 0 && "before:absolute before:top-1/2 before:left-0 before:h-3.5 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-accent-focus-ring")}>
                        <Cell kind={c.kind ?? "text"} value={c.value(row)} align={c.align ?? (c.kind === "numeric" ? "end" : "start")} />
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {footer ? <div className="px-cell-pad-x pt-cs-2 pb-cs-1 text-data-xs text-text-tertiary">{mixed(footer)}</div> : null}
    </div>
  );
}

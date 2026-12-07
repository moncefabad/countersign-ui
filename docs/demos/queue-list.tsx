"use client";
import { cn, focusRing, mixed } from "@/registry/countersign/lib/utils";
import type { DecisionState } from "@/registry/countersign/lib/decision";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { LABEL } from "@/docs/demos/copilot-data";

export type QueueRow = { id: string; what: string; decision: DecisionState; amount?: string };

/** The review queue as two-line rows: what it is, then its state. For narrow panes and phones, where a table can't fit. */
export function QueueList({ rows, selected, onSelect, className }: { rows: QueueRow[]; selected: string; onSelect?: (id: string) => void; className?: string }) {
  return (
    <ul aria-label="Review queue" className={cn("flex list-none flex-col gap-cs-0-5 p-0", className)}>
      {rows.map((r) => (
        <li key={r.id}>
          <button
            type="button"
            aria-current={r.id === selected ? "true" : undefined}
            onClick={() => onSelect?.(r.id)}
            className={cn(
              "relative grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-cs-3 gap-y-cs-1 rounded-sm px-cs-3 py-cs-2 text-left",
              r.id === selected ? "bg-surface-selected before:absolute before:top-1/2 before:left-0 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-pill before:bg-accent-focus-ring" : "hover:bg-surface-hover",
              focusRing,
            )}
          >
            <span className="truncate text-label-m text-text-primary">{r.what}</span>
            <span className="row-span-2 text-data-s text-text-primary">{mixed(r.amount)}</span>
            <span className="flex min-w-0 items-center gap-cs-1-5 text-caption text-text-secondary"><Glyph state={r.decision} size={12} /><span className="truncate">{LABEL[r.decision]}</span></span>
          </button>
        </li>
      ))}
    </ul>
  );
}

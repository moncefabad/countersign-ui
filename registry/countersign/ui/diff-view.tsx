"use client";

import * as React from "react";
import { cn, focusRing, scrollRegionProps, useOverflowX } from "@/registry/countersign/lib/utils";
import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";

/*
 * Before/after diff view. Figma: Trust › Diff view (33:422), Diff row (33:419; change changed | added |
 * removed | unchanged). What a person changed before approving. Every change has a symbol and a word,
 * never red/green alone, and the count always equals the rows. The original proposal is kept.
 */

export type DiffChange = "changed" | "added" | "removed" | "unchanged";
export type DiffField = { field: string; before?: string; after?: string; change?: DiffChange };

const SYMBOL: Record<DiffChange, string> = { changed: "~", added: "+", removed: "−", unchanged: "·" };
const WORD: Record<DiffChange, string> = { changed: "Changed", added: "Added", removed: "Removed", unchanged: "Unchanged" };

export function diffChange(f: DiffField): DiffChange {
  if (f.change) return f.change;
  if (f.before === undefined) return "added";
  if (f.after === undefined) return "removed";
  return f.before === f.after ? "unchanged" : "changed";
}

export type DiffViewProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  fields: DiffField[];
  /** "Sam Reyes". */
  editedBy: string;
  editedAt: string;
  /** Column headings. */
  beforeLabel?: string;
  afterLabel?: string;
  note?: React.ReactNode;
  /** Show the Edited before running badge (off when the parent already shows it). */
  showBadge?: boolean;
  /** Raised card (default) or flat inside another panel. */
  surface?: "raised" | "flat";
};

export function DiffView({ fields, editedBy, editedAt, beforeLabel = "Proposed", afterLabel = "Edited", note = "The original proposal is kept in the audit trail. Approve runs the edited version.", showBadge = true, surface = "raised", className, ...props }: DiffViewProps) {
  const changed = fields.filter((f) => diffChange(f) !== "unchanged").length;
  const captionId = React.useId();
  const [scrollRef, overflows] = useOverflowX<HTMLDivElement>();
  return (
    <div
      className={cn("font-cs-sans flex min-w-0 flex-col gap-cs-3", surface === "raised" && "rounded-md bg-surface-raised p-panel-pad inset-ring inset-ring-border-subtle shadow-raised", className)}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-cs-2">
        {showBadge ? <DecisionBadge state="edited" /> : null}
        <span className="flex-1 text-data-xs font-cs-mono text-text-secondary">by {editedBy} · {editedAt}</span>
        <span id={captionId} className="text-data-xs font-cs-mono text-text-tertiary">{changed} of {fields.length} fields changed</span>
      </div>
      <div ref={scrollRef} {...scrollRegionProps(overflows, "Changes")} className={cn("relative overflow-x-auto rounded-sm p-px inset-ring inset-ring-border-subtle", focusRing)}>
        <table aria-describedby={captionId} className="w-full min-w-[360px] border-collapse text-left">
          <caption className="sr-only">What changed before running: {changed} of {fields.length} fields</caption>
          <thead>
            <tr>
              <th scope="col" className="w-6 px-cs-3 py-cs-1 text-label-s font-normal text-text-tertiary"><span className="sr-only">Change</span></th>
              <th scope="col" className="px-cs-3 py-cs-1 text-label-s font-normal text-text-tertiary">Field</th>
              <th scope="col" className="px-cs-3 py-cs-1 text-label-s font-normal text-text-tertiary">{beforeLabel}</th>
              <th scope="col" aria-hidden="true" className="w-4 px-0 py-cs-1" />
              <th scope="col" className="px-cs-3 py-cs-1 text-label-s font-normal text-text-tertiary">{afterLabel}</th>
              <th scope="col" className="px-cs-3 py-cs-1 text-right text-label-s font-normal text-text-tertiary"><span className="sr-only">Change word</span></th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f) => {
              const c = diffChange(f);
              return (
                <tr key={f.field} data-change={c} className={cn("shadow-[inset_0_1px_0_var(--cs-border-subtle)]", c !== "unchanged" && "bg-surface-inset")}>
                  <td aria-hidden="true" className={cn("px-cs-3 py-cs-2 text-data-m font-cs-mono", c === "unchanged" ? "text-text-tertiary" : "text-text-primary")}>{SYMBOL[c]}</td>
                  <th scope="row" className="px-cs-3 py-cs-2 text-data-s font-cs-mono font-normal text-text-secondary">{f.field}</th>
                  <td className={cn("px-cs-3 py-cs-2 text-data-s font-cs-mono", f.before === undefined ? "text-text-tertiary" : "text-text-secondary")}>{f.before ?? "not set"}</td>
                  <td aria-hidden="true" className="px-0 py-cs-2 text-data-s font-cs-mono text-text-tertiary">→</td>
                  <td className={cn("px-cs-3 py-cs-2 text-data-s font-cs-mono", f.after === undefined ? "text-text-tertiary" : "text-text-primary")}>{f.after ?? "removed"}</td>
                  <td className={cn("px-cs-3 py-cs-2 text-right text-tag font-cs-mono uppercase", c === "unchanged" ? "text-text-tertiary" : "text-text-primary")}>{WORD[c]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {note ? <p className="text-caption text-text-tertiary">{note}</p> : null}
    </div>
  );
}

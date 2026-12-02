import * as React from "react";
import { cn } from "@/registry/countersign/lib/utils";
import { DECISION, type DecisionState } from "@/registry/countersign/lib/decision";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { QualifierTag, type QualifierTagProps } from "@/registry/countersign/ui/badge";

/*
 * Decision badge. Figma: Trust › Decision badge (30:175).
 * Figma properties: state (10), size md | sm, showQualifier + qualifier (instance swap).
 * Glyph + label + status role, pill shaped. The qualifier sits beside the pill, never inside.
 * Proposed isn't a standalone badge: it appears only in the timeline and the tool-call card.
 */

const ROLE: Record<string, string> = {
  neutral: "bg-status-neutral-bg text-status-neutral-fg shadow-[inset_0_0_0_1px_var(--cs-status-neutral-border)]",
  attention: "bg-status-attention-bg text-status-attention-fg shadow-[inset_0_0_0_1px_var(--cs-status-attention-border)]",
  positive: "bg-status-positive-bg text-status-positive-fg shadow-[inset_0_0_0_1px_var(--cs-status-positive-border)]",
  negative: "bg-status-negative-bg text-status-negative-fg shadow-[inset_0_0_0_1px_var(--cs-status-negative-border)]",
  fault: "bg-status-fault-bg text-status-fault-fg shadow-[inset_0_0_0_1px_var(--cs-status-fault-border)]",
  unavailable: "bg-status-unavailable-bg text-status-unavailable-fg shadow-[inset_0_0_0_1px_var(--cs-status-unavailable-border)]",
};

export type DecisionBadgeProps = Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Figma `state`. The label comes from the vocabulary. */
  state: Exclude<DecisionState, "proposed">;
  size?: "md" | "sm";
  /** Trading: Executed shows Bought or Sold with its own glyph. */
  trade?: "buy" | "sell";
  /** Figma `showQualifier` + `qualifier`: e.g. { qualifier: "simulated" }. */
  qualifier?: QualifierTagProps;
};

export function DecisionBadge({ state, size = "md", trade, qualifier, className, ...props }: DecisionBadgeProps) {
  const { label: base, role } = DECISION[state];
  const label = state === "executed" && trade ? (trade === "buy" ? "Bought" : "Sold") : base;
  const glyph = state === "executed" && trade ? (trade === "buy" ? "executed-buy" : "executed-sell") : state;
  return (
    <span data-decision-badge={state} data-state={state} className={cn("inline-flex max-w-full items-center gap-cs-1-5", className)} {...props}>
      <span className={cn("inline-flex min-w-0 items-center gap-cs-1-5 rounded-pill", size === "md" ? "py-cs-0-5 pr-cs-2 pl-cs-1-5 text-label-s" : "h-5 pr-cs-1-5 pl-cs-1 text-label-s", ROLE[role])}>
        <Glyph state={glyph} size={size === "md" ? 16 : 12} />
        <span className="truncate">{label}</span>
      </span>
      {qualifier ? (
        <>
          <span className="sr-only">, </span>
          <QualifierTag {...qualifier} />
        </>
      ) : null}
    </span>
  );
}

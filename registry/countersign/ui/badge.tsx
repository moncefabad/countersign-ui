import * as React from "react";
import { cn, mixed } from "@/registry/countersign/lib/utils";

/*
 * Badge and qualifier tag. Figma: Core › Badge (27:188), Qualifier tag (27:202).
 * Badge: neutral metadata (size md | sm, label). Qualifier: marks evidence as simulated, estimated,
 * stale, low confidence, flagged or not logged; put the specifics in the text ("Stale · 14 min").
 * Neither shows a decision state (use the Decision badge) and neither is coloured.
 */
export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & { size?: "md" | "sm"; label: React.ReactNode };

export function Badge({ size = "md", label, className, ...props }: BadgeProps) {
  return (
    <span
      data-size={size}
      className={cn(
        "font-cs-sans inline-flex shrink-0 items-center rounded-pill bg-action-secondary text-text-secondary",
        size === "md" ? "px-cs-2 py-cs-0-5 text-label-s" : "h-5 px-cs-2 text-data-2xs",
        className,
      )}
      {...props}
    >
      {/* One span: the badge is a flex box, which would drop the spaces between Mono and Sans parts. */}
      {size === "sm" ? <span>{mixed(label)}</span> : label}
    </span>
  );
}

export type Qualifier = "simulated" | "estimated" | "stale" | "low-confidence" | "flagged" | "not-logged";
const DEFAULT_TEXT: Record<Qualifier, string> = {
  simulated: "Simulated",
  estimated: "Estimated",
  stale: "Stale",
  "low-confidence": "Low confidence",
  flagged: "Flagged",
  "not-logged": "Not logged",
};

export type QualifierTagProps = React.HTMLAttributes<HTMLSpanElement> & {
  qualifier: Qualifier;
  /** Specifics: "Stale · 14 min", "Confidence 0.58 · low". Defaults to the qualifier name. */
  text?: string;
};

export function QualifierTag({ qualifier, text, className, ...props }: QualifierTagProps) {
  return (
    <span
      data-qualifier={qualifier}
      className={cn("font-cs-sans inline-flex shrink-0 items-center rounded-pill bg-action-secondary px-cs-2 py-cs-0-5 text-label-s text-text-secondary", className)}
      {...props}
    >
      {text ?? DEFAULT_TEXT[qualifier]}
    </span>
  );
}

import * as React from "react";
import { cn } from "@/registry/countersign/lib/utils";
import { QualifierTag, type QualifierTagProps } from "@/registry/countersign/ui/badge";

/*
 * Labelled metric tile. Figma: Trust › Metric tile (30:267).
 * Figma properties: label, size md | lg, state default | not-logged | loading, showQualifier + qualifier.
 * One number with its label, delta and qualifier. Deltas have a reference ("since step 0") and a true
 * minus; they're never coloured green or red. A missing value reads Not logged, never 0.
 * size=lg uses Metric/XL from 480 px up and steps down to Metric/L below (Figma size=lg-narrow), so two tiles fit side by side on a phone.
 */

export type MetricTileProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  label: string;
  /** The formatted value ("$99,491"). Mono. */
  value?: string;
  /** "−$509 since step 0". */
  delta?: string;
  size?: "md" | "lg";
  /** Figma `state`. not-logged shows "Not logged" and the reason; loading is static (no shimmer). */
  state?: "default" | "not-logged" | "loading";
  /** not-logged: why there's no value ("The simulator sent no portfolio value for this run."). */
  reason?: string;
  qualifier?: QualifierTagProps;
};

export function MetricTile({ label, value, delta, size = "md", state = "default", reason, qualifier, className, ...props }: MetricTileProps) {
  const labelId = React.useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-busy={state === "loading" || undefined}
      data-state={state}
      className={cn("flex min-w-0 flex-col gap-cs-1 rounded-md bg-surface-raised p-panel-pad shadow-[inset_0_0_0_1px_var(--cs-border-subtle),var(--cs-elevation-raised)]", className)}
      {...props}
    >
      <div className="flex min-h-5 items-center gap-cs-2">
        <span id={labelId} className="min-w-0 flex-1 truncate text-label-m text-text-secondary">{label}</span>
        {qualifier ? <QualifierTag {...qualifier} /> : null}
      </div>
      {state === "loading" ? (
        <>
          <span aria-hidden="true" className={cn("w-[140px] rounded-sm bg-surface-inset", size === "lg" ? "h-10" : "h-7")} />
          <span className="text-data-xs font-mono text-text-tertiary">Loading…</span>
        </>
      ) : state === "not-logged" ? (
        <>
          <span className={cn("text-text-tertiary", size === "lg" ? "text-heading-3 min-[480px]:text-heading-2" : "text-heading-3")}>Not logged</span>
          {reason ? <span className="text-caption text-text-tertiary">{reason}</span> : null}
        </>
      ) : (
        <>
          <span className={cn("font-mono text-text-primary", size === "lg" ? "text-metric-l min-[480px]:text-metric-xl" : "text-metric-l")}>{value}</span>
          {delta ? <span className="text-data-xs font-mono text-text-tertiary">{delta}</span> : null}
        </>
      )}
    </div>
  );
}

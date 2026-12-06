import * as React from "react";
import { cn } from "@/registry/countersign/lib/utils";

/*
 * Confidence indicator. Figma: Trust › Confidence indicator (30:202). Figma property: band high | medium | low.
 * A number (max 2 decimals), a 3-step meter and a band word: never a colour-only bar, and no status colour.
 * Never shown on Unavailable (no decision, no confidence).
 */

export type ConfidenceBand = "high" | "medium" | "low";

/** Default bands: ≥ 0.80 high, 0.50–0.79 medium, < 0.50 low. */
export function confidenceBand(value: number, thresholds: { high: number; medium: number } = { high: 0.8, medium: 0.5 }): ConfidenceBand {
  return value >= thresholds.high ? "high" : value >= thresholds.medium ? "medium" : "low";
}

const WORD: Record<ConfidenceBand, string> = { high: "High", medium: "Medium", low: "Low" };
const FILLED: Record<ConfidenceBand, number> = { high: 3, medium: 2, low: 1 };

export type ConfidenceIndicatorProps = Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** 0 to 1. Rounded to 2 decimals. */
  value: number;
  /** Figma `band`. Derived from `value` unless set. */
  band?: ConfidenceBand;
  thresholds?: { high: number; medium: number };
  /** Hide the "Confidence" word when a table column or key already says it. */
  showLabel?: boolean;
};

export function ConfidenceIndicator({ value, band, thresholds, showLabel = true, className, ...props }: ConfidenceIndicatorProps) {
  const b = band ?? confidenceBand(value, thresholds);
  const v = (Math.round(value * 100) / 100).toFixed(2);
  return (
    <span data-band={b} className={cn("font-cs-sans inline-flex items-center gap-cs-2", className)} {...props}>
      {showLabel ? <span className="text-label-s text-text-secondary">Confidence</span> : null}
      <span className="text-data-s font-cs-mono text-text-primary">{v}</span>
      <span aria-hidden="true" className="flex gap-cs-0-5">
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("h-1.5 w-3 rounded-sm", i < FILLED[b] ? "bg-text-primary" : "inset-ring inset-ring-border-strong")} />
        ))}
      </span>
      <span className="sr-only">, </span>
      <span className="text-label-s text-text-primary">{WORD[b]}</span>
    </span>
  );
}

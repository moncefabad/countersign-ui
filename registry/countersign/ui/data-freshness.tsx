"use client";

import * as React from "react";
import { cn } from "@/registry/countersign/lib/utils";
import { QualifierTag } from "@/registry/countersign/ui/badge";
import { useLivePulse } from "@/registry/countersign/ui/glyph";

/*
 * Data freshness indicator. Figma: Trust › Data freshness indicator (30:223).
 * Figma property: status live | updated | stale | unknown.
 * How old the data behind a view is: the absolute time first, then the relative age. One live
 * indicator per view, never one per row. Unknown freshness is never shown as a time.
 */

export type FreshnessStatus = "live" | "updated" | "stale" | "unknown";

export type DataFreshnessProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  status: FreshnessStatus;
  /** Absolute time of the last update, "14:05:12". Not used for unknown. */
  time?: string;
  /** Relative age for updated ("2 min ago") or the stale age ("14 min"). */
  age?: string;
  /** Live: what is streaming ("prices stream"). Unknown: why it's unknown. */
  detail?: string;
  /** Updated: the label before the time. Defaults to "Updated"; name the source when it helps ("Customer data updated"). */
  label?: string;
};

export function DataFreshness({ status, time, age, detail, label = "Updated", className, ...props }: DataFreshnessProps) {
  const { attach: attachPulse, on: pulseOn, paused: pulsePaused } = useLivePulse<HTMLSpanElement>(status === "live");
  return (
    <div role="status" aria-live="polite" data-freshness={status} className={cn("font-cs-sans inline-flex flex-wrap items-center gap-cs-2", className)} {...props}>
      {status === "live" ? (
        <>
          {/* The live pulse: a status indicator, the only accent mark here. Decorative; "Live" says it. */}
          <span ref={attachPulse} aria-hidden="true" data-live-pulse="" data-pulse={pulseOn ? "on" : "off"} data-pulse-paused={pulsePaused ? "" : undefined} className="relative inline-flex size-3 items-center justify-center">
            <svg width="12" height="12" viewBox="0 0 12 12" focusable="false">
              <circle className="cs-pulse-ring" cx="6" cy="6" r="5.5" fill="none" strokeWidth="1" strokeOpacity="0.45" style={{ stroke: "var(--cs-accent-live)" }} />
              <circle cx="6" cy="6" r="3" style={{ fill: "var(--cs-accent-live)" }} />
            </svg>
          </span>
          <span className="text-tag font-cs-mono text-text-primary uppercase">Live</span>
          <span className="text-data-xs font-cs-mono text-text-tertiary">{[detail, time && `last ${time}`].filter(Boolean).join(" · ")}</span>
        </>
      ) : status === "updated" ? (
        <>
          <span className="text-label-s text-text-secondary">{label}</span>
          <span className="text-data-xs font-cs-mono text-text-primary">{time}</span>
          {age ? <span className="text-data-xs font-cs-mono text-text-tertiary"><span className="sr-only">, </span>{age}</span> : null}
        </>
      ) : status === "stale" ? (
        <>
          <QualifierTag qualifier="stale" text={age ? `Stale · ${age}` : "Stale"} />
          {time ? <span className="text-data-xs font-cs-mono text-text-tertiary">last update {time}</span> : null}
        </>
      ) : (
        <>
          <QualifierTag qualifier="not-logged" />
          <span className="text-body-s text-text-secondary">{detail ?? "Freshness unknown: the source sent no timestamp."}</span>
        </>
      )}
    </div>
  );
}

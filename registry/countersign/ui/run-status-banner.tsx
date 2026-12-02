"use client";

import * as React from "react";
import { cn } from "@/registry/countersign/lib/utils";
import { RUN, ROLE_TEXT, type RunState } from "@/registry/countersign/lib/decision";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { Button, type ButtonVariant } from "@/registry/countersign/ui/button";

/*
 * Run status banner. Figma: Trust › Run status banner (35:587). Figma properties: state (9 run states), showAction.
 * The one place that says what the run is doing. Exactly one action. Completed is never green and is never
 * shown when a step had a fault (use completed-errors). Faults and rejections are counted apart.
 *
 * Screen readers: a polite live region announces the state and summary when the state changes, not on
 * every step, so a fast run doesn't flood. A fault state is also announced once as an alert. The progress
 * bar is a labelled progressbar ("step 143 of 500") that isn't live.
 */

export type RunStatusBannerProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  state: RunState;
  /** "step 143 of 500 · 6 executed, 2 rejected". */
  summary: React.ReactNode;
  /** Plain-text version of the summary for the live region (defaults to summary when it's a string). */
  announcement?: string;
  /** Figma `showAction` is implied by passing an action. Exactly one. */
  action?: { label: string; onClick?: () => void; variant?: Extract<ButtonVariant, "primary" | "secondary"> };
  /** Running: progress through the run. */
  progress?: { current: number; total: number };
  /** Running: pulse the live glyph. Defaults to true while running; it stops the moment the state changes. */
  live?: boolean;
};

export function RunStatusBanner({ state, summary, announcement, action, progress, live = true, className, ...props }: RunStatusBannerProps) {
  const { label, role, fault } = RUN[state];
  const plain = announcement ?? (typeof summary === "string" ? summary : "");
  const [polite, setPolite] = React.useState("");
  const [alert, setAlert] = React.useState("");
  // Announce state changes only (not the state the page loaded with, and not every step).
  const [prev, setPrev] = React.useState(state);
  if (prev !== state) {
    setPrev(state);
    const msg = `${label}. ${plain}`;
    if (fault) setAlert(msg);
    else setPolite(msg);
  }

  const defaultVariant = state === "ready" || state === "waiting" ? "primary" : "secondary";
  return (
    <div
      data-run-state={state}
      className={cn(
        "flex flex-col gap-cs-2 rounded-md bg-surface-raised px-cs-4 py-cs-3",
        fault ? "shadow-[inset_0_0_0_1px_var(--cs-status-fault-border),var(--cs-elevation-raised)]" : "shadow-[inset_0_0_0_1px_var(--cs-border-subtle),var(--cs-elevation-raised)]",
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-x-cs-3 gap-y-cs-2">
        {state !== "ready" ? <Glyph state={state} size={20} live={state === "running" && live} /> : null}
        <div className="flex min-w-[200px] flex-1 flex-col gap-cs-0-5">
          <span className={cn("text-label-m", role === "neutral" || role === "none" ? "text-text-primary" : ROLE_TEXT[role])}>{label}</span>
          <span className="text-body-m text-text-secondary">{summary}</span>
        </div>
        {action ? <Button variant={action.variant ?? defaultVariant} label={action.label} onClick={action.onClick} /> : null}
      </div>
      {state === "running" && progress ? (
        <div
          role="progressbar"
          aria-label="Run progress"
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.current}
          aria-valuetext={`step ${progress.current} of ${progress.total}`}
          className="h-1 overflow-hidden rounded-pill bg-surface-inset"
        >
          <div className="h-full rounded-pill bg-text-secondary" style={{ width: `${Math.min(100, (progress.current / progress.total) * 100)}%` }} />
        </div>
      ) : null}
      <span role="status" aria-live="polite" className="sr-only">{polite}</span>
      <span role="alert" className="sr-only">{alert}</span>
    </div>
  );
}

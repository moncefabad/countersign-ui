"use client";

import * as React from "react";
import { GLYPHS, type GlyphSize, type GlyphState } from "@/registry/countersign/lib/glyphs";
import { cn } from "@/registry/countersign/lib/utils";

/*
 * Glyph. Figma: Glyphs › Glyph / Decision (5:110), Glyph / Fault (5:129), Glyph / Run (5:220).
 * Figma properties: State, Size (12 | 16 | 20, each with its own optical drawing). The family is the set:
 * circle = decision, diamond = fault, square = run. Drawn in the state's status colour.
 */

export type GlyphFamily = "decision" | "fault" | "run";
type StatesOf<F extends GlyphFamily> = { [K in GlyphState]: (typeof GLYPHS)[K]["family"] extends F ? K : never }[GlyphState];
export type DecisionGlyphState = StatesOf<"decision">;
export type FaultGlyphState = StatesOf<"fault">;
export type RunGlyphState = StatesOf<"run">;

const ROLE_COLOR: Record<string, string> = {
  neutral: "text-status-neutral-fg",
  attention: "text-status-attention-fg",
  positive: "text-status-positive-fg",
  negative: "text-status-negative-fg",
  fault: "text-status-fault-fg",
  unavailable: "text-status-unavailable-fg",
};

export type GlyphProps = {
  /** Figma `State`: a decision, fault or run state ("needs-review", "unavailable", "running"). */
  state: GlyphState;
  /** Figma `Size`. 16 next to a label, 12 in dense tables and chart markers, 20 in banners. */
  size?: GlyphSize;
  /**
   * Running only: the run is live right now, so the ion ring pulses. Loops only while true, one per run,
   * pauses when the tab is hidden and stays static under reduced motion. When it turns false the loop
   * finishes its cycle and stops on the static frame, so there's no jump.
   */
  live?: boolean;
  className?: string;
};

/** Decorative: the state is always written as a word next to it, so the glyph is hidden from assistive technology. */
export function Glyph({ state, size = 16, live = false, className }: GlyphProps) {
  const g = GLYPHS[state];
  const isRunning = state === "running";
  const { attach: attachPulse, on: pulseOn, paused: pulsePaused } = useLivePulse<SVGSVGElement>(isRunning && live);
  return (
    <svg
      ref={attachPulse}
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      data-state-glyph={state}
      data-glyph-family={g.family}
      data-live-pulse={isRunning ? "" : undefined}
      data-pulse={isRunning ? (pulseOn ? "on" : "off") : undefined}
      data-pulse-paused={pulsePaused ? "" : undefined}
      className={cn("shrink-0", ROLE_COLOR[g.role], className)}
      dangerouslySetInnerHTML={{ __html: g.sizes[size] }}
    />
  );
}

export function glyphLabel(state: GlyphState) {
  return GLYPHS[state].label;
}

/**
 * Live pulse lifecycle (Motion Spec, status indicator rules): on while `live`, paused while the document is
 * hidden, and when `live` turns false it runs to the end of the current cycle (the static 45% frame) before
 * stopping. Reduced motion is handled in CSS.
 */
const subscribeVisibility = (cb: () => void) => { document.addEventListener("visibilitychange", cb); return () => document.removeEventListener("visibilitychange", cb); };
const hiddenNow = () => document.visibilityState === "hidden";
const hiddenOnServer = () => false;

export function useLivePulse<T extends Element>(live: boolean) {
  const [el, attach] = React.useState<T | null>(null);
  const [on, setOn] = React.useState(live);
  const hidden = React.useSyncExternalStore(subscribeVisibility, hiddenNow, hiddenOnServer);

  if (live && !on) setOn(true);

  React.useEffect(() => {
    if (live || !on) return;
    const ring = el?.querySelector(".cs-pulse-ring") ?? el;
    const animating = !!ring && typeof ring.getAnimations === "function" && ring.getAnimations().length > 0;
    const stop = () => setOn(false);
    // Finish the current cycle (it ends on the static frame); stop at once if nothing is animating.
    ring?.addEventListener("animationiteration", stop, { once: true });
    const fallback = window.setTimeout(stop, animating ? 1700 : 0);
    return () => { ring?.removeEventListener("animationiteration", stop); window.clearTimeout(fallback); };
  }, [live, on, el]);

  return { attach, on, paused: on && hidden };
}

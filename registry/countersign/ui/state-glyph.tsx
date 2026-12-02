import * as React from "react";
import { GLYPHS, type GlyphSize, type GlyphState } from "@/registry/countersign/lib/glyphs";
import { cn } from "@/registry/countersign/lib/utils";

const ROLE_COLOR: Record<string, string> = {
  neutral: "text-status-neutral-fg",
  attention: "text-status-attention-fg",
  positive: "text-status-positive-fg",
  negative: "text-status-negative-fg",
  fault: "text-status-fault-fg",
  unavailable: "text-status-unavailable-fg",
};

export type StateGlyphProps = {
  /** Decision, fault or run state, e.g. "needs-review", "executed", "rejected". */
  state: GlyphState;
  size?: GlyphSize;
  className?: string;
};

/**
 * A state glyph from the Countersign glyph sets. Decorative: the state is always also
 * written as a word next to it, so the glyph is hidden from assistive technology.
 */
export function StateGlyph({ state, size = 16, className }: StateGlyphProps) {
  const g = GLYPHS[state];
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      data-state-glyph={state}
      className={cn("shrink-0", ROLE_COLOR[g.role], className)}
      dangerouslySetInnerHTML={{ __html: g.sizes[size] }}
    />
  );
}

export function glyphLabel(state: GlyphState) {
  return GLYPHS[state].label;
}

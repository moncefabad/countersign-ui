"use client";

import * as React from "react";
import { cn, mixed } from "@/registry/countersign/lib/utils";
import { isHuman, type HumanActor } from "@/registry/countersign/lib/decision";

// Types only: projects without @types/node (Vite's default) don't know `process`. Bundlers replace process.env.NODE_ENV.
declare const process: { env: { NODE_ENV?: string } };

/*
 * Countersign stroke. Figma: Motion › Countersign stroke (47:88), 120 × 16, 1.5 px, round caps, text/primary.
 * The mark of a person's sign-off: drawn only when a person approves, approves an edit, or overrides an
 * automated rejection. Never on an automated approval.
 *
 * Human-only is enforced twice:
 * - in the type system: `signedBy` is a HumanActor, so passing an agent, check or system actor is a
 *   TypeScript error (proved by tests/types/human-only.ts);
 * - at runtime, for JavaScript callers: a non-person signer renders nothing.
 *
 * Figma's `progress=0 | 100` variants exist for prototypes only. In code the draw-in is a stroke
 * animation (640 ms on easing/pen), then the signer line fades in (120 ms). Reduced motion: both appear
 * complete in one 120 ms fade. Pass `draw` only for a signature that happened while the person watched;
 * a past signature scrolled back into view never replays.
 */

const PATH = "M0 9.996C5 1.996 12-2.004 15 .996c3 3-5 10-6 6s10-5 18-2c14 5 46 4 87-3";
// The second signature on a two-person sign-off. The first opens with a loop, this one closes with one. The order
// decides which is drawn, never the person, so it doesn't pretend to be handwriting.
const SECOND = "M2 12.5C24 7.5 62 3.5 90 6.2c8.5.8 15.5 4 12.5 6.6-3 2.5-8.5-1.3-4-6.3C102 2.6 108 1 116 2.5";

export type CountersignStrokeProps = {
  /** The person who signed. Only a human actor type is accepted. */
  signedBy: HumanActor;
  /** Absolute time, e.g. "14:05:12". */
  signedAt: string;
  /** The signer line. Defaults to "Approved by {name}". */
  signerText?: React.ReactNode;
  /** Draw the stroke now (the signature just happened). Default false: shown complete. */
  draw?: boolean;
  /** Show the signer line and time with the stroke (Figma: the countersign group in Review panel). */
  showSigner?: boolean;
  className?: string;
  /** id for the signer line, so a parent can move focus to it after an approval. */
  signerId?: string;
  signerRef?: React.Ref<HTMLParagraphElement>;
};

export function CountersignStroke({ signedBy, signedAt, signerText, draw = false, showSigner = true, className, signerId, signerRef }: CountersignStrokeProps) {
  if (!isHuman(signedBy)) {
    if (process.env.NODE_ENV !== "production") console.error("CountersignStroke: signedBy must be a person. Automated approvals are never countersigned.");
    return null;
  }
  const fade = draw ? "animate-[cs-fade-in_var(--cs-motion-duration-fast)_var(--cs-motion-easing-standard)_var(--cs-motion-duration-countersign)_both] reduce-motion:animate-[cs-fade-in_var(--cs-motion-duration-fast)_var(--cs-motion-easing-standard)_both]" : "";
  return (
    <div data-countersign="" className={cn("font-cs-sans flex flex-col gap-cs-1", className)}>
      {showSigner ? (
        <p id={signerId} ref={signerRef} tabIndex={signerRef ? -1 : undefined} className={cn("text-label-m text-text-primary outline-none", fade)}>
          {signerText ?? <>Approved by {signedBy.name}</>}
        </p>
      ) : null}
      <StrokeMark draw={draw} />
      <p className={cn("text-data-xs text-text-tertiary", fade)}>
        <span className="sr-only">countersigned by {signedBy.name}, </span>
        <span aria-hidden="true">countersigned · </span>
        {mixed(signedAt)}
      </p>
    </div>
  );
}

/** The stroke on its own (decorative). Use inside a component that already says who signed. */
export function StrokeMark({ draw = false, second = false, className }: { draw?: boolean; /** The second of two signatures. */ second?: boolean; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" width="120" height="16" viewBox="0 0 120 16" overflow="visible" data-countersign-stroke={draw ? "draw" : "static"} className={cn("shrink-0 text-text-primary transition-colors duration-(--cs-motion-duration-slow) ease-standard reduce-motion:transition-none", className)}>
      <path
        d={second ? SECOND : PATH}
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="1 2" // the gap is longer than the path, so the next dash never shows at its end
        strokeDashoffset="0"
        className={draw ? "animate-[cs-draw_var(--cs-motion-duration-countersign)_var(--cs-motion-easing-pen)_both] reduce-motion:animate-[cs-fade-in_var(--cs-motion-duration-fast)_var(--cs-motion-easing-standard)_both]" : undefined}
      />
    </svg>
  );
}

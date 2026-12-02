import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Countersign text styles are Tailwind `text-*` utilities (font size + line height + tracking + weight).
// tailwind-merge has to know them, or it would treat `text-label-m` and `text-text-primary` as
// conflicting colour classes.
const TYPE = ["display-xl", "display-l", "heading-1", "heading-2", "heading-3", "heading-4", "body-l", "body-m", "body-s", "label-m", "label-s", "caption", "overline", "metric-xl", "metric-l", "data-l", "data-m", "data-s", "data-xs", "data-2xs", "code-m", "tag"];

const twMerge = extendTailwindMerge({ extend: { theme: { text: TYPE } } });

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Shared focus treatment: a 2 px ring in accent/focus-ring, 2 px from the element. */
export const focusRing = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-focus-ring";

/** State changes cross-fade colour over duration/fast on easing/standard; nothing moves. */
export const stateTransition = "transition-[background-color,border-color,color,box-shadow] duration-(--cs-motion-duration-fast) ease-standard reduce-motion:transition-none";

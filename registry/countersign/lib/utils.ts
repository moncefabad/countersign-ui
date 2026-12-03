import * as React from "react";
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

/**
 * Shared focus treatment: a 2 px ring in accent/focus-ring, 2 px from the element. An outline (not a
 * box-shadow) so it survives Windows forced-colours mode. `outline-solid` is explicit because Tailwind v4's
 * `outline-none` also sets --tw-outline-style to none.
 */
export const focusRing = "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent-focus-ring";

/** State changes cross-fade colour over duration/fast on easing/standard; nothing moves. */
export const stateTransition = "transition-[background-color,border-color,color,box-shadow] duration-(--cs-motion-duration-fast) ease-standard reduce-motion:transition-none";

/**
 * Radix modal overlays hide the rest of the page with aria-hidden, but focusable elements inside stay
 * focusable (axe: aria-hidden-focus). While a modal overlay is open, also make those siblings inert.
 */
export function useInertOutside(active: boolean) {
  React.useEffect(() => {
    if (!active || typeof document === "undefined") return;
    const marked: Element[] = [];
    const apply = () => {
      for (const el of Array.from(document.body.children)) {
        if (el.getAttribute("aria-hidden") === "true" && !el.hasAttribute("inert")) { el.setAttribute("inert", ""); marked.push(el); }
      }
    };
    const raf = requestAnimationFrame(apply);
    return () => { cancelAnimationFrame(raf); for (const el of marked) el.removeAttribute("inert"); };
  }, [active]);
}

/**
 * Horizontal scroll containers must be reachable by keyboard when they actually scroll (WCAG 2.1.1; axe
 * scrollable-region-focusable). Returns a callback ref and whether the element overflows; give it
 * `tabIndex={0}`, `role="region"` and a label only while it does, so wide screens get no extra tab stop.
 */
export function useOverflowX<T extends HTMLElement>() {
  const [el, ref] = React.useState<T | null>(null);
  const [overflows, setOverflows] = React.useState(false);
  React.useEffect(() => {
    if (!el || typeof ResizeObserver === "undefined") return;
    // ResizeObserver calls back once on observe, then on every size change.
    const ro = new ResizeObserver(() => setOverflows(el.scrollWidth > el.clientWidth + 1));
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [el]);
  return [ref, overflows] as const;
}

/** Props for a scroll container while it overflows: focusable, a named region, with the focus ring. */
export function scrollRegionProps(overflows: boolean, label: string) {
  return overflows ? { tabIndex: 0, role: "region", "aria-label": `${label} (scrolls sideways)` } : {};
}

import * as React from "react";
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Countersign text styles are Tailwind `text-*` utilities (font size + line height + tracking + weight).
// tailwind-merge has to know them, or it would treat `text-label-m` and `text-text-primary` as
// conflicting colour classes.
const TYPE = ["display-xl", "display-l", "heading-1", "heading-2", "heading-3", "heading-4", "body-l", "body-m", "body-s", "label-m", "label-s", "caption", "overline", "metric-xl", "metric-l", "data-l", "data-m", "data-s", "data-xs", "data-2xs", "code-m", "tag"];

// The spacing names too (p-panel-pad, h-control-height-md, gap-cs-3), so a consumer's className can override them.
const SPACING = (v: string) => /^(cs-\d+(-5)?|(control-height|control-pad|cell-pad|row|panel|stack|section|inline)-[a-z]+)$/.test(v);

const twMerge = extendTailwindMerge({ extend: { theme: { text: TYPE, spacing: [SPACING] } } });

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Text with numbers and code in it ("Refund order 7720 · $18.00 · 18:05", "refunds.issue that passed…").
 * Numbers, money, times and dates stay in the body font with tabular figures, so they line up and read as part of the
 * sentence. Ids and code (refund-7720, INV-2207, refunds.issue) are set in Mono. Punctuation around a token stays outside
 * it, so no Mono comma opens a gap. Fingerprints and table columns set Mono themselves. Anything that isn't a string is
 * returned as is. Put it inside an element that isn't a flex or grid box (those drop the spaces).
 */
export function mixed(content: React.ReactNode): React.ReactNode {
  if (typeof content !== "string") return content;
  const isCode = (w: string) => (/\d/.test(w) && /[a-z]/i.test(w) && /[-_:]/.test(w)) || /^[a-z]+([._][a-z_]+)+$/i.test(w);
  const parts = content.split(/(\S+)/);
  if (!parts.some((w) => /\d/.test(w) || isCode(w))) return content;
  return parts.flatMap((w, i) => {
    const m = w.match(/^([(“‘"']*)(.*?)([.,;:!?)”’"']*)$/)!;
    const [, open, core, close] = m;
    if (!core) return [w];
    const cls = isCode(core) ? "font-cs-mono" : /\d/.test(core) ? "tabular-nums" : null;
    return cls ? [open, React.createElement("span", { key: i, className: cls }, core), close].filter(Boolean) : [w];
  });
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

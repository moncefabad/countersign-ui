"use client";
import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn, focusRing, stateTransition } from "@/registry/countersign/lib/utils";

/*
 * Tabs. Figma: Core › Tab (27:164), Tabs (27:167).
 * Tab props: label, count, showCount; state default | hover | selected | focus | disabled.
 * Radix Tabs: ←/→ move between tabs, Home/End jump, Tab enters the panel.
 * A pill track with a softly filled active pill. The two label tones differ by 3:1 (text/primary and
 * text/unselected), so the state never depends on the fill. Never ion.
 */
export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  // Scrolls sideways when the tabs don't fit (phones); focus rings are drawn inside each tab, so they're never clipped.
  return <TabsPrimitive.List className={cn("font-cs-sans flex w-fit max-w-full items-center gap-cs-0-5 overflow-x-auto rounded-pill bg-surface-track p-[3px] [scrollbar-width:none]", className)} {...props} />;
}

export type TabProps = Omit<React.ComponentProps<typeof TabsPrimitive.Trigger>, "children"> & {
  label: string;
  /** Count in Mono, e.g. 2 rejected. Keep zero-count tabs visible but disabled. */
  count?: number | string;
  /** Defaults to true when a count is given. */
  showCount?: boolean;
};

export function Tab({ label, count, showCount, className, disabled, ...props }: TabProps) {
  const withCount = (showCount ?? count !== undefined) && count !== undefined;
  return (
    <TabsPrimitive.Trigger
      disabled={disabled}
      // Read as "Rejected, 2": the count is part of the name, with a pause.
      aria-label={withCount ? `${label}, ${count}` : undefined}
      className={cn(
        "font-cs-sans group inline-flex h-control-height-sm shrink-0 items-center gap-cs-2 rounded-pill px-cs-3 text-label-m",
        "text-text-unselected enabled:hover:text-text-primary",
        "data-[state=active]:bg-surface-track-selected data-[state=active]:text-text-primary",
        "disabled:cursor-not-allowed disabled:text-text-disabled",
        focusRing,
        "focus-visible:-outline-offset-2",
        stateTransition,
        className,
      )}
      {...props}
    >
      {label}
      {withCount ? " " : null}
      {withCount ? (
        <span aria-hidden="true" className={cn("text-data-xs font-cs-mono", disabled && "text-text-disabled")}>
          {count}
        </span>
      ) : null}
    </TabsPrimitive.Trigger>
  );
}

export function TabsPanel({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("font-cs-sans pt-stack-gap", focusRing, className)} {...props} />;
}

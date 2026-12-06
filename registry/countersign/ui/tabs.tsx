"use client";
import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn, focusRing, stateTransition } from "@/registry/countersign/lib/utils";

/*
 * Tabs. Figma: Core › Tab (27:164), Tabs (27:167).
 * Tab props: label, count, showCount; state default | hover | selected | focus | disabled.
 * Radix Tabs: ←/→ move between tabs, Home/End jump, Tab enters the panel.
 * The selected tab is carried by the underline and the label colour, never by ion.
 */
export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  // Scrolls sideways when the tabs don't fit (phones); the 4 px padding keeps focus rings inside the scroller.
  return <TabsPrimitive.List className={cn("font-cs-sans -mx-1 -mt-1 flex max-w-[calc(100%+0.5rem)] items-end overflow-x-auto px-1 pt-1 [scrollbar-width:thin] shadow-[inset_0_-1px_0_var(--cs-border-subtle)]", className)} {...props} />;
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
        "font-cs-sans group inline-flex h-control-height-md items-center gap-cs-2 px-cs-3 text-label-m",
        "text-text-secondary shadow-[inset_0_-1px_0_var(--cs-border-subtle)] enabled:hover:text-text-primary enabled:hover:shadow-[inset_0_-2px_0_var(--cs-border-strong)]",
        "data-[state=active]:text-text-primary data-[state=active]:shadow-[inset_0_-2px_0_var(--cs-text-primary)]",
        "disabled:cursor-not-allowed disabled:text-text-disabled",
        focusRing,
        stateTransition,
        className,
      )}
      {...props}
    >
      {label}
      {withCount ? " " : null}
      {withCount ? (
        <span aria-hidden="true" className={cn("rounded-pill px-cs-1-5 text-data-xs font-cs-mono", disabled ? "bg-surface-raised text-text-disabled" : "bg-surface-overlay text-text-secondary")}>
          {count}
        </span>
      ) : null}
    </TabsPrimitive.Trigger>
  );
}

export function TabsPanel({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("font-cs-sans pt-stack-gap", focusRing, className)} {...props} />;
}

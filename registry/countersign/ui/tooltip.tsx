"use client";
import * as React from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";
import { cn } from "@/registry/countersign/lib/utils";

// Spread, not written as a prop: in projects with a Base UI style the shadcn CLI rewrites a literal asChild to Base UI's
// render prop, which Radix doesn't have.
const slot = { asChild: true } as const;

/*
 * Tooltip. Figma: Core › Tooltip (27:219). Figma props: placement top | bottom, text.
 * Shows after 500 ms on hover and immediately on focus; Esc dismisses; referenced by aria-describedby.
 * Never put essential information or interactive content in a tooltip.
 */
export type TooltipProps = {
  text: string;
  placement?: "top" | "bottom";
  /** The trigger: a focusable element. */
  children: React.ReactElement;
  delayDuration?: number;
};

export function Tooltip({ text, placement = "top", children, delayDuration = 500 }: TooltipProps) {
  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger {...slot}>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={placement}
            sideOffset={6}
            className={cn(
              "font-cs-sans z-50 max-w-[260px] rounded-sm bg-surface-overlay px-cs-2 py-cs-1-5 text-body-s text-text-primary",
              "inset-ring inset-ring-border-default shadow-floating",
              "data-[state=delayed-open]:animate-[cs-fade-in_var(--cs-motion-duration-fast)_var(--cs-motion-easing-enter)] data-[state=instant-open]:animate-[cs-fade-in_var(--cs-motion-duration-fast)_var(--cs-motion-easing-enter)]",
            )}
          >
            {text}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

"use client";
import * as React from "react";
import { Toast as ToastPrimitive } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/registry/countersign/lib/utils";
import { Button, IconButton } from "@/registry/countersign/ui/button";
import { Glyph } from "@/registry/countersign/ui/glyph";

// Spread, not written as a prop: in projects with a Base UI style the shadcn CLI rewrites a literal asChild to Base UI's
// render prop, which Radix doesn't have.
const slot = { asChild: true } as const;

/*
 * Toast. Figma: Core › Toast (27:282). Figma prop: kind info | executed | not-executed | needs-review.
 * A transient notice that mirrors an audit-trail entry; never the only record of anything.
 * info and executed dismiss after 6 s; not-executed and needs-review stay until dismissed.
 * Focus is never stolen; F6 moves to the toast region (Radix viewport hotkey).
 */
export type ToastKind = "info" | "executed" | "not-executed" | "needs-review";

export function ToastProvider({ children, label = "Notifications" }: { children: React.ReactNode; label?: string }) {
  return (
    <ToastPrimitive.Provider swipeDirection="right" label={label}>
      {children}
      <ToastPrimitive.Viewport
        hotkey={["F6"]}
        label={`${label} (F6)`}
        className="fixed right-0 bottom-0 z-50 m-0 flex w-[412px] max-w-full list-none flex-col-reverse gap-cs-2 p-cs-4 outline-none"
      />
    </ToastPrimitive.Provider>
  );
}

export type ToastProps = {
  kind?: ToastKind;
  /** State + subject: "Executed · refunds.issue". */
  title: string;
  /** One sentence with the number. */
  body?: string;
  /** The next step, e.g. View, Retry, Review. */
  action?: { label: string; onClick: () => void; altText?: string };
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Overrides the default duration for the kind (ms). */
  duration?: number;
  closeLabel?: string;
  className?: string;
};

const STAYS: ToastKind[] = ["not-executed", "needs-review"];

export function Toast({ kind = "info", title, body, action, open, defaultOpen = true, onOpenChange, duration, closeLabel = "Dismiss", className }: ToastProps) {
  return (
    <ToastPrimitive.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      type={STAYS.includes(kind) ? "foreground" : "background"}
      duration={duration ?? (STAYS.includes(kind) ? Infinity : 6000)}
      data-kind={kind}
      className={cn(
        "font-cs-sans flex w-[380px] max-w-full items-start gap-cs-3 rounded-md bg-surface-overlay p-cs-4",
        "inset-ring inset-ring-border-default shadow-overlay",
        "data-[state=open]:animate-[cs-fade-in_var(--cs-motion-duration-base)_var(--cs-motion-easing-enter)] data-[state=closed]:animate-[cs-fade-out_var(--cs-motion-duration-fast)_var(--cs-motion-easing-exit)] reduce-motion:animate-none",
        className,
      )}
    >
      {kind === "info" ? (
        <span className="text-label-m text-text-tertiary">Info</span>
      ) : (
        <Glyph state={kind} size={16} className="mt-px" />
      )}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-cs-0-5">
        <ToastPrimitive.Title className="text-label-m text-text-primary">{title}</ToastPrimitive.Title>
        {body ? <ToastPrimitive.Description className="text-body-s text-text-secondary">{body}</ToastPrimitive.Description> : null}
        {action ? (
          <ToastPrimitive.Action altText={action.altText ?? action.label} {...slot}>
            <Button variant="ghost" size="sm" label={action.label} onClick={action.onClick} className="-ml-cs-3" />
          </ToastPrimitive.Action>
        ) : null}
      </div>
      <ToastPrimitive.Close {...slot}>
        <IconButton icon={X} aria-label={closeLabel} variant="ghost" size="sm" />
      </ToastPrimitive.Close>
    </ToastPrimitive.Root>
  );
}

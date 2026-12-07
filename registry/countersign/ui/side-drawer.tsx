"use client";
import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { X } from "lucide-react";
import { cn, useInertOutside, mixed } from "@/registry/countersign/lib/utils";
import { IconButton } from "@/registry/countersign/ui/button";

// Spread, not written as a prop: in projects with a Base UI style the shadcn CLI rewrites a literal asChild to Base UI's
// render prop, which Radix doesn't have.
const slot = { asChild: true } as const;

/*
 * Side drawer. Figma: Core › Side drawer (29:463). Figma props: title, showFooter.
 * Shows detail beside the work. Non-modal by default so the timeline stays usable;
 * `modal` traps focus. Esc closes; focus moves to the title on open and back to the trigger on close.
 */
export type SideDrawerProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactElement;
  /** Subject with its state: "Step 177 · Rejected". */
  title: React.ReactNode;
  /** ID and time, in Mono: "run_7f2e · 14:05:12". */
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  /** Footer actions. Figma showFooter is implied by passing them. */
  footer?: React.ReactNode;
  modal?: boolean;
  closeLabel?: string;
  className?: string;
};

function InertOutside() {
  useInertOutside(true);
  return null;
}

export function SideDrawer({ open, defaultOpen, onOpenChange, trigger, title, subtitle, children, footer, modal = false, closeLabel = "Close", className }: SideDrawerProps) {
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  return (
    <DialogPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} modal={modal}>
      {trigger ? <DialogPrimitive.Trigger {...slot}>{trigger}</DialogPrimitive.Trigger> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          onOpenAutoFocus={(e) => { e.preventDefault(); titleRef.current?.focus(); }}
          onInteractOutside={modal ? undefined : (e) => e.preventDefault()}
          aria-describedby={undefined}
          className={cn(
            "font-cs-sans fixed top-0 right-0 z-40 flex h-dvh w-panel-drawer max-w-full flex-col rounded-l-lg bg-surface-overlay outline-none max-md:rounded-none",
            "inset-ring inset-ring-border-default shadow-overlay",
            // Drawers fade and slide 16 px; reduced motion keeps only the fade (Motion Spec).
            "data-[state=open]:animate-[cs-drawer-in_var(--cs-motion-duration-base)_var(--cs-motion-easing-enter)]",
            "data-[state=closed]:animate-[cs-fade-out_var(--cs-motion-duration-fast)_var(--cs-motion-easing-exit)]",
            "reduce-motion:data-[state=open]:animate-[cs-fade-in_var(--cs-motion-duration-base)_var(--cs-motion-easing-enter)]",
            className,
          )}
        >
          {modal ? <InertOutside /> : null}
          <div className="flex items-start gap-cs-3 py-cs-4 pr-cs-4 pl-cs-6 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
            <div className="flex min-w-0 flex-1 flex-col gap-cs-1">
              <DialogPrimitive.Title ref={titleRef} tabIndex={-1} className="text-heading-3 text-text-primary outline-none">
                {title}
              </DialogPrimitive.Title>
              {subtitle ? <p className="text-data-xs text-text-tertiary">{mixed(subtitle)}</p> : null}
            </div>
            <DialogPrimitive.Close {...slot}>
              <IconButton icon={X} aria-label={closeLabel} variant="ghost" size="md" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-cs-3 overflow-y-auto px-cs-6 py-cs-4">{children}</div>
          {footer ? <div className="flex flex-wrap items-center justify-end gap-cs-2 px-cs-6 py-cs-4 shadow-[inset_0_1px_0_var(--cs-border-subtle)]">{footer}</div> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export const SideDrawerClose = DialogPrimitive.Close;

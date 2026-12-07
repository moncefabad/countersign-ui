"use client";
import * as React from "react";
import { AlertDialog as AlertPrimitive, Dialog as DialogPrimitive } from "radix-ui";
import { X } from "lucide-react";
import { cn, useInertOutside } from "@/registry/countersign/lib/utils";
import { IconButton } from "@/registry/countersign/ui/button";

// Spread, not written as a prop: in projects with a Base UI style the shadcn CLI rewrites a literal asChild to Base UI's
// render prop, which Radix doesn't have.
const slot = { asChild: true } as const;

/*
 * Dialog. Figma: Core › Dialog (29:461). Figma prop: kind default | destructive.
 * kind=destructive renders as role="alertdialog" (Radix AlertDialog). In both kinds, focus starts
 * on the least destructive action (the first action, or the one marked `data-autofocus`), Esc closes, focus is trapped
 * and returns to the trigger.
 */
export type DialogProps = {
  kind?: "default" | "destructive";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The element that opens the dialog (rendered as the trigger via asChild). */
  trigger?: React.ReactElement;
  /** A question with the object and the number: "Approve refund of $240.00?" */
  title: React.ReactNode;
  /** The consequence, including what's kept. */
  body: React.ReactNode;
  /** Buttons, least destructive first in focus order. Wrap each in <DialogClose asChild> to close. */
  actions: React.ReactNode;
  closeLabel?: string;
  className?: string;
};

const overlay = cn(
  "fixed inset-0 z-50 bg-[color-mix(in_srgb,var(--cs-color-gray-1000)_64%,transparent)]",
  "data-[state=open]:animate-[cs-fade-in_var(--cs-motion-duration-base)_var(--cs-motion-easing-enter)]",
  "data-[state=closed]:animate-[cs-fade-out_var(--cs-motion-duration-fast)_var(--cs-motion-easing-exit)]",
);
const panel = cn(
  "font-cs-sans fixed top-1/2 left-1/2 z-50 flex w-[480px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col gap-cs-4 rounded-lg bg-surface-overlay p-cs-6",
  "inset-ring inset-ring-border-default shadow-overlay outline-none",
  // Dialogs fade; nothing slides or scales. Reduced motion keeps the fade (Motion Spec).
  "data-[state=open]:animate-[cs-fade-in_var(--cs-motion-duration-base)_var(--cs-motion-easing-enter)]",
  "data-[state=closed]:animate-[cs-fade-out_var(--cs-motion-duration-fast)_var(--cs-motion-easing-exit)]",
);

function InertOutside() {
  useInertOutside(true);
  return null;
}

// Focus starts on the least destructive action: the one marked data-autofocus, or else the first action
// (actions are listed least destructive first), never the close button.
function focusLeastDestructive(e: Event) {
  const root = e.currentTarget as HTMLElement;
  const el = root.querySelector<HTMLElement>("[data-autofocus]") ?? root.querySelector<HTMLElement>("[data-dialog-actions] button:not([disabled])");
  if (el) { e.preventDefault(); el.focus(); }
}

export function Dialog({ kind = "default", open, defaultOpen, onOpenChange, trigger, title, body, actions, closeLabel = "Close", className }: DialogProps) {
  const P = kind === "destructive" ? AlertPrimitive : DialogPrimitive;
  const Close = kind === "destructive" ? AlertPrimitive.Cancel : DialogPrimitive.Close;
  return (
    <P.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger ? <P.Trigger {...slot}>{trigger}</P.Trigger> : null}
      <P.Portal>
        <P.Overlay className={overlay} />
        <P.Content className={cn(panel, className)} data-kind={kind} onOpenAutoFocus={focusLeastDestructive}>
          <InertOutside />
          <div className="flex items-start gap-cs-4">
            <P.Title className="min-w-0 flex-1 pt-cs-0-5 text-heading-3 text-text-primary">{title}</P.Title>
            <Close {...slot}>
              <IconButton icon={X} aria-label={closeLabel} variant="ghost" size="md" className="-mt-cs-0-5 -mr-cs-2" />
            </Close>
          </div>
          <P.Description {...slot}>
            <div className="text-body-m text-text-secondary">{body}</div>
          </P.Description>
          <div data-dialog-actions="" className="flex flex-wrap items-center justify-end gap-cs-2">{actions}</div>
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}

/** Closes the dialog. In a destructive dialog, use DialogCancel for the safe action. */
export const DialogClose = DialogPrimitive.Close;
export const DialogCancel = AlertPrimitive.Cancel;
export const DialogAction = AlertPrimitive.Action;

"use client";
import * as React from "react";
import { Select as SelectPrimitive } from "radix-ui";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn, stateTransition, useInertOutside } from "@/registry/countersign/lib/utils";

/*
 * Select. Figma: Core › Select (26:225). Figma props: state, label, value.
 * Built on Radix Select: Enter/Space/↓ open, ↑/↓ move, Enter selects, Esc closes, type-ahead.
 */
export type SelectOption = { value: string; label: string; detail?: string; disabled?: boolean };

export type SelectProps = {
  label: string;
  showLabel?: boolean;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
};

function InertOutside() {
  useInertOutside(true);
  return null;
}

export function Select({ label, showLabel = true, options, value, defaultValue, onValueChange, open, defaultOpen, onOpenChange, placeholder = "Choose…", hint, error, disabled, name, id, className }: SelectProps) {
  const autoId = React.useId();
  const triggerId = id ?? `cs-select-${autoId}`;
  const msgId = `${triggerId}-msg`;
  const message = error ?? hint;
  return (
    <div className={cn("flex w-full flex-col gap-cs-1-5", className)} data-state={disabled ? "disabled" : error ? "error" : "default"}>
      <label htmlFor={triggerId} className={cn("text-label-m", disabled ? "text-text-disabled" : "text-text-primary", !showLabel && "sr-only")}>
        {label}
      </label>
      <SelectPrimitive.Root value={value} defaultValue={defaultValue} onValueChange={onValueChange} open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} disabled={disabled} name={name}>
        <SelectPrimitive.Trigger
          data-slot="trigger"
          id={triggerId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? msgId : undefined}
          className={cn(
            "group flex h-control-height-md w-full items-center gap-cs-2 rounded-sm pr-cs-2 pl-control-pad-x text-left text-body-m outline-none",
            stateTransition,
            disabled
              ? "cursor-not-allowed bg-surface-raised text-text-disabled shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]"
              : error
                ? "bg-surface-inset text-text-primary shadow-[inset_0_0_0_1.5px_var(--cs-status-fault-border)]"
                : "bg-surface-inset text-text-primary shadow-[inset_0_0_0_1px_var(--cs-border-strong)] hover:shadow-[inset_0_0_0_1px_var(--cs-text-tertiary)]",
            "focus-visible:shadow-[inset_0_0_0_1.5px_var(--cs-accent-focus-ring)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent-focus-ring",
            // Open keeps the focus treatment on the trigger while focus is in the list (as in Figma state=open).
            "data-[state=open]:shadow-[inset_0_0_0_1.5px_var(--cs-accent-focus-ring)] data-[state=open]:outline-2 data-[state=open]:outline-solid data-[state=open]:outline-offset-2 data-[state=open]:outline-accent-focus-ring",
          )}
        >
          <span className="min-w-0 flex-1 truncate data-placeholder:text-text-tertiary">
            <SelectPrimitive.Value placeholder={placeholder} />
          </span>
          <SelectPrimitive.Icon asChild>
            <ChevronsUpDown aria-hidden="true" className={cn("size-4", disabled ? "text-text-disabled" : "text-text-secondary")} strokeWidth={1.5} absoluteStrokeWidth />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={4}
            className={cn(
              "z-50 max-h-(--radix-select-content-available-height) w-(--radix-select-trigger-width) overflow-hidden rounded-md bg-surface-overlay p-cs-1 shadow-[inset_0_0_0_1px_var(--cs-border-default),var(--cs-elevation-floating)]",
              "data-[state=open]:animate-[cs-fade-in_var(--cs-motion-duration-fast)_var(--cs-motion-easing-enter)] reduce-motion:animate-none",
            )}
          >
            <InertOutside />
            <SelectPrimitive.Viewport>
              {options.map((o) => (
                <SelectPrimitive.Item
                  data-slot="option"
                  key={o.value}
                  value={o.value}
                  disabled={o.disabled}
                  className={cn(
                    "flex h-row-height cursor-default items-center gap-cs-2 rounded-sm px-cs-2 text-body-m text-text-primary outline-none select-none",
                    "data-highlighted:bg-surface-raised data-disabled:text-text-disabled",
                  )}
                >
                  <SelectPrimitive.ItemIndicator className="contents">
                    <Check aria-hidden="true" className="size-4" strokeWidth={1.5} absoluteStrokeWidth />
                  </SelectPrimitive.ItemIndicator>
                  <span aria-hidden="true" className="size-4 shrink-0 in-data-[state=checked]:hidden" />
                  {/* The detail is part of the option's name (WCAG 2.5.3) and of the value shown in the
                      trigger ("Default · $10,000 cap"); in the list it sits right-aligned without the dot. */}
                  <SelectPrimitive.ItemText asChild>
                    <span className="flex min-w-0 flex-1 items-center gap-cs-1">
                      {o.label}
                      {o.detail ? (
                        <>
                          {" "}
                          <span className="in-data-[slot=option]:hidden">·</span>
                          <span className="font-mono text-text-tertiary in-data-[slot=option]:ml-auto in-data-[slot=option]:pl-cs-3 in-data-[slot=option]:text-data-xs in-data-[slot=trigger]:font-sans in-data-[slot=trigger]:text-inherit">{o.detail}</span>
                        </>
                      ) : null}
                    </span>
                  </SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {message ? (
        <p id={msgId} className={cn("text-caption", error && !disabled ? "text-status-fault-fg" : "text-text-tertiary")}>
          {message}
        </p>
      ) : null}
    </div>
  );
}

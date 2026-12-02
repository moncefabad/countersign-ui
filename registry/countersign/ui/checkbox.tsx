"use client";
import * as React from "react";
import { Checkbox as CheckboxPrimitive, Switch as SwitchPrimitive } from "radix-ui";
import { Check, Minus } from "lucide-react";
import { cn, stateTransition } from "@/registry/countersign/lib/utils";

/*
 * Checkbox and switch. Figma: Core › Checkbox (26:280), Switch (26:323).
 * Checkbox props: checked (false | true | "mixed"), label. Switch props: on, label.
 * Checked is monochrome (text/primary fill): ion is reserved for focus, primary actions and live signals.
 * The whole row (control + label) is at least 24 px tall, so it's the hit target.
 */
const control = "outline-none group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:outline-solid group-has-[:focus-visible]:outline-offset-2 group-has-[:focus-visible]:outline-accent-focus-ring";

export type CheckboxProps = {
  label: React.ReactNode;
  checked?: boolean | "mixed";
  defaultChecked?: boolean | "mixed";
  onCheckedChange?: (checked: boolean | "mixed") => void;
  disabled?: boolean;
  name?: string;
  value?: string;
  id?: string;
  className?: string;
  "aria-describedby"?: string;
};

const toRadix = (c: boolean | "mixed" | undefined) => (c === "mixed" ? "indeterminate" : c);

export function Checkbox({ label, checked, defaultChecked, onCheckedChange, disabled, id, className, ...props }: CheckboxProps) {
  const autoId = React.useId();
  const boxId = id ?? `cs-checkbox-${autoId}`;
  return (
    <div className={cn("group inline-flex min-h-6 items-center gap-cs-2", disabled ? "cursor-not-allowed" : "cursor-pointer", className)}>
      <CheckboxPrimitive.Root
        id={boxId}
        checked={toRadix(checked)}
        defaultChecked={toRadix(defaultChecked)}
        onCheckedChange={(c) => onCheckedChange?.(c === "indeterminate" ? "mixed" : c)}
        disabled={disabled}
        className={cn(
          "peer flex size-4 shrink-0 items-center justify-center rounded-sm",
          stateTransition,
          "bg-surface-inset shadow-[inset_0_0_0_1px_var(--cs-border-strong)] hover:shadow-[inset_0_0_0_1px_var(--cs-text-tertiary)]",
          "data-[state=checked]:bg-text-primary data-[state=checked]:shadow-none data-[state=indeterminate]:bg-text-primary data-[state=indeterminate]:shadow-none",
          "disabled:bg-border-subtle disabled:shadow-none disabled:data-[state=checked]:bg-border-subtle",
          control,
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator className={cn(disabled ? "text-text-disabled" : "text-text-inverse")}>
          <Check aria-hidden="true" className="size-3 in-data-[state=indeterminate]:hidden" strokeWidth={1.5} absoluteStrokeWidth />
          <Minus aria-hidden="true" className="hidden size-3 in-data-[state=indeterminate]:block" strokeWidth={1.5} absoluteStrokeWidth />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <label htmlFor={boxId} className={cn("text-body-m", disabled ? "cursor-not-allowed text-text-disabled" : "cursor-pointer text-text-primary")}>
        {label}
      </label>
    </div>
  );
}

export type SwitchProps = {
  label: React.ReactNode;
  on?: boolean;
  defaultOn?: boolean;
  onOnChange?: (on: boolean) => void;
  /** Show the written state (On / Off in Mono). Default true: the state is never conveyed by position alone. */
  showStateText?: boolean;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
  "aria-describedby"?: string;
};

export function Switch({ label, on, defaultOn, onOnChange, showStateText = true, disabled, id, className, ...props }: SwitchProps) {
  const autoId = React.useId();
  const switchId = id ?? `cs-switch-${autoId}`;
  const [inner, setInner] = React.useState(defaultOn ?? false);
  const isOn = on ?? inner;
  return (
    <div className={cn("group inline-flex min-h-6 items-center gap-cs-2", disabled ? "cursor-not-allowed" : "cursor-pointer", className)}>
      <SwitchPrimitive.Root
        id={switchId}
        checked={isOn}
        onCheckedChange={(c) => {
          if (on === undefined) setInner(c);
          onOnChange?.(c);
        }}
        disabled={disabled}
        className={cn(
          "flex h-5 w-8 shrink-0 items-center rounded-pill px-cs-0-5",
          stateTransition,
          "bg-surface-inset shadow-[inset_0_0_0_1px_var(--cs-border-strong)]",
          "data-[state=checked]:bg-text-primary data-[state=checked]:shadow-none",
          "disabled:bg-border-subtle disabled:shadow-none",
          control,
        )}
        {...props}
      >
        <SwitchPrimitive.Thumb
          className={cn(
            // The thumb jumps: state changes cross-fade colour only and never move (Motion Spec).
            "block size-4 rounded-pill bg-text-secondary",
            stateTransition,
            "data-[state=checked]:translate-x-3 data-[state=checked]:bg-text-inverse",
            disabled && "bg-text-disabled data-[state=checked]:bg-text-disabled",
          )}
        />
      </SwitchPrimitive.Root>
      <label htmlFor={switchId} className={cn("inline-flex items-center gap-cs-2 text-body-m", disabled ? "cursor-not-allowed text-text-disabled" : "cursor-pointer text-text-primary")}>
        {label}
        {showStateText ? (
          <span aria-hidden="true" className={cn("text-data-xs font-mono", disabled ? "text-text-disabled" : "text-text-secondary")}>
            {isOn ? "On" : "Off"}
          </span>
        ) : null}
      </label>
    </div>
  );
}

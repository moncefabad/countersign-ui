import * as React from "react";
import { cn, stateTransition } from "@/registry/countersign/lib/utils";

/*
 * Input. Figma: Core › Input (26:163).
 * Figma props: state, label, value, prefix, suffix, showLabel, showHint, showPrefix, showSuffix.
 * In code the show* booleans are implied by passing the text; `error` (a message) is state=error,
 * `disabled` and `readOnly` are the other states, hover and focus come from CSS.
 */
export type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "prefix"> & {
  label: string;
  /** Visually hide the label (it stays the accessible name). Figma showLabel=false. */
  showLabel?: boolean;
  /** Unit or symbol before the value, e.g. "$". */
  prefix?: string;
  /** Unit after the value, e.g. "USD", "ms", "%". */
  suffix?: string;
  /** Spoken form of the prefix/suffix for screen readers, e.g. "US dollars". */
  unitLabel?: string;
  /** One line: what the field does. Linked with aria-describedby. */
  hint?: string;
  /** Error message: the rule, then the fix. Sets aria-invalid; replaces the hint. */
  error?: string;
  /** Numbers, IDs and amounts render in Geist Mono (default true, as in Figma). */
  mono?: boolean;
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, showLabel = true, prefix, suffix, unitLabel, hint, error, mono = true, id, className, disabled, readOnly, ...props },
  ref,
) {
  const autoId = React.useId();
  const inputId = id ?? `cs-input-${autoId}`;
  const msgId = `${inputId}-msg`;
  const message = error ?? hint;
  const state = disabled ? "disabled" : error ? "error" : readOnly ? "readonly" : "default";
  return (
    <div className={cn("flex w-full flex-col gap-cs-1-5", className)} data-state={state}>
      <label htmlFor={inputId} className={cn("text-label-m", disabled ? "text-text-disabled" : "text-text-primary", !showLabel && "sr-only")}>
        {label}
        {unitLabel ? <span className="sr-only">, {unitLabel}</span> : null}
      </label>
      <div
        data-slot="field"
        className={cn(
          "flex h-control-height-md items-center gap-cs-2 rounded-sm px-control-pad-x",
          stateTransition,
          disabled || readOnly
            ? "bg-surface-raised shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]"
            : error
              ? "bg-surface-inset shadow-[inset_0_0_0_1.5px_var(--cs-status-fault-border)]"
              : "bg-surface-inset shadow-[inset_0_0_0_1px_var(--cs-border-strong)] hover:shadow-[inset_0_0_0_1px_var(--cs-text-tertiary)]",
          !disabled && "has-[input:focus-visible]:shadow-[inset_0_0_0_1.5px_var(--cs-accent-focus-ring)] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-solid has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-accent-focus-ring",
        )}
      >
        {prefix ? <span aria-hidden="true" className={cn("text-data-m font-mono", disabled ? "text-text-disabled" : "text-text-tertiary")}>{prefix}</span> : null}
        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? msgId : undefined}
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-text-tertiary",
            mono ? "text-data-m font-mono tabular-nums" : "text-body-m",
            disabled ? "cursor-not-allowed text-text-disabled" : "text-text-primary",
          )}
          {...props}
        />
        {suffix ? <span aria-hidden="true" className={cn("text-data-xs font-mono", disabled ? "text-text-disabled" : "text-text-tertiary")}>{suffix}</span> : null}
      </div>
      {message ? (
        // The hint stays readable when the field is disabled: it explains why (WCAG exempts only the inactive control).
        <p id={msgId} className={cn("text-caption", error && !disabled ? "text-status-fault-fg" : "text-text-tertiary")}>
          {message}
        </p>
      ) : null}
    </div>
  );
});

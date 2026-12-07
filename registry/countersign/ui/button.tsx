import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle, Trash2, type LucideIcon } from "lucide-react";
import { cn, focusRing, stateTransition } from "@/registry/countersign/lib/utils";

/*
 * Button and icon button. Figma: Core › Button (25:315), Icon button (25:468).
 * Props map 1:1 to the Figma properties: variant, size, label, showIcon, icon.
 * Figma `state` is interaction in code: hover, focus-visible and pressed come from CSS;
 * `loading` and `disabled` are props.
 */
const buttonVariants = cva(
  cn(
    "font-cs-sans inline-flex shrink-0 items-center justify-center gap-inline-gap whitespace-nowrap rounded-pill select-none",
    "disabled:cursor-not-allowed aria-disabled:cursor-not-allowed",
    focusRing,
    stateTransition,
  ),
  {
    variants: {
      variant: {
        // One filled primary per view: ink on the page, near-white in dark and near-black in light.
        primary: "bg-action-primary text-action-on-primary enabled:hover:bg-action-primary-hover enabled:active:bg-action-primary-pressed",
        secondary: "bg-action-secondary text-text-primary enabled:hover:bg-action-secondary-hover enabled:active:bg-action-secondary-pressed",
        // Ghost is neutral in every state: never ion.
        ghost: "text-text-primary enabled:hover:bg-surface-hover enabled:active:bg-action-secondary",
        // Destructive is neutral too: colour only ever means a state. The trash icon and an explicit verb carry it.
        destructive: "bg-action-secondary text-text-primary enabled:hover:bg-action-secondary-hover enabled:active:bg-action-secondary-pressed",
      },
      size: {
        md: "h-control-height-md px-cs-4 text-label-m",
        sm: "h-control-height-sm px-cs-3 text-label-s",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

// Disabled (exempt from contrast): filled variants share one faint neutral fill; ghost is text only.
const DISABLED: Record<string, string> = {
  primary: "disabled:bg-surface-hover disabled:text-text-disabled",
  secondary: "disabled:bg-surface-hover disabled:text-text-disabled",
  destructive: "disabled:bg-surface-hover disabled:text-text-disabled",
  ghost: "disabled:text-text-disabled",
};

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>;

export type ButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** The visible label: a verb, plus the object when it's ambiguous ("Approve refund"). */
  label?: React.ReactNode;
  /** Alternative to `label` for composition. `label` wins when both are set. */
  children?: React.ReactNode;
  /** Defaults to true for destructive (trash icon), false otherwise. */
  showIcon?: boolean;
  /** Lucide icon. Defaults to Trash2 for destructive. */
  icon?: LucideIcon;
  /** Figma state=loading: spinner plus label; sets aria-busy and blocks activation. */
  loading?: boolean;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", label, children, showIcon, icon, loading = false, disabled, className, type = "button", onClick, ...props },
  ref,
) {
  const Icon = icon ?? (variant === "destructive" ? Trash2 : undefined);
  const withIcon = (showIcon ?? variant === "destructive") && Icon;
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      data-variant={variant}
      data-size={size}
      onClick={loading ? (e) => e.preventDefault() : onClick}
      className={cn(buttonVariants({ variant, size }), DISABLED[variant], className)}
      {...props}
    >
      {loading ? (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin reduce-motion:animate-none" strokeWidth={1.5} absoluteStrokeWidth />
      ) : withIcon ? (
        <Icon aria-hidden="true" className="size-4" strokeWidth={1.5} absoluteStrokeWidth />
      ) : null}
      {label ?? children}
    </button>
  );
});

const iconButtonVariants = cva(
  cn("font-cs-sans inline-flex shrink-0 items-center justify-center rounded-pill disabled:cursor-not-allowed disabled:text-text-disabled", focusRing, stateTransition),
  {
    variants: {
      variant: {
        primary: "bg-action-primary text-action-on-primary enabled:hover:bg-action-primary-hover enabled:active:bg-action-primary-pressed disabled:bg-surface-hover",
        secondary: "bg-action-secondary text-text-primary enabled:hover:bg-action-secondary-hover enabled:active:bg-action-secondary-pressed disabled:bg-surface-hover",
        ghost: "text-text-secondary enabled:hover:bg-surface-hover enabled:hover:text-text-primary enabled:active:bg-action-secondary",
      },
      size: { md: "size-control-height-md", sm: "size-control-height-sm" },
    },
    defaultVariants: { variant: "ghost", size: "md" },
  },
);

export type IconButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  variant?: "primary" | "secondary" | "ghost";
  size?: ButtonSize;
  icon: LucideIcon;
  /** Required: an icon button has no visible label. */
  "aria-label": string;
};

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { variant = "ghost", size = "md", icon: Icon, className, type = "button", ...props },
  ref,
) {
  return (
    <button ref={ref} type={type} data-variant={variant} data-size={size} className={cn(iconButtonVariants({ variant, size }), className)} {...props}>
      <Icon aria-hidden="true" className="size-4" strokeWidth={1.5} absoluteStrokeWidth />
    </button>
  );
});

export { buttonVariants };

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
    "inline-flex shrink-0 items-center justify-center gap-inline-gap whitespace-nowrap rounded-pill select-none",
    "disabled:cursor-not-allowed aria-disabled:cursor-not-allowed",
    focusRing,
    stateTransition,
  ),
  {
    variants: {
      variant: {
        // One ion primary per view.
        primary: "bg-accent-default text-accent-on-accent enabled:hover:bg-accent-hover enabled:active:bg-accent-pressed",
        secondary: "shadow-[inset_0_0_0_1px_var(--cs-border-strong)] text-text-primary enabled:hover:bg-surface-overlay enabled:active:bg-surface-inset",
        // Ghost is neutral in every state: never ion.
        ghost: "text-text-primary enabled:hover:bg-surface-overlay enabled:active:bg-surface-inset",
        // Destructive is neutral too: colour only ever means a state. The trash icon and an explicit verb carry it.
        destructive: "shadow-[inset_0_0_0_1px_var(--cs-border-strong)] text-text-primary enabled:hover:bg-surface-overlay enabled:active:bg-surface-inset",
      },
      size: {
        md: "h-control-height-md px-control-pad-x text-label-m",
        sm: "h-control-height-sm px-cs-3 text-label-s",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

// Disabled (exempt from contrast): primary keeps a neutral fill; secondary and destructive keep only a
// subtle outline; ghost is text only. Same as the Figma variants.
const DISABLED: Record<string, string> = {
  primary: "disabled:bg-surface-overlay disabled:text-text-disabled disabled:shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]",
  secondary: "disabled:text-text-disabled disabled:shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]",
  destructive: "disabled:text-text-disabled disabled:shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]",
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
  cn("inline-flex shrink-0 items-center justify-center rounded-pill disabled:cursor-not-allowed disabled:text-text-disabled", focusRing, stateTransition),
  {
    variants: {
      variant: {
        primary: "bg-accent-default text-accent-on-accent enabled:hover:bg-accent-hover enabled:active:bg-accent-pressed disabled:bg-surface-overlay disabled:shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]",
        secondary: "shadow-[inset_0_0_0_1px_var(--cs-border-strong)] text-text-primary enabled:hover:bg-surface-overlay enabled:active:bg-surface-inset disabled:shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]",
        ghost: "text-text-secondary enabled:hover:bg-surface-overlay enabled:hover:text-text-primary enabled:active:bg-surface-inset",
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

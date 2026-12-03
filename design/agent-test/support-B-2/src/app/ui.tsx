import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type DecisionState =
  | "proposed"
  | "needs-review"
  | "approved"
  | "edited"
  | "rejected"
  | "held"
  | "executed"
  | "unavailable";

export type RunState = "waiting" | "running" | "cancelled" | "completed" | "completed-errors";

type Role = "neutral" | "attention" | "positive" | "negative" | "fault" | "unavailable";

export const decisionMeta: Record<DecisionState, { label: string; role: Role }> = {
  proposed: { label: "Proposed", role: "neutral" },
  "needs-review": { label: "Needs review", role: "attention" },
  approved: { label: "Approved", role: "positive" },
  edited: { label: "Edited before running", role: "positive" },
  rejected: { label: "Rejected", role: "negative" },
  held: { label: "Held · no action", role: "neutral" },
  executed: { label: "Executed", role: "positive" },
  unavailable: { label: "Unavailable · no decision", role: "unavailable" },
};

export const runMeta: Record<RunState, { label: string; role: Role }> = {
  waiting: { label: "Waiting for review", role: "attention" },
  running: { label: "Running", role: "neutral" },
  cancelled: { label: "Cancelled", role: "neutral" },
  completed: { label: "Completed", role: "neutral" },
  "completed-errors": { label: "Completed with errors", role: "fault" },
};

export const roleClasses: Record<Role, string> = {
  neutral: "bg-status-neutral-bg text-status-neutral-fg inset-ring inset-ring-status-neutral-border",
  attention: "bg-status-attention-bg text-status-attention-fg inset-ring inset-ring-status-attention-border",
  positive: "bg-status-positive-bg text-status-positive-fg inset-ring inset-ring-status-positive-border",
  negative: "bg-status-negative-bg text-status-negative-fg inset-ring inset-ring-status-negative-border",
  fault: "bg-status-fault-bg text-status-fault-fg inset-ring inset-ring-status-fault-border",
  unavailable:
    "bg-status-unavailable-bg text-status-unavailable-fg inset-ring inset-ring-status-unavailable-border",
};

export function DecisionGlyph({ state, size = 16 }: { state: DecisionState; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true as const, className: "shrink-0" };
  const s = { stroke: "currentColor", strokeWidth: 1.5 };
  switch (state) {
    case "proposed":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" {...s} strokeDasharray="1.2 2.6" strokeLinecap="round" />
        </svg>
      );
    case "needs-review":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" {...s} />
          <path d="M8 1.75a6.25 6.25 0 0 0 0 12.5z" fill="currentColor" />
        </svg>
      );
    case "approved":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" {...s} />
          <path d="M5.2 8.2l2 2 3.6-4" {...s} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "edited":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" {...s} />
          <path d="M8 4.8l3 5.4H5z" {...s} strokeLinejoin="round" />
        </svg>
      );
    case "rejected":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" {...s} />
          <path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" {...s} strokeLinecap="round" />
        </svg>
      );
    case "held":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" {...s} />
          <path d="M6.3 5.5v5M9.7 5.5v5" {...s} strokeLinecap="round" />
        </svg>
      );
    case "executed":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.5" fill="currentColor" />
        </svg>
      );
    case "unavailable":
      return (
        <svg {...common}>
          <path d="M8 1.5L14.5 8L8 14.5L1.5 8z" {...s} strokeDasharray="2.2 2" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function RunGlyph({ state, size = 16 }: { state: RunState; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true as const, className: "shrink-0" };
  const s = { stroke: "currentColor", strokeWidth: 1.5 };
  switch (state) {
    case "waiting":
      return (
        <svg {...common}>
          <rect x="1.75" y="1.75" width="12.5" height="12.5" {...s} />
          <path d="M8 1.75h6.25v12.5H8z" fill="currentColor" />
        </svg>
      );
    case "running":
      return (
        <svg {...common}>
          <rect x="1.75" y="1.75" width="12.5" height="12.5" {...s} />
          <circle cx="8" cy="8" r="3" fill="var(--cs-accent-live)" />
          <circle cx="8" cy="8" r="3" stroke="var(--cs-accent-live)" strokeWidth="1" className="cs-pulse" />
        </svg>
      );
    case "cancelled":
      return (
        <svg {...common}>
          <rect x="1.75" y="1.75" width="12.5" height="12.5" {...s} />
        </svg>
      );
    case "completed":
      return (
        <svg {...common}>
          <rect x="1.75" y="1.75" width="12.5" height="12.5" fill="currentColor" />
        </svg>
      );
    case "completed-errors":
      return (
        <svg {...common}>
          <rect x="1.75" y="1.75" width="12.5" height="12.5" {...s} />
          <path d="M8 4.6L11.4 8L8 11.4L4.6 8z" fill="currentColor" />
        </svg>
      );
  }
}

export function DecisionBadge({ state, label }: { state: DecisionState; label?: string }) {
  const m = decisionMeta[state];
  const dashed = state === "unavailable" ? "inset-ring-dashed" : "";
  return (
    <span
      className={`inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-pill pl-1.5 pr-2 text-label-s ${roleClasses[m.role]} ${dashed}`}
      style={state === "unavailable" ? { boxShadow: "none", outline: "1px dashed var(--cs-unavailable-border)", outlineOffset: "-1px" } : undefined}
    >
      <DecisionGlyph state={state} size={14} />
      {label ?? m.label}
    </span>
  );
}

export function Qualifier({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-5 items-center whitespace-nowrap rounded-pill px-2 font-mono text-tag text-text-secondary inset-ring inset-ring-border-strong">
      {children}
    </span>
  );
}

type Variant = "primary" | "secondary" | "ghost";

export function Button({
  variant = "secondary",
  unavailable,
  className = "",
  children,
  onClick,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; unavailable?: boolean; ref?: Ref<HTMLButtonElement> }) {
  const base =
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-pill px-3 text-label-m cursor-pointer";
  const v: Record<Variant, string> = {
    primary:
      "bg-accent-default text-accent-on-accent hover:bg-accent-hover active:bg-accent-pressed font-semibold",
    secondary:
      "text-text-primary inset-ring inset-ring-border-strong hover:bg-surface-overlay active:bg-surface-inset",
    ghost: "text-text-secondary hover:bg-surface-overlay hover:text-text-primary active:bg-surface-inset",
  };
  const u =
    "bg-surface-overlay text-text-disabled inset-ring inset-ring-border-subtle cursor-not-allowed";
  return (
    <button
      type="button"
      {...rest}
      aria-disabled={unavailable || rest.disabled ? true : undefined}
      onClick={unavailable ? (e) => e.preventDefault() : onClick}
      className={`${base} ${unavailable || rest.disabled ? u : v[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Panel({
  title,
  aside,
  children,
  id,
  className = "",
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id ? `${id}-h` : undefined}
      className={`rounded-md bg-surface-raised inset-ring inset-ring-border-subtle ${className}`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-border-subtle px-3 py-2">
        <h2 id={id ? `${id}-h` : undefined} className="text-heading-4 text-text-primary">
          {title}
        </h2>
        {aside}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

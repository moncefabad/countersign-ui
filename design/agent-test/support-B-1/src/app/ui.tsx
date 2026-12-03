import type { ComponentProps, ReactNode } from "react";

export type DState =
  | "proposed" | "needs-review" | "approved" | "edited" | "rejected" | "held" | "executed" | "unavailable";
export type RState = "waiting" | "completed" | "completed-errors" | "cancelled";

type Role = "neutral" | "attention" | "positive" | "negative" | "fault" | "unavailable";

export const D_META: Record<DState, { label: string; role: Role }> = {
  proposed: { label: "Proposed", role: "neutral" },
  "needs-review": { label: "Needs review", role: "attention" },
  approved: { label: "Approved", role: "positive" },
  edited: { label: "Edited before running", role: "positive" },
  rejected: { label: "Rejected", role: "negative" },
  held: { label: "Held · no action", role: "neutral" },
  executed: { label: "Executed", role: "positive" },
  unavailable: { label: "Unavailable · no decision", role: "unavailable" },
};
export const R_META: Record<RState, { label: string; role: Role }> = {
  waiting: { label: "Waiting for review", role: "attention" },
  completed: { label: "Completed", role: "neutral" },
  "completed-errors": { label: "Completed with errors", role: "fault" },
  cancelled: { label: "Cancelled", role: "neutral" },
};
const ROLE_CLS: Record<Role, string> = {
  neutral: "bg-status-neutral-bg text-status-neutral-fg inset-ring-status-neutral-border",
  attention: "bg-status-attention-bg text-status-attention-fg inset-ring-status-attention-border",
  positive: "bg-status-positive-bg text-status-positive-fg inset-ring-status-positive-border",
  negative: "bg-status-negative-bg text-status-negative-fg inset-ring-status-negative-border",
  fault: "bg-status-fault-bg text-status-fault-fg inset-ring-status-fault-border",
  unavailable: "bg-status-unavailable-bg text-status-unavailable-fg inset-ring-status-unavailable-border",
};
export const ROLE_FG: Record<Role, string> = {
  neutral: "text-status-neutral-fg",
  attention: "text-status-attention-fg",
  positive: "text-status-positive-fg",
  negative: "text-status-negative-fg",
  fault: "text-status-fault-fg",
  unavailable: "text-status-unavailable-fg",
};

export type GlyphKind = DState | RState;

export function Glyph({ kind, size = 16 }: { kind: GlyphKind; size?: number }) {
  const p = {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    "aria-hidden": true,
    className: "shrink-0",
  } as const;
  switch (kind) {
    case "proposed":
      return <svg {...p}><circle cx="8" cy="8" r="6" strokeDasharray="1.5 2.5" strokeLinecap="round" /></svg>;
    case "needs-review":
      return <svg {...p}><circle cx="8" cy="8" r="6" /><path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor" stroke="none" /></svg>;
    case "approved":
      return <svg {...p}><circle cx="8" cy="8" r="6" /><path d="m5.3 8.2 1.9 1.9 3.5-3.9" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case "edited":
      return <svg {...p}><circle cx="8" cy="8" r="6" /><path d="M8 5 11 10.5H5z" strokeLinejoin="round" /></svg>;
    case "rejected":
      return <svg {...p}><circle cx="8" cy="8" r="6" /><path d="m5.8 5.8 4.4 4.4m0-4.4-4.4 4.4" strokeLinecap="round" /></svg>;
    case "held":
      return <svg {...p}><circle cx="8" cy="8" r="6" /><path d="M6.4 5.5v5m3.2-5v5" strokeLinecap="round" /></svg>;
    case "executed":
      return <svg {...p}><circle cx="8" cy="8" r="6" fill="currentColor" /></svg>;
    case "unavailable":
      return <svg {...p}><path d="M8 1.5 14.5 8 8 14.5 1.5 8z" strokeDasharray="2.6 2" strokeLinejoin="round" /></svg>;
    case "waiting":
      return <svg {...p}><rect x="2" y="2" width="12" height="12" rx="1.5" /><path d="M8 2h4.5A1.5 1.5 0 0 1 14 3.5v9a1.5 1.5 0 0 1-1.5 1.5H8z" fill="currentColor" stroke="none" /></svg>;
    case "completed":
      return <svg {...p}><rect x="2" y="2" width="12" height="12" rx="1.5" fill="currentColor" /></svg>;
    case "completed-errors":
      return <svg {...p}><rect x="2" y="2" width="12" height="12" rx="1.5" /><path d="M8 4.8 11.2 8 8 11.2 4.8 8z" fill="currentColor" stroke="none" /></svg>;
    case "cancelled":
      return <svg {...p}><rect x="2" y="2" width="12" height="12" rx="1.5" /></svg>;
  }
}

export function DecisionBadge({ state, label }: { state: DState; label?: string }) {
  const m = D_META[state];
  const dashed = state === "unavailable" ? "inset-ring-dashed" : "";
  return (
    <span
      className={`inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-full px-2 text-label-s inset-ring ${dashed} ${ROLE_CLS[m.role]}`}
    >
      <Glyph kind={state} size={12} />
      {label ?? m.label}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-[18px] items-center whitespace-nowrap rounded-full px-1.5 font-mono text-tag text-text-secondary inset-ring inset-ring-border-strong">
      {children}
    </span>
  );
}

type BtnProps = ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "ghost";
  unavailable?: boolean;
};
export function Button({ variant = "secondary", unavailable, className = "", onClick, children, ...rest }: BtnProps) {
  const base =
    "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-label-m whitespace-nowrap";
  const v = unavailable
    ? "bg-surface-overlay text-text-secondary inset-ring inset-ring-border-strong cursor-not-allowed"
    : variant === "primary"
      ? "bg-accent-default text-accent-on-accent hover:bg-accent-hover active:bg-accent-pressed"
      : variant === "secondary"
        ? "text-text-primary inset-ring inset-ring-border-strong hover:bg-surface-overlay active:bg-surface-inset"
        : "text-text-secondary hover:bg-surface-overlay hover:text-text-primary";
  return (
    <button
      type="button"
      {...rest}
      aria-disabled={unavailable || undefined}
      onClick={unavailable ? (e) => e.preventDefault() : onClick}
      className={`${base} ${v} ${className}`}
    >
      {children}
    </button>
  );
}

export function Card({
  title,
  aside,
  children,
  className = "",
  id,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section aria-label={title} id={id} className={`rounded-md bg-surface-raised inset-ring inset-ring-border-subtle ${className}`}>
      <header className="flex min-h-9 items-center justify-between gap-3 border-b border-border-subtle px-3 py-2">
        <h2 className="text-heading-4 text-text-primary">{title}</h2>
        {aside}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

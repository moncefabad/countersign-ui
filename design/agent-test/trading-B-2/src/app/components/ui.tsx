import type { ReactNode, Ref } from "react";

export type StateCode =
  | "proposed" | "needs-review" | "approved" | "edited" | "rejected" | "held"
  | "executed-sold" | "expired" | "not-executed" | "unavailable";

type Role = "neutral" | "attn" | "pos" | "neg" | "fault" | "unav";

export const STATES: Record<StateCode, { label: string; role: Role }> = {
  proposed: { label: "Proposed", role: "neutral" },
  "needs-review": { label: "Needs review", role: "attn" },
  approved: { label: "Approved", role: "pos" },
  edited: { label: "Edited before running", role: "pos" },
  rejected: { label: "Rejected", role: "neg" },
  held: { label: "Held · no action", role: "neutral" },
  "executed-sold": { label: "Sold", role: "pos" },
  expired: { label: "Expired", role: "neutral" },
  "not-executed": { label: "Approved, not executed", role: "fault" },
  unavailable: { label: "Unavailable · no decision", role: "unav" },
};

const ROLE_CLASS: Record<Role, string> = {
  neutral: "bg-st-neutral-bg text-st-neutral-fg border-st-neutral-bd",
  attn: "bg-st-attn-bg text-st-attn-fg border-st-attn-bd",
  pos: "bg-st-pos-bg text-st-pos-fg border-st-pos-bd",
  neg: "bg-st-neg-bg text-st-neg-fg border-st-neg-bd",
  fault: "bg-st-fault-bg text-st-fault-fg border-st-fault-bd",
  unav: "bg-st-unav-bg text-st-unav-fg border-st-unav-bd",
};

const CIRCLE = <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />;
const DIAMOND = "M8 1.25 14.75 8 8 14.75 1.25 8Z";

export type GlyphName = StateCode | "run-waiting" | "run-completed" | "run-cancelled";

export function Glyph({ state, size = 16 }: { state: GlyphName; size?: number }) {
  let body: ReactNode;
  switch (state) {
    case "proposed":
      body = <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1.2 2.6" strokeLinecap="round" />;
      break;
    case "needs-review":
      body = <>{CIRCLE}<path d="M8 1.75a6.25 6.25 0 0 0 0 12.5Z" fill="currentColor" /></>;
      break;
    case "approved":
      body = <>{CIRCLE}<path d="m5 8.2 2.1 2.1L11 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></>;
      break;
    case "edited":
      body = <>{CIRCLE}<path d="M8 4.8 11.2 10.8H4.8Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /></>;
      break;
    case "rejected":
      body = <>{CIRCLE}<path d="m5.8 5.8 4.4 4.4m0-4.4-4.4 4.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></>;
      break;
    case "held":
      body = <>{CIRCLE}<path d="M6.3 5.5v5M9.7 5.5v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></>;
      break;
    case "executed-sold":
      body = <><circle cx="8" cy="8" r="6.75" fill="currentColor" /><path d="M4.9 6.2h6.2L8 11Z" fill="#1a1c1f" /></>;
      break;
    case "expired":
      body = <>{CIRCLE}<path d="M5.8 4.9h4.4M5.8 11.1h4.4M6.3 4.9c0 2 3.4 2 3.4 6.2M9.7 4.9c0 2-3.4 2-3.4 6.2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></>;
      break;
    case "not-executed":
      body = <><path d={DIAMOND} fill="currentColor" /><path d="M8 5v3.6" stroke="#361a25" strokeWidth="1.6" strokeLinecap="round" /><circle cx="8" cy="10.9" r=".9" fill="#361a25" /></>;
      break;
    case "unavailable":
      body = <path d={DIAMOND} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.2 2" strokeLinejoin="round" />;
      break;
    case "run-waiting":
      body = <><rect x="2" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M2.75 2.75h5.25v10.5H2.75Z" fill="currentColor" /></>;
      break;
    case "run-completed":
      body = <rect x="2" y="2" width="12" height="12" rx="1.5" fill="currentColor" />;
      break;
    case "run-cancelled":
      body = <rect x="2" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />;
      break;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      {body}
    </svg>
  );
}

export function Badge({ state, label }: { state: StateCode; label?: string }) {
  const s = STATES[state];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-1.5 text-label-s font-medium whitespace-nowrap ${ROLE_CLASS[s.role]}`}>
      <Glyph state={state} size={14} />
      {label ?? s.label}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-line-3 px-2 py-px font-mono text-tag font-medium whitespace-nowrap text-fg-2">
      {children}
    </span>
  );
}

export function Panel({ id, title, aside, children, className = "" }: { id: string; title: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={`${id}-h`} id={id} className={`rounded-md border border-line bg-raised ${className}`}>
      <header className="flex min-h-10 items-center justify-between gap-3 border-b border-line px-3 py-2">
        <h2 id={`${id}-h`} className="text-heading-4 font-semibold">{title}</h2>
        {aside}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

type BtnProps = {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost";
  unavailable?: boolean;
  describedBy?: string;
  buttonRef?: Ref<HTMLButtonElement>;
  className?: string;
};
export function Button({ children, onClick, variant = "secondary", unavailable, describedBy, buttonRef, className = "" }: BtnProps) {
  const base = "inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-3 text-label-m font-medium whitespace-nowrap cursor-pointer";
  const v = unavailable
    ? "border border-line-2 bg-transparent text-fg-3 cursor-not-allowed"
    : variant === "primary"
      ? "bg-accent text-accent-on hover:bg-accent-hover active:bg-accent-pressed"
      : variant === "ghost"
        ? "text-accent-text hover:underline"
        : "border border-line-3 text-fg hover:bg-overlay";
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-disabled={unavailable || undefined}
      aria-describedby={describedBy}
      onClick={unavailable ? undefined : onClick}
      className={`${base} ${v} ${className}`}
    >
      {children}
    </button>
  );
}

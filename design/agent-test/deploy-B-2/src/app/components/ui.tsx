import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type StateKey =
  | "proposed"
  | "needs-review"
  | "edited"
  | "rejected"
  | "executed"
  | "unavailable"
  | "passed"
  | "failed";

type Role = "neutral" | "attention" | "positive" | "negative" | "fault" | "unavail";

const META: Record<StateKey, { label: string; role: Role }> = {
  proposed: { label: "Proposed", role: "neutral" },
  "needs-review": { label: "Needs review", role: "attention" },
  edited: { label: "Edited before running", role: "positive" },
  rejected: { label: "Rejected", role: "negative" },
  executed: { label: "Executed", role: "positive" },
  unavailable: { label: "Unavailable · no decision", role: "unavail" },
  passed: { label: "Passed", role: "positive" },
  failed: { label: "Failed", role: "negative" },
};

const ROLE_CLASS: Record<Role, string> = {
  neutral: "text-neutral-fg bg-neutral-bg border-neutral-bd",
  attention: "text-attention-fg bg-attention-bg border-attention-bd",
  positive: "text-positive-fg bg-positive-bg border-positive-bd",
  negative: "text-negative-fg bg-negative-bg border-negative-bd",
  fault: "text-fault-fg bg-fault-bg border-fault-bd",
  unavail: "text-unavail-fg bg-unavail-bg border-unavail-bd",
};

export const ROLE_TEXT: Record<Role, string> = {
  neutral: "text-neutral-fg",
  attention: "text-attention-fg",
  positive: "text-positive-fg",
  negative: "text-negative-fg",
  fault: "text-fault-fg",
  unavail: "text-unavail-fg",
};

export function roleOf(state: StateKey) {
  return META[state].role;
}

/** Decision glyphs: circle = decision, diamond = system failed, square = run. */
export function Glyph({ state, size = 16 }: { state: StateKey | "run-waiting" | "run-ready" | "run-cancelled"; size?: number }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5 } as const;
  let body: ReactNode;
  switch (state) {
    case "proposed":
      body = <circle cx="8" cy="8" r="6.25" {...common} strokeDasharray="1.6 2.4" />;
      break;
    case "needs-review":
      body = (
        <>
          <circle cx="8" cy="8" r="6.25" {...common} />
          <path d="M8 2.5a5.5 5.5 0 0 0 0 11z" fill="currentColor" />
        </>
      );
      break;
    case "passed":
      body = (
        <>
          <circle cx="8" cy="8" r="6.25" {...common} />
          <path d="m5.2 8.2 2 2 3.6-4" {...common} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
      break;
    case "edited":
      body = (
        <>
          <circle cx="8" cy="8" r="6.25" {...common} />
          <path d="M8 4.8 11 10.8H5z" {...common} strokeLinejoin="round" />
        </>
      );
      break;
    case "failed":
    case "rejected":
      body = (
        <>
          <circle cx="8" cy="8" r="6.25" {...common} />
          <path d="m5.7 5.7 4.6 4.6M10.3 5.7l-4.6 4.6" {...common} strokeLinecap="round" />
        </>
      );
      break;
    case "executed":
      body = <circle cx="8" cy="8" r="6.5" fill="currentColor" />;
      break;
    case "unavailable":
      body = <path d="M8 1.5 14.5 8 8 14.5 1.5 8z" {...common} strokeDasharray="2.2 2" strokeLinejoin="round" />;
      break;
    case "run-waiting":
      body = (
        <>
          <rect x="2" y="2" width="12" height="12" rx="1.5" {...common} />
          <path d="M8 2.8h5.2v10.4H8z" fill="currentColor" />
        </>
      );
      break;
    case "run-ready":
      body = (
        <>
          <rect x="2" y="2" width="12" height="12" rx="1.5" {...common} />
          <path d="M5 6h6M5 10h4" {...common} strokeLinecap="round" />
        </>
      );
      break;
    case "run-cancelled":
      body = <rect x="2" y="2" width="12" height="12" rx="1.5" {...common} />;
      break;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="shrink-0">
      {body}
    </svg>
  );
}

export function Badge({ state, label }: { state: StateKey; label?: string }) {
  const m = META[state];
  return (
    <span
      className={`inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-label-s ${ROLE_CLASS[m.role]} ${
        state === "unavailable" ? "border-dashed" : ""
      }`}
    >
      <Glyph state={state} size={12} />
      {label ?? m.label}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-[18px] items-center whitespace-nowrap rounded-full border border-line-strong px-1.5 font-mono text-tag text-ink-2">
      {children}
    </span>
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
    <section aria-labelledby={`${id ?? title}-h`} className={`rounded-md border border-line-subtle bg-raised ${className}`}>
      <header className="flex min-h-9 items-center justify-between gap-3 border-b border-line-subtle px-3 py-1.5">
        <h2 id={`${id ?? title}-h`} className="text-heading-4 text-ink">
          {title}
        </h2>
        {aside}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  /** Stays focusable and explains itself via aria-describedby; click does nothing. */
  unavailable?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

export function Button({ variant = "secondary", unavailable, className = "", onClick, children, ...rest }: BtnProps) {
  const base =
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-label-m cursor-pointer";
  const v =
    variant === "primary"
      ? "bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-pressed"
      : variant === "secondary"
        ? "border border-line-strong text-ink hover:bg-overlay"
        : "text-ink-2 hover:text-ink hover:bg-overlay";
  const off = unavailable ? "!cursor-not-allowed border-line !text-ink-3 hover:!bg-transparent !bg-transparent border border-dashed" : "";
  return (
    <button
      {...rest}
      aria-disabled={unavailable || undefined}
      onClick={unavailable ? (e) => e.preventDefault() : onClick}
      className={`${base} ${v} ${off} ${className}`}
    >
      {children}
    </button>
  );
}

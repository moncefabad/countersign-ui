import type { ComponentPropsWithRef, ReactNode } from "react";

export type DState =
  | "proposed"
  | "needs-review"
  | "approved"
  | "edited"
  | "rejected"
  | "expired";

const META: Record<DState, { label: string; cls: string }> = {
  proposed: { label: "Proposed", cls: "bg-neutral-bg text-neutral-fg border-neutral-bd" },
  "needs-review": { label: "Needs review", cls: "bg-attn-bg text-attn-fg border-attn-bd" },
  approved: { label: "Approved", cls: "bg-pos-bg text-pos-fg border-pos-bd" },
  edited: { label: "Edited before running", cls: "bg-pos-bg text-pos-fg border-pos-bd" },
  rejected: { label: "Rejected", cls: "bg-neg-bg text-neg-fg border-neg-bd" },
  expired: { label: "Expired", cls: "bg-neutral-bg text-neutral-fg border-neutral-bd" },
};

export function Glyph({ state, size = 16 }: { state: DState; size?: number }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      <circle cx="8" cy="8" r="6.5" {...common} strokeDasharray={state === "proposed" ? "2 2.4" : undefined} />
      {state === "needs-review" && <path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" />}
      {state === "approved" && <path d="M5 8.2l2.2 2.2L11 6" {...common} />}
      {state === "edited" && <path d="M8 4.8l3 5.6H5z" {...common} />}
      {state === "rejected" && <path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" {...common} />}
      {state === "expired" && (
        <path d="M5.8 4.6h4.4M5.8 11.4h4.4M6.2 4.6c0 1.8 3.6 1.8 3.6 3.4s-3.6 1.6-3.6 3.4" {...common} />
      )}
    </svg>
  );
}

export function DecisionBadge({ state }: { state: DState }) {
  const m = META[state];
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[12px] font-medium leading-4 ${m.cls}`}
    >
      <Glyph state={state} size={14} />
      {m.label}
    </span>
  );
}

export function Button({
  variant = "secondary",
  className = "",
  ...p
}: ComponentPropsWithRef<"button"> & { variant?: "primary" | "secondary" | "ghost" }) {
  const v = {
    primary: "bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-pressed border border-transparent",
    secondary: "border border-line-strong text-ink hover:bg-overlay",
    ghost: "border border-transparent text-accent-text hover:bg-overlay",
  }[variant];
  return (
    <button
      {...p}
      className={`inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-medium leading-4 aria-disabled:cursor-not-allowed aria-disabled:border-line aria-disabled:bg-transparent aria-disabled:text-ink-off disabled:cursor-not-allowed disabled:text-ink-off ${v} ${className}`}
    />
  );
}

export function Panel({
  title,
  id,
  aside,
  children,
  className = "",
}: {
  title: string;
  id: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={`rounded-md border border-line bg-raised ${className}`}>
      <header className="flex min-h-11 items-center justify-between gap-3 border-b border-line px-3 py-2">
        <h2 id={id} className="text-[16px] font-semibold leading-[22px] tracking-[-0.005em]">
          {title}
        </h2>
        {aside}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

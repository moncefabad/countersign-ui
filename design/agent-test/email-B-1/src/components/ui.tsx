import { Glyph, type DecisionState } from "./glyph";

export const STATE_META: Record<DecisionState, { label: string; cls: string }> = {
  proposed: { label: "Proposed", cls: "text-st-neutral-fg bg-st-neutral-bg border-st-neutral-bd" },
  "needs-review": { label: "Needs review", cls: "text-st-attn-fg bg-st-attn-bg border-st-attn-bd" },
  approved: { label: "Approved", cls: "text-st-pos-fg bg-st-pos-bg border-st-pos-bd" },
  edited: { label: "Edited before running", cls: "text-st-pos-fg bg-st-pos-bg border-st-pos-bd" },
  rejected: { label: "Rejected", cls: "text-st-neg-fg bg-st-neg-bg border-st-neg-bd" },
  expired: { label: "Expired", cls: "text-st-neutral-fg bg-st-neutral-bg border-st-neutral-bd" },
};

export function DecisionBadge({ state }: { state: DecisionState }) {
  const m = STATE_META[state];
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border pl-1.5 pr-2.5 text-label-s ${m.cls}`}
    >
      <Glyph state={state} size={14} />
      {m.label}
    </span>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" };

export function Button({ variant = "secondary", className = "", ...p }: BtnProps) {
  const v =
    variant === "primary"
      ? "bg-accent text-accent-on hover:bg-accent-hover active:bg-accent-pressed"
      : "border border-line-strong text-ink hover:bg-overlay";
  return (
    <button
      type="button"
      {...p}
      className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-label-m ${v} ${className}`}
    />
  );
}

export function Panel({ children, className = "", ...p }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section {...p} className={`rounded-md border border-line-subtle bg-raised ${className}`}>
      {children}
    </section>
  );
}

export function Overline({ children }: { children: React.ReactNode }) {
  return <div className="text-overline uppercase text-ink-3">{children}</div>;
}

export function Fact({ label, children, sub }: { label: string; children: React.ReactNode; sub?: string }) {
  return (
    <div className="min-w-0">
      <Overline>{label}</Overline>
      <div className="mt-1">{children}</div>
      {sub && <div className="mt-0.5 text-caption text-ink-3">{sub}</div>}
    </div>
  );
}

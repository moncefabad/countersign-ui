"use client";

import { useId } from "react";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type DecisionState =
  | "proposed"
  | "needs-review"
  | "approved"
  | "edited"
  | "rejected"
  | "executed"
  | "unavailable";

export type RunState = "waiting" | "cancelled" | "completed-errors";

type Role = "n" | "a" | "p" | "x" | "f" | "u";

const ROLE_CLASS: Record<Role, string> = {
  n: "text-n-fg bg-n-bg border-n-bd",
  a: "text-a-fg bg-a-bg border-a-bd",
  p: "text-p-fg bg-p-bg border-p-bd",
  x: "text-x-fg bg-x-bg border-x-bd",
  f: "text-f-fg bg-f-bg border-f-bd",
  u: "text-u-fg bg-u-bg border-u-bd",
};

export const ROLE_TEXT: Record<Role, string> = {
  n: "text-n-fg",
  a: "text-a-fg",
  p: "text-p-fg",
  x: "text-x-fg",
  f: "text-f-fg",
  u: "text-u-fg",
};

const DECISION: Record<DecisionState, { label: string; role: Role }> = {
  proposed: { label: "Proposed", role: "n" },
  "needs-review": { label: "Needs review", role: "a" },
  approved: { label: "Approved", role: "p" },
  edited: { label: "Edited before running", role: "p" },
  rejected: { label: "Rejected", role: "x" },
  executed: { label: "Sold", role: "p" },
  unavailable: { label: "Unavailable · no decision", role: "u" },
};

const RUN: Record<RunState, { label: string; role: Role }> = {
  waiting: { label: "Waiting for review", role: "a" },
  cancelled: { label: "Cancelled", role: "n" },
  "completed-errors": { label: "Completed with errors", role: "f" },
};

export function decisionLabel(s: DecisionState) {
  return DECISION[s].label;
}

/** Decorative glyph. The label next to it carries the meaning. */
export function Glyph({ kind, size = 16 }: { kind: DecisionState | RunState; size?: number }) {
  const id = useId();
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    "aria-hidden": true,
    focusable: false,
    className: "shrink-0",
  } as const;
  const circle = <circle cx="8" cy="8" r="6.25" />;
  switch (kind) {
    case "proposed":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" strokeDasharray="1 2.6" strokeLinecap="round" />
        </svg>
      );
    case "needs-review":
      return (
        <svg {...common}>
          {circle}
          <path d="M8 1.75a6.25 6.25 0 0 0 0 12.5Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "approved":
      return (
        <svg {...common}>
          {circle}
          <path d="m5 8.2 2 2 4-4.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "edited":
      return (
        <svg {...common}>
          {circle}
          <path d="M8 4.8 11 10.6H5Z" strokeLinejoin="round" />
        </svg>
      );
    case "rejected":
      return (
        <svg {...common}>
          {circle}
          <path d="m5.7 5.7 4.6 4.6M10.3 5.7l-4.6 4.6" strokeLinecap="round" />
        </svg>
      );
    case "executed":
      return (
        <svg {...common}>
          <mask id={id}>
            <rect width="16" height="16" fill="white" />
            <path d="M4.9 5.6h6.2L8 11Z" fill="black" stroke="none" />
          </mask>
          <circle cx="8" cy="8" r="6.9" fill="currentColor" stroke="none" mask={`url(#${id})`} />
        </svg>
      );
    case "unavailable":
      return (
        <svg {...common}>
          <path d="M8 1.5 14.5 8 8 14.5 1.5 8Z" strokeDasharray="2.6 2" strokeLinejoin="round" />
        </svg>
      );
    case "waiting":
      return (
        <svg {...common}>
          <rect x="2" y="2" width="12" height="12" rx="2" />
          <path d="M2 2h6v12H2Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "cancelled":
      return (
        <svg {...common}>
          <rect x="2" y="2" width="12" height="12" rx="2" />
        </svg>
      );
    case "completed-errors":
      return (
        <svg {...common}>
          <rect x="2" y="2" width="12" height="12" rx="2" />
          <path d="M8 4.6 11.4 8 8 11.4 4.6 8Z" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function StateBadge({ state, label }: { state: DecisionState; label?: string }) {
  const d = DECISION[state];
  const dashed = state === "unavailable" ? "border-dashed" : "";
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-[12px] leading-4 font-medium ${ROLE_CLASS[d.role]} ${dashed}`}
    >
      <Glyph kind={state} size={14} />
      {label ?? d.label}
    </span>
  );
}

export function RunBadge({ state }: { state: RunState }) {
  const r = RUN[state];
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-[12px] leading-4 font-medium ${ROLE_CLASS[r.role]}`}
    >
      <Glyph kind={state} size={14} />
      {r.label}
    </span>
  );
}

/** Outline text tag for qualifiers (Simulated, Estimated, Stale · 14 min). Never a status colour. */
export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-[18px] items-center whitespace-nowrap rounded-full border border-line-strong px-1.5 font-mono text-[11px] leading-[14px] font-medium tracking-[0.04em] text-fg-2">
      {children}
    </span>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  btnRef?: Ref<HTMLButtonElement>;
};

export function Button({ variant = "secondary", btnRef, className = "", ...rest }: BtnProps) {
  const base =
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] leading-4 font-medium aria-disabled:cursor-not-allowed aria-disabled:opacity-100 disabled:cursor-not-allowed";
  const v = {
    primary:
      "bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-pressed aria-disabled:bg-line-subtle aria-disabled:text-fg-off disabled:bg-line-subtle disabled:text-fg-off",
    secondary:
      "border border-line-strong text-fg hover:bg-overlay aria-disabled:border-line-default aria-disabled:text-fg-off disabled:border-line-default disabled:text-fg-off",
    ghost: "text-fg-2 hover:bg-overlay hover:text-fg disabled:text-fg-off",
  }[variant];
  return <button ref={btnRef} type="button" className={`${base} ${v} ${className}`} {...rest} />;
}

export function Card({
  title,
  aside,
  children,
  id,
  className = "",
}: {
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  const hid = useId();
  return (
    <section aria-labelledby={hid} id={id} className={`rounded-md border border-line-subtle bg-raised ${className}`}>
      <header className="flex min-h-10 items-center justify-between gap-3 border-b border-line-subtle px-3 py-2">
        <h2 id={hid} className="text-[14px] leading-5 font-semibold tracking-[-0.005em]">
          {title}
        </h2>
        {aside}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

export function Overline({ children }: { children: ReactNode }) {
  return <p className="text-[11px] leading-3 font-medium tracking-[0.06em] text-fg-3 uppercase">{children}</p>;
}

export function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="shrink-0">
      <path d="m3 8.5 3.2 3.2L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Countersign stroke: only ever drawn for a person's approval, edit or override. */
export function CountersignStroke() {
  return (
    <svg width="120" height="18" viewBox="0 0 120 18" fill="none" aria-hidden="true">
      <path
        className="cs-stroke"
        d="M2 12c8-10 14-10 12-2s4 6 12-3c6-7 8 4 14 2s10-8 16-3 10 5 18 0 12-2 24 2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

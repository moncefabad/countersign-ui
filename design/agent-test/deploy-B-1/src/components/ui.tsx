import type { ReactNode, ComponentProps } from "react";
import { Glyph, type GlyphKind } from "./glyph";

export type Role = "neu" | "attn" | "pos" | "neg" | "unav";

const roleCls: Record<Role, string> = {
  neu: "bg-neu-bg text-neu-fg border-neu-bd",
  attn: "bg-attn-bg text-attn-fg border-attn-bd",
  pos: "bg-pos-bg text-pos-fg border-pos-bd",
  neg: "bg-neg-bg text-neg-fg border-neg-bd",
  unav: "bg-unav-bg text-unav-fg border-unav-bd border-dashed",
};

export function Badge({ role, glyph, label }: { role: Role; glyph: GlyphKind; label: string }) {
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border pl-1.5 pr-2.5 text-xs font-medium ${roleCls[role]}`}>
      <Glyph kind={glyph} size={14} />
      {label}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-[18px] items-center whitespace-nowrap rounded-full border border-cs-strong px-1.5 font-mono text-[11px] font-medium tracking-[0.04em] text-cs-t2">
      {children}
    </span>
  );
}

type BtnProps = ComponentProps<"button"> & { variant?: "primary" | "secondary" | "text" };
export function Button({ variant = "secondary", className = "", ...p }: BtnProps) {
  const v =
    variant === "primary"
      ? "bg-accent text-accent-on hover:bg-accent-hover active:bg-accent-pressed"
      : variant === "text"
        ? "text-accent-text hover:underline px-2"
        : "border border-cs-strong text-cs-t1 hover:bg-cs-overlay";
  return (
    <button
      type="button"
      {...p}
      className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-medium ${v} ${className}`}
    />
  );
}

export function Panel({ title, id, aside, children }: { title: string; id: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={id + "-h"} className="rounded-md border border-cs-line bg-cs-raised">
      <header className="flex min-h-10 items-center justify-between gap-3 border-b border-cs-line px-3 py-2">
        <h2 id={id + "-h"} className="text-sm font-semibold tracking-[-0.005em]">{title}</h2>
        {aside}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

export function Mono({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={"font-mono text-[13px] " + className}>{children}</span>;
}

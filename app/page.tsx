import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { COMPONENTS } from "@/docs/site/content";
import { CopyCommand } from "@/docs/site/copy-command";
import { Badge, QualifierTag } from "@/registry/countersign/ui/badge";

const PRINCIPLES = [
  ["Show the working", "Rule, limit, actual, margin, every time."],
  ["A failure is never a decision", "Outages get their own shape and never look like a “no”."],
  ["Nothing happens off the record", "Every step has a state, an actor, a time and a source."],
  ["The person has the last word", "Approve, edit or reject before it runs, on the record."],
  ["Quiet until it matters", "Monochrome and still, so decisions and faults stand out."],
];

export default function Home() {
  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-cs-16 px-cs-4 py-cs-16 md:px-cs-8">
      <section className="flex flex-col gap-cs-6" aria-labelledby="hero">
        <div className="flex flex-wrap items-center gap-cs-2">
          <Badge label="v0.1 · 24 components" />
          <QualifierTag qualifier="simulated" text="Fictional data" />
        </div>
        <h1 id="hero" className="text-display-l text-text-primary max-md:text-heading-1">Automation decides. People countersign.</h1>
        <p className="max-w-[680px] text-body-l text-text-secondary">
          Countersign is an open-source design system for interfaces where automation makes decisions and AI copilots propose them. Every decision it shows can be read, checked and overridden.
        </p>
        <div className="flex max-w-[680px] flex-col gap-cs-2">
          <CopyCommand command="npx shadcn@latest add @countersign/review-panel" />
          <p className="text-caption text-text-tertiary">
            Install from the shadcn registry after adding <code className="font-mono text-data-xs">@countersign</code> to <code className="font-mono text-data-xs">components.json</code> (<Link href="/getting-started" className="underline">Getting started</Link>). Each component brings its dependencies and the token CSS.
          </p>
        </div>
      </section>

      <section aria-labelledby="principles" className="flex flex-col gap-cs-6">
        <h2 id="principles" className="text-heading-2 text-text-primary">Five principles</h2>
        <ol className="grid list-none gap-cs-3 p-0 md:grid-cols-2 lg:grid-cols-5">
          {PRINCIPLES.map(([t, d], i) => (
            <li key={t} className="flex flex-col gap-cs-2 rounded-md bg-surface-raised p-panel-pad shadow-[inset_0_0_0_1px_var(--cs-border-subtle),var(--cs-elevation-raised)]">
              <span className="text-data-xs font-mono text-text-tertiary">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="text-heading-4 text-text-primary">{t}</h3>
              <p className="text-body-s text-text-secondary">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="demos" className="flex flex-col gap-cs-6">
        <div className="flex flex-col gap-cs-2">
          <h2 id="demos" className="text-heading-2 text-text-primary">Two live demos</h2>
          <p className="max-w-[680px] text-body-m text-text-secondary">Built only from registry components, with fictional data that stays in your browser tab.</p>
        </div>
        <ul className="grid list-none gap-cs-3 p-0 md:grid-cols-2">
          {[["/demos/copilot", "Copilot review queue", "Approve with a countdown and a countersign, edit before running, reject with a reason, and override with a written reason."], ["/demos/trading", "Strategy run review", "A simulated run with an outage and a rejected step explained, a pre-flight with one-click fixes, and a seeded live run."]].map(([href, t, d]) => (
            <li key={href}>
              <Link href={href} className={cn("group flex h-full flex-col gap-cs-2 rounded-md bg-surface-raised p-panel-pad shadow-[inset_0_0_0_1px_var(--cs-border-subtle),var(--cs-elevation-raised)] hover:bg-surface-overlay", focusRing)}>
                <span className="flex items-center justify-between gap-cs-2 text-heading-4 text-text-primary">{t}<ArrowRight aria-hidden="true" className="size-4 text-text-tertiary group-hover:text-text-primary" strokeWidth={1.5} absoluteStrokeWidth /></span>
                <span className="text-body-s text-text-secondary">{d}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="trust" className="flex flex-col gap-cs-6">
        <div className="flex flex-col gap-cs-2">
          <h2 id="trust" className="text-heading-2 text-text-primary">Trust components</h2>
          <p className="max-w-[680px] text-body-m text-text-secondary">Twelve components for decisions: what was decided, by whom, why, and what a person can still do about it. The principles are enforced in code: a countersign takes a person, and an outage never renders as a rejection.</p>
        </div>
        <ul className="grid list-none gap-cs-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {COMPONENTS.filter((c) => c.group === "trust").map((c) => (
            <li key={c.slug}>
              <Link
                href={`/components/${c.slug}`}
                className={cn("group flex h-full flex-col gap-cs-2 rounded-md bg-surface-raised p-panel-pad shadow-[inset_0_0_0_1px_var(--cs-border-subtle),var(--cs-elevation-raised)] hover:bg-surface-overlay", focusRing)}
              >
                <span className="flex items-center justify-between gap-cs-2 text-heading-4 text-text-primary">
                  {c.name}
                  <ArrowRight aria-hidden="true" className="size-4 text-text-tertiary group-hover:text-text-primary" strokeWidth={1.5} absoluteStrokeWidth />
                </span>
                <span className="text-body-s text-text-secondary">{c.summary}</span>
                <span className="mt-auto text-data-xs font-mono text-text-tertiary">@countersign/{c.slug}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="core" className="flex flex-col gap-cs-6">
        <div className="flex flex-col gap-cs-2">
          <h2 id="core" className="text-heading-2 text-text-primary">Core components</h2>
          <p className="max-w-[680px] text-body-m text-text-secondary">Twelve building blocks, with props named like their Figma properties. Every state, both themes and both densities; numbers in Geist Mono.</p>
        </div>
        <ul className="grid list-none gap-cs-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {COMPONENTS.filter((c) => c.group === "core").map((c) => (
            <li key={c.slug}>
              <Link
                href={`/components/${c.slug}`}
                className={cn("group flex h-full flex-col gap-cs-2 rounded-md bg-surface-raised p-panel-pad shadow-[inset_0_0_0_1px_var(--cs-border-subtle),var(--cs-elevation-raised)] hover:bg-surface-overlay", focusRing)}
              >
                <span className="flex items-center justify-between gap-cs-2 text-heading-4 text-text-primary">
                  {c.name}
                  <ArrowRight aria-hidden="true" className="size-4 text-text-tertiary group-hover:text-text-primary" strokeWidth={1.5} absoluteStrokeWidth />
                </span>
                <span className="text-body-s text-text-secondary">{c.summary}</span>
                <span className="mt-auto text-data-xs font-mono text-text-tertiary">@countersign/{c.slug}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tokens" className="grid gap-cs-6 md:grid-cols-2">
        <div className="flex flex-col gap-cs-3">
          <h2 id="tokens" className="text-heading-2 text-text-primary">Tokens from Figma</h2>
          <p className="text-body-m text-text-secondary">
            The 197 Figma variables are exported as W3C design tokens and generated into <code className="font-mono text-data-s text-text-primary">--cs-*</code> custom properties. A parity check fails the build on any drift.
          </p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-cs-6 gap-y-cs-2 self-start rounded-md bg-surface-inset p-panel-pad text-body-s shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
          <dt className="text-text-tertiary">Theme</dt><dd className="text-text-primary">Dark by default; <code className="font-mono text-data-s">data-theme=&quot;light&quot;</code> or the OS preference</dd>
          <dt className="text-text-tertiary">Density</dt><dd className="text-text-primary">Compact by default; <code className="font-mono text-data-s">data-density=&quot;comfortable&quot;</code></dd>
          <dt className="text-text-tertiary">Motion</dt><dd className="text-text-primary">OS reduced motion or <code className="font-mono text-data-s">data-motion=&quot;reduce&quot;</code></dd>
          <dt className="text-text-tertiary">Colour</dt><dd className="text-text-primary">Means state, and only state. Ion is for focus, primary actions and live signals.</dd>
        </dl>
      </section>
    </div>
  );
}

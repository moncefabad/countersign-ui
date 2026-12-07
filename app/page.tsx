import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { DECISION_STATES } from "@/registry/countersign/lib/decision";
import { buttonVariants } from "@/registry/countersign/ui/button";
import { QualifierTag } from "@/registry/countersign/ui/badge";
import { COMPONENTS } from "@/docs/site/content";
import { CopyCommand } from "@/docs/site/copy-command";
import { CopilotPreview, Preview } from "@/docs/site/home-previews";
import { SectionHeading } from "@/docs/site/shell";

const PRINCIPLES = [
  ["Show the working", "Rule, limit, actual, margin, every time."],
  ["A failure is never a decision", "Outages get their own shape and never look like a “no”."],
  ["Nothing happens off the record", "Every step has a state, an actor, a time and a source."],
  ["The person has the last word", "Approve, edit or reject before it runs, on the record."],
  ["Quiet until it matters", "Monochrome and still, so decisions and faults stand out."],
];

const FACTS = [[COMPONENTS.length, "Components"], [PRINCIPLES.length, "Principles"], [DECISION_STATES.length, "Decision states"], [2, "Themes"]] as const;

const DEMOS = [
  ["/demos/copilot", "Copilot review queue", "Approve with a countdown and a countersign, edit before running, reject with a reason, and override with a written reason."],
  ["/demos/trading", "Strategy run review", "A simulated run with an outage and a rejected step explained, a pre-flight with one-click fixes, and a seeded live run."],
];

// Trust components in display order. Rows alternate two wide cards and three narrow ones.
const TRUST: [string, "wide" | "narrow"][] = [
  ["review-panel", "wide"], ["decision-timeline", "wide"],
  ["decision-badge", "narrow"], ["confidence-indicator", "narrow"], ["data-freshness", "narrow"],
  ["explanation-card", "wide"], ["diff-view", "wide"],
  ["metric-tile", "narrow"], ["run-status-banner", "narrow"], ["outage-state", "narrow"],
  ["tool-call-card", "wide"], ["preflight-check", "wide"],
];

/** Wide previews short enough to show whole: centred instead of fading out. */
const FITS = new Set(["diff-view", "preflight-check"]);

const pageAction = "min-h-control-height-lg px-cs-6 text-body-m font-medium";
/** Stretches a link over its positioned parent, so the whole card is the target. */
const cover = "after:absolute after:inset-0 after:rounded-[inherit]";

export default function Home() {
  const bySlug = new Map(COMPONENTS.map((c) => [c.slug, c]));
  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-cs-24 px-cs-4 pt-cs-20 pb-cs-16 max-md:gap-cs-16 max-md:pt-cs-12 md:px-cs-8">
      <div className="relative isolate flex flex-col gap-cs-16 max-md:gap-cs-10">
        <section aria-labelledby="hero" className="grid items-end gap-x-cs-16 gap-y-cs-6 lg:grid-cols-[minmax(0,1fr)_460px]">
          <h1 id="hero" className="text-display-xl text-text-primary max-md:text-display-l">
            Automation decides. <span className="block text-text-tertiary">People countersign.</span>
          </h1>
          <div className="flex min-w-0 flex-col gap-cs-5">
            <p className="text-body-l text-text-secondary">An open-source design system for screens where automation makes decisions and AI copilots propose them. Every decision can be read, checked and overridden.</p>
            <div className="flex flex-wrap gap-cs-2">
              <Link href="/getting-started" className={cn(buttonVariants({ variant: "primary" }), "hover:bg-action-primary-hover", pageAction)}>Get started</Link>
              <Link href="/demos/copilot" className={cn(buttonVariants({ variant: "secondary" }), "hover:bg-action-secondary-hover", pageAction)}>View demos</Link>
            </div>
            <CopyCommand command="npx shadcn@latest add @countersign/review-panel" />
          </div>
        </section>

        <section aria-labelledby="product" className="relative">
          <div aria-hidden="true" className="site-glow" />
          <h2 id="product" className="sr-only">The copilot demo</h2>
          <div className="relative overflow-hidden rounded-lg bg-surface-base inset-ring inset-ring-border-default shadow-overlay">
            <div className="flex items-center gap-cs-3 border-b border-border-subtle px-cs-5 py-cs-3">
              <Link href="/demos/copilot" className={cn("flex min-h-6 items-center gap-cs-1-5 rounded-sm text-label-m text-text-primary", focusRing, cover, "after:z-10")}>
                Ops copilot <span className="font-normal text-text-tertiary max-md:sr-only">Review queue</span>
                <ArrowRight aria-hidden="true" className="size-4 text-text-tertiary" strokeWidth={1.5} absoluteStrokeWidth />
                <span className="sr-only">(opens the live demo)</span>
              </Link>
              <QualifierTag qualifier="simulated" text="Fictional data" className="ml-auto" />
            </div>
            <div inert aria-hidden="true" className="p-cs-5 max-md:p-cs-3"><CopilotPreview /></div>
          </div>
        </section>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md bg-border-subtle border border-border-subtle md:grid-cols-4">
          {FACTS.map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse gap-cs-1 bg-surface-base px-cs-6 py-cs-5">
              <dt className="text-data-xs font-mono text-text-tertiary">{label}</dt>
              <dd className="text-heading-2 text-text-primary">{n}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section aria-labelledby="trust" className="flex flex-col gap-cs-10">
        <SectionHeading id="trust" title="Trust components" sub="What was decided, by whom, why, and what a person can still do about it." />
        <ul className="grid list-none grid-cols-1 gap-cs-4 p-0 lg:grid-cols-6">
          {TRUST.map(([slug, size]) => {
            const c = bySlug.get(slug)!;
            return (
              <li key={slug} className={cn("group relative flex min-w-0 rounded-lg p-cs-1-5 inset-ring inset-ring-border-subtle hover:inset-ring-border-strong", size === "wide" ? "lg:col-span-3" : "lg:col-span-2")}>
                <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-md bg-surface-raised inset-ring inset-ring-border-subtle">
                  <div inert aria-hidden="true" className={cn("relative m-px overflow-hidden rounded-t-[13px] bg-surface-base p-cs-6 max-md:p-cs-4", size === "wide" ? "h-[340px] max-md:h-[250px]" : "h-[190px] max-md:h-[170px]", size === "narrow" ? "flex items-center justify-center" : FITS.has(slug) ? "md:flex md:items-center max-md:[mask-image:linear-gradient(to_bottom,black_75%,transparent)]" : "[mask-image:linear-gradient(to_bottom,black_75%,transparent)]")}>
                    <Preview slug={slug} />
                  </div>
                  <div className="flex flex-col gap-cs-1 px-cs-6 pt-cs-4 pb-cs-6">
                    <h3 className="text-heading-4 text-text-primary"><Link href={`/components/${slug}`} className={cn("rounded-sm", focusRing, cover)}>{c.name}</Link></h3>
                    <p className="text-body-m text-text-secondary">{c.summary}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="core" className="flex flex-col gap-cs-10">
        <SectionHeading id="core" title="Core components" sub="Twelve quiet building blocks, in every state and both densities." />
        <ul className="grid list-none grid-cols-2 gap-px overflow-hidden rounded-md border border-border-subtle bg-border-subtle p-0 lg:grid-cols-4">
          {COMPONENTS.filter((c) => c.group === "core").map((c) => (
            <li key={c.slug} className="bg-surface-base">
              <Link href={`/components/${c.slug}`} className={cn("flex h-full flex-col gap-cs-1 p-cs-6 max-md:px-cs-4 max-md:py-cs-3 hover:bg-surface-raised", focusRing, "focus-visible:-outline-offset-2")}>
                <span className="text-label-m text-text-primary">{c.name}</span>
                <span className="text-body-s text-text-tertiary max-md:hidden">{c.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="principles" className="flex flex-col gap-cs-10">
        <SectionHeading id="principles" title="Five principles" sub="Enforced in code where they can be." />
        <ol className="grid list-none gap-x-cs-6 gap-y-cs-8 p-0 md:grid-cols-2 lg:grid-cols-5">
          {PRINCIPLES.map(([t, d], i) => (
            <li key={t} className="flex flex-col gap-cs-2 border-t border-border-default pt-cs-4">
              <span className="text-data-xs font-mono text-text-tertiary">{i + 1}</span>
              <h3 className="text-heading-4 text-text-primary">{t}</h3>
              <p className="text-body-s text-text-secondary">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="demos" className="flex flex-col gap-cs-10">
        <SectionHeading id="demos" title="Two live demos" sub="Only registry components, and data that stays in your tab." />
        <ul className="grid list-none gap-cs-4 p-0 md:grid-cols-2">
          {DEMOS.map(([href, t, d]) => (
            <li key={href}>
              <Link href={href} className={cn("group flex h-full flex-col gap-cs-2 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-subtle hover:bg-surface-hover", focusRing)}>
                <span className="flex items-center justify-between gap-cs-2 text-heading-4 text-text-primary">{t}<ArrowRight aria-hidden="true" className="size-4 text-text-tertiary group-hover:text-text-primary" strokeWidth={1.5} absoluteStrokeWidth /></span>
                <span className="text-body-m text-text-secondary">{d}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tokens" className="grid items-start gap-cs-10 lg:grid-cols-2">
        <SectionHeading id="tokens" title="Tokens from Figma" sub="210 variables, exported as W3C design tokens. A parity check fails the build on any drift." />
        <dl className="grid grid-cols-[auto_1fr] gap-x-cs-6 gap-y-cs-3 rounded-md bg-surface-raised p-cs-6 text-body-s inset-ring inset-ring-border-subtle">
          <dt className="text-text-tertiary">Theme</dt><dd className="text-text-primary">Dark by default; <code className="font-mono text-data-s">data-theme=&quot;light&quot;</code> or the OS preference</dd>
          <dt className="text-text-tertiary">Density</dt><dd className="text-text-primary">Compact by default; <code className="font-mono text-data-s">data-density=&quot;comfortable&quot;</code></dd>
          <dt className="text-text-tertiary">Motion</dt><dd className="text-text-primary">OS reduced motion or <code className="font-mono text-data-s">data-motion=&quot;reduce&quot;</code></dd>
          <dt className="text-text-tertiary">Colour</dt><dd className="text-text-primary">Means state, and only state. Ion is for focus, selection, links and live signals.</dd>
        </dl>
      </section>
    </div>
  );
}

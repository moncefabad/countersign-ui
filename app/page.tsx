import Link from "next/link";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { buttonVariants } from "@/registry/countersign/ui/button";
import { COMPONENTS } from "@/docs/site/content";
import { CopyCommand } from "@/docs/site/copy-command";
import { CopilotPreview, Preview } from "@/docs/site/home-previews";
import { SectionHeading } from "@/docs/site/shell";
import { Stage } from "@/docs/site/stage";

const PRINCIPLES = [
  ["Show the working", "Rule, limit, actual, margin, every time."],
  ["A failure is never a decision", "Outages get their own shape and never look like a “no”."],
  ["Nothing happens off the record", "Every step has a state, an actor, a time and a source."],
  ["The person has the last word", "Approve, edit or reject before it runs, on the record."],
  ["Quiet until it matters", "Monochrome and still, so decisions and faults stand out."],
];

const FEATURED = [
  ["review-panel", "Approve, edit or reject, before anything runs."],
  ["decision-timeline", "Every step, with its state, actor and time."],
  ["explanation-card", "The rule, the limit, the actual value, the margin."],
  ["outage-state", "A failed system, never drawn as a rejection."],
];

const pageAction = "h-control-height-lg px-cs-6 text-body-m font-medium";

function ComponentList({ slugs }: { slugs: string[] }) {
  return (
    <ul className="grid list-none grid-cols-2 gap-x-cs-8 gap-y-cs-8 p-0 max-md:gap-x-cs-4 max-md:gap-y-cs-2 lg:grid-cols-4">
      {COMPONENTS.filter((c) => slugs.includes(c.slug)).map((c) => (
        <li key={c.slug}>
          <Link href={`/components/${c.slug}`} className={cn("group flex min-h-6 flex-col gap-cs-1 rounded-sm", focusRing)}>
            <span className="text-label-m text-text-primary">{c.name}</span>
            <span className="text-body-s text-pretty text-text-tertiary group-hover:text-text-secondary max-md:hidden">{c.summary}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  const name = (slug: string) => COMPONENTS.find((c) => c.slug === slug)!.name;
  const slugs = (group: string) => COMPONENTS.filter((c) => c.group === group).map((c) => c.slug);
  return (
    <div className="relative isolate">
      <div aria-hidden="true" className="site-glow" />
      <div className="mx-auto flex max-w-[1280px] flex-col gap-[144px] px-cs-4 pt-cs-24 pb-cs-16 max-md:gap-cs-20 max-md:pt-cs-12 md:px-cs-8">
        <div className="flex flex-col gap-cs-12 max-md:gap-cs-10">
          <section aria-labelledby="hero" className="flex flex-col items-start gap-cs-6">
            <h1 id="hero" className="text-display-l text-balance text-text-primary max-md:text-heading-1">
              Automation decides. People countersign. <span className="block text-text-secondary">An open-source design system for reviewing what AI agents do.</span>
            </h1>
            <div className="flex flex-wrap gap-cs-2">
              <Link href="/getting-started" className={cn(buttonVariants({ variant: "primary" }), "hover:bg-action-primary-hover", pageAction)}>Get started</Link>
              <Link href="/demos/copilot" className={cn(buttonVariants({ variant: "secondary" }), "hover:bg-action-secondary-hover", pageAction)}>View demos</Link>
            </div>
            <p className="text-body-s text-text-secondary">{COMPONENTS.length} components · React and Tailwind · MIT</p>
          </section>

          <section aria-labelledby="product" className="flex flex-col gap-cs-6">
            <h2 id="product" className="sr-only">The copilot demo</h2>
            <div className="relative overflow-hidden rounded-[12px] bg-surface-app inset-ring inset-ring-border-app shadow-overlay">
              <div className="flex h-11 items-center justify-between px-cs-6 text-label-s">
                <Link href="/demos/copilot" className={cn("rounded-sm text-text-primary after:absolute after:inset-0 after:z-10 after:rounded-[12px]", focusRing)}>
                  Ops copilot<span className="sr-only">: open the live demo</span>
                </Link>
                <span className="text-text-tertiary max-md:hidden">3 waiting for review</span>
                <span className="text-text-tertiary">Fictional data</span>
              </div>
              <div inert aria-hidden="true" className="site-window"><CopilotPreview /></div>
            </div>
            <div className="w-full max-w-[460px]"><CopyCommand command="npx shadcn@latest add @countersign/review-panel" /></div>
          </section>
        </div>

        <section aria-labelledby="trust" className="flex flex-col gap-cs-10 max-md:gap-cs-6">
          <SectionHeading id="trust" title="Built for trust." sub="What was decided, by whom, why, and what you can still do." />
          <ul className="grid list-none gap-cs-3 p-0 md:grid-cols-2 lg:grid-cols-4">
            {FEATURED.map(([slug, line]) => (
              <li key={slug} className="relative flex min-w-0 flex-col overflow-hidden rounded-md bg-surface-feature inset-ring inset-ring-border-card hover:bg-surface-feature-hover hover:inset-ring-border-feature-hover">
                <div inert aria-hidden="true" className={cn("m-px h-[320px] overflow-hidden p-cs-6", slug !== "review-panel" && "[mask-image:linear-gradient(to_bottom,black_84%,transparent)]", { "review-panel": "max-md:h-[280px]", "explanation-card": "max-md:h-[268px]" }[slug] ?? "max-md:h-[216px]")}><Preview slug={slug} /></div>
                <div className="flex flex-col gap-cs-1 px-cs-6 pt-cs-2 pb-cs-8 max-md:pb-cs-6">
                  <h3 className="text-heading-4 text-text-primary"><Link href={`/components/${slug}`} className={cn("rounded-sm after:absolute after:inset-0 after:rounded-md", focusRing)}>{name(slug)}</Link></h3>
                  <p className="text-body-m text-balance text-text-secondary lg:min-h-10">{line}</p>
                </div>
              </li>
            ))}
          </ul>
          <ComponentList slugs={slugs("trust").filter((s) => !FEATURED.some(([f]) => f === s))} />
        </section>

        <section aria-labelledby="stage" className="flex flex-col gap-cs-8 max-md:gap-cs-6">
          <SectionHeading id="stage" title="Try it here." sub="Approve, override with a reason, or watch a system fail." />
          <Stage />
        </section>

        <section aria-labelledby="core" className="flex flex-col gap-cs-10 max-md:gap-cs-6">
          <SectionHeading id="core" title="Core components." sub="Twelve quiet building blocks underneath." />
          <ComponentList slugs={slugs("core")} />
        </section>

        <section aria-labelledby="principles" className="flex flex-col gap-cs-10 max-md:gap-cs-6">
          <SectionHeading id="principles" title="Five principles." sub="Enforced in code where they can be." />
          <ol className="grid list-none gap-x-cs-8 gap-y-cs-8 p-0 max-md:gap-y-cs-4 md:grid-cols-2 lg:grid-cols-5">
            {PRINCIPLES.map(([t, d]) => (
              <li key={t} className="flex flex-col gap-cs-1">
                <h3 className="text-label-m text-balance text-text-primary">{t}</h3>
                <p className="text-body-s text-pretty text-text-tertiary">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="tokens" className="grid items-start gap-cs-8 max-md:gap-cs-5 lg:grid-cols-2">
          <SectionHeading id="tokens" title="Tokens from Figma." sub="The build fails if design and code drift apart." />
          <dl className="grid grid-cols-[auto_1fr] gap-x-cs-6 gap-y-cs-2 text-body-s">
            <dt className="text-text-tertiary">Theme</dt><dd className="text-text-primary">Dark by default; <code className="font-mono text-data-s">data-theme=&quot;light&quot;</code> or the OS preference</dd>
            <dt className="text-text-tertiary">Density</dt><dd className="text-text-primary">Compact by default; <code className="font-mono text-data-s">data-density=&quot;comfortable&quot;</code></dd>
            <dt className="text-text-tertiary">Motion</dt><dd className="text-text-primary">OS reduced motion or <code className="font-mono text-data-s">data-motion=&quot;reduce&quot;</code></dd>
            <dt className="text-text-tertiary">Colour</dt><dd className="text-text-primary">Means state, and only state. Ion is for focus, selection, links and live signals.</dd>
          </dl>
        </section>
      </div>
    </div>
  );
}

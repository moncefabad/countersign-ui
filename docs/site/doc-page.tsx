import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { COMPONENTS, figmaUrl, type getComponent } from "@/docs/site/content";
import { CopyCommand } from "@/docs/site/copy-command";

type Entry = NonNullable<ReturnType<typeof getComponent>>;

export function Section({ title, id, children, className }: { title: string; id: string; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-cs-4", className)}>
      <h2 id={id} className="text-heading-2 text-text-primary">{title}</h2>
      {children}
    </section>
  );
}

export function Example({ title, description, children, className }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className="flex flex-col gap-cs-2">
      <h3 className="text-heading-4 text-text-primary">{title}</h3>
      {description ? <p className="max-w-[680px] text-body-s text-text-secondary">{description}</p> : null}
      <div className={cn("flex flex-wrap items-center gap-cs-3 rounded-md bg-surface-base p-cs-6 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]", className)}>{children}</div>
    </div>
  );
}

export function DocPage({ entry, examples }: { entry: Entry; examples: React.ReactNode }) {
  const { doc } = entry;
  const idx = COMPONENTS.findIndex((c) => c.slug === entry.slug);
  return (
    <div className="mx-auto grid max-w-[1280px] gap-cs-10 px-cs-4 py-cs-10 md:px-cs-8 lg:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label="Components" className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-cs-2 text-overline text-text-tertiary uppercase">Core components</p>
        <ul className="flex flex-wrap gap-cs-1 lg:flex-col">
          {COMPONENTS.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/components/${c.slug}`}
                aria-current={c.slug === entry.slug ? "page" : undefined}
                className={cn("block rounded-sm px-cs-2 py-cs-1 text-body-s", c.slug === entry.slug ? "bg-surface-raised text-text-primary shadow-[inset_2px_0_0_var(--cs-text-primary)]" : "text-text-secondary hover:text-text-primary", focusRing)}
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="flex min-w-0 flex-col gap-cs-12">
        <header className="flex flex-col gap-cs-4">
          <p className="text-overline text-text-tertiary uppercase">Core · {String(idx + 1).padStart(2, "0")} of {COMPONENTS.length}</p>
          <h1 className="text-display-l text-text-primary max-md:text-heading-1">{entry.name}</h1>
          <p className="max-w-[680px] text-body-l text-text-secondary">{doc.purpose}</p>
          <div className="flex flex-wrap gap-cs-2">
            {entry.figma.map((f) => (
              <a key={f.node} href={figmaUrl(f.node)} className={cn("inline-flex items-center gap-cs-1 rounded-pill px-cs-2 py-cs-0-5 text-label-s text-text-secondary shadow-[inset_0_0_0_1px_var(--cs-border-default)] hover:text-text-primary", focusRing)}>
                Figma · {f.set} <span className="font-mono text-data-2xs">{f.variants}</span>
                <ExternalLink aria-hidden="true" className="size-3" strokeWidth={1.5} absoluteStrokeWidth />
                <span className="sr-only">(opens Figma)</span>
              </a>
            ))}
          </div>
        </header>

        <Section title="Install" id="install">
          <CopyCommand command={`npx shadcn@latest add @countersign/${entry.slug}`} />
          <p className="text-body-s text-text-secondary">
            Add the registry to <code className="font-mono text-data-s text-text-primary">components.json</code> first: <code className="font-mono text-data-s text-text-primary">{`"registries": { "@countersign": "<registry url>/r/{name}.json" }`}</code>. The tokens come with every component.
          </p>
        </Section>

        <Section title="Variants and states" id="examples">
          <div className="flex flex-col gap-cs-8">{examples}</div>
        </Section>

        <Section title="Props" id="props">
          <div className="overflow-x-auto rounded-md shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <caption className="sr-only">{entry.name} props and the Figma property each one maps to</caption>
              <thead>
                <tr className="bg-surface-raised shadow-[inset_0_-1px_0_var(--cs-border-default)]">
                  {["Prop", "Type", "Default", "Figma property"].map((h) => <th key={h} scope="col" className="px-cs-3 py-cs-2 text-label-s font-normal text-text-secondary">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {entry.props.map((p) => (
                  <tr key={p.name} className="shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
                    <th scope="row" className="px-cs-3 py-cs-2 align-top text-data-s font-mono font-normal text-text-primary">{p.name}</th>
                    <td className="px-cs-3 py-cs-2 align-top text-data-xs font-mono text-text-secondary">{p.type}</td>
                    <td className="px-cs-3 py-cs-2 align-top text-data-xs font-mono text-text-secondary">{p.default}</td>
                    <td className="px-cs-3 py-cs-2 align-top text-body-s text-text-secondary">{p.figma}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="Accessibility" id="a11y">
          <ul className="flex max-w-[680px] list-disc flex-col gap-cs-2 pl-cs-5 text-body-m text-text-secondary">
            {doc.a11y.map((a) => <li key={a}>{a}</li>)}
            <li>Visible focus on every interactive part; targets are at least 24 × 24 px; motion respects reduced-motion (OS setting or the Motion toggle above).</li>
          </ul>
        </Section>

        <Section title="Do and don't" id="guidance">
          <div className="grid gap-cs-4 md:grid-cols-2">
            <div className="flex flex-col gap-cs-2 rounded-md bg-surface-raised p-cs-4 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
              <h3 className="text-heading-4 text-text-primary">Do</h3>
              <ul className="flex list-disc flex-col gap-cs-2 pl-cs-5 text-body-s text-text-secondary">{doc.do.map((d) => <li key={d}>{d}</li>)}</ul>
            </div>
            <div className="flex flex-col gap-cs-2 rounded-md bg-surface-raised p-cs-4 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
              <h3 className="text-heading-4 text-text-primary">Don&apos;t</h3>
              <ul className="flex list-disc flex-col gap-cs-2 pl-cs-5 text-body-s text-text-secondary">{doc.dont.map((d) => <li key={d}>{d}</li>)}</ul>
            </div>
          </div>
          <div className="flex flex-col gap-cs-2">
            <h3 className="text-heading-4 text-text-primary">Copy</h3>
            <ul className="flex max-w-[680px] list-disc flex-col gap-cs-2 pl-cs-5 text-body-s text-text-secondary">{doc.copy.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
        </Section>
      </article>
    </div>
  );
}

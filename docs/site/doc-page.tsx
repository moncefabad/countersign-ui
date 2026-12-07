import { ExternalLink } from "lucide-react";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { COMPONENTS, figmaUrl, REGISTRY_URL, type getComponent } from "@/docs/site/content";
import { CopyCommand } from "@/docs/site/copy-command";
import { DocShell, PageHeader, SectionHeading } from "@/docs/site/shell";
import { ScrollX } from "@/docs/site/scroll-x";

type Entry = NonNullable<ReturnType<typeof getComponent>>;

export function Section({ title, sub, id, children, className }: { title: string; sub?: string; id: string; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-cs-5", className)}>
      <SectionHeading id={id} title={title} sub={sub} />
      {children}
    </section>
  );
}

export function Example({ title, description, children, className }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className="flex flex-col gap-cs-2">
      <h3 className="text-heading-4 text-text-primary">{title}</h3>
      {description ? <p className="max-w-[680px] text-body-s text-text-secondary">{description}</p> : null}
      <div className={cn("flex flex-wrap items-center gap-cs-3 rounded-md bg-surface-base p-cs-6 inset-ring inset-ring-border-subtle", className)}>{children}</div>
    </div>
  );
}

export function DocPage({ entry, examples }: { entry: Entry; examples: React.ReactNode }) {
  const { doc } = entry;
  const group = COMPONENTS.filter((c) => c.group === entry.group);
  const idx = group.findIndex((c) => c.slug === entry.slug);
  return (
    <DocShell current={`/components/${entry.slug}`}>
        <PageHeader overline={`${entry.group === "trust" ? "Trust" : "Core"} · ${String(idx + 1).padStart(2, "0")} of ${group.length}`} title={entry.name} lede={doc.purpose}>
          <div className="flex flex-wrap gap-cs-2">
            {entry.figma.map((f) => (
              <a key={f.node} href={figmaUrl(f.node)} className={cn("inline-flex items-center gap-cs-1 min-h-6 rounded-pill bg-action-secondary px-cs-3 py-cs-0-5 text-label-s text-text-secondary hover:bg-action-secondary-hover hover:text-text-primary", focusRing)}>
                Figma · {f.set} <span className="font-mono text-data-2xs">{f.variants}</span>
                <ExternalLink aria-hidden="true" className="size-3" strokeWidth={1.5} absoluteStrokeWidth />
                <span className="sr-only">(opens Figma)</span>
              </a>
            ))}
            <a href={`/components/${entry.slug}.md`} className={cn("inline-flex items-center gap-cs-1 min-h-6 rounded-pill bg-action-secondary px-cs-3 py-cs-0-5 text-label-s text-text-secondary hover:bg-action-secondary-hover hover:text-text-primary", focusRing)}>
              Markdown for agents <span className="font-mono text-data-2xs">.md</span>
            </a>
          </div>
        </PageHeader>

        <Section title="Install" sub="Copied into your project as source you own." id="install">
          <CopyCommand command={`npx shadcn@latest add @countersign/${entry.slug}`} />
          <p className="text-body-s text-text-secondary">
            Add the registry to <code className="font-mono text-data-s text-text-primary">components.json</code> first: <code className="font-mono text-data-s text-text-primary">{`"registries": { "@countersign": "${REGISTRY_URL}/{name}.json" }`}</code>. The tokens come with every component.
          </p>
        </Section>

        <Section title="Variants and states" sub="Live components, not pictures." id="examples">
          <div className="flex flex-col gap-cs-8">{examples}</div>
        </Section>

        <Section title="Props" sub="Named like the Figma properties." id="props">
          <ScrollX label={`${entry.name} props`} className="rounded-md inset-ring inset-ring-border-subtle">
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
          </ScrollX>
        </Section>

        <Section title="Accessibility" sub="Tested with axe and the keyboard, in both themes." id="a11y">
          <ul className="flex max-w-[680px] list-disc flex-col gap-cs-2 pl-cs-5 text-body-m text-text-secondary">
            {doc.a11y.map((a) => <li key={a}>{a}</li>)}
            <li>Visible focus on every interactive part; targets are at least 24 × 24 px; motion respects reduced-motion (OS setting or the Motion toggle above).</li>
          </ul>
        </Section>

        <Section title="Do and don't" sub="What keeps it clear." id="guidance">
          <div className="grid gap-cs-4 md:grid-cols-2">
            <div className="flex flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-subtle">
              <h3 className="text-heading-4 text-text-primary">Do</h3>
              <ul className="flex list-disc flex-col gap-cs-2 pl-cs-5 text-body-s text-text-secondary">{doc.do.map((d) => <li key={d}>{d}</li>)}</ul>
            </div>
            <div className="flex flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-subtle">
              <h3 className="text-heading-4 text-text-primary">Don&apos;t</h3>
              <ul className="flex list-disc flex-col gap-cs-2 pl-cs-5 text-body-s text-text-secondary">{doc.dont.map((d) => <li key={d}>{d}</li>)}</ul>
            </div>
          </div>
          <div className="flex flex-col gap-cs-2">
            <h3 className="text-heading-4 text-text-primary">Copy</h3>
            <ul className="flex max-w-[680px] list-disc flex-col gap-cs-2 pl-cs-5 text-body-s text-text-secondary">{doc.copy.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
        </Section>
    </DocShell>
  );
}

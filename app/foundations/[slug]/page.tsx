import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocShell, PageHeader, Prose } from "@/docs/site/shell";
import { FOUNDATIONS } from "@/docs/site/nav";
import { colorGroup, motionTokens, scale, typeStyles } from "@/docs/site/tokens";
import { MotionDemos } from "@/docs/site/motion-demos";
import { Button } from "@/registry/countersign/ui/button";
import { ScrollX } from "@/docs/site/scroll-x";

export const dynamicParams = false;
export function generateStaticParams() { return FOUNDATIONS.map((f) => ({ slug: f.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const f = FOUNDATIONS.find((x) => x.slug === slug);
  return f ? { title: f.label } : {};
}

const LEDE: Record<string, string> = {
  colour: "Monochrome by default. A colour other than the greys means a state, and nothing else. Ion blue is for focus, selection, links and live signals.",
  type: "Geist for words, Geist Mono for every number, ID, timestamp and money value, so columns of figures always align.",
  spacing: "A 4 px scale. Two densities: Compact (the terminal default for tables, timelines and logs) and Comfortable (review panels, docs, touch).",
  radius: "Cards 14, nested blocks and inputs 8, controls as pills. Inner corners sit inside outer ones.",
  elevation: "Cards are flat: a surface step and a hairline. Floating layers share one large soft shadow. Focus is a 2 px outline.",
  motion: "Three signature motions and one status indicator. Everything else stays still, and reduced motion swaps them for a fade or an instant change.",
};

function Swatches({ group }: { group: Parameters<typeof colorGroup>[0] }) {
  const rows = colorGroup(group);
  return (
    <ScrollX label={`${group} tokens`} className="rounded-md inset-ring inset-ring-border-subtle">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <caption className="sr-only">{group} tokens with their Dark and Light values</caption>
        <thead><tr className="bg-surface-raised shadow-[inset_0_-1px_0_var(--cs-border-default)]">{["Swatch (current theme)", "Token", "Dark", "Light"].map((h) => <th key={h} scope="col" className="px-cs-3 py-cs-2 text-label-s font-normal text-text-secondary">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
              <td className="px-cs-3 py-cs-2"><span aria-hidden="true" className="block h-6 w-16 rounded-sm inset-ring inset-ring-border-default" style={{ background: `var(${r.cssVar})` }} /></td>
              <th scope="row" className="px-cs-3 py-cs-2 text-data-s font-mono font-normal text-text-primary">{r.name}<span className="block text-data-2xs text-text-tertiary">var({r.cssVar})</span></th>
              <td className="px-cs-3 py-cs-2 text-data-xs font-mono text-text-secondary">{r.dark} <span className="text-text-tertiary">{r.alias[0]}</span></td>
              <td className="px-cs-3 py-cs-2 text-data-xs font-mono text-text-secondary">{r.light} <span className="text-text-tertiary">{r.alias[1]}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollX>
  );
}

function H2({ id, children }: { id: string; children: React.ReactNode }) { return <h2 id={id} className="text-heading-2 text-text-primary">{children}</h2>; }

export default async function Foundation({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = FOUNDATIONS.find((x) => x.slug === slug);
  if (!f) notFound();
  return (
    <DocShell current={`/foundations/${slug}`}>
      <PageHeader overline="Foundations" title={f.label} lede={LEDE[slug]} />
      {slug === "colour" ? (
        <>
          <Prose><p>Every value is a Figma variable exported as a W3C design token and generated into a <code>--cs-*</code> custom property. Colours are defined in OKLCH; every text and status pair is checked for 4.5:1 (text) and 3:1 (graphics) in both themes: 194 pairs, 0 fail.</p></Prose>
          {(["surface", "text", "border", "action", "accent", "status"] as const).map((g) => (
            <section key={g} aria-labelledby={g} className="flex flex-col gap-cs-3"><H2 id={g}>{g[0].toUpperCase() + g.slice(1)}</H2><Swatches group={g} /></section>
          ))}
        </>
      ) : null}
      {slug === "type" ? (
        <section aria-labelledby="styles" className="flex flex-col gap-cs-3">
          <H2 id="styles">22 text styles</H2>
          <ul className="flex flex-col">
            {typeStyles().map((t) => (
              <li key={t.slug} className="grid gap-cs-2 py-cs-3 shadow-[inset_0_-1px_0_var(--cs-border-subtle)] md:grid-cols-[220px_minmax(0,1fr)]">
                <span className="text-data-xs font-mono text-text-tertiary">{t.figma}<br />{t.size}/{t.line} · {t.weight} · {t.tracking ? `${(t.tracking * 100).toFixed(1)}%` : "0"}{t.mono ? " · Mono" : ""}</span>
                <span className={`text-text-primary ${t.slug === "overline" || t.slug === "tag" ? "uppercase" : ""} truncate`} style={{ fontFamily: `var(--cs-type-${t.slug}-family)`, fontSize: `var(--cs-type-${t.slug}-size)`, lineHeight: `var(--cs-type-${t.slug}-line-height)`, letterSpacing: `var(--cs-type-${t.slug}-letter-spacing)`, fontWeight: `var(--cs-type-${t.slug}-weight)` }}>{t.mono ? "$10,469 · 14:05:12 · step 143" : "Rejected by Risk check · max trade size"}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {slug === "spacing" ? (
        <>
          <section aria-labelledby="space" className="flex flex-col gap-cs-3">
            <H2 id="space">Space</H2>
            <ul className="flex flex-col gap-cs-1">{scale("space").sort((a, b) => a.px - b.px).map((s) => <li key={s.name} className="grid grid-cols-[120px_60px_minmax(0,1fr)] items-center gap-cs-3"><span className="text-data-xs font-mono text-text-secondary">{s.name}</span><span className="text-data-xs font-mono text-text-tertiary">{s.value}</span><span aria-hidden="true" className="block h-2 rounded-sm bg-text-secondary" style={{ width: `var(${s.cssVar})` }} /></li>)}</ul>
          </section>
          <section aria-labelledby="density" className="flex flex-col gap-cs-3">
            <H2 id="density">Density · Compact / Comfortable</H2>
            <Prose><p>Switch with <code>data-density=&quot;comfortable&quot;</code> on any element, or the Density toggle at the top of this page.</p></Prose>
            <ul className="flex flex-col gap-cs-1">{scale("density").map((s) => <li key={s.name} className="grid grid-cols-[220px_80px_minmax(0,1fr)] items-center gap-cs-3"><span className="text-data-xs font-mono text-text-secondary">{s.name}</span><span className="text-data-xs font-mono text-text-tertiary">{s.value}</span><span aria-hidden="true" className="block h-2 rounded-sm bg-text-secondary" style={{ width: `var(${s.cssVar})` }} /></li>)}</ul>
          </section>
        </>
      ) : null}
      {slug === "radius" ? (
        <div className="flex flex-wrap gap-cs-4">
          {scale("radius").map((r) => <div key={r.name} className="flex flex-col items-center gap-cs-2"><span aria-hidden="true" className="block h-16 w-24 bg-surface-raised inset-ring inset-ring-border-strong" style={{ borderRadius: `var(${r.cssVar})` }} /><span className="text-data-xs font-mono text-text-secondary">{r.name} · {r.value}</span></div>)}
          <Prose><p><code>none</code> table cells and full-bleed rows · <code>xs</code> checkboxes · <code>sm</code> inputs and nested blocks · <code>md</code> cards and panels · <code>lg</code> dialogs, drawers, outer frames · <code>pill</code> buttons, badges, tags, tabs.</p></Prose>
        </div>
      ) : null}
      {slug === "elevation" ? (
        <>
          <div className="grid gap-cs-4 sm:grid-cols-3">
            {(["raised", "floating", "overlay"] as const).map((e) => <div key={e} className="flex h-28 flex-col justify-end rounded-md bg-surface-raised p-cs-3 inset-ring inset-ring-border-subtle" style={{ boxShadow: `inset 0 0 0 1px var(--cs-border-subtle), var(--cs-elevation-${e})` }}><span className="text-label-m text-text-primary">Elevation/{e[0].toUpperCase() + e.slice(1)}</span><span className="text-data-2xs font-mono text-text-tertiary">var(--cs-elevation-{e})</span></div>)}
          </div>
          <Prose><p>Raised has no shadow in either theme; Floating and Overlay cast one large soft shadow. The Figma styles are mode-aware through <code>effect/*</code> variables, so a dialog in a Light frame gets the Light shadow.</p></Prose>
          <section aria-labelledby="focus" className="flex flex-col gap-cs-3">
            <H2 id="focus">Focus ring</H2>
            <Prose><p>A 2 px outline in <code>accent/focus-ring</code>, 2 px outside the control, with a transparent gap. Table cells and rows draw it 2 px inside. It’s an outline, not a box-shadow, because Windows high-contrast mode (<code>forced-colors: active</code>) removes box-shadows but keeps outlines. Tab to the button to see it.</p></Prose>
            <div><Button variant="secondary" label="Focus me with Tab" /></div>
          </section>
        </>
      ) : null}
      {slug === "motion" ? (
        <>
          <section aria-labelledby="signature" className="flex flex-col gap-cs-3">
            <H2 id="signature">Three signature motions and the live pulse</H2>
            <MotionDemos />
          </section>
          <section aria-labelledby="mtokens" className="flex flex-col gap-cs-3">
            <H2 id="mtokens">Tokens</H2>
            <dl className="grid max-w-[760px] grid-cols-[200px_minmax(0,1fr)] gap-x-cs-4 gap-y-cs-1">{motionTokens().map((m) => <div key={m.name} className="contents"><dt className="text-data-s font-mono text-text-primary">{m.name}</dt><dd className="text-data-s font-mono text-text-secondary">{m.value}</dd></div>)}</dl>
            <Prose><p><strong>Never:</strong> bounce, spring overshoot, parallax, skeleton shimmer, numbers counting up, confetti, or any motion on an automated approval. Motion never carries meaning alone: every animated change also exists as a static state, a label and, where relevant, a live-region announcement.</p></Prose>
          </section>
        </>
      ) : null}
    </DocShell>
  );
}

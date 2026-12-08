import type { Metadata } from "next";
import { DocShell, PageHeader, Prose, SectionHeading } from "@/docs/site/shell";
import { Code } from "@/docs/site/code";
import { CopyCommand } from "@/docs/site/copy-command";

export const metadata: Metadata = { title: "Your app’s theme", description: "Use your own shadcn colours, corners and fonts with Countersign, and check the contrast." };

export default function YourTheme() {
  return (
    <DocShell current="/your-theme">
      <PageHeader overline="Guides" title="Your app’s theme" lede="Your shadcn colours, corners and fonts, with Countersign’s status colours." />

      <section aria-labelledby="on" className="flex flex-col gap-cs-4">
        <SectionHeading id="on" title="Turn it on" sub="Without the import, nothing changes." />
        <CopyCommand command="npx shadcn@latest add @countersign/app-theme" />
        <Code>{`@import "tailwindcss";
@import "../styles/countersign.css";
@import "../styles/countersign-theme.css";`}</Code>
        <Prose>
          <p>Surfaces, text and buttons follow your <code>--background</code>, <code>--card</code>, <code>--foreground</code>, <code>--primary</code> and <code>--border</code>. Corners follow <code>--radius</code>. Text uses your app’s font; numbers and code stay mono (set <code>--countersign-mono</code> to choose which). Light and dark follow your <code>.dark</code> class, so you don’t need <code>data-theme</code>.</p>
          <p><strong>What stays the same:</strong> status colours, glyph shapes and the stroke. Amber still means Needs review. Radio buttons stay round, so they don’t look like checkboxes.</p>
          <p>It needs variables that hold whole colours, as shadcn uses with Tailwind v4. Older themes with bare numbers (<code>222 47% 11%</code>) have to be updated first.</p>
        </Prose>
      </section>

      <section aria-labelledby="check" className="flex flex-col gap-cs-4">
        <SectionHeading id="check" title="Check the contrast" sub="In light and dark. It only reads." />
        <CopyCommand command="node scripts/countersign-contrast.mjs app/globals.css" />
        <Prose>
          <p>It names what fails, how far off it is, and the line in your CSS that sets the colour. Text needs 4.5:1. Glyphs, outlines and focus rings need 3:1. It exits with an error when something fails, so you can run it in CI.</p>
          <p>It reads your CSS files, not the page. Colours you set elsewhere, such as in a <code>className</code>, aren’t checked.</p>
        </Prose>
      </section>
    </DocShell>
  );
}

import type { Metadata } from "next";
import { DocShell, PageHeader, Prose } from "@/docs/site/shell";
import { CopyCommand } from "@/docs/site/copy-command";
import { IS_LOCAL, REGISTRY_URL } from "@/docs/site/content";

export const metadata: Metadata = { title: "Getting started", description: "Set up the @countersign registry and install your first component." };

function Code({ children }: { children: string }) {
  return <pre tabIndex={0} className="overflow-x-auto rounded-sm bg-surface-inset p-cs-3 text-code-m font-mono text-text-primary inset-ring inset-ring-border-subtle"><code>{children}</code></pre>;
}

export default function GettingStarted() {
  return (
    <DocShell current="/getting-started">
      <PageHeader overline="Start" title="Getting started" lede="Countersign is a shadcn registry: components are copied into your project as source you own, restyled with the Countersign tokens. You need React 19, Tailwind CSS v4 and a project set up for shadcn." />
      <section aria-labelledby="s1" className="flex flex-col gap-cs-3">
        <h2 id="s1" className="text-heading-2 text-text-primary">1. Add the registry</h2>
        <Prose><p>In <code>components.json</code>, add the <code>@countersign</code> namespace. {IS_LOCAL ? <>This site serves the registry locally at <code>{REGISTRY_URL}</code>; nothing is published yet.</> : <>This site serves the registry at <code>{REGISTRY_URL}</code>.</>}</p></Prose>
        <Code>{`{
  "registries": {
    "@countersign": "${REGISTRY_URL}/{name}.json"
  }
}`}</Code>
      </section>
      <section aria-labelledby="s2" className="flex flex-col gap-cs-3">
        <h2 id="s2" className="text-heading-2 text-text-primary">2. Install a first component</h2>
        <CopyCommand command="npx shadcn@latest add @countersign/review-panel" />
        <Prose><p>Registry dependencies resolve automatically: the review panel brings the button, input, badge, decision badge, glyph, countersign stroke, tool-call card, the decision model, the utilities and the token CSS. npm dependencies (<code>radix-ui</code>, <code>lucide-react</code>, <code>class-variance-authority</code>, <code>clsx</code>, <code>tailwind-merge</code>) install too.</p></Prose>
      </section>
      <section aria-labelledby="s3" className="flex flex-col gap-cs-3">
        <h2 id="s3" className="text-heading-2 text-text-primary">3. Import the tokens</h2>
        <Prose><p>The tokens arrive as <code>styles/countersign.css</code>. Import it after Tailwind in your global CSS. It defines the <code>--cs-*</code> variables for both themes and densities and maps them into Tailwind v4’s theme, so utilities like <code>bg-surface-raised</code> and <code>text-status-negative-fg</code> work.</p></Prose>
        <Code>{`@import "tailwindcss";
@import "../styles/countersign.css";`}</Code>
        <Prose>
          <p>Fonts: components set their own fonts from the tokens, so they never pick up your app’s body font. For the intended look, load Geist and Geist Mono (SIL OFL) with <code>next/font</code> (as variables <code>--font-geist-sans</code> and <code>--font-geist-mono</code>, which is what create-next-app does) or with the <code>geist</code> npm package. Without them, components use the system sans and mono.</p>
          <p>Theme: Countersign is dark by default (with no <code>data-theme</code> it follows the OS). If your app is light, set <code>data-theme=&quot;light&quot;</code> on <code>&lt;html&gt;</code>.</p>
        </Prose>
      </section>
      <section aria-labelledby="s4" className="flex flex-col gap-cs-3">
        <h2 id="s4" className="text-heading-2 text-text-primary">4. Use it</h2>
        <Code>{`import { ReviewPanel } from "@/components/ui/review-panel";
import { person } from "@/lib/decision";

<ReviewPanel
  state="needs-review"
  actor="Ops copilot" time="14:02:11" expiry="expires in 28 min"
  title="Send refund of $240 to order #4821"
  explanation="Needs review · refund policy. $240.00 against a $100.00 auto-approve limit."
  signedBy={person("Sam Reyes")} signedAt="14:05:12"
  onApprove={approve} onEdit={edit} onReject={reject}
/>`}</Code>
        <Prose><p><code>signedBy</code> accepts only a person: an agent or an automated check is a type error, because automated approvals are never countersigned.</p></Prose>
      </section>
      <section aria-labelledby="s5" className="flex flex-col gap-cs-3">
        <h2 id="s5" className="text-heading-2 text-text-primary">5. Themes, density and motion</h2>
        <Prose>
          <p>Dark is the default. Set <code>data-theme=&quot;light&quot;</code> (or leave it unset to follow the OS), <code>data-density=&quot;comfortable&quot;</code> for touch and review panels, and <code>data-motion=&quot;reduce&quot;</code> from your product’s own Reduce motion setting. The OS preference alone isn’t enough: not everyone knows it exists.</p>
        </Prose>
      </section>
    </DocShell>
  );
}

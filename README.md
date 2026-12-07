<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/CountersignWhite.svg">
    <img src="public/brand/CountersignBlack.svg" alt="Countersign" width="320">
  </picture>
</h1>

An open-source design system for interfaces where automation makes decisions and AI agents propose them, and a person can read, check and override every one. A countersign is a second signature that confirms a decision: automation proposes, a person signs it off, on the record.

![The copilot review queue demo, built only from Countersign components: a decision table, a tool call, an edited proposal, the review panel and the decision timeline. All data is fictional.](design/screenshots/demos-code/CopilotDemoDark1440.png)

Status: v0.1, not on npm. Docs, live demos and the registry: https://countersign-ui.vercel.app. 24 React components (12 core, 12 trust), a Figma library, two live demos, a docs site, a DESIGN.md and a Claude skill for coding agents. MIT.

## What it's for

Review queues, approval flows, audit trails, agent tool calls, run status, outages and pre-flight checks: anywhere a system acts and a person is accountable. Five principles (`design/Countersign Principles.md`):

1. **Show the working.** Every decision shows its rule, limit, actual value and margin.
2. **A failure is never a decision.** A timeout is "Unavailable", never "Rejected".
3. **Nothing happens off the record.** Every step has a state, an actor and a time; a value never recorded says "Not logged".
4. **The person has the last word.** Approve, Edit before running, Reject, before anything runs. Approve runs exactly what's on screen. The countersign stroke is drawn only for a person (`signedBy` takes a `HumanActor`; a policy or agent is a type error).
5. **Quiet until it matters.** Colour is the third carrier of meaning after shape and label; the accent is never a status.

## Install (shadcn registry)

Countersign is a [shadcn](https://ui.shadcn.com) registry: components are copied into your project as source you own. You need React 19, Tailwind CSS v4 and a project set up for shadcn. Add the namespace to your `components.json`:

```json
{
  "registries": {
    "@countersign": "https://countersign-ui.vercel.app/r/{name}.json"
  }
}
```

```sh
npx shadcn@latest add @countersign/review-panel @countersign/decision-timeline
```

Registry dependencies (the glyphs, the decision model, the tokens) come automatically. Import `styles/countersign.css` after Tailwind in your global CSS. Components set their own fonts: load Geist and Geist Mono (`next/font` or the `geist` package) for the intended look, otherwise they use the system sans. Countersign is dark by default; if your app is light, set `data-theme="light"` on `<html>`. Every component page lists its props, named like the Figma properties.

## For coding agents

- **`DESIGN.md`** (repository root, also served at `/DESIGN.md`): the whole system in the open DESIGN.md format: tokens for both themes, the decision-state vocabulary, components, layout patterns and anti-patterns. Generated from the tokens, the decision model and the component catalogue; `npm run check` fails if it drifts. Linted with Google's `@google/design.md` 0.4.0: 0 errors (`design/DESIGN.md Lint.md`).
- **The Claude skill** in `skills/countersign/`: a workflow, the non-negotiables, the component catalogue, pattern recipes and a self-check list.
- Markdown versions of every component page at `/components/<slug>.md`, and `/llms.txt`.

## Does it help agents? (agent test)

Same brief, same model (`claude-sonnet-5-5`), fresh app per run, three conditions: **A** the brief only, **B** plus DESIGN.md, **C** plus the skill and the registry. The plan and rubric were committed before the first run. Full results, with every run and the caveats: `design/Agent Test Results.md`.

| Condition | Runs | axe violations | Raw hex, mean | Arbitrary values, mean | Checks passed | Manual /12 |
|---|---|---|---|---|---|---|
| A, brief only | 6 + 2 held-out | in 3 of 6 first-run apps, 0 held-out | 0.8 · 2 | 5.7 · 10.5 | 73 % · 75 % | 11.0 · 11.0 |
| B, + DESIGN.md | 6 + 2 held-out | in 3 of 6, 0 held-out | 36.2 · 37 | 40.7 · 2.5 | 85 % · 100 % | 11.8 · 12.0 |
| C, + skill + registry | 6 + 2 held-out | 0 (also 0 in the 6-run re-test) | 0 · 0 | 8.7 · 0 | 88 % · 92 % | 11.3 · 11.5 |

First run · held-out brief (a new brief written after the fixes). What it found:

- **Countersign's effect is consistency, accessibility and restraint, not the facts.** With a detailed brief, the model alone already puts the right facts on screen. Every C app had 0 axe violations and no raw colour values.
- **The kit first made one decision worse.** In 3 of 4 C runs on the two briefs where approving as proposed broke a rule, the review panel's fixed Approve primary would have run the change anyway; A and B got all 4 right. The fix went into the component API (`approveUnavailable`: Approve stays in place but is unavailable, with the reason, and Edit before running becomes the primary), plus the rule in DESIGN.md and the skill. Re-test: 0 of 4. Held-out brief: 0 of 2 in C, and also 0 in A and B.
- **DESIGN.md alone (B) did best on the held-out brief.** B's raw-hex count is the agent re-declaring the palette in its own CSS (B has no stylesheet to import), not colours in components.

Caveats, as written in the results: one manual reviewer (Claude, the same model family that built Countersign), scoring blind from screenshots; the automated checks are heuristics on the initial render; small samples (2 runs per brief and condition); two rubric flaws found after the first run are listed with a post-hoc sensitivity table, and the first results aren't rescored.

## Run the docs site locally

```sh
npm ci && npm run docs
```

This regenerates the tokens and the registry, builds the site and serves it at http://localhost:3100 (registry JSON at `/r/`; point `@countersign` at `http://localhost:3100/r/{name}.json` to install from your local copy). The live demos are at `/demos/copilot` and `/demos/trading`. For development: `npm run dev`.

`npm run check` runs everything: token parity with the Figma variables, contrast (304 pairs, both themes), the DESIGN.md drift check, typecheck, lint, 141 unit and principle tests, the production build, and 202 Playwright tests (keyboard, demo flows, reduced motion, axe on every page in both themes, no horizontal scroll at 390 px).

## Repository

- `registry/countersign/ui/`: the components; `registry/countersign/lib/decision.ts`: the decision model; `registry/countersign/styles/countersign.css`: generated `--cs-*` tokens and the Tailwind v4 theme
- `tokens/`: Figma variables snapshot → W3C design tokens → CSS (`npm run tokens`)
- `design/`: principles, vocabulary, voice and copy, foundations, the component docs, Figma ↔ code parity sheets, the agent test, and the progress log (`design/Progress Log.md`)
- `skills/countersign/`: the Claude skill
- `THIRD PARTY NOTICES.md`: every dependency and its licence

Figma: the Countersign library is a private Figma file for now; the parity sheets in `design/screenshots/parity/` compare every component, Figma beside code, in both themes.

All example data (trading, support, CRM, deployments) is fictional.

## Licence

MIT. See `LICENSE` and `THIRD PARTY NOTICES.md`.

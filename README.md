# Countersign

An open-source design system for interfaces where automation makes decisions and AI copilots propose them. Every decision it shows can be read, checked and overridden.

Status: Step 5b (24 components in code, two live demos, full local docs site). Not published.

A countersign is a second signature that confirms a decision. Automation proposes; a person can sign it off.

- `design/Countersign Principles.md`: the five principles
- `design/Decision State Vocabulary.md`: decision states, run states, qualifiers, glyphs and colour roles
- `design/Voice And Copy.md`: microcopy rules
- `design/Reference Scan.md`: patterns studied, with sources
- `design/Name And Availability.md`: name checks
- `design/Foundations.md`, `design/Tokens And Contrast.md`, `design/Motion Spec.md`: foundations
- `design/Components.md`: the 24 v0.1 components (inventory and per-component notes)
- `design/Demo Screens.md`: the two demo screens and the prototype flows
- `design/Code Parity.md`: Figma ↔ code parity sheets and differences
- `design/Lighthouse Results.md`: local Lighthouse runs
- `design/Bundle Sizes.md`: gzipped size per registry item
- `design/Recording/`: screen recordings of the copilot approve and override flows
- `THIRD PARTY NOTICES.md`: every dependency and its licence
- `design/Progress Log.md`: running log
- `tokens/`, `scripts/`: colour tokens, contrast check and glyph SVG generator (`python3 scripts/tokens.py`, `scripts/component_contrast.py`, `scripts/component_spec.py`, `scripts/glyphs.py`)

## Run the docs site locally

```sh
npm ci && npm run docs
```

`npm run docs` regenerates the tokens and the registry, builds the site and serves it at http://localhost:3100 (registry JSON at http://localhost:3100/r/). The live demos are at `/demos/copilot` and `/demos/trading`. For development: `npm run dev`.

## Code

- `registry/countersign/ui/*`: the 12 core and 12 trust components, the glyph and the countersign stroke; `registry/countersign/lib/decision.ts`: the decision model (`@countersign/*` shadcn registry items; `node scripts/registry.mjs` writes `registry.json` with dependencies read from the imports; built to `public/r/`)
- `registry/countersign/styles/countersign.css`: generated `--cs-*` tokens + Tailwind v4 theme
- `tokens/figma-variables.snapshot.json` → `tokens/countersign.tokens.json` (W3C design tokens) → CSS: `npm run tokens`
- Checks: `npm run check` (token parity, contrast, typecheck, lint, unit + principle tests, build, keyboard, demo flows, axe, 390 layout); `npm run lighthouse`; `npm run bundle-size`; parity sheets: `npm run parity:trust` (trust and demos) and `npm run parity:build && npm start` then `node scripts/parity.mjs` (core)
- `.github/workflows/ci.yml`: CI for when the repository exists

Figma: "Countersign" (M&M team, private).

Example domains (trading, AI copilots) are fictional.

Licence: MIT.

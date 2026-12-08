# Contributing

## Run it

You need Node.js 24 and Python 3.

```sh
npm ci && npm run docs
```

This regenerates the tokens and the registry, builds the site and serves it at http://localhost:3100. To install components from your local copy, point `@countersign` at `http://localhost:3100/r/{name}.json`. For development, use `npm run dev`.

## Check it

```sh
npx playwright install chromium   # once
npm run check                     # with nothing running on port 3100
```

It runs:

- token parity with the Figma variables, and contrast for 304 colour pairs in both themes;
- the DESIGN.md drift check, typecheck and lint;
- 228 unit and principle tests, including the AI SDK example with a scripted model;
- the production build, then 224 browser tests: keyboard, demo flows, reduced motion, axe on every page in both themes, and no sideways scroll at 390 px.

Investigate a failing test; don't rerun it until it passes. Notes on the browser tests are in [e2e/README.md](e2e/README.md).

## Where things are

| Folder | What's in it |
|---|---|
| `registry/countersign/` | The components (`ui/`), the decision model (`lib/decision.ts`) and the generated CSS tokens (`styles/`) |
| `tokens/` | Figma variables snapshot → W3C design tokens → CSS (`npm run tokens`) |
| `app/`, `docs/`, `content/` | The docs site, the demos and the component examples |
| `design/` | Principles, vocabulary, voice, foundations, motion, component docs, Figma-to-code parity and the agent test |
| `skills/countersign/` | The Claude skill |
| `tests/`, `e2e/` | Unit and browser tests |
| `examples/` | The AI SDK example (`npm run example:ai-sdk`, no API key) |

## Generated files

Don't edit these by hand:

- `DESIGN.md`, `public/DESIGN.md`, `public/md/` and the skill's references: edit `design/DESIGN.template.md` or the sources, then run `npm run design-md`.
- `registry.json` and `public/r/`: run `npm run registry:build`.
- `design/Components.md` and `tokens/component-docs.json`: edit `scripts/component_spec.py`, then run it.
- `design/Recording/`: run `node scripts/record-flows.mjs` with the site on port 3100 (needs ffmpeg).

## Rules

- Shipped code uses permissive licences only. The full rule is in [THIRD PARTY NOTICES.md](THIRD%20PARTY%20NOTICES.md).
- Example data is fictional.
- The Figma library is a private file. The sheets in `design/screenshots/parity/` show every component, Figma beside code, in both themes.
- Releases follow the [release checklist](design/Release%20Checklist.md).

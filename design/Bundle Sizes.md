# Bundle Sizes

Gzipped size of each `@countersign` registry item, measured on 2026-12-07 by `node scripts/bundle-size.mjs` (rolldown 1.3.4, minified ESM, gzip level 9).

- **Source:** the files shadcn copies into your project for this item alone (TypeScript, not minified).
- **Own (min + gz):** the item plus its registry dependencies, minified, with every npm package external. What Countersign itself adds.
- **With npm deps (min + gz):** the same plus its npm dependencies (Radix, Lucide icons used, cva, clsx, tailwind-merge), with only React external. Roughly what the item adds to a page on its own; shared dependencies are paid once per page.

The CSS (`tokens`) is the full token file; Tailwind adds the utility classes your components use on top.

**About 9 kB of every "with npm deps" figure is `tailwind-merge`** (inside `utils`). It stays (decision 2026-12-03): almost every shadcn project already has it for its own `cn()`, so for most users the real extra cost is close to zero, and swapping it for plain `clsx` would make class overrides from consumers unreliable.

| Item | Source (gz) | Own (min + gz) | With npm deps (min + gz) |
|---|---|---|---|
| `tokens` | 5.4 kB | — | — |
| `utils` | 2.0 kB | 1.0 kB | 10.0 kB |
| `decision` | 3.1 kB | 2.2 kB | 2.2 kB |
| `glyph` | 3.7 kB | 2.7 kB | 11.9 kB |
| `countersign-stroke` | 1.8 kB | 1.2 kB | 10.2 kB |
| `button` | 1.8 kB | 1.3 kB | 12.1 kB |
| `input` | 1.6 kB | 1.1 kB | 10.1 kB |
| `select` | 2.1 kB | 2.0 kB | 40.8 kB |
| `checkbox` | 1.6 kB | 1.3 kB | 17.4 kB |
| `tabs` | 1.2 kB | 0.9 kB | 18.5 kB |
| `data-table` | 3.6 kB | 5.0 kB | 15.7 kB |
| `dialog` | 1.7 kB | 2.1 kB | 26.2 kB |
| `side-drawer` | 1.5 kB | 2.2 kB | 21.6 kB |
| `tooltip` | 0.7 kB | 0.7 kB | 27.7 kB |
| `toast` | 1.5 kB | 4.2 kB | 26.3 kB |
| `badge` | 0.9 kB | 0.8 kB | 9.8 kB |
| `card` | 0.8 kB | 0.6 kB | 9.7 kB |
| `decision-badge` | 1.1 kB | 4.1 kB | 13.2 kB |
| `decision-timeline` | 6.3 kB | 8.0 kB | 18.9 kB |
| `explanation-card` | 2.2 kB | 5.1 kB | 14.2 kB |
| `review-panel` | 5.9 kB | 8.8 kB | 25.5 kB |
| `tool-call-card` | 2.5 kB | 6.0 kB | 25.6 kB |
| `confidence-indicator` | 1.0 kB | 0.8 kB | 9.8 kB |
| `data-freshness` | 1.4 kB | 1.6 kB | 10.6 kB |
| `run-status-banner` | 1.7 kB | 4.6 kB | 15.5 kB |
| `outage-state` | 1.0 kB | 3.0 kB | 12.1 kB |
| `diff-view` | 1.8 kB | 5.3 kB | 14.4 kB |
| `preflight-check` | 3.1 kB | 5.1 kB | 15.9 kB |
| `metric-tile` | 1.2 kB | 1.1 kB | 10.2 kB |

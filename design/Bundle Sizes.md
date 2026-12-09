# Bundle Sizes

Gzipped size of each `@countersign` registry item, measured on 2026-12-09 by `node scripts/bundle-size.mjs` (rolldown 1.3.4, minified ESM, gzip level 9).

- **Source:** the files shadcn copies into your project for this item alone (TypeScript, not minified).
- **Own (min + gz):** the item plus its registry dependencies, minified, with every npm package external. What Countersign itself adds.
- **With npm deps (min + gz):** the same plus its npm dependencies (Radix, Lucide icons used, cva, clsx, tailwind-merge), with only React external. Roughly what the item adds to a page on its own; shared dependencies are paid once per page.

The CSS (`tokens`) is the full token file; Tailwind adds the utility classes your components use on top.

**About 9 kB of every "with npm deps" figure is `tailwind-merge`** (inside `utils`). It stays: almost every shadcn project already has it for its own `cn()`, so for most users the real extra cost is close to zero, and swapping it for plain `clsx` would make class overrides from consumers unreliable.

| Item | Source (gz) | Own (min + gz) | With npm deps (min + gz) |
|---|---|---|---|
| `tokens` | 5.4 kB | — | — |
| `utils` | 2.3 kB | 1.1 kB | 10.1 kB |
| `decision` | 3.4 kB | 2.3 kB | 2.3 kB |
| `glyph` | 3.9 kB | 2.9 kB | 12.0 kB |
| `countersign-stroke` | 2.1 kB | 1.4 kB | 10.5 kB |
| `button` | 1.8 kB | 1.3 kB | 12.1 kB |
| `input` | 1.6 kB | 1.1 kB | 10.1 kB |
| `select` | 2.2 kB | 2.1 kB | 40.9 kB |
| `checkbox` | 1.6 kB | 1.3 kB | 17.4 kB |
| `tabs` | 1.2 kB | 0.9 kB | 18.5 kB |
| `data-table` | 3.6 kB | 5.3 kB | 16.0 kB |
| `dialog` | 1.8 kB | 2.1 kB | 26.2 kB |
| `side-drawer` | 1.6 kB | 2.3 kB | 21.8 kB |
| `tooltip` | 0.9 kB | 0.7 kB | 27.7 kB |
| `toast` | 1.6 kB | 4.4 kB | 26.5 kB |
| `badge` | 0.9 kB | 0.9 kB | 9.9 kB |
| `card` | 0.8 kB | 0.6 kB | 9.7 kB |
| `decision-badge` | 1.1 kB | 4.3 kB | 13.5 kB |
| `decision-timeline` | 6.3 kB | 8.4 kB | 19.4 kB |
| `explanation-card` | 2.2 kB | 5.5 kB | 14.6 kB |
| `review-panel` | 5.9 kB | 9.2 kB | 26.0 kB |
| `review` | 11.9 kB | 5.4 kB | 5.4 kB |
| `review-ai-sdk` | 2.0 kB | 3.6 kB | 3.6 kB |
| `sign-off-panel` | 8.3 kB | 10.9 kB | 21.8 kB |
| `review-group` | 8.9 kB | 7.5 kB | 7.5 kB |
| `group-review-panel` | 6.4 kB | 10.8 kB | 27.0 kB |
| `review-permission` | 9.6 kB | 6.5 kB | 6.5 kB |
| `review-undo` | 4.0 kB | 5.3 kB | 5.3 kB |
| `review-receipt` | 3.8 kB | 4.5 kB | 4.5 kB |
| `review-langgraph` | 1.9 kB | 2.0 kB | 192.4 kB |
| `permission-panel` | 5.7 kB | 8.3 kB | 19.2 kB |
| `receipt` | 3.9 kB | 11.1 kB | 21.9 kB |
| `review-desk` | 6.8 kB | 10.9 kB | 36.4 kB |
| `app-theme` | 1.2 kB | — | — |
| `tool-call-card` | 2.5 kB | 6.3 kB | 25.9 kB |
| `confidence-indicator` | 1.0 kB | 0.8 kB | 9.8 kB |
| `data-freshness` | 1.4 kB | 1.7 kB | 10.7 kB |
| `run-status-banner` | 1.7 kB | 4.8 kB | 15.7 kB |
| `outage-state` | 1.0 kB | 3.1 kB | 12.3 kB |
| `diff-view` | 1.8 kB | 5.7 kB | 14.7 kB |
| `preflight-check` | 3.1 kB | 5.2 kB | 16.1 kB |
| `metric-tile` | 1.2 kB | 1.3 kB | 10.3 kB |

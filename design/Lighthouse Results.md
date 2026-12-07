# Lighthouse Results

Local run of Lighthouse 13.6.0 against the production build (`npm run build && npm start`, http://localhost:3100) on 2026-12-07, headless Chrome. Mobile uses Lighthouse's default mobile emulation (simulated throttling); desktop uses its desktop preset. One run per row, so expect a few points of variance in Performance between runs. Command: `npm run lighthouse`.

| Page | Form factor | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 100 | 100 | 100 | 100 | 0.9 s | 0.9 s | 40 ms | 0 |
| `/` | desktop | 100 | 100 | 100 | 100 | 0.2 s | 0.2 s | 0 ms | 0 |
| `/components/review-panel` | mobile | 100 | 100 | 100 | 100 | 0.9 s | 0.9 s | 40 ms | 0 |
| `/components/review-panel` | desktop | 100 | 100 | 100 | 100 | 0.2 s | 0.2 s | 0 ms | 0 |
| `/demos/copilot` | mobile | 100 | 100 | 100 | 100 | 0.9 s | 0.9 s | 40 ms | 0 |
| `/demos/copilot` | desktop | 100 | 100 | 100 | 100 | 0.2 s | 0.2 s | 0 ms | 0 |
| `/demos/trading` | mobile | 100 | 100 | 100 | 100 | 0.9 s | 0.9 s | 40 ms | 0 |
| `/demos/trading` | desktop | 100 | 100 | 100 | 100 | 0.2 s | 0.2 s | 0 ms | 0 |

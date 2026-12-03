# Agent test data

Raw data for the agent test: can a coding agent build a trust UI better with Countersign than without it? The plans are in `design/Agent Test Plan.md` (briefs 1–3, frozen at the first run) and `design/Agent Test Held-Out Plan.md` (brief 4 and rubric v2). The write-up is `design/Agent Test Results.md`. All data is fictional.

## Layout

```
design/agent-test/
  <brief>-<condition>-<run>/      one folder per scored run, e.g. trading-C-2
    prompt.txt                    the exact prompt the session got (brief + common instructions + condition line)
    session.json                  the Claude Code CLI's JSON result: final message, turns, duration, permission denials,
                                  the CLI's cost estimate. Local paths are redacted to $AGENT_TEST_DIR and <user>.
    score.json                    the automated scores: build, axe, static metrics, page checks (`checks`; held-out runs
                                  also `checksV2`), the screenshot name
    src/                          a copy of the files the agent wrote (registry files it installed unchanged are left out)
  manual.json                     blind manual scores, rubric v1 (first run and re-test), with a note per run
  manual-v2.json                  rubric v2: held-out runs, plus a post-hoc copy of the v1 runs for the sensitivity table
                                  (the 2 changed scores say why); the v1 scores of record stay in manual.json
  blind-mapping.json              the random codes the screenshots were scored under, and the seeds
  invalid-harness-attempt/        the first launch, which ran 6 baseline sessions instead of 18 (a shell bug). Kept, not scored
```

Run ids: `<brief>` is `trading`, `email`, `deploy` or `support` (held-out); `<condition>` is A (brief only), B (+ DESIGN.md) or C (+ the skill and the `@countersign` registry); `<run>` is `1`, `2`, or `r1`, `r2` for the condition C re-test after the fixes.

Screenshots: `design/screenshots/agent-test/<BriefName>Condition<C><n>.png` (PositionLimit, BulkEmail, DeployMigration, TicketClose; re-tests as `ConditionCRetest<n>`), plus the side-by-side and before/after images.

## Rerunning the scorer

The scorer needs the run's app folder, which lives outside the repository (`$AGENT_TEST_DIR/runs/<id>/`). To score again from this data alone, rebuild that folder from the template and the run's `src/`.

1. **Template** (the same for every run): `npx create-next-app@16.4.6` with TypeScript, Tailwind CSS and the App Router, then `npm install geist clsx tailwind-merge class-variance-authority radix-ui lucide-react shadcn@4.23.1`. Empty `app/page.tsx`, Tailwind-only `app/globals.css` (details in the first plan, "Environment and isolation").
2. **The run:** copy the template to `$AGENT_TEST_DIR/runs/<id>/`, then copy `design/agent-test/<id>/src/` over it. For a C run, first install what it used from the local registry: start the docs site (`npm run docs`, port 3100), then `npx shadcn add @countersign/<item>` for each component the run imports from `@/components/ui/`.
3. **Score:**
   ```
   node scripts/agent-test/score.mjs "$AGENT_TEST_DIR/runs/<id>" <id> [port]      # default port 3300
   ```
   It builds the app, serves it, screenshots `/` at 1440 × 1000 (dark, reduced motion), runs axe and the page checks (`checks.js`) and the static checks, and writes `score.json`, `src/` and the screenshot. Scoring the same files again gives the same scores, except that timings vary.
4. **Tables:**
   ```
   node scripts/agent-test/report.mjs <ids…>                  # rubric v1, manual.json
   node scripts/agent-test/report.mjs --rubric v2 <ids…>      # rubric v2 (6a recomputed from score.json), manual-v2.json
   ```
5. **Images:** `python3 -I scripts/agent-test/side_by_side.py <BriefName> <run> [--before-after]`.

To run new sessions: `AGENT_TEST_DIR=<folder with template/> bash scripts/agent-test/waves.sh [retest|heldout]` (use bash: zsh doesn't split the run ids). It needs the Claude Code CLI signed in, and the docs site on :3100 for condition C.

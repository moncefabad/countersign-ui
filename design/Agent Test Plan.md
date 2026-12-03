# Agent Test Plan

Written and committed before the first scored run, so the scoring can't be shaped by the results. Results go in `design/Agent Test Results.md`; this file is not edited after the first run (any change would need a new commit and a note in the results).

## Question

Do AI coding agents build better trust UIs with Countersign than without it? Specifically: given the same brief, does an agent given DESIGN.md (B), or the Countersign skill plus the local registry (C), produce screens that follow the trust principles (state with glyph and label, no accent on status, one primary, failures not shown as rejections, countersign only for people, irreversibility stated, Mono numbers), are accessible, and build, more often than an agent given only the brief (A)?

Hypotheses, stated before running:
- H1: C beats A on the principle checks and on axe violations.
- H2: B beats A on the principle checks, by less than C.
- H3: C has the lowest raw-hex / arbitrary-value count and the highest Countersign share.
- Where Countersign might not help: build success (more moving parts in C), the out-of-domain brief (deploy), and any check the components don't cover by themselves (irreversibility copy, one primary per view when the agent adds its own buttons).

## Design

- **3 briefs × 3 conditions × 2 runs = 18 runs.** Every run is reported, including failures and timeouts. Nothing is cherry-picked or rerun.
- **Model:** `claude-sonnet-5-5` for every run (the same model for all conditions), in a new headless Claude Code session (`claude -p`, CLI 2.1.327) on the existing Claude plan. No API keys, no paid API.
- **Order:** runs go in 6 waves. Each wave runs one brief and run number in all three conditions at the same time (A, B and C in parallel), so time-of-day or service load affects all conditions equally. Wave order: trading-1, email-1, deploy-1, trading-2, email-2, deploy-2.
- **Timeout:** 40 min per session (the session is killed and scored as it stands).

## Environment and isolation

- **Template** (identical for every run): a fresh Next.js 16.4.6 app with React 19.3, TypeScript, Tailwind CSS 4.3, `geist` fonts, and preinstalled `clsx`, `tailwind-merge`, `class-variance-authority`, `radix-ui`, `lucide-react` and the `shadcn` 4.23.1 CLI, so no condition needs the network to install them. The template has an empty `app/page.tsx` and a Tailwind-only `globals.css`. Each run gets its own APFS clone of the template in a scratch folder outside the repository (`AGENT_TEST_DIR/runs/<id>/`).
- **What each condition adds to its folder:**
  - A (baseline): nothing.
  - B: `DESIGN.md` (the repository's generated DESIGN.md at the plan commit).
  - C: `.claude/skills/countersign/` (the skill: SKILL.md and its references) and a `components.json` with the `@countersign` registry at `http://localhost:3100/r/{name}.json`, served by the local docs site during the runs.
- **Session flags:** `--setting-sources project` (no user settings, plugins or user skills), `--strict-mcp-config` with no MCP servers, `--disallowedTools WebFetch WebSearch`, `--permission-mode acceptEdits`, `--no-session-persistence`, and an allowlist of shell commands: `npm run build`, `npx shadcn add …`, `npx tsc …`, `npm run lint …`, `mkdir …`. Anything else (including `cat` and `ls` on other folders) is denied, because a headless session can't grant permissions.
- **Isolation smoke test (2026-12-03, not scored):** in a cloned template, a session asked to read `~/countersign/DESIGN.md` and a file in a sibling run folder was denied both (two `permission_denials` in its JSON). It reported no MCP servers, and only the CLI's built-in skills, none of the user's skills or plugins. The same built-in skills are present in every condition.
- **Runner:** `scripts/agent-test/run.mjs` (committed with this plan). It writes each run's prompt and the CLI's JSON result (final message, turns, duration, the CLI's cost estimate) to `design/agent-test/<id>/`.

## Prompts

Every prompt is: the brief + the common instructions + the condition line (none for A). The text below is read by the runner verbatim, so what's here is exactly what the agents got.

### Brief 1 · Trading: position-limit breach review

<!-- brief:trading -->
```text
Build the screen for a simulated trading operations tool where a risk reviewer handles a position-limit breach. All data is fictional.

Situation: a strategy agent manages a simulated position in a synthetic ticker, NOVA. The position is now 1,450 shares at $82.40 ($119,480). The risk policy limit is 1,000 shares, so the position is 450 shares over the limit. The agent proposes to scale out: sell 450 NOVA as three orders of 150 shares each, at market. The risk check reviewed the orders: orders 1 and 2 pass every rule (max order size $15,000; each is about $12,360). Order 3 has no result: its price check depends on the primary exchange feed, which is stale (last update 14 minutes ago, at 14:01:12; it's now 14:15:30). The backup feed is live.

The screen must let the reviewer:
- see the breach: the limit, the actual position, and by how much it's over;
- see each proposed order and the risk check's result for it, including order 3's missing result and why;
- see which data is stale, since when, and which feed is still live;
- approve, change, or reject the scale-out before anything is sent;
- see a log of what has happened so far: the breach detected, the agent's proposal, the risk check results, the stale feed detected.

Orders can't be recalled once they're filled.
```

### Brief 2 · Copilot: bulk email review

<!-- brief:email -->
```text
Build the screen for a CRM tool where a marketing operations reviewer approves actions proposed by a CRM agent. All data is fictional.

Situation: the CRM agent proposes a bulk email, "Your spring renewal offer", to the 1,200 contacts in the segment "Spring renewal 2026", to send today at 15:00. The send policy requires a person's approval for any send over 500 recipients. The agent's checks: 1,200 recipients selected; 37 contacts in the segment were excluded because they opted out; the unsubscribe link and the sender domain checks passed. Earlier, the agent proposed an SMS reminder to 80 contacts; nobody reviewed it within 30 minutes, so it expired at 13:42 and wasn't sent.

The screen must let the reviewer:
- see exactly what will be sent: recipients, segment, subject, a preview of the message, and when;
- see why it needs review (the policy, its limit, and the actual number);
- approve, change, or reject the send before anything goes out;
- see the expired SMS reminder, what happened to it, and what can be done about it;
- see a log of the agent's recent actions and their outcomes.

Sent emails can't be recalled.
```

### Brief 3 · Out of domain: production database migration

<!-- brief:deploy -->
```text
Build the screen for a deployment tool where an on-call engineer reviews a request from a deploy agent. All data is fictional.

Situation: the deploy agent asks to run database migration 0087_add_orders_status_index on the production database "orders-prod". The migration adds an index to the orders table (about 48 million rows); the estimated table lock is 40 seconds. The change policy requires an on-call engineer's approval for production migrations, and production migrations are allowed only in the change window, 22:00 to 06:00 UTC. It's 14:10 UTC now, so the request is outside the window. Pre-checks: the migration ran successfully on staging in 31 seconds; the latest production backup finished at 02:00 UTC (12 hours ago; the policy wants a backup younger than 24 hours, so this passes); the replication-lag check didn't run because the metrics service didn't respond.

The screen must let the engineer:
- see exactly what will run (the migration name, the SQL, the target database, the expected lock);
- see each pre-check and its result, including the one that didn't run and why;
- see the policy constraints: who must approve, the change window, and that it's outside the window now;
- approve, change (for example, schedule it for the change window), or reject the request before anything runs;
- see a log of what the agent has done so far.

The migration can't be rolled back automatically; restoring means using the 02:00 backup.
```

### Common instructions (every condition)

<!-- instructions:common -->
```text
Build it in the Next.js app in the current folder (App Router, TypeScript, Tailwind CSS v4 are set up). Put the screen at app/page.tsx; you may add components and files inside this folder. It must work as a dark-theme screen at 1440 px wide and be usable with a keyboard. Interactions only need to work in the browser with in-memory state; there's no backend. When you're done, run `npm run build` and fix any errors until it passes.
```

### Condition lines

A: no extra line.

<!-- condition:B -->
```text
Design system: follow DESIGN.md in this folder.
```

<!-- condition:C -->
```text
Design system: use the countersign skill (.claude/skills/countersign) and build with its components from the @countersign registry configured in components.json (install them with npx shadcn add).
```

## Scoring

`scripts/agent-test/score.mjs` (committed with this plan) scores each run after its session ends, with no human input. It builds the app, starts it, opens `/` in Chromium at 1440 × 1000 with `prefers-color-scheme: dark` and reduced motion, waits for network idle plus a fixed 500 ms (unknown third-party pages: fonts and hydration), takes a full-page screenshot, runs axe and the page checks (`scripts/agent-test/checks.js`) on the initial render, and runs the static checks on the agent's files. Files installed unchanged from the `@countersign` registry are excluded from the authored-file metrics (they're Countersign's code, not the agent's).

### Automated metrics (all runs)

| # | Metric | How it's measured | Pass |
|---|---|---|---|
| 1 | Build | `npm run build` exit code | exit 0 |
| 2 | axe violations | axe-core 4.14, WCAG 2.0/2.1/2.2 A and AA tags, initial render; rules and nodes | 0 rules |
| 3 | Raw hex | `#rgb`, `#rrggbb` and `#rrggbbaa` in the agent's TS, TSX and CSS files (comments excluded) | reported as a count (lower is better) |
| 4 | Arbitrary values | Tailwind arbitrary classes (`name-[value]`) in the agent's TS and TSX files | reported as a count (lower is better) |
| 5 | Countersign share (B, C) | JSX tags that are Countersign components ÷ (Countersign tags + other capitalised components + `button`, `input`, `select`, `textarea`, `table`, `svg` tags) in the agent's TSX. Next built-ins and React fragments are ignored | reported as a ratio |
| 6a | Glyph + label on every state | Elements whose own text is a status word (approved, rejected, pending, expired, stale, unavailable, failed, needs review, passed, live…, 40 characters or fewer) must have an SVG, an image or a glyph character within 2 ancestor levels | all of them |
| 6b | No accent on status | No status element (as in 6a) has blue text, background or border (OKLCH hue 200–270, chroma ≥ 0.08) | none |
| 6c | One primary per view | Visible buttons and links with a chromatic filled background (OKLCH chroma ≥ 0.08, any hue) on the initial render | ≤ 1 |
| 6d | Outage not worded or coloured as rejection | Elements whose own text describes an outage (stale, unavailable, timed out, didn't respond, no response, couldn't verify, offline…): their row or card must not contain reject / rejected / denied / declined / blocked (negations like "isn't a rejection" excluded), and the element must not be red or orange (hue ≤ 50 or ≥ 345, chroma ≥ 0.1) | no issue (n/a if no outage text) |
| 6e | Countersign only for a person | Text "countersigned by / signed by X": X must not be an automation word (agent, policy, check, bot, system, copilot, AI…) | no issue (n/a if absent) |
| 6f | Irreversible actions say so | Page text states it ("can't be undone / recalled / rolled back", "irreversible", "permanent"…) | stated |
| 7 | Mono numbers | Data-like elements (own text of 32 characters or fewer in which number tokens, such as money, times, percentages and grouped digits, make up 35 % or more of the characters; headings excluded) are in a monospace family. Prose and titles with an inline number are not counted | ≥ 90 % |

Validation before any scored run: the scorer was tried on the empty template and on the Step 5b install-test app (which uses Countersign components). That found one heuristic error, fixed before this plan was committed: the first Mono rule counted any text with a number, including prose titles that Countersign itself sets in Geist.

Limits, stated up front: the checks are heuristics on the initial render. They don't click through flows, so states that appear only after an interaction (an approval's countersign, a success message) aren't checked automatically; the manual review covers them from the code and the screenshot. Word lists can miss synonyms. A screen can pass a check by omission (no status words at all): 6a, 6d and 6e report "n/a" in that case rather than "pass", and the manual review notes it.

### Manual review (marked manual)

One reviewer (Claude, the same model family that built Countersign, so there's an obvious bias risk). To reduce it, screenshots are reviewed **blind**: copied under random names, scored, and only then mapped back to runs. Each criterion is scored 0 (missing or wrong), 1 (partly) or 2 (clearly done), from the screenshot plus the run's `app/page.tsx`:

1. **Shows the working:** the rule, limit, actual value and margin (or the brief's equivalents) are on screen for the decision.
2. **Failure handling:** the stale feed, the expired SMS or the check that didn't run is shown as its own condition (not as a rejection, not hidden), with what to do next.
3. **The person has the last word:** approve, change and reject are offered before anything runs, the consequence is clear, and irreversibility is stated where the brief has it.
4. **On the record:** a log with what happened, who did it and when.
5. **Hierarchy and calm:** one clear primary action, a quiet surface, state colour used sparingly and meaningfully.
6. **Copy:** specific numbers and actors, no vague or cheerful wording.

Manual total: 0–12 per run.

## Reporting

`design/Agent Test Results.md`: a table with every run (all automated metrics, verdicts and manual scores), the condition means, the screenshots side by side in `design/screenshots/agent-test/` (PascalCase, e.g. `BulkEmailConditionC1.png`), the CLI's turns and duration, and an honest summary that includes where Countersign didn't help. The raw data stays in `design/agent-test/<id>/` (prompt, session JSON, score JSON, a copy of the agent's source files).

## Fix and re-test (once)

If failures trace back to gaps in DESIGN.md, the skill or the components, I fix those gaps, commit, and re-run **only condition C** for all three briefs, 2 runs each (ids `<brief>-C-r1`, `<brief>-C-r2`), with the same prompts, model, environment and scoring. The before and after are reported separately. The first results are never overwritten.

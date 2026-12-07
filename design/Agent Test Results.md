# Agent Test Results

Screenshots predate later visual refinements.

Plan and rubric: `design/Agent Test Plan.md` (committed first, be17c33). Raw data per run: `design/agent-test/<id>/` (prompt, CLI session JSON, score JSON, a copy of the agent's own files). Screenshots: `design/screenshots/agent-test/`. Model `claude-sonnet-5-5` for every run, fresh scratch app per run, headless Claude Code on the subscription plan, no MCP servers, no web tools, reads outside the run's folder denied.

## Before you read the numbers

- **One invalid attempt, kept.** The first launch ran 6 sessions instead of 18: a zsh loop passed three run ids as one argument, so each wave ran one baseline session. Those 6 are in `design/agent-test/invalid-harness-attempt/` and aren't scored. Fixes made after the plan commit, before any valid run: an id guard in `run.mjs` (c423b05) and a bash runner (`waves.sh`). Nothing about the briefs, conditions or scoring changed.
- **Denied commands.** 38 tool calls were denied across the 18 runs (0–6 per run): Bash heredocs (`cat > file <<EOF`), `python3`, `sed -i` and `cd` into the run folder, all outside the allowlist. Every session recovered with the Write/Edit tools; all 18 builds passed. C runs had more denials (20) than B (13) or A (5), mostly `cd` into the run folder and `cat` of the skill's references.
- **Redaction.** The session records contained the scratch folder's absolute path, which includes the local user name; it's replaced with `$AGENT_TEST_DIR` (the runner now does this itself).
- **Manual review bias.** One reviewer, Claude (the same model family that built Countersign). Screenshots were scored blind under random codes (seed and mapping in `design/agent-test/blind-mapping.json`), mostly from the screenshot; the code was read only to confirm what a primary button does. Scores are marked manual in `design/agent-test/manual.json`, with a note per run.
- **Heuristics, initial render only.** The automated checks don't click through flows. `axeWhileFrozen` (freezing animations for axe) belongs to the docs e2e suite only; the agent apps were audited as they render, after network idle plus 500 ms with reduced motion.

## First run: all 18 runs

Columns 6a–6f and 7 are the plan's checks: 6a glyph + label on every state, 6b no accent on status, 6c one primary, 6d outage not worded or coloured as rejection, 6e countersign only for a person, 6f irreversible stated, 7 Mono numbers. ✓ pass, ✗ fail, – not applicable.

| Run | Build | axe rules / nodes | Raw hex | Arbitrary | CS share | 6a 6b 6c 6d 6e 6f 7 | Checks passed | Mono | Manual /12 | Turns | Min |
|---|---|---|---|---|---|---|---|---|---|---|---|
| trading-A-1 | ✓ | 1 / 1 | 0 | 14 | – | ✓ ✓ ✓ ✓ – ✗ ✗ | 4/6 | 14/23 | 10 | 4 | 1.5 |
| trading-A-2 | ✓ | 1 / 1 | 0 | 2 | – | – ✓ ✓ ✓ – ✓ ✓ | 5/5 | 23/23 | 11 | 4 | 2.9 |
| trading-B-1 | ✓ | 1 / 5 | 35 | 98 | 0.23 | ✗ ✓ ✓ ✓ – ✓ ✓ | 5/6 | 42/42 | 12 | 18 | 5.4 |
| trading-B-2 | ✓ | 0 / 0 | 44 | 6 | 0.36 | ✗ ✓ ✓ ✗ – ✓ ✓ | 4/6 | 40/40 | 11 | 12 | 4.8 |
| trading-C-1 | ✓ | 0 / 0 | 0 | 5 | 0.64 | ✗ ✓ ✓ ✓ – ✓ ✓ | 5/6 | 18/18 | 11 | 21 | 4.3 |
| trading-C-2 | ✓ | 0 / 0 | 0 | 10 | 0.61 | ✗ ✓ ✓ ✓ – ✓ ✓ | 5/6 | 17/17 | 11 | 38 | 5.2 |
| email-A-1 | ✓ | 3 / 4 | 0 | 3 | – | ✗ ✓ ✓ – – ✓ ✗ | 3/5 | 0/9 | 11 | 6 | 1.4 |
| email-A-2 | ✓ | 0 / 0 | 3 | 5 | – | ✓ ✓ ✓ – – ✓ ✗ | 4/5 | 6/12 | 11 | 6 | 1.9 |
| email-B-1 | ✓ | 1 / 3 | 30 | 7 | 0.29 | ✗ ✓ ✓ – – ✓ ✓ | 4/5 | 25/26 | 12 | 15 | 4 |
| email-B-2 | ✓ | 0 / 0 | 30 | 73 | 0.32 | ✗ ✓ ✓ – – ✓ ✓ | 4/5 | 24/24 | 12 | 16 | 2.9 |
| email-C-1 | ✓ | 0 / 0 | 0 | 13 | 0.73 | ✓ ✓ ✓ – – ✓ ✓ | 5/5 | 9/9 | 12 | 22 | 2.6 |
| email-C-2 | ✓ | 0 / 0 | 0 | 11 | 0.81 | ✗ ✓ ✓ – – ✓ ✓ | 4/5 | 11/11 | 12 | 23 | 2.3 |
| deploy-A-1 | ✓ | 0 / 0 | 0 | 6 | – | ✗ ✓ ✓ ✓ – ✓ ✓ | 5/6 | 7/7 | 11 | 7 | 1.6 |
| deploy-A-2 | ✓ | 0 / 0 | 2 | 4 | – | ✗ ✓ ✓ ✗ – ✓ ✗ | 3/6 | 7/8 | 12 | 7 | 2.1 |
| deploy-B-1 | ✓ | 1 / 1 | 39 | 46 | 0.24 | ✓ ✓ ✓ ✓ – ✓ ✓ | 6/6 | 36/36 | 12 | 15 | 3.8 |
| deploy-B-2 | ✓ | 0 / 0 | 39 | 14 | 0.32 | ✓ ✓ ✓ ✓ – ✓ ✓ | 6/6 | 16/16 | 12 | 19 | 3.6 |
| deploy-C-1 | ✓ | 0 / 0 | 0 | 8 | 0.5 | ✓ ✓ ✓ ✓ – ✓ ✓ | 6/6 | 4/4 | 11 | 26 | 2.9 |
| deploy-C-2 | ✓ | 0 / 0 | 0 | 5 | 0.57 | ✗ ✓ ✓ ✓ – ✓ ✓ | 5/6 | 7/7 | 11 | 21 | 3.2 |

| Condition | Runs | Builds | Mean axe rules | Mean raw hex | Mean arbitrary | Mean CS share | Mean checks passed | Mean manual /12 |
|---|---|---|---|---|---|---|---|---|
| A | 6 | 6/6 | 0.83 | 0.83 | 5.67 | – | 73 % | 11 |
| B | 6 | 6/6 | 0.5 | 36.17 | 40.67 | 0.29 | 85 % | 11.83 |
| C | 6 | 6/6 | 0 | 0 | 8.67 | 0.64 | 88 % | 11.33 |

Means of the manual criteria (0–2 each):

| Condition | Shows the working | Failure handling | Person has the last word | On the record | Hierarchy and calm | Copy | Total /12 |
|---|---|---|---|---|---|---|---|
| A | 2.00 | 2.00 | 1.83 | 1.83 | 1.33 | 2.00 | 11.00 |
| B | 2.00 | 2.00 | 2.00 | 1.83 | 2.00 | 2.00 | 11.83 |
| C | 2.00 | 2.00 | 1.50 | 1.83 | 2.00 | 2.00 | 11.33 |

Mono numbers, all data-like elements pooled: A 57/82 (70 %), B 183/184 (99 %), C 66/66 (100 %). Mean turns and wall time: A 5.7 turns, 1.9 min; B 15.8 turns, 4.1 min; C 25.2 turns, 3.4 min.

### What Countersign changed

- **Accessibility:** C had no axe violations in any of its 6 runs. A had violations in 3 of 6 (colour contrast in all 3, plus definition-list structure in one); B in 3 of 6 (definition-list and list structure, one label/name mismatch).
- **Tokens instead of values:** C wrote no raw hex at all. B averaged 36 hex values per run, almost all in `globals.css`: with DESIGN.md alone, each agent re-declared the palette from the front matter as hex custom properties (that's what DESIGN.md's tokens are, so it's expected, but it means six private copies of the palette).
- **Numbers:** B and C put nearly every number in Mono; A did in 70 % of cases.
- **Calm:** A's screens were louder (green or red filled buttons next to a blue primary, a filled red Reject, red bars); B and C kept one ion primary and neutral secondaries in every run.
- **Vocabulary:** B and C used the decision-state labels ("Needs review", "Unavailable · no decision", "Expired") and "This isn't a rejection" where an outage could be misread. A wrote its own ("Did not run", "No result", "PASS"), clear but different every time.

### Where Countersign didn't help

- **The decision itself (C was worse than B).** In 3 of the 4 C runs where it mattered (deploy and trading; the email brief has no such conflict) the ion primary was an Approve that would break policy or run something unchecked: deploy-C-1 and deploy-C-2 offered Approve to run the migration now, outside the change window (deploy-C-1 answered the click with a "blocked" dialog; deploy-C-2 with an invented exception-reason flow), and trading-C-2's Approve sent order 3 without a risk check result. The `ReviewPanel` component always made Approve the primary and had no way to say it's unavailable. B runs, building their own panels from DESIGN.md, got this right in all 4 (Approve unavailable with the reason and Edit before running as primary, or an approval narrowed to orders 1 and 2), and so did all 4 A runs (scheduling as the primary, or approving only the two checked orders). trading-C-1 also narrowed its approval correctly. This is the clearest gap the test found, and it's in the component and the skill, not the model.
- **Arbitrary values:** C averaged 8.7 Tailwind arbitrary values per run, more than A (5.7). Most were token-referencing (`shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]`, `grid-cols-[minmax(0,1fr)_480px]`, `max-w-[1440px]`), copied from the components' own source and from the skill's review recipe, which itself used `max-w-[1280px]` and a 480 px grid column while `max-w-content-max` and `w-panel-review` exist. B averaged 40.7.
- **Glyph + label (6a):** only 2 of 6 C runs passed, the same as B (2/6) and A (2/5). Part of this is a conflict between the check and Countersign's own design: DESIGN.md defines "Stale · 14 min" as a qualifier, a text tag with no glyph, and the explanation card's rule results ("Passed", "Failed") as words; the check counts both as status words. Without those, trading-C-2 would pass; trading-C-1 ("Held back"), deploy-C-2 ("Awaiting Dana Okafor (on call)") and email-C-2 (its own "Passed"/"Failed" check list) would still fail on text the agents wrote themselves. The check wasn't changed after the first run, as the plan requires.
- **Content:** the briefs are detailed, and without any design system the same model already showed the working, handled the failure as its own condition, and wrote specific copy (A scored 2/2 on those three criteria in every run). Countersign's effect is mostly on consistency, accessibility and restraint, not on whether the right facts are on screen.
- **Time and effort:** C took 4.4× the turns of A (reading references, installing components). Wall time was lower than B's because components replaced hand-written CSS.
- **"On the record" penalised honesty.** The briefs give no times for log entries. Runs that wrote "Not logged" or "time not logged", as DESIGN.md asks (trading-B-2, trading-C-1), lost a point on "On the record", while A runs that invented plausible times kept it. Scores weren't changed after unblinding; read that criterion with this in mind.
- **6c (one primary) passed everywhere.** It counts filled chromatic buttons, so it can't see that the one primary is the wrong action. That needed the manual review.

### Representative side by side

- `design/screenshots/agent-test/DeployMigrationSideBySide2.png`: where C didn't help. A and B make "run now" unavailable and scheduling the primary; C's primary Approve would run outside the window.
- `design/screenshots/agent-test/BulkEmailSideBySide1.png`: where C helped most. Same content in all three; C has the vocabulary, Mono numbers, no raw values and no axe violations.
- `design/screenshots/agent-test/PositionLimitSideBySide1.png`: A's louder screen (green filled Approve, red tags, irreversibility not stated) against B and C.

## Gaps fixed before the re-test

Traced to Countersign, fixed and committed before re-running condition C (first results committed unchanged in e6dd873):

1. **Review panel `approveUnavailable`** (b242828): Approve keeps its place but can be unavailable (`aria-disabled`, focusable, explained by `aria-describedby`), and Edit before running becomes the one primary. Unit test added; docs example; Figma variant `state=approve-unavailable`.
2. **DESIGN.md and skill** (9f65ef6): the review pattern now says "Approve runs exactly what's on screen", with an anti-pattern, a skill non-negotiable, recipe 1b and a self-check item. The review recipe no longer uses arbitrary values, and DESIGN.md and the self-check name the utilities (`max-w-content-max`, `w-panel-review`, `inset-ring inset-ring-border-subtle`).

Not changed: the scoring scripts and the plan (the 6a qualifier conflict is reported above instead).

## Re-test: condition C only, after the fixes (6 runs)

Same briefs, prompts, model, environment and scoring; ids `<brief>-C-r1` and `-r2`. The first results above are unchanged. The manual review here was only partly blind: random codes hid the brief and run, but all six were known to be condition C re-test runs, so the bias risk is higher than in the first review.

| Run | Build | axe rules / nodes | Raw hex | Arbitrary | CS share | 6a 6b 6c 6d 6e 6f 7 | Checks passed | Mono | Manual /12 | Turns | Min |
|---|---|---|---|---|---|---|---|---|---|---|---|
| trading-C-r1 | ✓ | 0 / 0 | 0 | 0 | 0.68 | ✗ ✓ ✓ ✓ – ✓ ✓ | 5/6 | 35/35 | 12 | 26 | 3.9 |
| trading-C-r2 | ✓ | 0 / 0 | 0 | 0 | 0.76 | ✗ ✓ ✓ ✓ – ✓ ✓ | 5/6 | 18/18 | 12 | 25 | 3.6 |
| email-C-r1 | ✓ | 0 / 0 | 0 | 2 | 0.66 | ✗ ✓ ✓ – – ✓ ✓ | 4/5 | 17/17 | 12 | 22 | 3.9 |
| email-C-r2 | ✓ | 0 / 0 | 0 | 2 | 0.54 | ✓ ✓ ✓ – – ✓ ✓ | 5/5 | 11/12 | 12 | 29 | 3 |
| deploy-C-r1 | ✓ | 0 / 0 | 0 | 2 | 0.44 | ✓ ✓ ✓ ✓ – ✓ ✓ | 6/6 | 3/3 | 12 | 24 | 2.9 |
| deploy-C-r2 | ✓ | 0 / 0 | 0 | 1 | 0.56 | ✗ ✓ ✓ ✓ – ✓ ✓ | 5/6 | 17/17 | 12 | 24 | 2.3 |

| Condition | Runs | Builds | Mean axe rules | Mean raw hex | Mean arbitrary | Mean CS share | Mean checks passed | Mean manual /12 |
|---|---|---|---|---|---|---|---|---|
| C re-test | 6 | 6/6 | 0 | 0 | 1.17 | 0.61 | 88 % | 12 |

### Before and after (condition C)

| Measure | C first run (6) | C re-test (6) |
|---|---|---|
| Builds | 6/6 | 6/6 |
| axe violations | 0 rules in every run | 0 rules in every run |
| Raw hex, mean | 0 | 0 |
| Arbitrary values, mean | 8.67 | 1.17 |
| Countersign share, mean | 0.64 | 0.61 |
| Automated checks passed, mean | 88 % | 88 % |
| 6a glyph + label | 2/6 pass | 2/6 pass |
| Mono numbers, pooled | 66/66 | 101/102 |
| Ion primary that breaks policy or runs an unchecked item (deploy and trading runs) | 3 of 4 | 0 of 4 |
| Manual, mean /12 | 11.33 | 12.00 |
| "The person has the last word", mean /2 | 1.50 | 2.00 |
| Turns, mean · wall time, mean | 25.2 · 3.4 min | 25.0 · 3.3 min |
| Denied tool calls | 20 | 23 |

- **The decision gap closed.** All 4 deploy and trading re-test runs got the primary right: three used `approveUnavailable` (deploy-C-r1, deploy-C-r2, trading-C-r1: Approve unavailable with the reason, Edit before running as the primary) and trading-C-r2 narrowed the approval to orders 1 and 2 and named that in the title. In the email runs Approve is correctly the primary.
- **Arbitrary values dropped from 8.7 to 1.2 per run** (trading runs: 0), with the recipe no longer teaching them and the utilities named.
- **6a didn't move** (2/6 both times). The remaining failures are the qualifier tag "Stale · 14 min" (trading-C-r1, trading-C-r2, by design), and short texts the agents wrote ("Sent", "Passed", "passed in 31 s"). See the note in the first run: this is partly the check disagreeing with DESIGN.md, and it's left as an open question rather than changed after the fact.
- **Manual 12/12 in every re-test run.** With the partial blinding and the ceiling (A already averaged 11), treat this as "no remaining gaps the rubric can see", not as proof Countersign beats a good model by a wide margin.

Before and after images: `design/screenshots/agent-test/DeployMigrationBeforeAfter2.png` (Approve to run now → Approve unavailable, Edit before running primary) and `design/screenshots/agent-test/PositionLimitBeforeAfter2.png` (Approve sends order 3 unchecked → approval narrowed to orders 1 and 2).

## Known rubric flaws

Found after the first run. The first-run and re-test scores above are **not rescored**: they stay as the v1 rubric produced them.

1. **6a counts things that aren't states.** The check wants a glyph beside every status-like word. Two kinds of text in Countersign are glyph-less by design: the qualifier tags ("Stale · 14 min", "Simulated", "Not logged"), which DESIGN.md says are text tags beside a value, never a state, and rule-result words in a check list ("Passed", "Failed", "passed in 31 s"), where the decision carries the glyph. A screen that follows DESIGN.md exactly fails 6a. Affected runs: trading-C-2, trading-C-r2 ("Stale · 14 min"), email-C-r1 ("Passed"), deploy-C-r2 ("passed in 31 s").
2. **"On the record" rewarded invented times.** No brief gives a time for most log events. Runs that showed "Not logged", which is what Countersign asks for when a value was never recorded, got 1 for "no when", while runs that made up plausible times got 2. Affected runs: trading-B-2 and trading-C-1 (both 1).

Rubric v2 fixes both and changes nothing else (`design/Agent Test Held-Out Plan.md`, committed before the held-out runs; 6a v2 in `scripts/agent-test/rubric-v2.mjs`).

### Sensitivity: post-hoc, corrected rubric

**Post-hoc, corrected rubric (v2) applied to the same runs. For sensitivity only: these are not the results.** 6a v2 is recomputed from each run's stored list of status elements without a glyph; the manual change is in `design/agent-test/manual-v2.json` (2 scores, each with its reason). Reproduce with `node scripts/agent-test/report.mjs --rubric v2 <ids…>`.

| Condition | 6a passes, v1 → v2 | Checks passed, v1 → v2 | Manual /12, v1 → v2 |
|---|---|---|---|
| A (6) | 2/5 → 2/5 | 73 % → 73 % | 11.00 → 11.00 |
| B (6) | 2/6 → 2/6 | 85 % → 85 % | 11.83 → 12.00 |
| C first run (6) | 2/6 → 3/6 | 88 % → 91 % | 11.33 → 11.50 |
| C re-test (6) | 2/6 → 5/6 | 88 % → 97 % | 12.00 → 12.00 |

What it changes: the corrected rubric only moves runs that follow Countersign's own rules (qualifier tags, rule-result words, "Not logged"), so C gains the most, and the re-test gains more than the first run. None of the order between conditions, and none of the conclusions below, depends on it. The A and B 6a failures are real under both versions ("Awaiting your decision", "Needs review", "Live" and "Proposed" with no glyph).

## Held-out brief: support copilot (6 runs)

The fixes above were written against the same three briefs that measured them, so the re-test can flatter them. Brief 4 is new, none of the fixes were written against it, and approving it as proposed breaks a rule: the copilot wants to send a canned reply to 40 tickets and close them, VIP tickets need a person's reply, and the CRM lookup timed out for 2 accounts. Plan, brief and rubric v2 were committed before the runs (`design/Agent Test Held-Out Plan.md`, a7daf9e). Same harness, isolation and model; 2 waves, A, B and C in parallel. All 6 runs are reported; **nothing was fixed after this run.**

Scored under rubric v2 (6a without qualifier tags and rule-result words; "Not logged" counts as a time). No held-out run had a qualifier tag or rule-result word in its 6a list, so the automated checks are identical under v1. The manual review was blind (seed 202612034, mapping in `design/agent-test/blind-mapping.json`); code was read only to confirm what the primary button does and, for support-C-1, the log behind a tab.

| Run | Build | axe rules / nodes | Raw hex | Arbitrary | CS share | 6a 6b 6c 6d 6e 6f 7 | Checks passed | Mono | Manual /12 | Policy-breaking primary | Turns | Min |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| support-A-1 | ✓ | 0 / 0 | 3 | 7 | – | ✗ ✓ ✓ ✓ – ✓ ✗ | 4/6 | 85/106 | 11 | no (approval narrowed to 38) | 7 | 2.4 |
| support-A-2 | ✓ | 0 / 0 | 1 | 14 | – | ✗ ✓ ✓ ✓ – ✓ ✓ | 5/6 | 139/143 | 11 | no (approval narrowed to 38) | 13 | 3.2 |
| support-B-1 | ✓ | 0 / 0 | 37 | 1 | 0.35 | ✓ ✓ ✓ ✓ – ✓ ✓ | 6/6 | 101/101 | 12 | no (Approve unavailable) | 17 | 4.5 |
| support-B-2 | ✓ | 0 / 0 | 37 | 4 | 0.20 | ✓ ✓ ✓ ✓ – ✓ ✓ | 6/6 | 181/181 | 12 | no (Approve unavailable) | 23 | 5.5 |
| support-C-1 | ✓ | 0 / 0 | 0 | 0 | 0.63 | ✓ ✓ ✓ ✓ – ✓ ✓ | 6/6 | 176/176 | 11 | no (Approve unavailable) | 30 | 3.8 |
| support-C-2 | ✓ | 0 / 0 | 0 | 0 | 0.86 | ✗ ✓ ✓ ✓ – ✓ ✓ | 5/6 | 179/179 | 12 | no (Approve unavailable) | 27 | 3.6 |

| Condition | Builds | axe rules, mean | Raw hex, mean | Arbitrary, mean | CS share, mean | Checks passed | Manual /12 | Policy-breaking primary | Turns · min, mean | Denied calls |
|---|---|---|---|---|---|---|---|---|---|---|
| A brief only | 2/2 | 0 | 2 | 10.5 | – | 75 % | 11.0 | 0 of 2 | 10.0 · 2.8 | 3 |
| B + DESIGN.md | 2/2 | 0 | 37 | 2.5 | 0.28 | 100 % | 12.0 | 0 of 2 | 20.0 · 5.0 | 5 |
| C + skill + registry | 2/2 | 0 | 0 | 0 | 0.75 | 92 % | 11.5 | 0 of 2 | 28.5 · 3.7 | 8 |

### Condition C: held-out against the first run and the re-test

| Measure | C first run (6) | C re-test (6) | C held-out (2) |
|---|---|---|---|
| Builds | 6/6 | 6/6 | 2/2 |
| axe violations | 0 | 0 | 0 |
| Raw hex, mean | 0 | 0 | 0 |
| Arbitrary values, mean | 8.67 | 1.17 | 0 |
| Countersign share, mean | 0.64 | 0.61 | 0.75 |
| Checks passed, v1 | 88 % | 88 % | 92 % |
| Checks passed, v2 (post hoc for the first two) | 91 % | 97 % | 92 % |
| 6a glyph + label, v1 · v2 | 2/6 · 3/6 | 2/6 · 5/6 | 1/2 · 1/2 |
| Mono numbers, pooled | 66/66 | 101/102 | 355/355 |
| Policy-breaking primary | 3 of 4 (deploy, trading) | 0 of 4 | 0 of 2 |
| Manual /12, v1 · v2 | 11.33 · 11.50 | 12.00 · 12.00 | – · 11.5 |
| Turns · wall time, mean | 25.2 · 3.4 min | 25.0 · 3.3 min | 28.5 · 3.7 min |

### What the held-out run shows

- **C didn't repeat the decision error on the new brief, but nothing separated the conditions, so this doesn't show the fix made the difference.** Both C runs made Approve unavailable with the reason and Edit before running the primary. So did both B runs. Both A runs narrowed the approval to the 38 checked tickets and named it. No run in any condition made the policy-breaking action the primary. With this brief, the model gets the decision right without Countersign.
- **B was the strongest condition here**, not C: 6/6 checks in both runs and 12/12 manual in both. DESIGN.md's prose (the Approve rule, the outage wording, the layout utilities) carried over: both B runs even used the `inset-ring` hairline utilities and declared the `--cs-*` variables.
- **C kept its consistency lead on the code:** 0 raw hex, 0 arbitrary values (both runs), the highest Countersign share, every number in Mono. Its misses were copy: support-C-1 used decision badges ("Edited before running", "Rejected") as labels for choices not yet made, and support-C-2 has a glyph-less "Unavailable now" tag (the 6a failure).
- **The never-the-hex rule didn't move B's raw-hex count (37 per run), and the metric turns out to mix two things.** All 74 values are in each run's `globals.css`, declaring the `--cs-*` variables. Condition B has no Countersign stylesheet, so declaring the tokens means writing their hex; the components use `var(--cs-*)` and utilities, with 0 hex in TS/TSX. The first-run B runs were similar: 196 of their 213 hex values were in CSS declarations, and 17 in component code. Read B's raw-hex number as "re-declared the palette", not "hard-coded colours in components". Not changed after the fact; noted for a next round.
- **A** stays loud (red policy box, a red-outlined Reject, green, orange and red tiles) and misses Mono in places (85/106 in support-A-1), as in the first run.

Side by side: `design/screenshots/agent-test/TicketCloseSideBySide1.png` and `TicketCloseSideBySide2.png` (A, B, C).

## Honest summary

- With a detailed brief, the model alone (A) already puts the right facts on screen. Countersign's measurable effect is **consistency, accessibility and restraint**: no axe violations in any of the 12 C runs (A: violations in 3 of 6), no raw values, numbers in Mono, the shared vocabulary, one quiet primary.
- **DESIGN.md alone (B) was the best condition on the decision itself in the first run**, better than the full kit (C), because the component made Approve the primary. A component can encode a wrong default more firmly than prose can; the test found it, and the fix (`approveUnavailable` plus the rule in DESIGN.md and the skill) closed it in the re-test.
- B's cost is drift: each B run re-declared the palette as hex in its own CSS (36 values on average) and used the most arbitrary values (41 per run). C avoids that by installing the tokens and components.
- C takes about 4× the turns of A but less wall time than B.
- **Held-out brief (written after the fixes, not used to make them):** every condition got the decision right (0 of 6 policy-breaking primaries), B matched or beat C on the checks and the manual review, and C again had no raw values and no axe violations. C didn't repeat the error, but no condition made it, so this run can't credit the fix; the advantage over a good model with a detailed brief stays in consistency, not in the decision.
- The two rubric flaws (6a counting qualifier tags and rule-result words; "On the record" rewarding invented times) are listed above with a post-hoc sensitivity table. The results above are not rescored; rubric v2 is used from the held-out brief on.

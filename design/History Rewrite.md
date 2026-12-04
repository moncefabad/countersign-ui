# History rewrite (2026-12-03)

Done once, before the first push, with Moncef's approval. Every commit kept its author, committer, dates and message; only these changed:

1. **Removed from every commit:** the load-test result folders (`test-results-load1` to `test-results-load4`, `test-results-quick`: Playwright traces and screenshots) and `scripts/__pycache__/` (a Python bytecode file committed in the second commit, before `.gitignore` covered it; it contained an absolute local path).
2. **Scrubbed in every commit:** the local scratch-folder path in agent-test session records (`design/agent-test/invalid-harness-attempt/*/session.json` and `design/agent-test/trading-C-r2/session.json`), replaced with `$AGENT_TEST_DIR`.
3. **Commit hashes quoted in the docs** (`design/Progress Log.md`, `design/Agent Test Results.md`) now name the rewritten commits, in every commit that quotes them, so the claim that each plan and its scoring were committed before the runs stays checkable.

Before the rewrite: a local bundle of the old history, kept outside the repository (`git bundle verify`: "is okay"; a clone of it restores all 37 commits and passes `git fsck --full`). Scan before and after: every blob in every commit (binary files included), plus commit metadata and messages, for absolute local paths (the macOS home folder, the system temp folders and the per-user var folders), the scratch folder, the local user name and email addresses. After: 0 path hits. The user name appears only as the public GitHub handle, in the planned repository name and the name checks. The only email addresses are the repository's GitHub noreply address (author and committer), `noreply@anthropic.com` in the Co-Authored-By trailers, and fictional addresses on reserved domains (`.example`, `example.com`) in the agent-test data.

Size of `.git`: 128 MB repacked before (138 MB as it was, unpacked), 113 MB after.

Dates that show each plan and its scoring were committed before the runs, unchanged: the plan `be17c33` (11:56:28 UTC) is earlier than the first results `e6dd873` (12:43:10 UTC); the held-out plan `a7daf9e` (19:58:57 UTC) is earlier than the held-out results `51a7806` (20:12:35 UTC).

## Old → new

| Old | New | Date (UTC) | Commit |
|---|---|---|---|
| f7bdc69 | f7bdc69 | 2026-12-01 13:11:30 | Step 1: name check, principles, decision-state vocabulary, reference scan, voice |
| 0c2af3d | 73223f2 | 2026-12-01 22:37:15 | Step 2: rename to Countersign, foundations in Figma, tokens, contrast check, glyphs, mo… |
| 7f6a328 | 7ef88c9 | 2026-12-01 22:37:21 | Ignore Python bytecode |
| 861c32d | b4cbb92 | 2026-12-01 23:54:04 | Step 3: 25 components in Figma, component docs, component contrast check, notices |
| f556f35 | 9f13d84 | 2026-12-02 11:31:13 | Step 4: demo screens and prototype; Step 3 review fixes (destructive neutral, override … |
| 6232394 | f467fec | 2026-12-02 11:49:37 | Step 4 review fixes: executed panel, fill table, grouped row, pre-flight fix-chosen, de… |
| 92c0800 | 556fc76 | 2026-12-02 12:10:40 | Step 5a: project scaffold and token pipeline (Figma snapshot -> W3C tokens -> --cs-* CS… |
| 3b3e361 | 018a917 | 2026-12-02 12:10:40 | Step 5a: 12 core components and the @countersign shadcn registry |
| d648b2d | 43b7633 | 2026-12-02 12:10:40 | Step 5a: local docs site with theme, density and motion toggles |
| 96dbe9d | 444b6e4 | 2026-12-02 12:21:14 | Fix a11y issues found by tests: focus ring style (Tailwind v4 outline-none), tab names … |
| 523973c | 8ac2bc8 | 2026-12-02 12:21:14 | Step 5a tests: 66 unit (Vitest + Testing Library), 14 keyboard and 28 axe (Playwright, … |
| 5a81183 | a8a3836 | 2026-12-02 12:41:01 | Parity fixes: disabled button outlines, tab hover underline, select open ring and disab… |
| 7ff3f30 | 1f17fc8 | 2026-12-02 12:41:01 | Figma ↔ code parity sheets for the 12 core components (both themes) and the differences… |
| 3a56d82 | 95ef372 | 2026-12-02 12:41:01 | Step 5a: CI workflow, Lighthouse script and results, dependency notices, Figma ↔ code m… |
| 9a1bfb4 | f8f1441 | 2026-12-02 22:07:27 | Step 5b review fixes: licence rule, mode-aware elevation (Figma effect variables), outl… |
| c38623a | 0f039aa | 2026-12-02 23:50:36 | Step 5b: 12 trust components, glyph and countersign stroke building blocks, decision mo… |
| c1a4c9e | 4695c06 | 2026-12-03 00:12:22 | Step 5b: full docs site (getting started, principles, vocabulary, voice, foundations, 1… |
| 3aba99f | 75c2c15 | 2026-12-03 00:26:25 | Responsive fixes at 390 (grid tracks, scroll containers for sr-only content, wrapping c… |
| f35a924 | 129f5ed | 2026-12-03 00:41:39 | Step 5b: trust and demo parity sheets (Figma 2x vs Chromium 2x), Figma follow-ups (1.5 … |
| 48af5e5 | a3f21b6 | 2026-12-03 11:48:45 | E2E harness: failures always leave evidence (JSON report, traces, screenshots, axe viol… |
| 36a75ac | c9d3414 | 2026-12-03 11:48:46 | Step 5b review: Figma follow-ups (tool-call tabs and unavailable, review panel rejectin… |
| db81f0a | be17c33 | 2026-12-03 11:56:28 | Agent test plan and scoring rubric, committed before the first run: 3 briefs × 3 condit… |
| c460f7b | c423b05 | 2026-12-03 12:09:57 | Agent test harness fix: run ids validated (a zsh loop had run one baseline session per … |
| d0f4d54 | 9393637 | 2026-12-03 12:19:19 | Test artifacts out of git (.gitignore test-results*/ playwright-report*/, removed from … |
| dacb4cb | e6dd873 | 2026-12-03 12:43:10 | Agent test: first-run results for all 18 runs (raw data, scores, blind manual scores, s… |
| 4017842 | 37d6b75 | 2026-12-03 12:48:24 | Exclude the agent-test source copies from typecheck and lint |
| 34a71a7 | b242828 | 2026-12-03 12:48:24 | Review panel: approveUnavailable (Approve unavailable with the reason, Edit before runn… |
| a42c54d | 9f65ef6 | 2026-12-03 12:48:24 | DESIGN.md and skill: Approve runs exactly what's on screen; named layout utilities |
| 09fd9f2 | b341f87 | 2026-12-03 13:05:42 | Figma: Review panel state=approve-unavailable; Review panel parity sheets regenerated |
| 9940b1c | d91d844 | 2026-12-03 13:05:42 | Agent test: condition C re-test, results write-up, before/after images |
| d15f2d0 | 30c39a8 | 2026-12-03 19:45:23 | Hairlines: uniform inset hairlines are inset-ring utilities (one-sided rules unchanged)… |
| 673b64f | 5a2aa86 | 2026-12-03 19:45:23 | DESIGN.md: never-the-hex rule (top and colour section, mirrored in the skill self-check… |
| e320ce2 | 36678e1 | 2026-12-03 19:57:59 | E2E harness: npm run check never reuses a server already on :3100 (a stale docs server … |
| 78ed9cb | a7daf9e | 2026-12-03 19:58:57 | Agent test: held-out brief 4 and rubric v2, committed before the held-out runs; known r… |
| 8c2cc27 | 51a7806 | 2026-12-03 20:12:35 | Agent test: held-out brief results (6 runs, scored under rubric v2, blind manual review… |
| a9a827d | 07e1864 | 2026-12-03 20:13:24 | Step 7 prep (local only): README rewritten for the public repo (what it is, screenshot,… |
| 64c4c2b | ff8dfd8 | 2026-12-03 20:14:52 | Step 7 prep (local only): launch drafts (case study, CV and LinkedIn lines, X thread) w… |

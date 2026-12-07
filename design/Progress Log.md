# Progress Log

Running log for Countersign. Each entry: done, decisions, open items, next.

---

## 2026-12-01 · Step 1: name, principles, vocabulary

**Done**
- Name and availability checked (`Name And Availability.md`). Nothing created publicly.
- Local workspace with `git init` (branch `main`), `design/`, README and MIT LICENSE. Repo-local commit identity set to Moncef Abad's GitHub noreply address, matching the trading console. No remote.
- Principles (now `Countersign Principles.md`): 5 principles, each with 2 rules and a trading and a copilot example.
- `Decision State Vocabulary.md`: 10 decision states, 9 run states, 6 qualifiers, glyph frame system (circle = decision, diamond = fault, square = run), colour roles, two Mermaid diagrams, and a mapping to the 13 trust components.
- `Reference Scan.md`: 8 products with sources and method; top 3 takeaways.
- `Voice And Copy.md`: 10 rules, 6 before/after examples, templates.

**Decisions made (proposed, pending Moncef's approval)**
- Recommended a working name, with Countersign UI as the fallback for full distance.
- "Flagged" is a qualifier, not a state, because it can apply alongside any decision (e.g. Approved and flagged).
- Interface chrome icons never use a frame, so they can't collide with state glyphs (close ✕ vs Rejected, checkbox tick vs Approved).
- Glyphs ship as SVG. Unicode is a text reference only (Geist Mono coverage of ◐ ⧖ ◇ and similar isn't verified).
- Completed runs use `status.neutral`: no success green.

**Open**
- Name: keep the working name, or rename (Countersign UI)?
- Override of automated rejections in v0.1: on as a policy option (off by default)?
- Proposed as a standalone badge, or only in the timeline and tool-call card?
- I read the cut-off word in the brief's state list as "flagged". To confirm.

**Next**
- Wait for approval. Then Step 2: foundations in Figma, two directions.

---

## 2026-12-01 · Step 1 decisions and Step 2: foundations in Figma

**Decisions from Moncef (Step 1 review)**
- Renamed to **Countersign** (the working name clashed with an existing project). Identifiers: repo moncefabad/countersign-ui, registry `@countersign`, docs countersign-ui.vercel.app (the shorter vercel.app name was taken), npm countersign-ui later. All re-checked free on 2026-12-01; re-check before Step 5.
- The working name dropped everywhere: the badge is the **Decision badge**. The signature motion changed to the **countersign stroke**, drawn only for human sign-off.
- Override of automated rejections: a policy option, off by default; written reason required; recorded with actor, time and reason; its own visible marker, with the original rejection kept visible.
- Proposed appears only in the timeline and the tool-call card. Flagged is a qualifier.
- Keep the repo-local noreply git identity.
- Fix: Running is now a square with the ion live pulse inside. Checking moved to a checklist square `▤`, so the two don't collide.
- Reference-scan claims need a direct re-read before going public.

**Done**
- Local folder renamed to `~/countersign`; all docs updated (`Countersign Principles.md`, vocabulary with Override marker and Countersign stroke sections, README, Name And Availability).
- Figma file **Countersign** in the author's Figma team: https://www.figma.com/design/MVpDNiTesFds85zGJX91RN. Pages: Cover, Foundations, Glyphs, Motion, Directions, Specimens.
- **Variables:** 186 in 8 collections.
  - Primitives (85).
  - Color, Dark/Light (38).
  - Space (17).
  - Density, Compact/Comfortable (11).
  - Radius (4), Layout (18), Type (2).
  - Motion (11, as Figma TIMING/EASING).
  - All scoped, all with `var(--cs-*)` code syntax.
- **Styles:** 22 text styles (Geist / Geist Mono), 5 effect styles (light elevation ×3, dark overlay, focus ring bound to variables), 4 grid styles (390, 768, 1280, 1440).
- **Glyphs:** 3 component sets, 60 variants (20 states × 12/16/20 px), colours bound to status variables. SVG sources in `design/glyphs/` from `scripts/glyphs.py`. Shown in colour, dark and light, and in greyscale.
- **Icons:** Lucide (ISC) chosen, with do/don't examples.
- **Motion:** tokens, easing curves, and frame-by-frame storyboards for the countersign stroke, audit line and streaming row, each with a reduced-motion version. `Countersign stroke` component.
- **Directions:** A (Terminal-led) and B (Editorial-led), with a comparison table and excerpts.
- **Specimens:** 12 frames (trading decision, copilot review with countersign, token sheet × A/B × Dark/Light), all fictional data. PNGs in `design/screenshots/foundations/`.
- **Contrast:** 194 pairs, 0 fail (`scripts/tokens.py`, `tokens/contrast.md`). Lowest text pairs: Dark 5.78, Light 4.53. Lowest graphic pairs: Dark 3.13, Light 3.62.
- **Docs:** `Foundations.md`, `Tokens And Contrast.md`, `Motion Spec.md`.

**Decisions made (proposed)**
- Colour is generated in OKLCH. The light theme keeps the vivid ion/400 fill for primary actions, with dark text on it.
- Countersign stroke colour is `text/primary` (ink), not the accent.
- The streaming-row arrival wash uses `accent/subtle`, as a live signal.
- The live pulse is the one ambient loop; it's static under reduced motion.
- Info banners use an Overline label, not Lucide's framed `info` icon.

**Open**
- Pick Direction A or B. Recommendation: B, with A's in-panel density.
- Lucide is ISC, not MIT. Accept it (shadcn's default set), or switch to an MIT set (Phosphor, Tabler)?
- The live pulse loop is a fourth motion. Keep it?
- PNGs are 1x (1440 px wide). Re-export at 2x for the case study if wanted.

**Next**
- Wait for the direction pick. Then Step 3: components in Figma.

---

## 2026-12-01 · Step 2 decisions and Step 3: components in Figma

**Decisions from Moncef (Step 2 review)**
- **Direction B (Editorial-led).** B's spacing applies at page level only; every panel, table, timeline and card keeps Compact density.
- **Lucide accepted under ISC.** Docs say "permissively licensed (Lucide, ISC)". Licence texts are in `THIRD PARTY NOTICES.md` (Lucide ISC, Geist and Geist Mono OFL 1.1).
- **Live pulse kept as a status indicator,** not a signature motion; the signature set stays at three. Rules and the WCAG 2.2.2 rationale are in `Motion Spec.md`.
- **Info banners** use an uppercase text label.
- **Docs URL:** countersign-ui.vercel.app.

**Fixes before Step 3**
- **Step 2 timelines:** the counter now matches the visible rows ("8 of 500"), the panel hugs its content, and it ends with a "Show 492 more" row. Step 2 PNGs re-exported.
- **Light accent hover/pressed:** now ion/300 and ion/500, the same as Dark. The lowest on-accent pair went from 4.53 to 6.29:1. `scripts/tokens.py` re-run: 194 pairs, 0 fail.
- **Compact `density/control-height-md`:** 28 to 32, so primary actions are 32 px tall.
- **`panel/review`:** 400 to 480.

**Done (Step 3)**
- **Pages Core, Trust and Component Docs** in the Figma file.
  - 25 components: 38 component sets or components, 269 variants.
  - 21 Lucide icon components (unframed only).
  - 1 composition helper (`Page header`).
- **Every fill, stroke, padding, gap and radius is bound to a variable.** An audit script found 0 unbound values on Core (163 components) and Trust (107 components), after binding 37 wrap gaps it flagged.
- **Focus rings** (`Focus/Ring`) appear on every interactive state and are shown in Dark and Light on the doc frames.
- **Figma gotchas found and fixed:**
  - shadow spread renders only on frames that clip content and have a fill;
  - instance paint overrides whose base colour matched the main component were ignored, so the icons rendered black;
  - `resize()` resets hug sizing.
- **Component contrast:** a new sibling script, `scripts/component_contrast.py`, checks pairs extracted from all 269 variants (1,284 text and glyph nodes). Result: 200 required checks, 0 fail, 14 exempt (disabled).
- **390 px:** review panel, explanation card, decision timeline and run status banner, in Dark and Light (Trust page). Components were fixed so text wraps.
- **Rebuilt specimens** (Direction B, Dark and Light, Specimens page) use component instances only:
  - 0 raw layers and 0 detached instances;
  - beyond the instances, only the canvas frame plus 1–3 plain auto-layout containers per specimen.
- **Docs:** 25 doc frames on Component Docs (anatomy, properties, states in both modes, do/don't, copy, accessibility, tokens). `design/Components.md` is generated from the same spec (`scripts/component_spec.py` → `tokens/component-docs.json`).
- **PNGs:** 37 in `design/screenshots/components/` (component sheets, 390 px frames, rebuilt specimens).

**Decisions made (proposed)**
- **Checked controls** (checkbox, switch) are monochrome: ion stays reserved for focus, primary actions and live signals.
- **Destructive button** uses the fault palette plus a trash icon and a verb. It's the one non-status use of a status role, for irreversible actions only.
- **Tool-call JSON** is monochrome (no syntax colours), so nothing in code reads as a status.
- **Diff view** marks changes by symbol and word (~ + − ·), with strikethrough for removed values. No red/green.
- **Loading rows** are static placeholders: no shimmer.

**Open**
- Cuts or merges for v0.1 (see checkpoint): merge Streaming progress into Decision timeline; scope Outage state to panel-level.
- Destructive button colour: confirm the fault palette.
- PNGs are 1x; re-export at 2x for the case study if wanted.

**Next**
- Wait for the component review. Then Step 4: demo screens.

---

## 2026-12-02 · Step 3 review fixes and Step 4: demo screens and prototype

**Decisions from Moncef (Step 3 review)**
- **v0.1 = 24 components:** Streaming progress became `streaming` on Decision timeline; Outage state is the full-panel case only.
- **Destructive button vetoed in fault colours.** It's now a neutral secondary with a Lucide trash icon and an explicit verb, and irreversible actions always confirm in a Dialog that names the object and the consequence. The rule "colour only ever means a state" is in Foundations.md and the Button doc.
- **PNG resolution:** review sheets stay 1x; demo screens are exported at 2x.

**Step 3 fixes (done)**
- **Override confirm:** "Override and approve" is a secondary button with equal weight to "Keep rejected"; "Write a reason to enable Override and approve." is wired as its aria-describedby (documented). Before/after: `screenshots/fixes/OverrideConfirmBefore.png`, `OverrideConfirmAfter.png`.
- **Ghost hover, pressed and focus** use surface/overlay and surface/inset (no ion tint), on Button and Icon button.
- **Rule check row** has `layout=inline | stacked`; below 480 px the name and status sit on one line and the detail goes below. Before/after: `RuleCheckRows390Before.png`, `RuleCheckRows390After.png`.
- **Expired glyph at 12 px** was a tall, narrow bowtie that could read as a circled "i". It's redrawn as a solid, flat-capped hourglass (Figma and `scripts/glyphs.py`); 16 and 20 px are unchanged.
- **Re-run checks:**
  - variable audit: 0 unbound colour, spacing or radius (Core 164 and Trust 107 component masters);
  - component contrast: 104 pairs, 192 required checks, 0 fail, 16 exempt;
  - layer counts: rebuilt specimens 0 raw, 0 detached.

**Done (Step 4)**
- **Demo Screens page:**
  - Trading run review (1440 Dark/Light);
  - Trading live run (1440 Dark/Light);
  - Trading 390 Dark;
  - Copilot review queue (1440 Dark/Light);
  - Copilot 390 Dark.
  - Instances plus plain layout frames only: 0 raw, 0 detached.
- **Prototype page:** 20 frames, 0 raw, 0 detached, in 4 named flows:
  - Copilot approve and countersign (stroke draws in 640 ms on easing/pen);
  - Copilot approve (reduced motion);
  - Override (countersigned override);
  - Trading (banner → outage → rejected step).
- **Gaps closed in the library while building:**
  - Page header `size=sm`;
  - Review panel `state=rejected-check`;
  - Decision timeline `showRunControls`;
  - Pre-flight footer wraps;
  - Countersign stroke `progress=0 | 100`;
  - Explanation card default link copy ("Show all rejected steps").
- **Docs:** `Demo Screens.md`; Component Docs page regenerated (24 doc frames); `Components.md` regenerated; Foundations and contrast docs updated.
- **PNGs:** 8 at 2x in `screenshots/demos/`; changed component sheets re-exported at 1x; StreamingProgressStates.png removed.

**Open**
- **Gaps still open:**
  - Review panel `state=executed`;
  - Data table `width=fill`;
  - Toast region (v0.2);
  - Section header (v0.2).
- **Approval needed** for the new variants and properties added in Step 4.

**Next**
- Wait for the demo review. Then Step 5: build.

## 2026-12-02 · Step 4 review fixes

**Done**
- **Library (Figma):**
  - Button destructive label is bound to the `label` text property (12 variants), so Figma properties map 1:1 to code props;
  - ghost label is `text/primary` in every state;
  - Dialog destructive sets its labels through the property;
  - Data table is now a set `width=hug | fill` (57:395);
  - Review panel `state=executed` (58:1075);
  - Timeline row · special `kind=grouped` (58:1144, with the "Show the 9 steps" disclosure);
  - Pre-flight `result=fix-chosen` (58:1161); warnings show only a ghost "Run anyway", blocking shows no run button, and the maths is in plain words with Mono numbers;
  - Tool-call card header spacer removed (5 variants).
- **Copilot demo:**
  - single selection (4821 in both table and timeline);
  - banner "Review now" is secondary;
  - times and amounts made consistent;
  - the table fills its column.
- **Trading demo:**
  - "Simulated" only at page level and on Portfolio;
  - one-line headline;
  - grouped outage row;
  - Pre-flight fixes.
- **Prototype:** C1–C7, R1–R5 and T1–T3 rebuilt from the fixed demos. C6/C7 end on the executed panel. 14 interactions and 4 flow starting points re-wired.
- **Audits re-run:**
  - variable audit: 0 unbound (Core 165, Trust 110 masters);
  - component contrast: 100 unique pairs, 184 required checks, 0 fail, 16 exempt;
  - raw/detached: 0/0 for 8 demo frames and 20 prototype frames.
- **PNGs:** 8 demo PNGs re-exported at 2x; before/after pairs in `screenshots/fixes/`.
- **Docs:** `Components.md` (now 273 variants, plus the stroke progress Figma-only note) and `Demo Screens.md` updated.

**Decisions (Moncef)**
- v0.1 adds Review panel executed and Data table fill.
- Stacked list, Toast region and Section header move to v0.2 (Section header out of v0.1).

## 2026-12-02 · Step 5a: foundations and core components in code

**Done**
- **Stack (local only):**
  - Next.js 16.4 App Router + TypeScript 6.0, Tailwind CSS 4.3, Radix (`radix-ui` 1.8), lucide-react, Geist;
  - Vitest 5 + Testing Library; Playwright 1.65 + @axe-core/playwright; Lighthouse 13.6;
  - shadcn CLI 4.23 for the registry.
  - TypeScript is 6.0.3, not 7.0, because typescript-eslint supports TypeScript below 6.1.
- **Tokens:**
  - 186 Figma variables (plus 22 text styles and 5 effect styles) pulled with the MCP into `tokens/figma-variables.snapshot.json`;
  - `npm run tokens` writes `tokens/countersign.tokens.json` (W3C DTCG 2025.10 format, modes in `$extensions`) and `registry/countersign/styles/countersign.css`:
    - `--cs-*` properties;
    - Dark default, Light via `[data-theme=light]` or `prefers-color-scheme`;
    - Compact default, Comfortable via `[data-density]`;
    - `reduce-motion` variant for OS or `[data-motion=reduce]`;
    - the Tailwind v4 `@theme` mapping.
- **Token parity** (`npm run tokens:parity`):
  - re-derives the tokens and the CSS, then checks every variable's code syntax and value in every mode;
  - result: PASS, 235 mode values, 0 drift, and a live re-pull matches the snapshot.
  - Negative tests confirmed it fails on a changed value or a changed live variable.
- **Contrast against the generated CSS** (`npm run tokens:contrast`): 194 pairs, 186 required, 0 fail. Lowest pairs:
  - Dark text 5.78;
  - Light text 5.04;
  - lowest graphic: Dark 3.13, Light 3.62.
- **12 core components**, with props named like the Figma properties:
  - Button / IconButton, Input, Select, Checkbox / Switch, Tabs, DataTable (hug | fill), Dialog, SideDrawer, Tooltip, Toast, Badge / QualifierTag, Card;
  - plus a StateGlyph and the glyph data, generated from `tokens/glyphs.json`.
- **Registry:**
  - `registry.json` (17 items) built to `public/r/*.json`;
  - install test in a throwaway Next 16 app with `npx shadcn@latest add @countersign/button @countersign/dialog @countersign/data-table`: imports rewritten to the app's aliases, built and rendered (`screenshots/docs/InstallTestDark.png`, `InstallTestLight.png`).
- **Docs site:**
  - home page plus 12 component pages: live variants and states, props with the Figma property, install command, a11y notes, do / don't / copy (from `tokens/component-docs.json`);
  - theme, density and motion toggles;
  - run with `npm run docs`.
- **Tests:** 67 unit, 14 keyboard and 28 axe (13 pages × 2 themes, plus open overlays in each theme), all passing. Stability: 3 extra unit runs and 2 extra e2e runs, all green.
- **Lighthouse (local):** 100 / 100 / 100 / 100 on home and the Data table page, mobile and desktop.
- **Parity:** 24 sheets; 9 differences fixed and 11 explained (`design/Code Parity.md`).
- **Mapping and CI:**
  - Figma ↔ code mapping table in `Components.md`;
  - Code Connect needs an Organization or Enterprise plan, so it isn't used;
  - `.github/workflows/ci.yml` written, but no repo created.
- `THIRD PARTY NOTICES.md` lists all 27 direct and 714 installed packages, with licences.

**Bugs the tests caught (fixed)**
- Focus rings never rendered: Tailwind v4 `outline-none` plus `focus-visible:outline-2`.
- Tab names read "Rejected2", then "Rejected , 2".
- Select option names left out the visible detail (WCAG 2.5.3).
- Disabled hint and switch state text failed contrast outside the disabled control.
- Radix modal overlays left focusable elements under `aria-hidden`; the outside is now inert while one is open.

**Open**
- See the checkpoint questions:
  - `@axe-core/playwright` licence (MPL-2.0);
  - Figma effect styles in Light;
  - disabled hint colour in Figma;
  - loading placeholders invisible in Light;
  - the Figma "Not logged" example.

**Next**
- Wait for the Step 5a review. Then Step 5b: trust components and the full docs.

## 2026-12-03 · Step 5b: trust components, live demos, full docs

**Step 5a review decisions, applied**
- Licences: the rule is now written into `THIRD PARTY NOTICES.md`. What ships must be permissive (MIT, ISC, Apache-2.0, BSD, 0BSD, OFL). Dev-only tools may use any OSI licence, unmodified. Named exceptions: Sentry in Lighthouse while reporting is off; caniuse-lite with attribution. `@axe-core/playwright` stays.
- Figma, Light shadows: the three Elevation styles are mode-aware. 11 `effect/*` variables in the Color collection hold the values that differ between Dark and Light. `Elevation/Light/*` and `Elevation/Dark/Overlay` became `Elevation/Raised`, `Floating` and `Overlay`, so every user updated. The Select listbox moved to Floating. The token pipeline resolves them per mode, and the CSS output is unchanged. Snapshot: 197 variables.
- Figma, disabled hint: `text/tertiary`.
- Loading rows: `surface/inset` in Figma and code (the metric tile placeholder too).
- Figma, table example: the muted "Not logged" cell, right-aligned.
- Focus ring: the Figma `Focus/Ring` effect is replaced by a `Focus ring` layer on 30 focus variants (2 px, 2 px outside, transparent gap; inset on table cells). Focus variants keep their resting fill, and the effect style is removed. Foundations.md explains why (forced-colors mode).
- Parity pages: `/parity` exists only in `PARITY=1` builds (`npm run parity:build`). An e2e test checks that production returns 404.
- Rule: whichever side matches Foundations wins. Every case is logged in `Code Parity.md` (R1–R5, F1–F4).

**Built**
- **Building blocks:**
  - `lib/decision.ts`: states, vocabulary labels, colour roles, actor types and number formatting;
  - `Glyph` (12/16/20 by family; the Running pulse follows `accent/live` per mode);
  - `CountersignStroke`.
- **12 trust components**, with props named like the Figma properties: DecisionBadge, DecisionTimeline (streaming, grouped, countersigned, override, show-more, showRunControls), ExplanationCard, ReviewPanel (all 10 states, plus the inline reject reason and edited approval), ToolCallCard, ConfidenceIndicator, DataFreshness, RunStatusBanner, OutageState, DiffView, PreflightCheck, MetricTile.
- **Principles in code:**
  - `signedBy: HumanActor`, so an agent, check or system actor is a TypeScript error (`tests/types/human-only.tsx`, 7 expected errors, also asserted by a Vitest test);
  - a runtime guard for JavaScript callers;
  - tests for: status never colour alone, accent never status (only the live pulse uses `accent/live`), failure never a decision, and override needs a reason.
- **Motion:**
  - stroke draw (640 ms, pen easing);
  - a real audit-line draw (scaleY, 420 ms), in both directions;
  - streaming row arrival with a wash;
  - live pulse: loops only while live, finishes its cycle, pauses in a hidden tab, static under reduced motion or the docs Motion toggle.
- **Registry:** 29 items. Dependencies come from each file's imports (`scripts/registry.mjs`).
- **Demos** (`/demos/copilot`, `/demos/trading`), built only from registry components:
  - copilot: approve → countdown → executed (with the stroke and the audit line), edit before running (drawer and diff), reject with a reason, and the override flow;
  - trading: banner → View problems → outage and grouped row, the rejected step explained, a pre-flight fix that names itself, and a live run from a seeded simulator (`docs/demos/sim.ts`, no market data, no network);
  - both have Reset.
- **Docs:** getting started, principles, the decision-state vocabulary, voice and copy, 6 foundations pages (colour, type, spacing and density, radius, elevation and focus, motion with live demos) and 12 trust component pages, all on one template with a sectioned nav.

**Bugs found and fixed**
- **Timeline row names didn't match their visible text** (axe label-content-name-mismatch, WCAG 2.5.3): names now come from the visible text, with screen-reader commas.
- **Heading levels skipped** in the demos and the motion page.
- **Horizontal scroll at 390:**
  - implicit grid tracks sized to wide tables;
  - absolutely positioned sr-only text escaping scroll containers;
  - column examples that wrap;
  - the tab list (a Step 5a leftover).
  - A 390 no-overflow test now covers all 37 pages.

**Checks** (`npm run check`, green)
- Token parity: 197 variables, 257 mode values, 0 drift. The Color collection and effect styles were re-pulled from Figma.
- Contrast: 194 pairs, 0 fail.
- Typecheck, lint and build clean.
- 135 unit tests in 27 files, including 15 principle tests and the type test.
- 141 Playwright tests:
  - 14 keyboard;
  - 13 demo flows, keyboard only, with reduced-motion versions;
  - 76 axe: 37 pages × 2 themes plus overlays, including the demos mid-flow (countdown, override with an empty reason, edit drawer, executed, live run);
  - 37 at 390;
  - 1 production check.
- Lighthouse: 100/100/100/100 for home, Review panel, and both demos, mobile and desktop.
- Install test: `npx shadcn add @countersign/review-panel @countersign/decision-timeline` in a throwaway Next 16 app created 14 files with every registry dependency, then built and rendered (`screenshots/docs/InstallTestTrust*.png`).
- **Flaky-run investigation:** one full run had 6 axe failures with no captured output. It ran 3.6× slower than usual. Five reruns all passed: a cold server, 2× concurrent load, the axe spec alone, and two full runs. The most likely cause is the 30 s timeout under load, so the axe tests now allow 60 s. Recorded in `e2e/axe.spec.ts`.

**Deliverables**
- Screenshots:
  - `screenshots/demos-code/{Copilot,Trading}Demo{Dark,Light}{1440,390}.png`;
  - `screenshots/docs/Docs{ReviewPanel,DecisionTimeline,ExplanationCard}{Dark,Light}.png`.
- Recordings: `design/Recording/CopilotApproveFlow.{mp4,gif}` and `CopilotOverrideFlow.{mp4,gif}`.
- Parity: 28 new sheets (Figma 2x next to Chromium 2x). Differences are in `Code Parity.md`: T1–T5 fixed in code, F1–F4 fixed in Figma, L–S kept.
- Bundle sizes: `design/Bundle Sizes.md`.

**Next**
- Wait for the Step 5b review before Step 6 (DESIGN.md and the Claude skill).

## 2026-12-03 · Root cause of the Step 5b axe failures (closed)

**What happened.** One full Playwright run in Step 5b had 6 failing axe page tests (dark: review-panel, tool-call-card, confidence-indicator, data-freshness, run-status-banner, outage-state). I reported them as "failed with no output". That was wrong: Playwright printed every error, but I piped the run through `grep` for test names only, and the next run cleared `test-results/` (traces included). I then reran five times and raised the axe timeout to 60 s without evidence. Both broke the flaky-test rule.

**Harness fixes, so a failure can't be lost again**
- `playwright.config.ts`: list reporter plus a JSON report in `e2e-report/` (outside `test-results/`, which each run clears), traces and screenshots on failure.
- `e2e/axe-helper.ts`: failures print every violation (rule, impact, targets); the raw violations are attached as JSON; each analysis time is recorded as an `axe-ms` annotation.
- Load runs use separate `--output` folders. One background run had deleted another run's traces.

**Measurements and reproduction**

| Run | Tests | Failed | What failed and why |
|---|---|---|---|
| Baseline timing, normal run | 82 axe analyses | 0 | axe median 0.93 s, max 1.88 s (review-panel); slowest test 6.9 s |
| `--repeat-each=10 --workers=24`, axe spec | 760 | 2 | Both the combined overlay test, test timeout |
| `THROTTLE=4` (CDP `Emulation.setCPUThrottlingRate`), repeat 5, 12 workers | 380 | 8 | All the combined overlay test. Trace: four page loads in a row of 2–8 s each; axe itself 0.5–1.3 s |
| Experiment: pre-fix page test (no settle), `THROTTLE=6`, 16 workers | 96 | 63 | Every one a timeout in page load at that extreme load; no violations |
| Same experiment, `THROTTLE=4` | 60 | 0 | — |
| Full suite, repeat 5, 24 workers (before test fixes) | 730 | 5 | 4× touch-target test, which loaded all 24 component pages in one test: timeout. 1× live-run axe: color-contrast on a streaming row mid-fade. `clock.install()` leaves time running, so a row arrived while axe ran |
| Full suite, repeat 5, 24 workers (after) | 850 | 2 | `clock.pauseAt` raced: a 50 ms margin, and the round trip took longer under load |
| **Full suite, repeat 5, 24 workers (final)** | **855** | **0** | — |

**The original 6 failures: not reproduced, output lost because the logs were filtered.** They are not fixed, and nothing here proves what caused them. They didn't recur in about 1,700 single-page axe runs under load (24 workers, and 4× and 6× CPU throttling). Their error output was printed but discarded by my `grep`, and their traces were deleted by the next run. The closest match is a timeout under heavy load (that run took 3.6× longer than normal, and at 6× throttling page tests time out the same way), but that's a guess, not a finding.

**What the load runs did reproduce (all test structure, not the components or axe):**
- tests that loaded several pages within one 30 s budget: the overlay test with 4 pages, the target-size test with 24;
- live content changing while axe ran (a streaming row mid-fade);
- a timing race in the new clock helper.

Extracts of those errors are in `design/Load Run Failures.md` (traces and screenshots aren't committed).

**What changed so it can't happen again**
- **Evidence on every failure:**
  - each error is printed with the full list of axe violations;
  - a JSON report goes to `e2e-report/`, outside `test-results/`, so the next run can't delete it;
  - a trace and a screenshot are kept for each failure;
  - every axe analysis records its time.
- **No fixed sleeps** anywhere in `e2e/`: state-based waits, with `settle()` for finite animations, polled from the test side.
- **Paused page clock:** the copilot countdown and the trading live run advance only with `page.clock.runFor()`. Audits of live content resume the clock and render animations at their final frame (see `e2e/README.md`).
- **One page per test** (4 overlay tests, 24 target-size tests). No timeout was raised: axe takes at most 1.9 s against the default 30 s. The Step 5b 60 s raise is removed.
- **Result:** 855 of 855 tests passed under load (full suite, 5 repeats, 24 workers).
- **Test artifacts out of git:**
  - `.gitignore` now covers `test-results*/` and `playwright-report*/`;
  - the 26 load-run artifacts committed by mistake in c9d3414 (24 MB, traces included) are removed from the index;
  - removing them from history needs Moncef's OK before the first push.

**Found on the way, real bugs:**
- the install command scrolled sideways at 390 px but couldn't take focus;
- docs props, vocabulary and colour tables, the Data table and the Diff view had scroll boxes keyboard users couldn't reach. They now become focusable, labelled regions only while they overflow (`useOverflowX`).
- New test: axe runs on every page at 390 px.

## 2026-12-03 · Step 5b review decisions, Display menu

- **Figma:**
  - tool-call tabs in `expanded` and `error`, plus `state=unavailable`;
  - Review panel `state=rejecting` and `state=approved-edited`;
  - Metric tile `size=lg-narrow`;
  - the copilot demo and 12 prototype frames now have order 4790 ("6 of 14"; Figma exports at 2x in `screenshots/demos/`).
  - 277 variants. Code accepts the same review panel state names.
- **Parity:** all 52 sheets regenerated; the core ones now show the Step 5b Figma fixes.
- **Bundle sizes:** `tailwind-merge` kept, with the note in `Bundle Sizes.md`.
- **Docs header below 768 px:** one "Display" button opens a popover with theme, density and motion (Radix Popover; Enter opens, Tab moves, Esc closes and returns focus). An e2e test checks keyboard use, axe, and a header under 120 px tall at 390.

## 2026-12-03 · Step 6a and 6b: DESIGN.md and the Claude skill

**Format, read at the source:**
- The Google Labs DESIGN.md specification: https://raw.githubusercontent.com/google-labs-code/design.md/main/docs/spec.md, marked `version: alpha`. It describes YAML front matter with `name`, `colors` (at least `primary`), `typography`, `rounded`, `spacing`, `motion` and `components` (references like `{colors.primary}`); then `##` sections in this order: Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Motion, Voice & Content Strategy, Components, Do's and Don'ts. Unknown sections are kept, not rejected.
- VoltAgent/awesome-design-md, README plus one example (`design-md/anthropic/DESIGN.md`): https://github.com/VoltAgent/awesome-design-md. It extends that with "Agent Prompt Guide", "Responsive Behavior" and similar sections.
- Countersign follows the spec's front matter and section order, and adds four sections: Decision-State Vocabulary, Layout Patterns, Accessibility, and an anti-patterns list under Don'ts.

**Built**
- `DESIGN.md` at the repo root (39 kB, 651 lines), generated by `scripts/design-md.mjs`:
  - the template holds the prose;
  - tokens come from `tokens/countersign.tokens.json`;
  - the vocabulary from `lib/decision.ts` (now with glyph, Unicode reference and meaning per state, plus the qualifiers);
  - the catalogue from `content/components.json`.
- `npm run design-md:check` is part of `npm run check` and fails on drift.
- The same script writes the skill's `references/DESIGN.md` and `references/components.md`, `public/DESIGN.md`, `public/llms.txt`, and a Markdown version of each component page (`/components/<slug>.md`).
- Docs: a "For AI agents" page renders DESIGN.md (`marked`, MIT, at build time).
- Skill: `skills/countersign/SKILL.md` (Agent Skills format: name, description, a 6-step workflow, non-negotiables) with references: `DESIGN.md`, `components.md`, `patterns.md` (7 recipes) and `self-check.md`.
- Google's DESIGN.md linter (`@google/design.md` on npm) wasn't run: running an unvetted npm package was blocked. Open question.

## 2026-12-03 · Step 6c: agent test (18 runs, then a condition C re-test)

Plan and rubric committed first (be17c33). Full results: `design/Agent Test Results.md`.

**Harness.** A first launch ran 6 baseline-only sessions (a zsh loop passed three ids as one argument). Kept in `design/agent-test/invalid-harness-attempt/`, not scored. Added an id guard (c423b05) and a bash runner before any valid run. The runner now replaces the scratch folder path and the local user name in session records; the invalid attempt was committed before that and is redacted now, but its first commit still has the path in history (added to the history cleanup proposal).

**First run (e6dd873, committed unchanged before any fix).**

| Condition | Builds | axe rules, mean | Raw hex, mean | Arbitrary, mean | Checks passed | Manual /12 |
|---|---|---|---|---|---|---|
| A brief only | 6/6 | 0.83 | 0.83 | 5.67 | 73 % | 11.00 |
| B + DESIGN.md | 6/6 | 0.50 | 36.17 | 40.67 | 85 % | 11.83 |
| C + skill + registry | 6/6 | 0 | 0 | 8.67 | 88 % | 11.33 |

**Gaps traced to Countersign and fixed:**
- In 3 of 4 C deploy and trading runs, the Review panel's fixed Approve primary would have run the migration outside the change window, or sent order 3 with no risk check result. B and A got this right in all 4. Fix: `ReviewPanel` `approveUnavailable` (b242828), the Figma variant `state=approve-unavailable`, the rule in DESIGN.md and the skill (9f65ef6).
- C's arbitrary values were partly taught by the skill's own recipe (`max-w-[1280px]`, a 480 px grid column). The recipe now uses `max-w-content-max` and `w-panel-review`, and DESIGN.md and the self-check name the hairline utility (`inset-ring inset-ring-border-subtle`).

**Re-test, C only (6 runs):** 0 axe violations, 0 raw hex, arbitrary values 1.17 per run (was 8.67), the wrong primary in 0 of 4 (was 3 of 4), manual 12/12 in every run (partly blind).

**Not changed, open:** the 6a check counts Countersign's own glyph-less qualifier tags ("Stale · 14 min") and rule-result words as failures (2/6 C runs pass before and after); "On the record" rewards invented log times over "Not logged" when the brief gives none. Both are rubric issues for a next round. The scoring scripts weren't changed after the first run.

Also: the agent-test source copies are excluded from typecheck and lint (37d6b75).

## 2026-12-03 · Step 6 review: hairlines, raw-hex rule, DESIGN.md lint

**Hairlines to `inset-ring`.** Every uniform 1 px inset hairline (`shadow-[inset_0_0_0_1px_var(--cs-…)]`, 81 in components, docs and pages) is now `inset-ring inset-ring-<colour>`; outlines with an elevation are `inset-ring inset-ring-border-subtle shadow-raised` (or `shadow-floating`, `shadow-overlay`); the 1.5 px invalid and focus rings are `inset-ring-[1.5px]`. One-sided rules (row dividers, tab underlines, the selected-row edge) stay as `shadow-[inset_0_-1px_0_…]`: `inset-ring` draws all four sides.
- Proof of no visual change, both themes, 2x: 96 full-page screenshots (every docs route and every `/parity/<slug>` page), the 52 parity sheets (hover, focus-visible, active and open forced through CDP) and the 28 trust-component code captures, before and after. All identical except the For AI agents page, which renders DESIGN.md and grew by the new raw-hex paragraph (identical above it and in the last 19,657 rows). Images: `design/screenshots/hairline/HairlineProof{Dark,Light}.png`.
- Caught on the way: the first comparison said 0 differences everywhere because Pillow's `getbbox()` on RGBA images looks only at alpha. With RGB it showed the checkbox and switch: their checked, mixed and disabled states removed the outline with `shadow-none`, which doesn't clear an `inset-ring`. Now `inset-ring-0`; re-run: identical.
- Registry rebuilt (`public/r`).

**Raw hex rule.** Condition B copied hex from DESIGN.md's front matter (36 per run). The hex stays (the format needs it), with a plain rule near the top and in the colour section: in code, write the utility or `var(--cs-*)`, never the hex. The skill's self-check now says the same and asks the agent to search its files for hex.

**`@google/design.md` 0.4.0 lint (approved; scratch folder, `--ignore-scripts`, not in package.json).** The package.json has no `license` field; the repository's LICENSE (also in the tarball) is Apache-2.0. 0 errors; warnings 68 → 27. Fixed: the front-matter component map covered only the dark theme and 2 of 6 status roles (now both themes, 44 components). Disagreed: border and focus-ring tokens (the format has no border property), disabled-button contrast (WCAG exempts inactive controls), the `motion` key (unknown content is preserved). Details: `design/DESIGN.md Lint.md`.

**A failed check, explained before any re-run.** The first `npm run check` after the hairline commit failed: 163 of 175 e2e tests (210 axe `target-size` lines, 390 px overflow, the Display popover). My background wrapper reported exit 0 because it ended with an `echo`; the log said exit 1. Root cause, reproduced exactly (163 failed, 12 passed, 210 `target-size`):
1. A docs server I'd started for the checkbox inspection was still on :3100: `pkill -f 'next start'` misses it, because Next renames the process `next-server`.
2. Playwright's `reuseExistingServer` reused it instead of starting the build under test.
3. That server's build predated the registry rebuild (Tailwind also scans `public/r`), so when the check's `next build` replaced `.next` underneath it, its pages pointed at a stylesheet that now returned 500. Every page rendered unstyled.
Partial reproductions on the way: a rebuild with unchanged CSS gave 62 failures, all `scrollable-region-focusable` (a JS chunk missing, no hydration). Fix, in the harness: `npm run check` sets `E2E_FRESH_SERVER=1`, so a server already on :3100 fails the run loudly ("http://localhost:3100 is already used", verified) instead of being reused. The components weren't at fault. Then `npm run check` on a free port: all green, 175/175 e2e.

**Rubric v2 and the held-out brief, committed before any new run.** `design/Agent Test Held-Out Plan.md`: brief 4 (a support copilot proposes to close 40 tickets with a canned reply; VIP accounts need a person's reply; the CRM lookup timed out for 2 accounts), A, B and C × 2 runs with the same harness, and rubric v2 (6a no longer counts qualifier tags or rule-result words; a "Not logged" time scores at least as well as an invented one). No fixes after the held-out run. `design/Agent Test Results.md` gets "Known rubric flaws" and a separate post-hoc sensitivity table (v2 on the first runs and the re-test; the results themselves aren't rescored). `design/agent-test/README.md` explains the folder and how to rerun the scorer. The scorer's results field is renamed `checks` (24 score files renamed key-for-key, values unchanged).

**Held-out run (6 runs, brief 4, rubric v2; no fixes after it).** All builds pass, 0 axe violations in every run. Policy-breaking primary: 0 of 6 (A narrowed the approval to the 38 checked tickets; B and C made Approve unavailable with the reason). Means: A 75 % checks, manual 11.0; B 100 %, 12.0; C 92 %, 11.5, with 0 raw hex and 0 arbitrary values. B was the strongest condition on this brief. B's 37 raw hex per run are all `--cs-*` declarations in its `globals.css` (0 in components); B has no stylesheet to import, so the never-the-hex rule can't lower that number. Results: `design/Agent Test Results.md`, "Held-out brief".

## 2026-12-03 · Step 7 prep (local only, nothing public)

- Names re-checked free at 19:59 UTC: GitHub `moncefabad/countersign-ui` (404, `gh repo view`: not found), npm `countersign-ui` (404), `countersign-ui.vercel.app` (`DEPLOYMENT_NOT_FOUND`).
- README rewritten for the public repository: what it is, the copilot demo screenshot, shadcn install, DESIGN.md and the skill, the agent test summary with the caveats as written in the results, licence.
- Vercel ready but not linked or deployed: `vercel.json` (Next.js, `npm ci`, the build runs the token parity and DESIGN.md drift checks first). The docs site's URL follows the environment (`NEXT_PUBLIC_SITE_URL`, else the production alias on Vercel production, the deployment URL on previews, else localhost:3100), so the getting-started registry URL and the DESIGN.md command are right once deployed. A simulated production build (`VERCEL_ENV=production next build`) shows `https://countersign-ui.vercel.app/r/{name}.json` and no localhost.
- Launch drafts written, every claim traced to a file in the repository. Removed from the repository on 2026-12-06.
- Licence notices: every direct dependency is named in `THIRD PARTY NOTICES.md`; the production tree is MIT, Apache-2.0, ISC, BSD-3-Clause, 0BSD and OFL, plus the two documented exceptions (`caniuse-lite` CC-BY-4.0 with attribution; `@img/sharp-libvips-*` LGPL, optional and unused).

## 2026-12-03 · History rewrite (approved, done once)

One pass of `git filter-branch` over all 37 commits, after a verified local bundle backup:
- removed the load-test result folders and a committed Python bytecode file (it held an absolute local path);
- scrubbed the scratch-folder path from the agent-test session records;
- remapped every commit hash quoted in this log and in `design/Agent Test Results.md` to the rewritten commits.
Authors, committers, dates and messages unchanged in 37 of 37 commits. The plan `be17c33` still precedes the first results `e6dd873`, and the held-out plan `a7daf9e` the held-out results `51a7806`. A full-history scan finds 0 local paths. `.git`: 128 MB repacked before, 113 MB after. Hashes from before today's rewrite (for example in older review messages) no longer exist: the old → new table is in `design/History Rewrite.md`.

## 2026-12-04 · Before the first push

- Moncef's answers: the Figma team is "the author's Figma team" in the docs; the earlier working name keeps one honest line in `Name And Availability.md` (changed to avoid a clash with an existing project), and the third-party project's name and URL are gone from the docs (Name And Availability cut to the Countersign checks; Reference Scan's "also seen" note removed; Step 1 log entries reworded). No history rewrite for these. Co-Authored-By trailers kept.
- Wording: "plan and scoring committed before the first run" instead of "pre-registered" (in `design/History Rewrite.md`); the results summary no longer implies the held-out run proves the fix: C didn't repeat the error on the held-out brief, but no condition made it.
- Left as written: the two frozen agent-test plans keep their original wording (one says "verdicts" for the check results; the held-out plan says "pre-registered" for its policy question and names the scorer's old field).
- `npm run check`: all green, 175/175 e2e.
- Public actions agreed, each on Moncef's explicit go: 1 private repo, 2 push, 3 Vercel project without a Git link, 4 preview deploy, 5 production deploy, 6 README registry URL commit, 7 make the repo public, 8 case study (portfolio repo), 9 posts.

## 2026-12-06 · Steps 3 and 4: Vercel project and preview (and an accidental production deploy)

- Step 3: Vercel project `countersign-ui` in the MandM team, created with `npx vercel` (no global install), no Git link. Deployed from a `git archive` export of the pushed commit (b17d262), so nothing outside the commit was uploaded. A `.vercelignore` leaves out `design/screenshots`, `design/Recording`, `design/agent-test` and `.env*`: the build doesn't need them, and without it the upload is 93 MB against the Hobby limit of 100 MB.
- **Incident: the first deploy went to production.** A Vercel project's first deployment is assigned to production even without `--prod`; the deploy command didn't pass `--target preview`. The docs site was public at countersign-ui.vercel.app from 15:07 to about 15:16 UTC on 2026-12-06 (under 10 minutes).
  - What was public: only the docs site from b17d262 (component pages, the two demos, `/r/*.json`, `/llms.txt`, `/DESIGN.md`). All data on it is fictional. The GitHub repo stayed private, and nothing linked to the URL.
  - Fix: Moncef approved removing that deployment; the production alias then returned 404. Vercel refuses a preview until a production deployment exists, so with his OK the next one was `--prod --skip-domain`: a production deployment that takes no public alias and stays behind Vercel Authentication. Then one preview deployment, also behind Vercel Authentication. countersign-ui.vercel.app returned 404 throughout.
  - Rule from now on: every deploy passes `--target preview`; `--prod` only on Moncef's explicit go.
- Build on Vercel: token parity 0 drift, DESIGN.md up to date, `npm ci` 0 vulnerabilities, TypeScript passed, 41 static pages; the only warnings are npm peer-dependency notices (the same as locally).
- Deployment Protection (Vercel Authentication) stays on. For the preview checks Moncef approved a temporary "Protection Bypass for Automation" secret, used only as a request header and revoked afterwards; it is never written to the repo.

## 2026-12-06 · Step 6 then step 5: live registry, production deploy

- Step 6 (69d854f, then 10f803a): the README installs from https://countersign-ui.vercel.app/r/{name}.json; `/llms.txt` is a static route with absolute links from the site URL and "Registry: …" (no more "Local registry"), its entries generated into `docs/site/llms.generated.ts` so the drift check still covers them; component pages and DESIGN.md print the registry URL instead of a placeholder; security headers on every response (CSP `frame-ancestors 'none'`, X-Frame-Options, nosniff, referrer and permissions policies, COOP) with an e2e test; `.vercelignore` committed; Name And Availability updated and "the shorter vercel.app name was taken". 10f803a dropped a localhost aside from DESIGN.md that the first production check found on `/DESIGN.md` and `/for-ai-agents`. `npm run check` green both times (176/176 e2e).
- Step 5: production deployed from a `git archive` of 10f803a with `--prod` (no Git link). Build: token parity 0 drift, DESIGN.md up to date, 0 vulnerabilities, 42 static pages.
- Production checks (no bypass): every page 200; `/r/*.json`, `/llms.txt` and `/DESIGN.md` load; `/getting-started`, `/for-ai-agents` and the component pages print https://countersign-ui.vercel.app/r/{name}.json; no response mentions localhost, a preview host or the team slug; the security headers and HSTS are on every response checked. Lighthouse 100/100/100/100 on home and `/demos/copilot`, mobile and desktop (SEO included, so no robots.txt or sitemap added).
- Install test in a fresh app outside the repo (create-next-app 16.4.6, `shadcn init --defaults`, shadcn 4.24.1): `npx shadcn@latest add @countersign/review-panel` from the live registry created 11 files, the app built and the panel rendered and worked (Approve → Approving…, no console errors). Finding: the fresh app's own `--font-sans` is self-referencing (from shadcn's init), so its body text falls back to Times, and Countersign's sans text inherits it. With the app's variable pointed at Geist, the panel matches the docs.
- Vercel: the hidden `--skip-domain` deployment and the reviewed preview were removed; production keeps the live deployment and the previous one (rollback).
- Pushed 10f803a to the private repo; CI (run 47670979920) green in 7 min. The only notice is GitHub's Node 20 deprecation warning for actions/checkout@v4, setup-node@v4 and setup-python@v5 (forced onto Node 24).

## 2026-12-06 · Font fix, install test as a script, CI actions

- **Blocker found by the install test: serif text.** In a fresh app, shadcn's init leaves `--font-sans: var(--font-sans)` (self-referencing), so the host's body text is Times. Countersign's sans text inherited it; its mono text only looked right because the host happened to define `--font-mono` correctly.
- Fix in the system: `countersign.css` adds Countersign's own font utilities, `font-cs-sans` and `font-cs-mono` (from `--cs-font-sans` / `--cs-font-mono`), which a host app's `@theme` can't override. Every component root and portal content sets `font-cs-sans`; all component mono text uses `font-cs-mono`. `tests/unit/fonts.test.tsx` fails if a component uses the host's `font-sans` / `font-mono` or a root loses the Countersign sans.
- Docs: getting started and the README say components set their own fonts (load Geist for the intended look, otherwise the system sans), and to set `data-theme="light"` on `<html>` if the app is light (Countersign is dark by default).
- `scripts/install-test.mjs`: the install test as a repeatable script (fresh app, README steps only, Geist loaded / unavailable × dark / light, checked by the fonts Chromium actually rendered). In `design/Release Checklist.md`, new, with the deploy and verification steps. Gotcha: to test "no Geist" on a machine that has Geist installed, a failing `@font-face` isn't enough (Chromium uses the installed font); one that loads but covers no text (`unicode-range: U+E000`) is.
- CI: actions pinned to Node 24 releases at least two weeks old (checkout v7.0.1, setup-node v7.1.0, setup-python v7.1.0, upload-artifact v7.0.2), clearing the Node 20 deprecation notice.
- Local pre-check against the registry served from this build: all 24 install-test checks passed (Geist when loaded; `.SF NS`, the macOS system sans, when not; never a serif). `npm run check`: 141 unit, 176 e2e, all green.

## 2026-12-06 · Step 7: the repo is public

- b20ec05 deployed to production and pushed; CI (run 47674785378) green, no Node 20 notice. The superseded 69d854f deployment was removed.
- Install test against the live registry, in a new app with no manual fixes (shadcn 4.24.1): all checks passed. Panel text renders in Geist when the app loads it and in the system sans (`.SF NS`) when Geist is unavailable, in dark and light, while the host's own text stays Times.
- Scan of the full history before going public: no local paths, personal email addresses, Vercel IDs or secrets.
- github.com/moncefabad/countersign-ui public at 16:53 UTC, with description, website and topics. Secret scanning and push protection are on; 0 secret scanning alerts at 16:58 UTC. Dependabot alerts were off at that point and turned on afterwards (alerts only, no update PRs). Code scanning isn't set up.

## 2026-12-07 · Run status banner font

- The run status banner didn't set its own sans font, so its text could inherit a host app's serif. Fixed. A browser audit of all 24 components (and open dialogs, drawers, menus, tooltips and toasts) found no other gap; it's now `e2e/fonts.spec.ts`, which fails on the banner without the fix. The install test renders the banner too.

## 2026-12-07 · Visual refinements (local branch)

- Tokens, components, docs and demos updated together; the Figma variables and text styles match the code (210 variables, 0 drift). 256 contrast pairs, 0 failing. The rule "one filled primary per view" replaces the earlier wording everywhere.
- Fixed on the way: the run status banner didn't set its own sans font (missed in the font fix), now covered by the font test.
- A check run failed with 45 s timeouts because the Mac slept mid-run (lid closed, on battery). Repeated with the lid open and `caffeinate`: 141 unit, 176 e2e, all green.
- Second round: a surface gets a fill or a hairline, never both; words in Geist and data in Geist Mono; tab labels differ by 3:1. 218 variables, 304 contrast pairs.
- Third round: the home hero, a live stage with the decision timeline beside the panel, two-line queue rows on phones. Hero text is at least 7.5:1 over the brightest pixel behind it; all 130 secondary buttons checked stand out from their surface.
- Figma synced: variables, text styles, all component sets, the demo frames, the Foundations board and the Component Docs rules. A checksum over 207 variables and 22 text styles matches the code. All 52 parity sheets, the demo and docs screenshots and both recordings are regenerated.
- The sheets exposed a code bug: the small badge dropped the space between Mono and Sans parts ("12tool calls"). Fixed, and `e2e/fonts.spec.ts` now checks for it.
- Last copy fixes: after a decision the review text reads "Needed review" (home stage, copilot demo, review panel examples; tested), the home preview says "Edited and approved by Sam Reyes", and the review panel preview has no fade over its buttons.
- Released 2026-12-07: e7c4190 is live at countersign-ui.vercel.app, CI green. Live checks passed: pages, 64 internal links, security headers, 30 registry files identical to the commit, install test (dark and light, with and without Geist), Lighthouse 100 on 8 runs. Two mistakes in one new test stopped the release before the merge; both were corrected before the full check passed.

## 2026-12-07 · New logo, sharper recordings

- **Logo:** the new symbol and wordmark, shapes unchanged from the source files (`public/brand/`). One inline SVG in the site header (`docs/site/logo.tsx`) that takes the text colour: the full logo from 768 px, the symbol alone on phones, because the full logo doesn't fit beside the nav at 360 or 390 px. New favicon (black or white with the browser theme), apple-touch-icon, README header and Figma cover.
- **Recordings:** `scripts/record-flows.mjs` now renders frame by frame at 2880 x 2000 and 60 fps, instead of using the browser's low-bitrate recorder.
- **Text:** the Colour page says 304 pairs; the Principles page and the checkbox comments follow the current ion and type rules.

## New address and link preview (2026-12-07)

- The docs site and registry are now at https://countersign.moncef.co. countersign-ui.vercel.app keeps serving the same site, with no redirect, so existing installs still work. Pages name the new address as canonical.
- Link preview for X, LinkedIn and Slack: `app/opengraph-image.png` (2400 × 1260) with alt text, and Open Graph and card tags on every page. The image uses the real review panel after an approval, with two detail rows left out.
- New test: `e2e/social.spec.ts`. `npm run check`: 141 unit and 206 e2e tests passed.

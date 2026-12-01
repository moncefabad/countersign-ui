# Progress Log

Running log for Countersign (named Verdict until 2026-12-01). Each entry: done, decisions, open items, next.

---

## 2026-12-01 · Step 1: name, principles, vocabulary

**Done**
- Name and availability checked (`Name And Availability.md`). Nothing created publicly.
  - Free: GitHub moncefabad/verdict and moncefabad/verdict-ui; npm verdict-ui; verdict-ui.vercel.app; `@verdict` in the shadcn registry directory.
  - Taken: npm `verdict` (2022 rules engine), verdict.vercel.app, verdict-ds.vercel.app.
  - Collision found: verdict-ds.vercel.app is a third-party "Verdict Design System" Storybook with a `VerdictStamp` and a `RiskBadge`. Only its story titles were read. Not in team MandM.
- Local workspace: `~/verdict` with `git init` (branch `main`), `design/`, README and MIT LICENSE. Repo-local commit identity set to Moncef Abad's GitHub noreply address, matching the trading console. No remote.
- `Verdict Principles.md`: 5 principles, each with 2 rules and a trading and a copilot example.
- `Decision State Vocabulary.md`: 10 decision states, 9 run states, 6 qualifiers, glyph frame system (circle = decision, diamond = fault, square = run), colour roles, two Mermaid diagrams, and a mapping to the 13 trust components.
- `Reference Scan.md`: 8 products with sources and method; top 3 takeaways.
- `Voice And Copy.md`: 10 rules, 6 before/after examples, templates.

**Decisions made (proposed, pending Moncef's approval)**
- Recommended name: Verdict, identifiers `verdict-ui` (repo, npm, docs URL) and registry namespace `@verdict`. Fallback for full distance: Countersign UI.
- "Flagged" is a qualifier, not a state, because it can apply alongside any decision (e.g. Approved and flagged).
- Interface chrome icons never use a frame, so they can't collide with state glyphs (close ✕ vs Rejected, checkbox tick vs Approved).
- Glyphs ship as SVG. Unicode is a text reference only (Geist Mono coverage of ◐ ⧖ ◇ and similar isn't verified).
- Completed runs use `status.neutral`: no success green.

**Open**
- Name: keep Verdict despite verdict-ds, or rename (Countersign UI)?
- Override of automated rejections in v0.1: on as a policy option (off by default)?
- Proposed as a standalone badge, or only in the timeline and tool-call card?
- I read the cut-off word in the brief's state list as "flagged". To confirm.

**Next**
- Wait for approval. Then Step 2: foundations in Figma, two directions.

---

## 2026-12-01 · Step 1 decisions and Step 2: foundations in Figma

**Decisions from Moncef (Step 1 review)**
- Renamed to **Countersign**. Identifiers: repo moncefabad/countersign-ui, registry `@countersign`, docs countersign-ui.vercel.app (countersign.vercel.app is taken), npm countersign-ui later. All re-checked free on 2026-12-01; re-check before Step 5.
- "Verdict" dropped everywhere: Verdict badge → Decision badge. The signature motion changed to the **countersign stroke**, drawn only for human sign-off.
- Override of automated rejections: a policy option, off by default; written reason required; recorded with actor, time and reason; its own visible marker, with the original rejection kept visible.
- Proposed appears only in the timeline and the tool-call card. Flagged is a qualifier.
- Keep the repo-local noreply git identity.
- Fix: Running is now a square with the ion live pulse inside. Checking moved to a checklist square `▤`, so the two don't collide.
- Reference-scan claims need a direct re-read before going public.

**Done**
- `~/verdict` renamed to `~/countersign`; all docs updated (`Countersign Principles.md`, vocabulary with Override marker and Countersign stroke sections, README, Name And Availability).
- Figma file **Countersign** in the M&M team: https://www.figma.com/design/MVpDNiTesFds85zGJX91RN. Pages: Cover, Foundations, Glyphs, Motion, Directions, Specimens.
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

# Progress Log

Running log for Verdict. Each entry: done, decisions, open items, next.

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

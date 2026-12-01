# Reference Scan

Eight public products studied for **patterns**, not visuals. Nothing here gets copied: no code, layouts, colours, icons or illustrations. For each: one pattern worth borrowing, one thing to avoid, and why.

> **Internal use only (Moncef, 2026-12-01).** Entries based on search summaries or general knowledge are fine for design work. Before any claim from this file goes into public docs or the case study, re-read the cited source directly and note the date read.

**Method (2026-12-01):** public documentation and articles only, found through web search and listed under each entry. Where I didn't open a page in full, the note relies on the search summary of it plus general familiarity with the product, and says so. No screenshots taken, no logged-in areas, no paid products used. Bloomberg Terminal is studied only through Bloomberg's own public writing, since it's a paid product.

---

## Terminal and data-dense

### 1. Bloomberg Terminal

- **Borrow: colour schemes designed for colour-vision deficiency, with meaning that survives without colour.** Bloomberg writes that its default red/green up/down coding is hard to tell apart under deuteranopia, and it ships alternate schemes for the main types of colour-vision deficiency.
- **Avoid: density through colour coding.** Many simultaneous colours, each meaning something, only work after years of training.
- **Why:** this is our "colour is the third carrier" rule. Our status roles must work with every hue removed (glyph frame + label), and we keep the number of status colours to six.
- Sources: [Designing the Terminal for color accessibility](https://www.techatbloomberg.com/blog/designing-the-terminal-for-color-accessibility/), [Bloomberg UX: Accessibility](https://www.bloomberg.com/ux/accessibility/), [How Bloomberg Terminal UX designers conceal complexity](https://www.bloomberg.com/company/stories/how-bloomberg-terminal-ux-designers-conceal-complexity). Read via search summaries.

### 2. Linear

- **Borrow: themes generated from a few inputs in a perceptual colour space.** Linear describes moving its light and dark themes to LCH-based generation so surfaces at the same lightness look equally bright, including elevated surfaces like panels and dialogs.
- **Avoid: low-contrast secondary text as the "premium" look.** Dense, quiet interfaces drift towards grey-on-grey, which fails for anyone reading numbers carefully.
- **Why:** dark-first with full light support, monochrome plus one accent, is exactly the case where perceptual lightness matters. We'll generate the neutral ramp and elevations in OKLCH in Step 2 and measure every pair.
- Sources: [How we redesigned the Linear UI (part II)](https://linear.app/now/how-we-redesigned-the-linear-ui), [Changelog 2024-03-20: new Linear UI](https://linear.app/changelog/2024-03-20-new-linear-ui). Read via search summaries.

### 3. TradingView

- **Borrow: execution marks on the price chart, with labels you can switch off.** Fills appear as marks at the exact price and time, are grouped when crowded, and can drop their text so only the mark remains.
- **Avoid: up/down arrows coloured green and red as the only signal, and one-click trading as a default.** Direction by colour alone fails principle 5, and removing the confirmation step is the opposite of a review panel.
- **Why:** our timeline ↔ chart markers need the same grouping and label-off behaviour, with our glyph frames instead of coloured arrows. The confirmation preview is the trading cousin of our Needs review state.
- Sources: [TradingView: Execution marks](https://www.tradingview.com/support/solutions/43000763371), [Charting Library: Order Ticket](https://www.tradingview.com/charting-library-docs/latest/trading_terminal/order-ticket). Read via search summaries.

## Editorial

### 4. Stripe docs

- **Borrow: errors as structured, documented objects.** Each error has a type, a code, a human message and a link to its documentation, and the reference pairs prose with the exact request and response.
- **Avoid: the three-column docs layout as a visual signature.** It's recognisably theirs, and on narrow screens the code column collapses into long scrolls.
- **Why:** our explanation card and tool-call card are this pattern in miniature: a sentence for people, the rule name as a stable code, the raw payload beside it. For our docs we take the "prose next to the real thing" idea, not the layout.
- Sources: [Stripe API reference](https://docs.stripe.com/api), [Stripe error codes](https://docs.stripe.com/error-codes). From general familiarity; not re-read for this scan.

### 5. Vercel dashboard (deployments and logs)

- **Borrow: a short, fixed set of run states with one meaning each.** Every deployment sits in one state that the list, detail page and logs all agree on, and build logs stream line by line.
- **Avoid: status by coloured dot alone in dense lists.** At list density, a small dot is often the only signal for a failed state.
- **Why:** this is the model for our run status banner and streaming progress. One run state, named the same everywhere, with streaming that adds rows without reflowing the ones before.
- Sources: [Vercel docs: Deployments](https://vercel.com/docs/deployments). From general familiarity; not re-read for this scan.

### 6. Geist (Vercel's design system)

- **Borrow: publishing the system for machines as well as people.** Geist documents its foundations (colours, typography with Geist Sans and Geist Mono, materials) and publishes a machine-readable `design.md`, and every docs page is available as Markdown.
- **Avoid: looking like Geist.** We use the same typefaces (free, OFL), so the risk of being mistaken for a Vercel theme is real. Our identity has to come from the state glyphs, the editorial type scale and the single ion accent, not from Geist's components.
- **Why:** our DESIGN.md (Step 6) should follow the same idea of one canonical, plain-text, agent-readable spec, written from our own principles.
- Sources: [Geist Design System](https://vercel.com/geist), [Geist: Font](https://vercel.com/geist/font), [vercel.com/design.md](https://vercel.com/design.md). Read via search summaries; the spec file wasn't opened, and won't be copied.

## Agent and copilot review

### 7. GitHub Copilot code review

- **Borrow: suggestions as applicable diffs, accepted one at a time or batched into one commit.** The reviewer's proposal is a concrete change you can apply, skip or hand to an agent to implement. In VS Code, applying doesn't auto-commit.
- **Avoid: no automatic re-review after new commits.** Per the docs, pushing changes doesn't trigger a fresh review, so a stale review can sit next to new code with no signal that it's stale.
- **Why:** this is Edit before running in another context: a diff you can apply, change or reject. The re-review gap is a freshness problem: a decision about an older input needs our `Stale` qualifier.
- Sources: [GitHub Docs: Using Copilot code review](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review), [GitHub changelog 2026-05-19: apply Copilot code review feedback with the cloud agent](https://github.blog/changelog/2026-05-19-easily-apply-copilot-code-review-feedback-with-copilot-cloud-agent). Read via search summaries.

### 8. LangSmith traces

- **Borrow: the run tree.** A trace is a hierarchy of runs (chain → tool → model call), each with inputs, outputs, latency and token counts, with totals at the trace level.
- **Avoid: developer-only vocabulary as the primary view.** Run types, spans and token fields are right for debugging, but the person approving an action needs "what will happen and why" first.
- **Why:** our tool-call card and audit trail should support nesting and per-step timing, but lead with the decision state and its explanation, with the trace detail one click below (principle 1).
- Sources: [LangSmith: View traces](https://docs.langchain.com/langsmith/view-traces), [LangSmith: Run data format](https://docs.langchain.com/langsmith/run-data-format), [LangSmith: Observability concepts](https://docs.langchain.com/langsmith/observability-concepts). Read via search summaries.

---

## Top 3 takeaways

1. **Meaning must survive without colour** (Bloomberg, TradingView, Vercel's dots). This confirms the frame-based glyph system and the six-role status palette.
2. **A proposal is a diff you can apply, edit or reject, and a decision about old input is stale** (Copilot code review). This shapes the review panel, the diff view and the Stale qualifier.
3. **Lead with the decision, keep the trace one click below** (LangSmith, Stripe). The explanation card and tool-call card use two layers: a sentence with numbers first, raw structure underneath.

## Also seen, deliberately not studied

`verdict-ds.vercel.app`, a third-party "Verdict Design System" Storybook found during the name check. Only its story titles were read (see `Name And Availability.md`). Its pages and visuals were not opened, so Verdict stays independent of it.

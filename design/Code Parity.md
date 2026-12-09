# Code Parity

Each component in the browser next to its Figma set, in both themes.

**Rule:** when Figma and code disagree, whichever matches `Foundations.md` wins and the other gets fixed. Every case is logged in the "Resolved by the rule" table below.

- Sheets: `design/screenshots/parity/<Component>Parity<Dark|Light>.png` (24 sheets for the 12 components; Button includes Icon button, CheckboxSwitch includes both, Tabs includes Tab and Tabs, Badge includes Qualifier tag).
- **Left:** the Figma component set exported at 1x in that mode (Compact). The crops are in `screenshots/parity/figma/`.
- **Right:** the registry component rendered by the docs build in Chromium at 1x (Compact), on `/parity/<slug>`, using the Figma copy. Hover, focus-visible and pressed are forced with the Chrome DevTools Protocol (`CSS.forcePseudoState`). Overlays (dialog, drawer, tooltip, the open select) are captured open, and the programmatic focus is dropped so they show their resting state, as in Figma.
- **Command:** `npm run parity:build && npm start`, then `node scripts/parity.mjs`. The `/parity` route exists only in a `PARITY=1` build; production builds leave it out.

## Differences fixed in code

| # | Component | Difference | Fix |
|---|---|---|---|
| 1 | All | Focus rings didn't render. Tailwind v4's `outline-none` also sets `--tw-outline-style: none`, so `focus-visible:outline-2` drew nothing. A Playwright test found it before the parity pass | `focus-visible:outline-solid` added wherever a ring is drawn |
| 2 | All icons | Lucide drew a 1.17 px stroke at 16 px; Figma's icons are 1.5 px | `strokeWidth={1.5} absoluteStrokeWidth` everywhere |
| 3 | Button | Disabled secondary and destructive buttons had a neutral fill; Figma has only a subtle outline | Only primary keeps a fill when disabled |
| 4 | Icon button | Disabled primary had no outline in Light | Adds the `border/subtle` outline |
| 5 | Tab | Hover changed only the label colour; Figma also draws a 2 px `border/strong` underline | Underline added |
| 6 | Select | In the open state the trigger lost its focus ring (focus moves into the list) | The trigger keeps the ring while open, as in Figma `state=open` |
| 7 | Select | When disabled, the value's detail ("$10,000 cap") stayed in primary text | The detail inherits the trigger colour |
| 8 | Input | Read-only used the inset well; Figma uses `surface/raised` with a `border/subtle` outline | Matches Figma; the focus ring stays, because a read-only field is focusable |
| 9 | Dialog | With no `data-autofocus` marker, focus went to the close button | Focus starts on the first action (actions are listed least destructive first) |

## Resolved by the rule

| # | Component | Was | Matches Foundations | Fixed in |
|---|---|---|---|---|
| R1 (was A) | All focus states | Figma: `Focus/Ring` effect, gap in `surface/base`. Code: 2 px outline, 2 px offset, transparent gap | Code (outline survives forced-colors mode) | **Figma**: `Focus ring` layer on 30 focus variants; `Focus/Ring` style removed; focus variants keep their resting fill. Foundations.md gained a Focus ring section |
| R2 (was B) | Dialog, Side drawer, Toast, Select listbox, Tooltip | Figma: `Elevation/Dark/Overlay` in both modes (tooltip: Light/Floating in both) | Code (Light overlays use the Light shadows) | **Figma**: Elevation styles made mode-aware through 11 `effect/*` variables; Select listbox moved to `Elevation/Floating`. Same fix applied to `Elevation/Raised` (transparent in Dark, as Foundations says). Code output unchanged |
| R3 (was C) | Input (disabled) | Figma hint in `text/disabled` | Code (only the control is exempt from contrast) | **Figma**: disabled hint is `text/tertiary` |
| R4 (was E) | Data table loading rows | Placeholders `surface/overlay` on `surface/raised`, invisible in Light (both white) | Neither; `surface/inset` shows in both themes | **Both**: placeholders are `surface/inset` |
| R5 (was D) | Data table `width=fill` example | "Not logged" in a numeric cell | Code (muted cell for missing values) | **Figma**: the example uses the muted cell, right-aligned in the Amount column |

## Differences kept on purpose (core)

| # | Component | Figma | Code | Why |
|---|---|---|---|---|
| F | Tooltip | Bubble fixed at 238 px, so line breaks fall differently | `max-width: 260px` (the spec value) | Follows the documented spec |
| G | Select | Option name comes from the label only | The detail is part of the option's name; visually identical | WCAG 2.5.3 (label in name). axe flagged the mismatch |
| H | Tab | — | `aria-label` "Rejected, 2" plus a real space before the count pill | Screen readers say "Rejected, 2"; visually identical |
| I | Switch | — | The On / Off text sits inside the `<label>` (aria-hidden) | Ties the state text to the disabled control (contrast exemption); visually identical |
| J | All | Figma font rendering | Chromium rendering of Geist 1.9.2 from `next/font` | Sub-pixel antialiasing and ±1 px text widths differ. The close and X icons look lighter in Chromium at 1x with the same token and stroke |
| K | Parity specimens | — | Data differs where it doesn't affect layout (tab counts 14 / 1 instead of 500 / 9; qualifier "Flagged" instead of "Flagged · new payee") | Specimen data only |

## Trust components and demos

- **Sheets:** `design/screenshots/parity/<Component>Parity<Dark|Light>.png` for the 13 trust components, plus `CopilotDemoParity*` and `TradingDemoParity*` (30 sheets).
- **Left:** the Figma component set(s) exported at **2x** (Compact), cropped from one export per theme (`screenshots/parity/figma-trust/`); for the demos, the Figma demo frames at 2x (`screenshots/demos/`).
- **Right:** Chromium at **2x** (device scale factor 2, reduced motion, so pulses and draws show their static frame): the component page's "Variants and states" section, or the demo page at 1440 in its initial state.
- **Command:** with the production site on :3100, `node scripts/parity-trust.mjs && python3 -I scripts/parity_compose.py`.

### Fixed in code

| # | Component | Difference | Fix |
|---|---|---|---|
| T1 | Outage state | Code left-aligned the panel; Figma centres glyph, label, body and actions | Centred, as Figma |
| T2 | Data freshness indicator | Copilot demo reads "Customer data updated"; the code label was fixed to "Updated" | New `label` prop (default "Updated") |
| T3 | Pre-flight check | Numbers in the item detail were Geist; Figma sets them in Mono | Detail and applied-fix text use the same Mono-numbers rendering as the maths |
| T4 | Labelled metric tile | lg not-logged used Heading/3; Figma uses Heading/2. Placeholder sizes differed | Heading/2 for lg (from 768 px up); placeholders 140 × 28 / 140 × 40 as Figma |
| T5 | Decision timeline | Found by axe, not by eye: row names were an `aria-label` that didn't match the visible text (WCAG 2.5.3) | Names come from the visible text, with screen-reader commas between the parts |

### Fixed in Figma (the rule: Foundations, or the spec it points to, wins)

| # | Component | Was | Fix |
|---|---|---|---|
| F1 | Timeline row, Timeline row · special | Audit line 2 px wide | 1.5 px, as Components.md and Motion Spec.md specify (23 line layers) |
| F2 | Pre-flight check item (fixed) | "BUYs fit the $10,000 cap up to $151.51" | $151.50, the same number as the fix's maths |
| F3 | Decision badge | The set still had `state=proposed` (md, sm), but the vocabulary says Proposed is never a standalone badge | Removed both variants (no instances used them). The set is 18 variants; Figma total 271 |
| F4 | Labelled metric tile (loading) | Placeholder `surface/overlay` on `surface/raised`: invisible in Light, the same issue as R4 | `surface/inset`, as the table loading rows |

### Added to both sides later

| # | Was | Now |
|---|---|---|
| L | Tool-call tabs only in `state=raw` | **Figma**: Formatted / Raw JSON tabs added to `expanded` and `error` |
| M | No tool-call Unavailable in Figma | **Figma**: `state=unavailable` (email.send, malformed reply, "This isn't a rejection", Retry) |
| N | Inline reject reason was code-only | **Figma**: Review panel `state=rejecting`. **Code**: `state="rejecting"` accepted too, so the names map 1:1 |
| O | Edited-and-approved was code-only | **Figma**: Review panel `state=approved-edited` (Edited badge, Diff view, "Edited and approved by"). **Code**: `state="approved-edited"`. Making the diff fit the 480 px panel needed the Diff row's field / before / after columns to share the row width (FILL) instead of fixed 120 / 140 px; the column header now lines up with the rows |
| P | Phone metric tile size was code-only | **Figma**: Metric tile `size=lg-narrow` (lg below 480 px). **Code**: the step-down moved from 768 px to 480 px |
| R | Copilot demo had 5 rows in Figma | **Figma**: order 4790 (Rejected by Refund policy, $620.00) added to both demo frames and the 12 prototype frames; "6 of 14". The fill table's main component gained a sixth row (14:01:52 · Unavailable · email.send, Not logged), mirrored in the code parity specimen. |
| S | (new, agent test) Review panel couldn't say Approve isn't allowed | Added to both at once, so no disagreement to resolve: **Code** `approveUnavailable` (the reason); **Figma** `state=approve-unavailable` (Approve secondary + disabled, Edit before running primary, the reason line). The Review panel sheets were regenerated (13 states each side) |

### Differences kept on purpose (trust)

| # | Component | Figma | Code | Why |
|---|---|---|---|---|
| Q | Run status banner, Data freshness, Decision timeline | The live pulse is a static frame | It loops while live, pauses in a hidden tab, stops on the static frame | Motion: Figma can't loop a status indicator. The sheets use reduced motion, so they compare the static frame |
| S | Both demos | Static frames | Interactive: Reset demo, live timers, a live trading run from a seeded simulator | Demos are live pages by design |

## Visual refinements

All 52 sheets were regenerated from a fresh Figma export after the library was synced. Where an older row above describes an outline, underline or shadow, the rules in `design/Foundations.md` now apply in both.

**Fixed in code, found on the sheets**

| # | Component | Difference | Fix |
|---|---|---|---|
| V1 | Badge (sm) | "12tool calls": the flex box dropped the space between Mono and Sans parts | The parts sit in one span; a browser test checks for it |
| V2 | Card | Inset cards had a fill and a hairline | Fill only; base cards use `border/card` |
| V3 | Select | The option detail was all Mono | Numbers in Mono, words in Geist |
| V4 | Pre-flight check (clear) | The Run button sat too close to the text | 16 px above it, in both |

**Real differences that remain**

| # | Where | Figma | Code | Why |
|---|---|---|---|---|
| V5 | Action rows that start with a ghost button | The label is inset by the button's padding | The label lines up with the text above | Auto layout has no negative margins |
| V6 | Diff view | Changed and removed values are struck through; columns have fixed widths | No strikethrough; columns fit their content | Already different before; the symbol and the word carry the change |
| V7 | Copilot demo | Shows an earlier override in the timeline, two toasts, sort icons and a check glyph on the edited approval | Starts without them; the edited approval uses the delta glyph | The frame shows a later moment of the same session |
| V8 | Demo headers | No intro line or Reset button | Both present | Site chrome, not part of the design |
| V9 | Pre-flight check, narrow | The note sits beside Run anyway | The note wraps below it | The code row wraps by available width |
| V10 | Review panel and tool-call labels | "refunds.issue" in Geist inside label text | In Mono | Component text properties can't keep mixed styles when overridden |
| V11 | Phone queue | Not drawn | Two-line rows below 480 px | Docs composition, not a component |

## Sign-off panel (v0.2)

| # | Figma | Code | Why |
|---|---|---|---|
| S1 | 640 px wide | Up to 680 px (`content/prose`) | The panel fills its column |
| S2 | No approved, rejected, expired or not-executed variant | All four | They reuse the Decision badge and one line of text |
| S3 | The supplier payment demo isn't drawn as a full page | Live page | The panel states are drawn; the guide bar and "Try to cheat" are site content |

## Group review panel and review desk (v0.3)

| # | Figma | Code | Why |
|---|---|---|---|
| G1 | `ready` shows all three answers folded | The last one stays open until the next is opened, or the page reloads | Saving must not move Approve under the pointer |
| G2 | No saving, sent-back, split or empty variant | All four | They reuse the same title, one line of text and the result rows |
| G3 | The desk shows the group panel | The docs page shows a placeholder panel | `renderItem` takes any panel; the desk demo uses the real ones |
| G4 | "Change" isn't drawn beside an answer | A ghost button | People can correct an answer until the group is decided |

## Permission panel, receipt and the sign-off panel's new states (v0.4)

Sheets: `PermissionPanelParity{Dark,Light}.png`, `ReceiptParity{Dark,Light}.png`.

| # | Figma | Code | Why |
|---|---|---|---|
| P1 | The draft is one card; the past 30 days are a separate frame (D1) | `PermissionDraft` lays out the draft, the past and Sign as one grid | On a phone the past has to come before Sign |
| P2 | Ended, revoked and used up show only the note and the signature | The covers, each and owner rows stay | The rows say what it was, after it ended |
| P3 | Revoked has no "Draft a new one" button | No button either; the app decides | A new permission is drafted outside the panel |
| P4 | Wording says "refunds" | The component says "requests" unless `noun` is set | Generic component; the demo passes its noun |
| R1 | The receipt variant has no Print, Download and Check row | They're above the receipt on screen, hidden in print | `layout=print` is what's printed |
| R2 | "Key fact: None asked for this request" | No row when there's no key fact | Nothing to say; a signature with a key fact shows the question and the answer |
| R3 | "No person looked at this refund" | "No person signed this request" | We know who signed, not who looked |
| U1 | Undo states drawn as small cards (D8) | Inside the sign-off panel's result | The sign-off panel set has the permitted, not-permitted, undone and undo-failed variants |

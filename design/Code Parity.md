# Code Parity

Each component in the browser next to its Figma set, in both themes. Core components since Step 5a, trust components and demos since Step 5b.

**Rule (Moncef, 2026-12-02):** when Figma and code disagree, whichever matches `Foundations.md` wins and the other gets fixed. Every case is logged in the "Resolved by the rule" table below.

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

## Resolved by the rule (Step 5b review, 2026-12-02)

| # | Component | Was | Matches Foundations | Fixed in |
|---|---|---|---|---|
| R1 (was A) | All focus states | Figma: `Focus/Ring` effect, gap in `surface/base`. Code: 2 px outline, 2 px offset, transparent gap | Code (outline survives forced-colors mode) | **Figma**: `Focus ring` layer on 30 focus variants; `Focus/Ring` style removed; focus variants keep their resting fill. Foundations.md gained a Focus ring section |
| R2 (was B) | Dialog, Side drawer, Toast, Select listbox, Tooltip | Figma: `Elevation/Dark/Overlay` in both modes (tooltip: Light/Floating in both) | Code (Light overlays use the Light shadows) | **Figma**: Elevation styles made mode-aware through 11 `effect/*` variables; Select listbox moved to `Elevation/Floating`. Same fix applied to `Elevation/Raised` (transparent in Dark, as Foundations says). Code output unchanged |
| R3 (was C) | Input (disabled) | Figma hint in `text/disabled` | Code (only the control is exempt from contrast) | **Figma**: disabled hint is `text/tertiary` |
| R4 (was E) | Data table loading rows | Placeholders `surface/overlay` on `surface/raised`, invisible in Light (both white) | Neither; Moncef chose `surface/inset` | **Both**: placeholders are `surface/inset` |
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

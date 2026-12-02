# Code Parity

Step 5a. Each core component in the browser next to its Figma set, in both themes.

- Sheets: `design/screenshots/parity/<Component>Parity<Dark|Light>.png` (24 sheets for the 12 components; Button includes Icon button, CheckboxSwitch includes both, Tabs includes Tab and Tabs, Badge includes Qualifier tag).
- **Left:** the Figma component set exported at 1x in that mode (Compact). The crops are in `screenshots/parity/figma/`.
- **Right:** the registry component rendered by the docs build in Chromium at 1x (Compact), on `/parity/<slug>`, using the Figma copy. Hover, focus-visible and pressed are forced with the Chrome DevTools Protocol (`CSS.forcePseudoState`). Overlays (dialog, drawer, tooltip, the open select) are captured open, and the programmatic focus is dropped so they show their resting state, as in Figma.
- **Command:** `node scripts/parity.mjs` with the production site on :3100.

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

## Differences kept on purpose

| # | Component | Figma | Code | Why |
|---|---|---|---|---|
| A | All | Focus/Ring: 2 px gap in `surface/base` + 2 px ring (two box-shadows) | 2 px outline in `accent/focus-ring`, offset 2 px; the gap shows the surface behind | Outlines survive Windows forced-colours mode; box-shadows are removed. Visible only on raised surfaces, where the gap is `surface/raised` instead of `surface/base` |
| B | Dialog, Side drawer, Toast, Select listbox | Effect style `Elevation/Dark/Overlay` in both modes, so Light shows a heavy black shadow | Light uses `Elevation/Light/Overlay` (dialog, drawer, toast) and `Elevation/Light/Floating` (listbox, tooltip) | Code follows Foundations. Figma effect styles aren't mode-aware. **Figma fix proposed** (open question 3) |
| C | Input, Select | Disabled hint in `text/disabled` | Hint stays `text/tertiary` | WCAG exempts only the inactive control; axe flags the hint. **Figma update proposed** |
| D | Data table | The `width=fill` example shows "Not logged" in a numeric cell (primary Mono) | Missing values use the muted cell ("Not logged", Body/S, tertiary) | Follows the component's own rule. **Figma example fix proposed** |
| E | Data table | Loading placeholders are `surface/overlay` on `surface/raised`, both white in Light, so they're invisible | Same as Figma | A design decision, so it's raised as open question 4 rather than changed |
| F | Tooltip | Bubble fixed at 238 px, so line breaks fall differently | `max-width: 260px` (the spec value) | Follows the documented spec |
| G | Select | Option name comes from the label only | The detail is part of the option's name; visually identical | WCAG 2.5.3 (label in name). axe flagged the mismatch |
| H | Tab | — | `aria-label` "Rejected, 2" plus a real space before the count pill | Screen readers say "Rejected, 2"; visually identical |
| I | Switch | — | The On / Off text sits inside the `<label>` (aria-hidden) | Ties the state text to the disabled control (contrast exemption); visually identical |
| J | All | Figma font rendering | Chromium rendering of Geist 1.9.2 from `next/font` | Sub-pixel antialiasing and ±1 px text widths differ. The close and X icons look lighter in Chromium at 1x with the same token and stroke |
| K | Parity specimens | — | Data differs where it doesn't affect layout (tab counts 14 / 1 instead of 500 / 9; qualifier "Flagged" instead of "Flagged · new payee") | Specimen data only |

# Tokens And Contrast

Every text and status pair, in both modes, measured on the final sRGB hex values in Figma. Since Step 3, every **component state** is checked as well.

## Summary

### Token pairs

- **194 pairs** checked: 114 text pairs (minimum 4.5:1), 72 graphic pairs (minimum 3:1), 8 reported but exempt. **0 fail.**
- Standard: WCAG 2.2. Text needs 4.5:1 (1.4.3). Glyphs, control borders and focus rings need 3:1 (1.4.11).
- Exempt but still reported:
  - decorative borders (`border/subtle`, `border/default`);
  - the primary button fill against the page (`accent/default`), because the button is identified by its label;
  - disabled text.

| Mode | Lowest text pair | Lowest graphic pair |
|---|---|---|
| Dark | `text/tertiary` on `surface/overlay` · **5.78:1** | `status/fault/border` on `surface/overlay` · **3.13:1** |
| Light | `text/tertiary` on `surface/inset` · **5.04:1** | `status/neutral/border` on `surface/inset` · **3.62:1** |

### Component states (Step 3)

- **What was checked:** 269 component variants on the Core and Trust pages: 1284 text and glyph/icon nodes. That's 107 unique foreground/background pairs, or 200 required checks across both modes.
- **Result: 0 fail.** 14 disabled-state pairs are exempt and listed.

| Mode | Lowest text pair | Lowest glyph/icon pair |
|---|---|---|
| Dark | `text/tertiary` on `* (worst: surface/overlay)` · **5.78:1** (Input) | `text/tertiary` on `* (worst: surface/overlay)` · **5.78:1** (Timeline row · special) |
| Light | `text/tertiary` on `surface/inset` · **5.04:1** (Input) | `accent/live` on `* (worst: surface/inset)` · **4.02:1** (Data freshness indicator) |

`*` means the element has no bound fill inside its component, so it inherits whatever it sits on. It's checked against all four surfaces, and the worst result counts.

## Method

### Tokens (`scripts/tokens.py`)

1. **Primitives** are defined in OKLCH and converted to sRGB with the OKLab matrices (Björn Ottosson's published conversion). An out-of-gamut colour has its chroma reduced in 0.002 steps until it fits, then its channels are rounded to 8-bit hex.
2. **Semantic tokens** alias primitives per mode (`tokens/tokens.json`). The same file created the Figma variables.
3. **Contrast** uses the WCAG relative-luminance formula: (L1 + 0.05) / (L2 + 0.05).
4. **Pairs checked, per mode:**
   - text primary, secondary, tertiary and accent/text on all four surfaces;
   - text on accent/subtle;
   - on-accent text on every accent state;
   - each status fg on all four surfaces and on its own status bg;
   - text/primary on each status bg;
   - each status border on all four surfaces;
   - border/strong, focus ring and live pulse on all four surfaces.

### Component states (`scripts/component_contrast.py`)

1. **Extraction:** a read-only Figma script walked every variant of every component on the Core and Trust pages. For each visible text, vector or ellipse with a bound colour, it recorded the colour variable and the nearest ancestor's bound fill. The result is `tokens/component-pairs.json`.
2. **Exemptions:** variants named `state=disabled`, disabled nested instances (for example a disabled button inside the Review panel) and `text/disabled` are exempt.
3. **Measurement:** the script resolves both modes through `tokens/tokens.json` and writes `tokens/component-contrast.md`.

Run both: `python3 scripts/tokens.py && python3 scripts/component_contrast.py`.

## Changes the check forced

| Step | Change | Why |
|---|---|---|
| 2 | Light primary fill from ion/600 with white text to ion/400 with dark text | White on ion/600 was 4.40:1 |
| 2 | Light status borders from step 500 to 600 | positive/border on light base was 2.92:1 |
| 2 | Light status/neutral/border from gray/400 to gray/500 | 2.54:1 on base |
| 2 | Dark status/neutral/border from gray/600 to gray/500 | 2.79:1 on overlay, found when the check was widened to all four surfaces |
| 3 | Light accent hover/pressed from ion/500 and ion/600 to ion/300 and ion/500 (same as Dark) | Dark text on pressed ion/600 was 4.53:1. It passed, but with no headroom. Lowest on-accent pair is now 6.29:1 |

## All token pairs

| Mode | Kind | Foreground | Background | FG | BG | Ratio | Min | Pass |
|---|---|---|---|---|---|---|---|---|
| Dark | text | `text/primary` | `surface/base` | #F2F5F9 | #0F1114 | 17.29 | 4.5 | ✓ |
| Dark | text | `text/primary` | `surface/raised` | #F2F5F9 | #1A1C1F | 15.62 | 4.5 | ✓ |
| Dark | text | `text/primary` | `surface/overlay` | #F2F5F9 | #232528 | 14.05 | 4.5 | ✓ |
| Dark | text | `text/primary` | `surface/inset` | #F2F5F9 | #08090C | 18.21 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `surface/base` | #BBBEC2 | #0F1114 | 10.14 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `surface/raised` | #BBBEC2 | #1A1C1F | 9.15 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `surface/overlay` | #BBBEC2 | #232528 | 8.24 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `surface/inset` | #BBBEC2 | #08090C | 10.67 | 4.5 | ✓ |
| Dark | text | `text/tertiary` | `surface/base` | #9C9FA2 | #0F1114 | 7.11 | 4.5 | ✓ |
| Dark | text | `text/tertiary` | `surface/raised` | #9C9FA2 | #1A1C1F | 6.42 | 4.5 | ✓ |
| Dark | text | `text/tertiary` | `surface/overlay` | #9C9FA2 | #232528 | 5.78 | 4.5 | ✓ |
| Dark | text | `text/tertiary` | `surface/inset` | #9C9FA2 | #08090C | 7.49 | 4.5 | ✓ |
| Dark | text | `accent/text` | `surface/base` | #78CCFF | #0F1114 | 10.70 | 4.5 | ✓ |
| Dark | text | `accent/text` | `surface/raised` | #78CCFF | #1A1C1F | 9.66 | 4.5 | ✓ |
| Dark | text | `accent/text` | `surface/overlay` | #78CCFF | #232528 | 8.69 | 4.5 | ✓ |
| Dark | text | `accent/text` | `surface/inset` | #78CCFF | #08090C | 11.26 | 4.5 | ✓ |
| Dark | text | `text/primary` | `accent/subtle` | #F2F5F9 | #072739 | 14.14 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `accent/subtle` | #BBBEC2 | #072739 | 8.29 | 4.5 | ✓ |
| Dark | text | `accent/on-accent` | `accent/default` | #08090C | #03B4FE | 8.50 | 4.5 | ✓ |
| Dark | text | `accent/on-accent` | `accent/hover` | #08090C | #78CCFF | 11.26 | 4.5 | ✓ |
| Dark | text | `accent/on-accent` | `accent/pressed` | #08090C | #0A9AD9 | 6.29 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `surface/base` | #BBBEC2 | #0F1114 | 10.14 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `surface/raised` | #BBBEC2 | #1A1C1F | 9.15 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `surface/overlay` | #BBBEC2 | #232528 | 8.24 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `surface/inset` | #BBBEC2 | #08090C | 10.67 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `status/neutral/bg` | #BBBEC2 | #2E3033 | 7.09 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/neutral/bg` | #F2F5F9 | #2E3033 | 12.10 | 4.5 | ✓ |
| Dark | graphic | `status/neutral/border` | `surface/base` | #7E8084 | #0F1114 | 4.78 | 3.0 | ✓ |
| Dark | graphic | `status/neutral/border` | `surface/raised` | #7E8084 | #1A1C1F | 4.32 | 3.0 | ✓ |
| Dark | graphic | `status/neutral/border` | `surface/overlay` | #7E8084 | #232528 | 3.88 | 3.0 | ✓ |
| Dark | graphic | `status/neutral/border` | `surface/inset` | #7E8084 | #08090C | 5.03 | 3.0 | ✓ |
| Dark | text | `status/attention/fg` | `surface/base` | #ECB758 | #0F1114 | 10.34 | 4.5 | ✓ |
| Dark | text | `status/attention/fg` | `surface/raised` | #ECB758 | #1A1C1F | 9.34 | 4.5 | ✓ |
| Dark | text | `status/attention/fg` | `surface/overlay` | #ECB758 | #232528 | 8.40 | 4.5 | ✓ |
| Dark | text | `status/attention/fg` | `surface/inset` | #ECB758 | #08090C | 10.89 | 4.5 | ✓ |
| Dark | text | `status/attention/fg` | `status/attention/bg` | #ECB758 | #2F2107 | 8.56 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/attention/bg` | #F2F5F9 | #2F2107 | 14.32 | 4.5 | ✓ |
| Dark | graphic | `status/attention/border` | `surface/base` | #9B6E01 | #0F1114 | 4.16 | 3.0 | ✓ |
| Dark | graphic | `status/attention/border` | `surface/raised` | #9B6E01 | #1A1C1F | 3.76 | 3.0 | ✓ |
| Dark | graphic | `status/attention/border` | `surface/overlay` | #9B6E01 | #232528 | 3.38 | 3.0 | ✓ |
| Dark | graphic | `status/attention/border` | `surface/inset` | #9B6E01 | #08090C | 4.38 | 3.0 | ✓ |
| Dark | text | `status/positive/fg` | `surface/base` | #8BD4A9 | #0F1114 | 10.88 | 4.5 | ✓ |
| Dark | text | `status/positive/fg` | `surface/raised` | #8BD4A9 | #1A1C1F | 9.83 | 4.5 | ✓ |
| Dark | text | `status/positive/fg` | `surface/overlay` | #8BD4A9 | #232528 | 8.84 | 4.5 | ✓ |
| Dark | text | `status/positive/fg` | `surface/inset` | #8BD4A9 | #08090C | 11.46 | 4.5 | ✓ |
| Dark | text | `status/positive/fg` | `status/positive/bg` | #8BD4A9 | #15291E | 8.84 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/positive/bg` | #F2F5F9 | #15291E | 14.04 | 4.5 | ✓ |
| Dark | graphic | `status/positive/border` | `surface/base` | #278C5C | #0F1114 | 4.49 | 3.0 | ✓ |
| Dark | graphic | `status/positive/border` | `surface/raised` | #278C5C | #1A1C1F | 4.06 | 3.0 | ✓ |
| Dark | graphic | `status/positive/border` | `surface/overlay` | #278C5C | #232528 | 3.65 | 3.0 | ✓ |
| Dark | graphic | `status/positive/border` | `surface/inset` | #278C5C | #08090C | 4.73 | 3.0 | ✓ |
| Dark | text | `status/negative/fg` | `surface/base` | #FEA88D | #0F1114 | 10.08 | 4.5 | ✓ |
| Dark | text | `status/negative/fg` | `surface/raised` | #FEA88D | #1A1C1F | 9.11 | 4.5 | ✓ |
| Dark | text | `status/negative/fg` | `surface/overlay` | #FEA88D | #232528 | 8.19 | 4.5 | ✓ |
| Dark | text | `status/negative/fg` | `surface/inset` | #FEA88D | #08090C | 10.62 | 4.5 | ✓ |
| Dark | text | `status/negative/fg` | `status/negative/bg` | #FEA88D | #371B12 | 8.43 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/negative/bg` | #F2F5F9 | #371B12 | 14.46 | 4.5 | ✓ |
| Dark | graphic | `status/negative/border` | `surface/base` | #C5491E | #0F1114 | 3.91 | 3.0 | ✓ |
| Dark | graphic | `status/negative/border` | `surface/raised` | #C5491E | #1A1C1F | 3.53 | 3.0 | ✓ |
| Dark | graphic | `status/negative/border` | `surface/overlay` | #C5491E | #232528 | 3.18 | 3.0 | ✓ |
| Dark | graphic | `status/negative/border` | `surface/inset` | #C5491E | #08090C | 4.12 | 3.0 | ✓ |
| Dark | text | `status/fault/fg` | `surface/base` | #FF9FC5 | #0F1114 | 9.92 | 4.5 | ✓ |
| Dark | text | `status/fault/fg` | `surface/raised` | #FF9FC5 | #1A1C1F | 8.96 | 4.5 | ✓ |
| Dark | text | `status/fault/fg` | `surface/overlay` | #FF9FC5 | #232528 | 8.06 | 4.5 | ✓ |
| Dark | text | `status/fault/fg` | `surface/inset` | #FF9FC5 | #08090C | 10.45 | 4.5 | ✓ |
| Dark | text | `status/fault/fg` | `status/fault/bg` | #FF9FC5 | #361A25 | 8.28 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/fault/bg` | #F2F5F9 | #361A25 | 14.42 | 4.5 | ✓ |
| Dark | graphic | `status/fault/border` | `surface/base` | #BE437C | #0F1114 | 3.86 | 3.0 | ✓ |
| Dark | graphic | `status/fault/border` | `surface/raised` | #BE437C | #1A1C1F | 3.48 | 3.0 | ✓ |
| Dark | graphic | `status/fault/border` | `surface/overlay` | #BE437C | #232528 | 3.13 | 3.0 | ✓ |
| Dark | graphic | `status/fault/border` | `surface/inset` | #BE437C | #08090C | 4.06 | 3.0 | ✓ |
| Dark | text | `status/unavailable/fg` | `surface/base` | #BEBED8 | #0F1114 | 10.40 | 4.5 | ✓ |
| Dark | text | `status/unavailable/fg` | `surface/raised` | #BEBED8 | #1A1C1F | 9.39 | 4.5 | ✓ |
| Dark | text | `status/unavailable/fg` | `surface/overlay` | #BEBED8 | #232528 | 8.45 | 4.5 | ✓ |
| Dark | text | `status/unavailable/fg` | `surface/inset` | #BEBED8 | #08090C | 10.95 | 4.5 | ✓ |
| Dark | text | `status/unavailable/fg` | `status/unavailable/bg` | #BEBED8 | #23232A | 8.58 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/unavailable/bg` | #F2F5F9 | #23232A | 14.28 | 4.5 | ✓ |
| Dark | graphic | `status/unavailable/border` | `surface/base` | #747491 | #0F1114 | 4.19 | 3.0 | ✓ |
| Dark | graphic | `status/unavailable/border` | `surface/raised` | #747491 | #1A1C1F | 3.78 | 3.0 | ✓ |
| Dark | graphic | `status/unavailable/border` | `surface/overlay` | #747491 | #232528 | 3.40 | 3.0 | ✓ |
| Dark | graphic | `status/unavailable/border` | `surface/inset` | #747491 | #08090C | 4.41 | 3.0 | ✓ |
| Dark | graphic | `border/strong` | `surface/base` | #7E8084 | #0F1114 | 4.78 | 3.0 | ✓ |
| Dark | graphic | `border/strong` | `surface/raised` | #7E8084 | #1A1C1F | 4.32 | 3.0 | ✓ |
| Dark | graphic | `border/strong` | `surface/overlay` | #7E8084 | #232528 | 3.88 | 3.0 | ✓ |
| Dark | graphic | `border/strong` | `surface/inset` | #7E8084 | #08090C | 5.03 | 3.0 | ✓ |
| Dark | graphic | `accent/focus-ring` | `surface/base` | #78CCFF | #0F1114 | 10.70 | 3.0 | ✓ |
| Dark | graphic | `accent/focus-ring` | `surface/raised` | #78CCFF | #1A1C1F | 9.66 | 3.0 | ✓ |
| Dark | graphic | `accent/focus-ring` | `surface/overlay` | #78CCFF | #232528 | 8.69 | 3.0 | ✓ |
| Dark | graphic | `accent/focus-ring` | `surface/inset` | #78CCFF | #08090C | 11.26 | 3.0 | ✓ |
| Dark | graphic | `accent/live` | `surface/base` | #03B4FE | #0F1114 | 8.07 | 3.0 | ✓ |
| Dark | graphic | `accent/live` | `surface/raised` | #03B4FE | #1A1C1F | 7.29 | 3.0 | ✓ |
| Dark | graphic | `accent/live` | `surface/overlay` | #03B4FE | #232528 | 6.56 | 3.0 | ✓ |
| Dark | graphic | `accent/live` | `surface/inset` | #03B4FE | #08090C | 8.50 | 3.0 | ✓ |
| Dark | decorative | `border/subtle` | `surface/base` | #2E3033 | #0F1114 | 1.43 | — | ✓ |
| Dark | decorative | `border/default` | `surface/base` | #3E4043 | #0F1114 | 1.82 | — | ✓ |
| Dark | decorative | `accent/default` | `surface/base` | #03B4FE | #0F1114 | 8.07 | — | ✓ |
| Dark | exempt (disabled) | `text/disabled` | `surface/base` | #4E5053 | #0F1114 | 2.34 | — | ✓ |
| Light | text | `text/primary` | `surface/base` | #0B0D0F | #F7FAFE | 18.60 | 4.5 | ✓ |
| Light | text | `text/primary` | `surface/raised` | #0B0D0F | #FFFFFF | 19.47 | 4.5 | ✓ |
| Light | text | `text/primary` | `surface/overlay` | #0B0D0F | #FFFFFF | 19.47 | 4.5 | ✓ |
| Light | text | `text/primary` | `surface/inset` | #0B0D0F | #F2F5F9 | 17.80 | 4.5 | ✓ |
| Light | text | `text/secondary` | `surface/base` | #4E5053 | #F7FAFE | 7.73 | 4.5 | ✓ |
| Light | text | `text/secondary` | `surface/raised` | #4E5053 | #FFFFFF | 8.09 | 4.5 | ✓ |
| Light | text | `text/secondary` | `surface/overlay` | #4E5053 | #FFFFFF | 8.09 | 4.5 | ✓ |
| Light | text | `text/secondary` | `surface/inset` | #4E5053 | #F2F5F9 | 7.40 | 4.5 | ✓ |
| Light | text | `text/tertiary` | `surface/base` | #67696C | #F7FAFE | 5.26 | 4.5 | ✓ |
| Light | text | `text/tertiary` | `surface/raised` | #67696C | #FFFFFF | 5.51 | 4.5 | ✓ |
| Light | text | `text/tertiary` | `surface/overlay` | #67696C | #FFFFFF | 5.51 | 4.5 | ✓ |
| Light | text | `text/tertiary` | `surface/inset` | #67696C | #F2F5F9 | 5.04 | 4.5 | ✓ |
| Light | text | `accent/text` | `surface/base` | #026895 | #F7FAFE | 5.87 | 4.5 | ✓ |
| Light | text | `accent/text` | `surface/raised` | #026895 | #FFFFFF | 6.15 | 4.5 | ✓ |
| Light | text | `accent/text` | `surface/overlay` | #026895 | #FFFFFF | 6.15 | 4.5 | ✓ |
| Light | text | `accent/text` | `surface/inset` | #026895 | #F2F5F9 | 5.62 | 4.5 | ✓ |
| Light | text | `text/primary` | `accent/subtle` | #0B0D0F | #ECF7FE | 17.89 | 4.5 | ✓ |
| Light | text | `text/secondary` | `accent/subtle` | #4E5053 | #ECF7FE | 7.43 | 4.5 | ✓ |
| Light | text | `accent/on-accent` | `accent/default` | #08090C | #03B4FE | 8.50 | 4.5 | ✓ |
| Light | text | `accent/on-accent` | `accent/hover` | #08090C | #78CCFF | 11.26 | 4.5 | ✓ |
| Light | text | `accent/on-accent` | `accent/pressed` | #08090C | #0A9AD9 | 6.29 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `surface/base` | #4E5053 | #F7FAFE | 7.73 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `surface/raised` | #4E5053 | #FFFFFF | 8.09 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `surface/overlay` | #4E5053 | #FFFFFF | 8.09 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `surface/inset` | #4E5053 | #F2F5F9 | 7.40 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `status/neutral/bg` | #4E5053 | #F2F5F9 | 7.40 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/neutral/bg` | #0B0D0F | #F2F5F9 | 17.80 | 4.5 | ✓ |
| Light | graphic | `status/neutral/border` | `surface/base` | #7E8084 | #F7FAFE | 3.78 | 3.0 | ✓ |
| Light | graphic | `status/neutral/border` | `surface/raised` | #7E8084 | #FFFFFF | 3.96 | 3.0 | ✓ |
| Light | graphic | `status/neutral/border` | `surface/overlay` | #7E8084 | #FFFFFF | 3.96 | 3.0 | ✓ |
| Light | graphic | `status/neutral/border` | `surface/inset` | #7E8084 | #F2F5F9 | 3.62 | 3.0 | ✓ |
| Light | text | `status/attention/fg` | `surface/base` | #7E5902 | #F7FAFE | 6.05 | 4.5 | ✓ |
| Light | text | `status/attention/fg` | `surface/raised` | #7E5902 | #FFFFFF | 6.33 | 4.5 | ✓ |
| Light | text | `status/attention/fg` | `surface/overlay` | #7E5902 | #FFFFFF | 6.33 | 4.5 | ✓ |
| Light | text | `status/attention/fg` | `surface/inset` | #7E5902 | #F2F5F9 | 5.79 | 4.5 | ✓ |
| Light | text | `status/attention/fg` | `status/attention/bg` | #7E5902 | #FFF4E1 | 5.81 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/attention/bg` | #0B0D0F | #FFF4E1 | 17.87 | 4.5 | ✓ |
| Light | graphic | `status/attention/border` | `surface/base` | #9B6E01 | #F7FAFE | 4.34 | 3.0 | ✓ |
| Light | graphic | `status/attention/border` | `surface/raised` | #9B6E01 | #FFFFFF | 4.54 | 3.0 | ✓ |
| Light | graphic | `status/attention/border` | `surface/overlay` | #9B6E01 | #FFFFFF | 4.54 | 3.0 | ✓ |
| Light | graphic | `status/attention/border` | `surface/inset` | #9B6E01 | #F2F5F9 | 4.15 | 3.0 | ✓ |
| Light | text | `status/positive/fg` | `surface/base` | #127248 | #F7FAFE | 5.69 | 4.5 | ✓ |
| Light | text | `status/positive/fg` | `surface/raised` | #127248 | #FFFFFF | 5.96 | 4.5 | ✓ |
| Light | text | `status/positive/fg` | `surface/overlay` | #127248 | #FFFFFF | 5.96 | 4.5 | ✓ |
| Light | text | `status/positive/fg` | `surface/inset` | #127248 | #F2F5F9 | 5.45 | 4.5 | ✓ |
| Light | text | `status/positive/fg` | `status/positive/bg` | #127248 | #E2FDEC | 5.53 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/positive/bg` | #0B0D0F | #E2FDEC | 18.07 | 4.5 | ✓ |
| Light | graphic | `status/positive/border` | `surface/base` | #278C5C | #F7FAFE | 4.02 | 3.0 | ✓ |
| Light | graphic | `status/positive/border` | `surface/raised` | #278C5C | #FFFFFF | 4.21 | 3.0 | ✓ |
| Light | graphic | `status/positive/border` | `surface/overlay` | #278C5C | #FFFFFF | 4.21 | 3.0 | ✓ |
| Light | graphic | `status/positive/border` | `surface/inset` | #278C5C | #F2F5F9 | 3.85 | 3.0 | ✓ |
| Light | text | `status/negative/fg` | `surface/base` | #A5360B | #F7FAFE | 6.40 | 4.5 | ✓ |
| Light | text | `status/negative/fg` | `surface/raised` | #A5360B | #FFFFFF | 6.70 | 4.5 | ✓ |
| Light | text | `status/negative/fg` | `surface/overlay` | #A5360B | #FFFFFF | 6.70 | 4.5 | ✓ |
| Light | text | `status/negative/fg` | `surface/inset` | #A5360B | #F2F5F9 | 6.13 | 4.5 | ✓ |
| Light | text | `status/negative/fg` | `status/negative/bg` | #A5360B | #FEF2EE | 6.11 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/negative/bg` | #0B0D0F | #FEF2EE | 17.75 | 4.5 | ✓ |
| Light | graphic | `status/negative/border` | `surface/base` | #C5491E | #F7FAFE | 4.62 | 3.0 | ✓ |
| Light | graphic | `status/negative/border` | `surface/raised` | #C5491E | #FFFFFF | 4.83 | 3.0 | ✓ |
| Light | graphic | `status/negative/border` | `surface/overlay` | #C5491E | #FFFFFF | 4.83 | 3.0 | ✓ |
| Light | graphic | `status/negative/border` | `surface/inset` | #C5491E | #F2F5F9 | 4.42 | 3.0 | ✓ |
| Light | text | `status/fault/fg` | `surface/base` | #9E3065 | #F7FAFE | 6.55 | 4.5 | ✓ |
| Light | text | `status/fault/fg` | `surface/raised` | #9E3065 | #FFFFFF | 6.85 | 4.5 | ✓ |
| Light | text | `status/fault/fg` | `surface/overlay` | #9E3065 | #FFFFFF | 6.85 | 4.5 | ✓ |
| Light | text | `status/fault/fg` | `surface/inset` | #9E3065 | #F2F5F9 | 6.27 | 4.5 | ✓ |
| Light | text | `status/fault/fg` | `status/fault/bg` | #9E3065 | #FFF1F6 | 6.25 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/fault/bg` | #0B0D0F | #FFF1F6 | 17.77 | 4.5 | ✓ |
| Light | graphic | `status/fault/border` | `surface/base` | #BE437C | #F7FAFE | 4.68 | 3.0 | ✓ |
| Light | graphic | `status/fault/border` | `surface/raised` | #BE437C | #FFFFFF | 4.90 | 3.0 | ✓ |
| Light | graphic | `status/fault/border` | `surface/overlay` | #BE437C | #FFFFFF | 4.90 | 3.0 | ✓ |
| Light | graphic | `status/fault/border` | `surface/inset` | #BE437C | #F2F5F9 | 4.48 | 3.0 | ✓ |
| Light | text | `status/unavailable/fg` | `surface/base` | #5E5D77 | #F7FAFE | 6.06 | 4.5 | ✓ |
| Light | text | `status/unavailable/fg` | `surface/raised` | #5E5D77 | #FFFFFF | 6.35 | 4.5 | ✓ |
| Light | text | `status/unavailable/fg` | `surface/overlay` | #5E5D77 | #FFFFFF | 6.35 | 4.5 | ✓ |
| Light | text | `status/unavailable/fg` | `surface/inset` | #5E5D77 | #F2F5F9 | 5.81 | 4.5 | ✓ |
| Light | text | `status/unavailable/fg` | `status/unavailable/bg` | #5E5D77 | #F4F4FE | 5.81 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/unavailable/bg` | #0B0D0F | #F4F4FE | 17.82 | 4.5 | ✓ |
| Light | graphic | `status/unavailable/border` | `surface/base` | #747491 | #F7FAFE | 4.31 | 3.0 | ✓ |
| Light | graphic | `status/unavailable/border` | `surface/raised` | #747491 | #FFFFFF | 4.52 | 3.0 | ✓ |
| Light | graphic | `status/unavailable/border` | `surface/overlay` | #747491 | #FFFFFF | 4.52 | 3.0 | ✓ |
| Light | graphic | `status/unavailable/border` | `surface/inset` | #747491 | #F2F5F9 | 4.13 | 3.0 | ✓ |
| Light | graphic | `border/strong` | `surface/base` | #7E8084 | #F7FAFE | 3.78 | 3.0 | ✓ |
| Light | graphic | `border/strong` | `surface/raised` | #7E8084 | #FFFFFF | 3.96 | 3.0 | ✓ |
| Light | graphic | `border/strong` | `surface/overlay` | #7E8084 | #FFFFFF | 3.96 | 3.0 | ✓ |
| Light | graphic | `border/strong` | `surface/inset` | #7E8084 | #F2F5F9 | 3.62 | 3.0 | ✓ |
| Light | graphic | `accent/focus-ring` | `surface/base` | #0880B6 | #F7FAFE | 4.20 | 3.0 | ✓ |
| Light | graphic | `accent/focus-ring` | `surface/raised` | #0880B6 | #FFFFFF | 4.40 | 3.0 | ✓ |
| Light | graphic | `accent/focus-ring` | `surface/overlay` | #0880B6 | #FFFFFF | 4.40 | 3.0 | ✓ |
| Light | graphic | `accent/focus-ring` | `surface/inset` | #0880B6 | #F2F5F9 | 4.02 | 3.0 | ✓ |
| Light | graphic | `accent/live` | `surface/base` | #0880B6 | #F7FAFE | 4.20 | 3.0 | ✓ |
| Light | graphic | `accent/live` | `surface/raised` | #0880B6 | #FFFFFF | 4.40 | 3.0 | ✓ |
| Light | graphic | `accent/live` | `surface/overlay` | #0880B6 | #FFFFFF | 4.40 | 3.0 | ✓ |
| Light | graphic | `accent/live` | `surface/inset` | #0880B6 | #F2F5F9 | 4.02 | 3.0 | ✓ |
| Light | decorative | `border/subtle` | `surface/base` | #E8EBEF | #F7FAFE | 1.14 | — | ✓ |
| Light | decorative | `border/default` | `surface/base` | #D2D4D8 | #F7FAFE | 1.42 | — | ✓ |
| Light | decorative | `accent/default` | `surface/base` | #03B4FE | #F7FAFE | 2.24 | — | ✓ |
| Light | exempt (disabled) | `text/disabled` | `surface/base` | #BBBEC2 | #F7FAFE | 1.78 | — | ✓ |


## All component pairs

| Mode | Kind | Foreground | Background | Ratio | Min | Used in |
|---|---|---|---|---|---|---|
| Dark | text | `text/tertiary` | `* (worst: surface/overlay)` | 5.78 | 4.5 | Input,Table cell,Table row,Data freshness indicator,Timeline row,Timeline row · special,Rule cell,Rule check row,Diff row,Pre-flight check item |
| Dark | text | `text/tertiary` | `surface/overlay` | 5.78 | 4.5 | Select,Toast,Side drawer |
| Dark | graphic | `text/tertiary` | `* (worst: surface/overlay)` | 5.78 | 3.0 | Timeline row · special |
| Dark | text | `text/tertiary` | `accent/subtle` | 5.81 | 4.5 | Timeline row,Streaming progress,Decision timeline |
| Dark | text | `accent/on-accent` | `accent/pressed` | 6.29 | 4.5 | Button |
| Dark | graphic | `accent/on-accent` | `accent/pressed` | 6.29 | 3.0 | Icon button |
| Dark | text | `text/tertiary` | `surface/raised` | 6.42 | 4.5 | Input,Select,Data table,Metric tile,Explanation card,Tool-call card,Review panel,Streaming progress,Pre-flight check,Decision timeline,Diff view |
| Dark | graphic | `text/tertiary` | `surface/raised` | 6.42 | 3.0 | Table header cell,Data table,Review panel,Decision timeline |
| Dark | graphic | `accent/live` | `* (worst: surface/overlay)` | 6.56 | 3.0 | Data freshness indicator |
| Dark | graphic | `status/neutral/fg` | `status/neutral/bg` | 7.09 | 3.0 | Decision badge,Review panel |
| Dark | text | `status/neutral/fg` | `status/neutral/bg` | 7.09 | 4.5 | Decision badge,Review panel |
| Dark | graphic | `accent/live` | `surface/raised` | 7.29 | 3.0 | Run status banner,Streaming progress |
| Dark | text | `text/tertiary` | `surface/inset` | 7.49 | 4.5 | Input,Explanation card,Diff row,Review panel,Diff view |
| Dark | text | `status/fault/fg` | `* (worst: surface/overlay)` | 8.06 | 4.5 | Input,Select,Timeline row,Pre-flight check item |
| Dark | graphic | `status/fault/fg` | `surface/overlay` | 8.06 | 3.0 | Toast |
| Dark | graphic | `status/fault/fg` | `* (worst: surface/overlay)` | 8.06 | 3.0 | Timeline row |
| Dark | graphic | `status/fault/fg` | `accent/subtle` | 8.11 | 3.0 | Timeline row |
| Dark | text | `status/fault/fg` | `accent/subtle` | 8.11 | 4.5 | Timeline row |
| Dark | graphic | `status/negative/fg` | `* (worst: surface/overlay)` | 8.19 | 3.0 | Table cell,Table row,Timeline row |
| Dark | graphic | `status/negative/fg` | `surface/overlay` | 8.19 | 3.0 | Table row |
| Dark | text | `status/negative/fg` | `* (worst: surface/overlay)` | 8.19 | 4.5 | Timeline row,Rule cell,Rule check row |
| Dark | graphic | `text/secondary` | `* (worst: surface/overlay)` | 8.24 | 3.0 | Icon button,Timeline row · special |
| Dark | text | `text/secondary` | `* (worst: surface/overlay)` | 8.24 | 4.5 | Switch,Tab,Qualifier tag,Table row,Tabs,Confidence indicator,Data freshness indicator,Timeline row,Timeline row · special,Rule check row,Diff row,Pre-flight check item |
| Dark | text | `text/secondary` | `surface/overlay` | 8.24 | 4.5 | Tab,Badge,Toast,Dialog,Tabs,Side drawer,Timeline row · special,Review panel,Decision timeline |
| Dark | graphic | `text/secondary` | `surface/overlay` | 8.24 | 3.0 | Toast,Dialog,Side drawer |
| Dark | graphic | `status/neutral/fg` | `* (worst: surface/overlay)` | 8.24 | 3.0 | Timeline row |
| Dark | text | `status/neutral/fg` | `* (worst: surface/overlay)` | 8.24 | 4.5 | Timeline row |
| Dark | graphic | `status/negative/fg` | `accent/subtle` | 8.25 | 3.0 | Table row,Data table,Timeline row,Decision timeline |
| Dark | text | `status/negative/fg` | `accent/subtle` | 8.25 | 4.5 | Timeline row,Decision timeline |
| Dark | text | `status/fault/fg` | `status/fault/bg` | 8.28 | 4.5 | Button,Dialog,Decision badge,Outage state |
| Dark | graphic | `status/fault/fg` | `status/fault/bg` | 8.28 | 3.0 | Button,Decision badge,Outage state |
| Dark | graphic | `text/secondary` | `accent/subtle` | 8.29 | 3.0 | Icon button |
| Dark | graphic | `status/neutral/fg` | `accent/subtle` | 8.29 | 3.0 | Timeline row |
| Dark | text | `status/neutral/fg` | `accent/subtle` | 8.29 | 4.5 | Timeline row |
| Dark | text | `text/secondary` | `accent/subtle` | 8.29 | 4.5 | Timeline row,Streaming progress,Decision timeline |
| Dark | graphic | `status/attention/fg` | `surface/overlay` | 8.40 | 3.0 | Toast |
| Dark | graphic | `status/attention/fg` | `* (worst: surface/overlay)` | 8.40 | 3.0 | Timeline row |
| Dark | text | `status/attention/fg` | `* (worst: surface/overlay)` | 8.40 | 4.5 | Timeline row,Pre-flight check item |
| Dark | graphic | `status/negative/fg` | `status/negative/bg` | 8.43 | 3.0 | Decision badge,Explanation card,Review panel |
| Dark | text | `status/negative/fg` | `status/negative/bg` | 8.43 | 4.5 | Decision badge,Explanation card,Review panel |
| Dark | graphic | `status/unavailable/fg` | `* (worst: surface/overlay)` | 8.45 | 3.0 | Timeline row |
| Dark | text | `status/unavailable/fg` | `* (worst: surface/overlay)` | 8.45 | 4.5 | Timeline row |
| Dark | graphic | `status/attention/fg` | `accent/subtle` | 8.45 | 3.0 | Timeline row |
| Dark | text | `status/attention/fg` | `accent/subtle` | 8.45 | 4.5 | Timeline row |
| Dark | text | `accent/on-accent` | `accent/default` | 8.50 | 4.5 | Button,Dialog,Review panel,Run status banner,Pre-flight check |
| Dark | graphic | `accent/on-accent` | `accent/default` | 8.50 | 3.0 | Button,Icon button,Review panel |
| Dark | graphic | `status/unavailable/fg` | `accent/subtle` | 8.50 | 3.0 | Timeline row |
| Dark | text | `status/unavailable/fg` | `accent/subtle` | 8.50 | 4.5 | Timeline row |
| Dark | graphic | `status/attention/fg` | `status/attention/bg` | 8.56 | 3.0 | Decision badge,Review panel |
| Dark | text | `status/attention/fg` | `status/attention/bg` | 8.56 | 4.5 | Decision badge,Review panel |
| Dark | graphic | `status/unavailable/fg` | `status/unavailable/bg` | 8.58 | 3.0 | Decision badge,Explanation card,Outage state |
| Dark | text | `status/unavailable/fg` | `status/unavailable/bg` | 8.58 | 4.5 | Decision badge,Explanation card,Outage state |
| Dark | text | `accent/text` | `* (worst: surface/overlay)` | 8.69 | 4.5 | Button,Timeline row · special,Pre-flight check item |
| Dark | graphic | `accent/text` | `* (worst: surface/overlay)` | 8.69 | 3.0 | Button |
| Dark | text | `accent/text` | `surface/overlay` | 8.69 | 4.5 | Toast,Side drawer |
| Dark | text | `accent/text` | `accent/subtle` | 8.75 | 4.5 | Button |
| Dark | text | `accent/text` | `status/unavailable/bg` | 8.83 | 4.5 | Outage state |
| Dark | graphic | `status/positive/fg` | `status/positive/bg` | 8.84 | 3.0 | Decision badge,Explanation card,Review panel,Diff view |
| Dark | text | `status/positive/fg` | `status/positive/bg` | 8.84 | 4.5 | Decision badge,Explanation card,Review panel,Diff view |
| Dark | graphic | `status/positive/fg` | `surface/overlay` | 8.84 | 3.0 | Toast |
| Dark | graphic | `status/positive/fg` | `* (worst: surface/overlay)` | 8.84 | 3.0 | Timeline row,Timeline row · special |
| Dark | text | `status/positive/fg` | `* (worst: surface/overlay)` | 8.84 | 4.5 | Timeline row,Timeline row · special |
| Dark | graphic | `status/positive/fg` | `accent/subtle` | 8.90 | 3.0 | Timeline row,Streaming progress |
| Dark | text | `status/positive/fg` | `accent/subtle` | 8.90 | 4.5 | Timeline row,Streaming progress |
| Dark | text | `accent/text` | `status/fault/bg` | 8.92 | 4.5 | Outage state |
| Dark | graphic | `status/fault/fg` | `surface/raised` | 8.96 | 3.0 | Tool-call card,Run status banner |
| Dark | text | `status/fault/fg` | `surface/raised` | 8.96 | 4.5 | Tool-call card,Run status banner,Pre-flight check |
| Dark | graphic | `status/negative/fg` | `surface/raised` | 9.11 | 3.0 | Table row,Streaming progress |
| Dark | text | `status/negative/fg` | `surface/raised` | 9.11 | 4.5 | Explanation card,Streaming progress |
| Dark | text | `text/secondary` | `surface/raised` | 9.15 | 4.5 | Input,Card,Table header cell,Data table,Metric tile,Explanation card,Tool-call card,Review panel,Run status banner,Streaming progress,Pre-flight check,Decision timeline,Diff view |
| Dark | graphic | `status/neutral/fg` | `surface/raised` | 9.15 | 3.0 | Data table,Run status banner,Streaming progress,Pre-flight check,Decision timeline |
| Dark | graphic | `text/secondary` | `surface/raised` | 9.15 | 3.0 | Tool-call card,Review panel,Decision timeline |
| Dark | text | `status/neutral/fg` | `surface/raised` | 9.15 | 4.5 | Streaming progress,Decision timeline |
| Dark | graphic | `status/attention/fg` | `surface/raised` | 9.34 | 3.0 | Data table,Run status banner,Decision timeline |
| Dark | text | `status/attention/fg` | `surface/raised` | 9.34 | 4.5 | Review panel,Run status banner,Pre-flight check,Decision timeline |
| Dark | graphic | `status/unavailable/fg` | `surface/raised` | 9.39 | 3.0 | Decision timeline |
| Dark | text | `status/unavailable/fg` | `surface/raised` | 9.39 | 4.5 | Decision timeline |
| Dark | text | `accent/text` | `surface/raised` | 9.66 | 4.5 | Explanation card,Tool-call card,Pre-flight check,Decision timeline |
| Dark | graphic | `status/positive/fg` | `surface/raised` | 9.83 | 3.0 | Data table,Tool-call card,Review panel,Streaming progress,Decision timeline |
| Dark | text | `status/positive/fg` | `surface/raised` | 9.83 | 4.5 | Tool-call card,Streaming progress,Decision timeline |
| Dark | text | `text/secondary` | `surface/base` | 10.14 | 4.5 | Tab,Card |
| Dark | text | `status/fault/fg` | `surface/inset` | 10.45 | 4.5 | Button |
| Dark | text | `status/negative/fg` | `surface/inset` | 10.62 | 4.5 | Explanation card |
| Dark | graphic | `text/secondary` | `surface/inset` | 10.67 | 3.0 | Select,Switch |
| Dark | text | `text/secondary` | `surface/inset` | 10.67 | 4.5 | Card,Diff row,Review panel,Diff view |
| Dark | text | `accent/on-accent` | `accent/hover` | 11.26 | 4.5 | Button |
| Dark | graphic | `accent/on-accent` | `accent/hover` | 11.26 | 3.0 | Icon button |
| Dark | text | `text/primary` | `* (worst: surface/overlay)` | 14.05 | 4.5 | Button,Input,Select,Checkbox,Switch,Tab,Table cell,Table row,Tabs,Confidence indicator,Data freshness indicator,Rule cell,Rule check row,Diff row,Pre-flight check item |
| Dark | text | `text/primary` | `surface/overlay` | 14.05 | 4.5 | Button,Select,Tooltip,Toast,Table row,Dialog,Side drawer |
| Dark | graphic | `text/primary` | `* (worst: surface/overlay)` | 14.05 | 3.0 | Button,Icon button,Timeline row · special |
| Dark | graphic | `text/primary` | `surface/overlay` | 14.05 | 3.0 | Icon button,Select |
| Dark | text | `text/primary` | `accent/subtle` | 14.14 | 4.5 | Table row,Data table |
| Dark | text | `text/primary` | `status/unavailable/bg` | 14.28 | 4.5 | Outage state |
| Dark | text | `text/primary` | `status/fault/bg` | 14.42 | 4.5 | Outage state |
| Dark | graphic | `text/primary` | `surface/raised` | 15.62 | 3.0 | Select,Table header cell,Data table,Review panel,Decision timeline |
| Dark | text | `text/primary` | `surface/raised` | 15.62 | 4.5 | Select,Card,Table header cell,Table row,Data table,Metric tile,Explanation card,Tool-call card,Review panel,Run status banner,Streaming progress,Pre-flight check,Decision timeline,Diff view |
| Dark | graphic | `text/inverse` | `text/primary` | 17.29 | 3.0 | Checkbox,Switch |
| Dark | text | `text/primary` | `surface/base` | 17.29 | 4.5 | Card |
| Dark | text | `text/primary` | `surface/inset` | 18.21 | 4.5 | Button,Input,Select,Card,Explanation card,Tool-call card,Diff row,Review panel,Code block,Diff view |
| Dark | graphic | `text/primary` | `surface/inset` | 18.21 | 3.0 | Icon button |
| Light | graphic | `accent/live` | `* (worst: surface/inset)` | 4.02 | 3.0 | Data freshness indicator |
| Light | graphic | `accent/live` | `surface/raised` | 4.40 | 3.0 | Run status banner,Streaming progress |
| Light | text | `text/tertiary` | `surface/inset` | 5.04 | 4.5 | Input,Explanation card,Diff row,Review panel,Diff view |
| Light | text | `text/tertiary` | `* (worst: surface/inset)` | 5.04 | 4.5 | Input,Table cell,Table row,Data freshness indicator,Timeline row,Timeline row · special,Rule cell,Rule check row,Diff row,Pre-flight check item |
| Light | graphic | `text/tertiary` | `* (worst: surface/inset)` | 5.04 | 3.0 | Timeline row · special |
| Light | text | `text/tertiary` | `accent/subtle` | 5.06 | 4.5 | Timeline row,Streaming progress,Decision timeline |
| Light | graphic | `status/positive/fg` | `* (worst: surface/inset)` | 5.45 | 3.0 | Timeline row,Timeline row · special |
| Light | text | `status/positive/fg` | `* (worst: surface/inset)` | 5.45 | 4.5 | Timeline row,Timeline row · special |
| Light | graphic | `status/positive/fg` | `accent/subtle` | 5.47 | 3.0 | Timeline row,Streaming progress |
| Light | text | `status/positive/fg` | `accent/subtle` | 5.47 | 4.5 | Timeline row,Streaming progress |
| Light | text | `text/tertiary` | `surface/raised` | 5.51 | 4.5 | Input,Select,Data table,Metric tile,Explanation card,Tool-call card,Review panel,Streaming progress,Pre-flight check,Decision timeline,Diff view |
| Light | text | `text/tertiary` | `surface/overlay` | 5.51 | 4.5 | Select,Toast,Side drawer |
| Light | graphic | `text/tertiary` | `surface/raised` | 5.51 | 3.0 | Table header cell,Data table,Review panel,Decision timeline |
| Light | graphic | `status/positive/fg` | `status/positive/bg` | 5.53 | 3.0 | Decision badge,Explanation card,Review panel,Diff view |
| Light | text | `status/positive/fg` | `status/positive/bg` | 5.53 | 4.5 | Decision badge,Explanation card,Review panel,Diff view |
| Light | text | `accent/text` | `status/fault/bg` | 5.61 | 4.5 | Outage state |
| Light | text | `accent/text` | `* (worst: surface/inset)` | 5.62 | 4.5 | Button,Timeline row · special,Pre-flight check item |
| Light | graphic | `accent/text` | `* (worst: surface/inset)` | 5.62 | 3.0 | Button |
| Light | text | `accent/text` | `status/unavailable/bg` | 5.62 | 4.5 | Outage state |
| Light | text | `accent/text` | `accent/subtle` | 5.65 | 4.5 | Button |
| Light | graphic | `status/attention/fg` | `* (worst: surface/inset)` | 5.79 | 3.0 | Timeline row |
| Light | text | `status/attention/fg` | `* (worst: surface/inset)` | 5.79 | 4.5 | Timeline row,Pre-flight check item |
| Light | graphic | `status/unavailable/fg` | `* (worst: surface/inset)` | 5.81 | 3.0 | Timeline row |
| Light | text | `status/unavailable/fg` | `* (worst: surface/inset)` | 5.81 | 4.5 | Timeline row |
| Light | graphic | `status/unavailable/fg` | `status/unavailable/bg` | 5.81 | 3.0 | Decision badge,Explanation card,Outage state |
| Light | text | `status/unavailable/fg` | `status/unavailable/bg` | 5.81 | 4.5 | Decision badge,Explanation card,Outage state |
| Light | graphic | `status/attention/fg` | `status/attention/bg` | 5.81 | 3.0 | Decision badge,Review panel |
| Light | text | `status/attention/fg` | `status/attention/bg` | 5.81 | 4.5 | Decision badge,Review panel |
| Light | graphic | `status/attention/fg` | `accent/subtle` | 5.82 | 3.0 | Timeline row |
| Light | text | `status/attention/fg` | `accent/subtle` | 5.82 | 4.5 | Timeline row |
| Light | graphic | `status/unavailable/fg` | `accent/subtle` | 5.83 | 3.0 | Timeline row |
| Light | text | `status/unavailable/fg` | `accent/subtle` | 5.83 | 4.5 | Timeline row |
| Light | graphic | `status/positive/fg` | `surface/overlay` | 5.96 | 3.0 | Toast |
| Light | graphic | `status/positive/fg` | `surface/raised` | 5.96 | 3.0 | Data table,Tool-call card,Review panel,Streaming progress,Decision timeline |
| Light | text | `status/positive/fg` | `surface/raised` | 5.96 | 4.5 | Tool-call card,Streaming progress,Decision timeline |
| Light | graphic | `status/negative/fg` | `status/negative/bg` | 6.11 | 3.0 | Decision badge,Explanation card,Review panel |
| Light | text | `status/negative/fg` | `status/negative/bg` | 6.11 | 4.5 | Decision badge,Explanation card,Review panel |
| Light | graphic | `status/negative/fg` | `* (worst: surface/inset)` | 6.13 | 3.0 | Table cell,Table row,Timeline row |
| Light | text | `status/negative/fg` | `* (worst: surface/inset)` | 6.13 | 4.5 | Timeline row,Rule cell,Rule check row |
| Light | text | `status/negative/fg` | `surface/inset` | 6.13 | 4.5 | Explanation card |
| Light | text | `accent/text` | `surface/overlay` | 6.15 | 4.5 | Toast,Side drawer |
| Light | text | `accent/text` | `surface/raised` | 6.15 | 4.5 | Explanation card,Tool-call card,Pre-flight check,Decision timeline |
| Light | graphic | `status/negative/fg` | `accent/subtle` | 6.16 | 3.0 | Table row,Data table,Timeline row,Decision timeline |
| Light | text | `status/negative/fg` | `accent/subtle` | 6.16 | 4.5 | Timeline row,Decision timeline |
| Light | text | `status/fault/fg` | `status/fault/bg` | 6.25 | 4.5 | Button,Dialog,Decision badge,Outage state |
| Light | graphic | `status/fault/fg` | `status/fault/bg` | 6.25 | 3.0 | Button,Decision badge,Outage state |
| Light | text | `status/fault/fg` | `surface/inset` | 6.27 | 4.5 | Button |
| Light | text | `status/fault/fg` | `* (worst: surface/inset)` | 6.27 | 4.5 | Input,Select,Timeline row,Pre-flight check item |
| Light | graphic | `status/fault/fg` | `* (worst: surface/inset)` | 6.27 | 3.0 | Timeline row |
| Light | text | `accent/on-accent` | `accent/pressed` | 6.29 | 4.5 | Button |
| Light | graphic | `accent/on-accent` | `accent/pressed` | 6.29 | 3.0 | Icon button |
| Light | graphic | `status/fault/fg` | `accent/subtle` | 6.30 | 3.0 | Timeline row |
| Light | text | `status/fault/fg` | `accent/subtle` | 6.30 | 4.5 | Timeline row |
| Light | graphic | `status/attention/fg` | `surface/overlay` | 6.33 | 3.0 | Toast |
| Light | graphic | `status/attention/fg` | `surface/raised` | 6.33 | 3.0 | Data table,Run status banner,Decision timeline |
| Light | text | `status/attention/fg` | `surface/raised` | 6.33 | 4.5 | Review panel,Run status banner,Pre-flight check,Decision timeline |
| Light | graphic | `status/unavailable/fg` | `surface/raised` | 6.35 | 3.0 | Decision timeline |
| Light | text | `status/unavailable/fg` | `surface/raised` | 6.35 | 4.5 | Decision timeline |
| Light | graphic | `status/negative/fg` | `surface/overlay` | 6.70 | 3.0 | Table row |
| Light | graphic | `status/negative/fg` | `surface/raised` | 6.70 | 3.0 | Table row,Streaming progress |
| Light | text | `status/negative/fg` | `surface/raised` | 6.70 | 4.5 | Explanation card,Streaming progress |
| Light | graphic | `status/fault/fg` | `surface/overlay` | 6.85 | 3.0 | Toast |
| Light | graphic | `status/fault/fg` | `surface/raised` | 6.85 | 3.0 | Tool-call card,Run status banner |
| Light | text | `status/fault/fg` | `surface/raised` | 6.85 | 4.5 | Tool-call card,Run status banner,Pre-flight check |
| Light | graphic | `text/secondary` | `* (worst: surface/inset)` | 7.40 | 3.0 | Icon button,Timeline row · special |
| Light | graphic | `text/secondary` | `surface/inset` | 7.40 | 3.0 | Select,Switch |
| Light | text | `text/secondary` | `* (worst: surface/inset)` | 7.40 | 4.5 | Switch,Tab,Qualifier tag,Table row,Tabs,Confidence indicator,Data freshness indicator,Timeline row,Timeline row · special,Rule check row,Diff row,Pre-flight check item |
| Light | text | `text/secondary` | `surface/inset` | 7.40 | 4.5 | Card,Diff row,Review panel,Diff view |
| Light | graphic | `status/neutral/fg` | `status/neutral/bg` | 7.40 | 3.0 | Decision badge,Review panel |
| Light | text | `status/neutral/fg` | `status/neutral/bg` | 7.40 | 4.5 | Decision badge,Review panel |
| Light | graphic | `status/neutral/fg` | `* (worst: surface/inset)` | 7.40 | 3.0 | Timeline row |
| Light | text | `status/neutral/fg` | `* (worst: surface/inset)` | 7.40 | 4.5 | Timeline row |
| Light | graphic | `text/secondary` | `accent/subtle` | 7.43 | 3.0 | Icon button |
| Light | graphic | `status/neutral/fg` | `accent/subtle` | 7.43 | 3.0 | Timeline row |
| Light | text | `status/neutral/fg` | `accent/subtle` | 7.43 | 4.5 | Timeline row |
| Light | text | `text/secondary` | `accent/subtle` | 7.43 | 4.5 | Timeline row,Streaming progress,Decision timeline |
| Light | text | `text/secondary` | `surface/base` | 7.73 | 4.5 | Tab,Card |
| Light | text | `text/secondary` | `surface/raised` | 8.09 | 4.5 | Input,Card,Table header cell,Data table,Metric tile,Explanation card,Tool-call card,Review panel,Run status banner,Streaming progress,Pre-flight check,Decision timeline,Diff view |
| Light | text | `text/secondary` | `surface/overlay` | 8.09 | 4.5 | Tab,Badge,Toast,Dialog,Tabs,Side drawer,Timeline row · special,Review panel,Decision timeline |
| Light | graphic | `text/secondary` | `surface/overlay` | 8.09 | 3.0 | Toast,Dialog,Side drawer |
| Light | graphic | `status/neutral/fg` | `surface/raised` | 8.09 | 3.0 | Data table,Run status banner,Streaming progress,Pre-flight check,Decision timeline |
| Light | graphic | `text/secondary` | `surface/raised` | 8.09 | 3.0 | Tool-call card,Review panel,Decision timeline |
| Light | text | `status/neutral/fg` | `surface/raised` | 8.09 | 4.5 | Streaming progress,Decision timeline |
| Light | text | `accent/on-accent` | `accent/default` | 8.50 | 4.5 | Button,Dialog,Review panel,Run status banner,Pre-flight check |
| Light | graphic | `accent/on-accent` | `accent/default` | 8.50 | 3.0 | Button,Icon button,Review panel |
| Light | text | `accent/on-accent` | `accent/hover` | 11.26 | 4.5 | Button |
| Light | graphic | `accent/on-accent` | `accent/hover` | 11.26 | 3.0 | Icon button |
| Light | text | `text/primary` | `status/fault/bg` | 17.77 | 4.5 | Outage state |
| Light | text | `text/primary` | `* (worst: surface/inset)` | 17.80 | 4.5 | Button,Input,Select,Checkbox,Switch,Tab,Table cell,Table row,Tabs,Confidence indicator,Data freshness indicator,Rule cell,Rule check row,Diff row,Pre-flight check item |
| Light | text | `text/primary` | `surface/inset` | 17.80 | 4.5 | Button,Input,Select,Card,Explanation card,Tool-call card,Diff row,Review panel,Code block,Diff view |
| Light | graphic | `text/primary` | `* (worst: surface/inset)` | 17.80 | 3.0 | Button,Icon button,Timeline row · special |
| Light | graphic | `text/primary` | `surface/inset` | 17.80 | 3.0 | Icon button |
| Light | text | `text/primary` | `status/unavailable/bg` | 17.82 | 4.5 | Outage state |
| Light | text | `text/primary` | `accent/subtle` | 17.89 | 4.5 | Table row,Data table |
| Light | graphic | `text/inverse` | `text/primary` | 18.60 | 3.0 | Checkbox,Switch |
| Light | text | `text/primary` | `surface/base` | 18.60 | 4.5 | Card |
| Light | text | `text/primary` | `surface/overlay` | 19.47 | 4.5 | Button,Select,Tooltip,Toast,Table row,Dialog,Side drawer |
| Light | graphic | `text/primary` | `surface/overlay` | 19.47 | 3.0 | Icon button,Select |
| Light | graphic | `text/primary` | `surface/raised` | 19.47 | 3.0 | Select,Table header cell,Data table,Review panel,Decision timeline |
| Light | text | `text/primary` | `surface/raised` | 19.47 | 4.5 | Select,Card,Table header cell,Table row,Data table,Metric tile,Explanation card,Tool-call card,Review panel,Run status banner,Streaming progress,Pre-flight check,Decision timeline,Diff view |

**Exempt (disabled states, WCAG 1.4.3 / 1.4.11 exception):**

| Mode | Kind | Foreground | Background | Ratio | Used in |
|---|---|---|---|---|---|
| Dark | graphic | `text/disabled` | `border/subtle` | 1.64 | Checkbox,Switch |
| Dark | text | `text/disabled` | `surface/overlay` | 1.90 | Button,Review panel,Pre-flight check |
| Dark | text | `text/disabled` | `* (worst: surface/overlay)` | 1.90 | Button,Input,Select,Checkbox,Switch,Tab |
| Dark | graphic | `text/disabled` | `* (worst: surface/overlay)` | 1.90 | Icon button |
| Dark | graphic | `text/disabled` | `surface/overlay` | 1.90 | Icon button |
| Dark | text | `text/disabled` | `surface/raised` | 2.11 | Input,Select,Tab,Review panel |
| Dark | graphic | `text/disabled` | `surface/raised` | 2.11 | Select,Switch |
| Light | graphic | `text/disabled` | `border/subtle` | 1.56 | Checkbox,Switch |
| Light | text | `text/disabled` | `* (worst: surface/inset)` | 1.71 | Button,Input,Select,Checkbox,Switch,Tab |
| Light | graphic | `text/disabled` | `* (worst: surface/inset)` | 1.71 | Icon button |
| Light | text | `text/disabled` | `surface/overlay` | 1.87 | Button,Review panel,Pre-flight check |
| Light | graphic | `text/disabled` | `surface/overlay` | 1.87 | Icon button |
| Light | text | `text/disabled` | `surface/raised` | 1.87 | Input,Select,Tab,Review panel |
| Light | graphic | `text/disabled` | `surface/raised` | 1.87 | Select,Switch |


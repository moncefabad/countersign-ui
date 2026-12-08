# Tokens And Contrast

Every text and status pair, in both modes, measured on the final sRGB hex values in Figma. Every **component state** is checked as well.

## Summary

### Token pairs

- **304 pairs** checked, 294 of them required: 172 text pairs (minimum 4.5:1), 120 graphic pairs (minimum 3:1) and 2 state pairs (the two tab label tones, 3:1 apart). 10 are reported but exempt. **0 fail.**
- Standard: WCAG 2.2. Text needs 4.5:1 (1.4.3). Glyphs, control borders and focus rings need 3:1 (1.4.11).
- Exempt but still reported:
  - decorative borders (`border/subtle`, `border/default`);
  - the secondary button fill (`action/secondary`) against the page, because the button is identified by its label;
  - the ion mark colour (`accent/default`) against the page: it's never the only boundary of a control;
  - disabled text.

| Mode | Lowest text pair | Lowest graphic pair |
|---|---|---|
| Dark | `text/unselected` on `surface/track` · **4.84:1** | `status/fault/border` on `surface/selected` · **3.17:1** |
| Light | `text/tertiary` on `surface/selected` · **4.96:1** | `status/neutral/border` on `surface/selected` · **3.28:1** |

`npm run tokens:contrast` (part of `npm run check`) measures the same pairs on the generated CSS.

### Component states (extracted 2026-12-07)

- **What was checked:** 292 component variants on the Core and Trust pages (the 290 in `Components.md` plus the 2 of the Page header helper): 1,799 text and glyph/icon nodes. That's 117 unique foreground/background pairs, or 222 required checks across both modes.
- **Result: 0 fail.** 12 disabled-state checks are exempt and listed.

| Mode | Lowest text pair | Lowest glyph/icon pair |
|---|---|---|
| Dark | `text/unselected` on `* (worst: surface/selected)` · **4.56:1** (Tab) | `border/strong` on `surface/selected` · **3.32:1** (Sign-off panel) |
| Light | `text/tertiary` on `* (worst: surface/selected)` · **4.96:1** (Data freshness indicator) | `border/strong` on `surface/selected` · **3.28:1** (Sign-off panel) |

`*` means the element has no bound fill inside its component, so it inherits whatever it sits on. It's checked against all six surfaces (base, raised, overlay, inset, hover, selected), and the worst result counts. The Tab figure is that worst case: in use a tab always sits on its track, where the label is 4.84:1.

## Method

### Tokens (`scripts/tokens.py`)

1. **Primitives** are defined in OKLCH and converted to sRGB with the OKLab matrices (Björn Ottosson's published conversion). An out-of-gamut colour has its chroma reduced in 0.002 steps until it fits, then its channels are rounded to 8-bit hex.
2. **Semantic tokens** alias primitives per mode (`tokens/tokens.json`). The same file created the Figma variables.
3. **Contrast** uses the WCAG relative-luminance formula: (L1 + 0.05) / (L2 + 0.05).
4. **Pairs checked, per mode** ("all six surfaces" = base, raised, overlay, inset, hover, selected):
   - text primary, secondary, tertiary and accent/text on all six surfaces;
   - text primary and secondary on accent/subtle;
   - on-primary text on every primary button state, and text/primary on every secondary button state;
   - text/secondary on action/secondary (badges and tags);
   - the primary button fill on all six surfaces;
   - tabs: each label tone on its own background, and the two tones against each other;
   - on-accent text on every ion step;
   - each status fg on all six surfaces and on its own status bg;
   - text/primary on each status bg;
   - each status border on all six surfaces;
   - border/strong, focus ring and live pulse on all six surfaces.

### Component states (`scripts/component_contrast.py`)

1. **Extraction:** a read-only Figma script walked every variant of every component on the Core and Trust pages. For each visible text, vector or ellipse with a bound colour, it recorded the colour variable and the nearest ancestor's bound fill. The result is `tokens/component-pairs.json`.
2. **Exemptions:** variants named `state=disabled`, disabled nested instances (for example a disabled button inside the Review panel) and `text/disabled` are exempt.
3. **Measurement:** the script resolves both modes through `tokens/tokens.json` and writes `tokens/component-contrast.md`.

Run both: `python3 scripts/tokens.py && python3 scripts/component_contrast.py`.

## Changes the check forced

| Change | Why |
|---|---|
| Light primary fill from ion/600 with white text to ion/400 with dark text | White on ion/600 was 4.40:1 |
| Light status borders from step 500 to 600 | positive/border on light base was 2.92:1 |
| Light status/neutral/border from gray/400 to gray/500 | 2.54:1 on base |
| Dark status/neutral/border from gray/600 to gray/500 | 2.79:1 on overlay, found when the check was widened to all four surfaces |
| Light accent hover/pressed from ion/500 and ion/600 to ion/300 and ion/500 (same as Dark) | Dark text on pressed ion/600 was 4.53:1. It passed, but with no headroom. Lowest on-accent pair is now 6.29:1 |
| New `text/unselected` for unselected tab labels, instead of text/secondary | The selected and unselected label tones have to differ by 3:1, so the selected tab doesn't rely on its soft fill |

The primary button is now ink (`action/primary`), so the two rows about ion fills (the light primary fill and the light accent hover/pressed) no longer describe a button.

## All token pairs

| Mode | Kind | Foreground | Background | FG | BG | Ratio | Min | Pass |
|---|---|---|---|---|---|---|---|---|
| Dark | text | `text/primary` | `surface/base` | #F4F4F4 | #050505 | 18.53 | 4.5 | ✓ |
| Dark | text | `text/primary` | `surface/raised` | #F4F4F4 | #171717 | 16.30 | 4.5 | ✓ |
| Dark | text | `text/primary` | `surface/overlay` | #F4F4F4 | #1C1C1C | 15.49 | 4.5 | ✓ |
| Dark | text | `text/primary` | `surface/inset` | #F4F4F4 | #0F0F0F | 17.43 | 4.5 | ✓ |
| Dark | text | `text/primary` | `surface/hover` | #F4F4F4 | #1F1F1F | 14.99 | 4.5 | ✓ |
| Dark | text | `text/primary` | `surface/selected` | #F4F4F4 | #242424 | 14.11 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `surface/base` | #B9B9B9 | #050505 | 10.39 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `surface/raised` | #B9B9B9 | #171717 | 9.14 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `surface/overlay` | #B9B9B9 | #1C1C1C | 8.69 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `surface/inset` | #B9B9B9 | #0F0F0F | 9.77 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `surface/hover` | #B9B9B9 | #1F1F1F | 8.40 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `surface/selected` | #B9B9B9 | #242424 | 7.91 | 4.5 | ✓ |
| Dark | text | `text/tertiary` | `surface/base` | #9E9E9E | #050505 | 7.61 | 4.5 | ✓ |
| Dark | text | `text/tertiary` | `surface/raised` | #9E9E9E | #171717 | 6.69 | 4.5 | ✓ |
| Dark | text | `text/tertiary` | `surface/overlay` | #9E9E9E | #1C1C1C | 6.36 | 4.5 | ✓ |
| Dark | text | `text/tertiary` | `surface/inset` | #9E9E9E | #0F0F0F | 7.15 | 4.5 | ✓ |
| Dark | text | `text/tertiary` | `surface/hover` | #9E9E9E | #1F1F1F | 6.15 | 4.5 | ✓ |
| Dark | text | `text/tertiary` | `surface/selected` | #9E9E9E | #242424 | 5.79 | 4.5 | ✓ |
| Dark | text | `accent/text` | `surface/base` | #78CCFF | #050505 | 11.53 | 4.5 | ✓ |
| Dark | text | `accent/text` | `surface/raised` | #78CCFF | #171717 | 10.14 | 4.5 | ✓ |
| Dark | text | `accent/text` | `surface/overlay` | #78CCFF | #1C1C1C | 9.64 | 4.5 | ✓ |
| Dark | text | `accent/text` | `surface/inset` | #78CCFF | #0F0F0F | 10.84 | 4.5 | ✓ |
| Dark | text | `accent/text` | `surface/hover` | #78CCFF | #1F1F1F | 9.32 | 4.5 | ✓ |
| Dark | text | `accent/text` | `surface/selected` | #78CCFF | #242424 | 8.78 | 4.5 | ✓ |
| Dark | text | `text/primary` | `accent/subtle` | #F4F4F4 | #0E232F | 14.69 | 4.5 | ✓ |
| Dark | text | `text/secondary` | `accent/subtle` | #B9B9B9 | #0E232F | 8.23 | 4.5 | ✓ |
| Dark | text | `accent/on-accent` | `accent/default` | #050505 | #03B4FE | 8.70 | 4.5 | ✓ |
| Dark | text | `accent/on-accent` | `accent/hover` | #050505 | #78CCFF | 11.53 | 4.5 | ✓ |
| Dark | text | `accent/on-accent` | `accent/pressed` | #050505 | #0A9AD9 | 6.44 | 4.5 | ✓ |
| Dark | text | `action/on-primary` | `action/primary` | #050505 | #F4F4F4 | 18.53 | 4.5 | ✓ |
| Dark | text | `action/on-primary` | `action/primary-hover` | #050505 | #FFFFFF | 20.38 | 4.5 | ✓ |
| Dark | text | `action/on-primary` | `action/primary-pressed` | #050505 | #D6D6D6 | 14.02 | 4.5 | ✓ |
| Dark | text | `text/primary` | `action/secondary` | #F4F4F4 | #262626 | 13.76 | 4.5 | ✓ |
| Dark | text | `text/primary` | `action/secondary-hover` | #F4F4F4 | #343434 | 11.32 | 4.5 | ✓ |
| Dark | text | `text/primary` | `action/secondary-pressed` | #F4F4F4 | #1C1C1C | 15.49 | 4.5 | ✓ |
| Dark | graphic | `action/primary` | `surface/base` | #F4F4F4 | #050505 | 18.53 | 3.0 | ✓ |
| Dark | graphic | `action/primary` | `surface/raised` | #F4F4F4 | #171717 | 16.30 | 3.0 | ✓ |
| Dark | graphic | `action/primary` | `surface/overlay` | #F4F4F4 | #1C1C1C | 15.49 | 3.0 | ✓ |
| Dark | graphic | `action/primary` | `surface/inset` | #F4F4F4 | #0F0F0F | 17.43 | 3.0 | ✓ |
| Dark | graphic | `action/primary` | `surface/hover` | #F4F4F4 | #1F1F1F | 14.99 | 3.0 | ✓ |
| Dark | graphic | `action/primary` | `surface/selected` | #F4F4F4 | #242424 | 14.11 | 3.0 | ✓ |
| Dark | text | `text/unselected` | `surface/track` | #8B8B8B | #1F1F1F | 4.84 | 4.5 | ✓ |
| Dark | text | `text/primary` | `surface/track-selected` | #F4F4F4 | #343434 | 11.32 | 4.5 | ✓ |
| Dark | state | `text/primary` | `text/unselected` | #F4F4F4 | #8B8B8B | 3.10 | 3.0 | ✓ |
| Dark | text | `text/secondary` | `action/secondary` | #B9B9B9 | #262626 | 7.71 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `surface/base` | #B9B9B9 | #050505 | 10.39 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `surface/raised` | #B9B9B9 | #171717 | 9.14 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `surface/overlay` | #B9B9B9 | #1C1C1C | 8.69 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `surface/inset` | #B9B9B9 | #0F0F0F | 9.77 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `surface/hover` | #B9B9B9 | #1F1F1F | 8.40 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `surface/selected` | #B9B9B9 | #242424 | 7.91 | 4.5 | ✓ |
| Dark | text | `status/neutral/fg` | `status/neutral/bg` | #B9B9B9 | #262626 | 7.71 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/neutral/bg` | #F4F4F4 | #262626 | 13.76 | 4.5 | ✓ |
| Dark | graphic | `status/neutral/border` | `surface/base` | #848484 | #050505 | 5.45 | 3.0 | ✓ |
| Dark | graphic | `status/neutral/border` | `surface/raised` | #848484 | #171717 | 4.79 | 3.0 | ✓ |
| Dark | graphic | `status/neutral/border` | `surface/overlay` | #848484 | #1C1C1C | 4.56 | 3.0 | ✓ |
| Dark | graphic | `status/neutral/border` | `surface/inset` | #848484 | #0F0F0F | 5.13 | 3.0 | ✓ |
| Dark | graphic | `status/neutral/border` | `surface/hover` | #848484 | #1F1F1F | 4.41 | 3.0 | ✓ |
| Dark | graphic | `status/neutral/border` | `surface/selected` | #848484 | #242424 | 4.15 | 3.0 | ✓ |
| Dark | text | `status/attention/fg` | `surface/base` | #ECB758 | #050505 | 11.14 | 4.5 | ✓ |
| Dark | text | `status/attention/fg` | `surface/raised` | #ECB758 | #171717 | 9.80 | 4.5 | ✓ |
| Dark | text | `status/attention/fg` | `surface/overlay` | #ECB758 | #1C1C1C | 9.32 | 4.5 | ✓ |
| Dark | text | `status/attention/fg` | `surface/inset` | #ECB758 | #0F0F0F | 10.48 | 4.5 | ✓ |
| Dark | text | `status/attention/fg` | `surface/hover` | #ECB758 | #1F1F1F | 9.01 | 4.5 | ✓ |
| Dark | text | `status/attention/fg` | `surface/selected` | #ECB758 | #242424 | 8.49 | 4.5 | ✓ |
| Dark | text | `status/attention/fg` | `status/attention/bg` | #ECB758 | #2F2107 | 8.56 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/attention/bg` | #F4F4F4 | #2F2107 | 14.23 | 4.5 | ✓ |
| Dark | graphic | `status/attention/border` | `surface/base` | #9B6E01 | #050505 | 4.49 | 3.0 | ✓ |
| Dark | graphic | `status/attention/border` | `surface/raised` | #9B6E01 | #171717 | 3.95 | 3.0 | ✓ |
| Dark | graphic | `status/attention/border` | `surface/overlay` | #9B6E01 | #1C1C1C | 3.75 | 3.0 | ✓ |
| Dark | graphic | `status/attention/border` | `surface/inset` | #9B6E01 | #0F0F0F | 4.22 | 3.0 | ✓ |
| Dark | graphic | `status/attention/border` | `surface/hover` | #9B6E01 | #1F1F1F | 3.63 | 3.0 | ✓ |
| Dark | graphic | `status/attention/border` | `surface/selected` | #9B6E01 | #242424 | 3.42 | 3.0 | ✓ |
| Dark | text | `status/positive/fg` | `surface/base` | #8BD4A9 | #050505 | 11.73 | 4.5 | ✓ |
| Dark | text | `status/positive/fg` | `surface/raised` | #8BD4A9 | #171717 | 10.32 | 4.5 | ✓ |
| Dark | text | `status/positive/fg` | `surface/overlay` | #8BD4A9 | #1C1C1C | 9.81 | 4.5 | ✓ |
| Dark | text | `status/positive/fg` | `surface/inset` | #8BD4A9 | #0F0F0F | 11.03 | 4.5 | ✓ |
| Dark | text | `status/positive/fg` | `surface/hover` | #8BD4A9 | #1F1F1F | 9.49 | 4.5 | ✓ |
| Dark | text | `status/positive/fg` | `surface/selected` | #8BD4A9 | #242424 | 8.94 | 4.5 | ✓ |
| Dark | text | `status/positive/fg` | `status/positive/bg` | #8BD4A9 | #15291E | 8.84 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/positive/bg` | #F4F4F4 | #15291E | 13.96 | 4.5 | ✓ |
| Dark | graphic | `status/positive/border` | `surface/base` | #278C5C | #050505 | 4.84 | 3.0 | ✓ |
| Dark | graphic | `status/positive/border` | `surface/raised` | #278C5C | #171717 | 4.26 | 3.0 | ✓ |
| Dark | graphic | `status/positive/border` | `surface/overlay` | #278C5C | #1C1C1C | 4.05 | 3.0 | ✓ |
| Dark | graphic | `status/positive/border` | `surface/inset` | #278C5C | #0F0F0F | 4.56 | 3.0 | ✓ |
| Dark | graphic | `status/positive/border` | `surface/hover` | #278C5C | #1F1F1F | 3.92 | 3.0 | ✓ |
| Dark | graphic | `status/positive/border` | `surface/selected` | #278C5C | #242424 | 3.69 | 3.0 | ✓ |
| Dark | text | `status/negative/fg` | `surface/base` | #FEA88D | #050505 | 10.87 | 4.5 | ✓ |
| Dark | text | `status/negative/fg` | `surface/raised` | #FEA88D | #171717 | 9.56 | 4.5 | ✓ |
| Dark | text | `status/negative/fg` | `surface/overlay` | #FEA88D | #1C1C1C | 9.09 | 4.5 | ✓ |
| Dark | text | `status/negative/fg` | `surface/inset` | #FEA88D | #0F0F0F | 10.22 | 4.5 | ✓ |
| Dark | text | `status/negative/fg` | `surface/hover` | #FEA88D | #1F1F1F | 8.79 | 4.5 | ✓ |
| Dark | text | `status/negative/fg` | `surface/selected` | #FEA88D | #242424 | 8.28 | 4.5 | ✓ |
| Dark | text | `status/negative/fg` | `status/negative/bg` | #FEA88D | #371B12 | 8.43 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/negative/bg` | #F4F4F4 | #371B12 | 14.38 | 4.5 | ✓ |
| Dark | graphic | `status/negative/border` | `surface/base` | #C5491E | #050505 | 4.22 | 3.0 | ✓ |
| Dark | graphic | `status/negative/border` | `surface/raised` | #C5491E | #171717 | 3.71 | 3.0 | ✓ |
| Dark | graphic | `status/negative/border` | `surface/overlay` | #C5491E | #1C1C1C | 3.53 | 3.0 | ✓ |
| Dark | graphic | `status/negative/border` | `surface/inset` | #C5491E | #0F0F0F | 3.97 | 3.0 | ✓ |
| Dark | graphic | `status/negative/border` | `surface/hover` | #C5491E | #1F1F1F | 3.41 | 3.0 | ✓ |
| Dark | graphic | `status/negative/border` | `surface/selected` | #C5491E | #242424 | 3.21 | 3.0 | ✓ |
| Dark | text | `status/fault/fg` | `surface/base` | #FF9FC5 | #050505 | 10.69 | 4.5 | ✓ |
| Dark | text | `status/fault/fg` | `surface/raised` | #FF9FC5 | #171717 | 9.41 | 4.5 | ✓ |
| Dark | text | `status/fault/fg` | `surface/overlay` | #FF9FC5 | #1C1C1C | 8.94 | 4.5 | ✓ |
| Dark | text | `status/fault/fg` | `surface/inset` | #FF9FC5 | #0F0F0F | 10.06 | 4.5 | ✓ |
| Dark | text | `status/fault/fg` | `surface/hover` | #FF9FC5 | #1F1F1F | 8.65 | 4.5 | ✓ |
| Dark | text | `status/fault/fg` | `surface/selected` | #FF9FC5 | #242424 | 8.14 | 4.5 | ✓ |
| Dark | text | `status/fault/fg` | `status/fault/bg` | #FF9FC5 | #361A25 | 8.28 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/fault/bg` | #F4F4F4 | #361A25 | 14.34 | 4.5 | ✓ |
| Dark | graphic | `status/fault/border` | `surface/base` | #BE437C | #050505 | 4.16 | 3.0 | ✓ |
| Dark | graphic | `status/fault/border` | `surface/raised` | #BE437C | #171717 | 3.66 | 3.0 | ✓ |
| Dark | graphic | `status/fault/border` | `surface/overlay` | #BE437C | #1C1C1C | 3.48 | 3.0 | ✓ |
| Dark | graphic | `status/fault/border` | `surface/inset` | #BE437C | #0F0F0F | 3.91 | 3.0 | ✓ |
| Dark | graphic | `status/fault/border` | `surface/hover` | #BE437C | #1F1F1F | 3.36 | 3.0 | ✓ |
| Dark | graphic | `status/fault/border` | `surface/selected` | #BE437C | #242424 | 3.17 | 3.0 | ✓ |
| Dark | text | `status/unavailable/fg` | `surface/base` | #BEBED8 | #050505 | 11.21 | 4.5 | ✓ |
| Dark | text | `status/unavailable/fg` | `surface/raised` | #BEBED8 | #171717 | 9.86 | 4.5 | ✓ |
| Dark | text | `status/unavailable/fg` | `surface/overlay` | #BEBED8 | #1C1C1C | 9.37 | 4.5 | ✓ |
| Dark | text | `status/unavailable/fg` | `surface/inset` | #BEBED8 | #0F0F0F | 10.54 | 4.5 | ✓ |
| Dark | text | `status/unavailable/fg` | `surface/hover` | #BEBED8 | #1F1F1F | 9.06 | 4.5 | ✓ |
| Dark | text | `status/unavailable/fg` | `surface/selected` | #BEBED8 | #242424 | 8.53 | 4.5 | ✓ |
| Dark | text | `status/unavailable/fg` | `status/unavailable/bg` | #BEBED8 | #23232A | 8.58 | 4.5 | ✓ |
| Dark | text | `text/primary` | `status/unavailable/bg` | #F4F4F4 | #23232A | 14.19 | 4.5 | ✓ |
| Dark | graphic | `status/unavailable/border` | `surface/base` | #747491 | #050505 | 4.51 | 3.0 | ✓ |
| Dark | graphic | `status/unavailable/border` | `surface/raised` | #747491 | #171717 | 3.97 | 3.0 | ✓ |
| Dark | graphic | `status/unavailable/border` | `surface/overlay` | #747491 | #1C1C1C | 3.77 | 3.0 | ✓ |
| Dark | graphic | `status/unavailable/border` | `surface/inset` | #747491 | #0F0F0F | 4.24 | 3.0 | ✓ |
| Dark | graphic | `status/unavailable/border` | `surface/hover` | #747491 | #1F1F1F | 3.65 | 3.0 | ✓ |
| Dark | graphic | `status/unavailable/border` | `surface/selected` | #747491 | #242424 | 3.44 | 3.0 | ✓ |
| Dark | graphic | `border/strong` | `surface/base` | #747474 | #050505 | 4.36 | 3.0 | ✓ |
| Dark | graphic | `border/strong` | `surface/raised` | #747474 | #171717 | 3.84 | 3.0 | ✓ |
| Dark | graphic | `border/strong` | `surface/overlay` | #747474 | #1C1C1C | 3.65 | 3.0 | ✓ |
| Dark | graphic | `border/strong` | `surface/inset` | #747474 | #0F0F0F | 4.10 | 3.0 | ✓ |
| Dark | graphic | `border/strong` | `surface/hover` | #747474 | #1F1F1F | 3.53 | 3.0 | ✓ |
| Dark | graphic | `border/strong` | `surface/selected` | #747474 | #242424 | 3.32 | 3.0 | ✓ |
| Dark | graphic | `accent/focus-ring` | `surface/base` | #78CCFF | #050505 | 11.53 | 3.0 | ✓ |
| Dark | graphic | `accent/focus-ring` | `surface/raised` | #78CCFF | #171717 | 10.14 | 3.0 | ✓ |
| Dark | graphic | `accent/focus-ring` | `surface/overlay` | #78CCFF | #1C1C1C | 9.64 | 3.0 | ✓ |
| Dark | graphic | `accent/focus-ring` | `surface/inset` | #78CCFF | #0F0F0F | 10.84 | 3.0 | ✓ |
| Dark | graphic | `accent/focus-ring` | `surface/hover` | #78CCFF | #1F1F1F | 9.32 | 3.0 | ✓ |
| Dark | graphic | `accent/focus-ring` | `surface/selected` | #78CCFF | #242424 | 8.78 | 3.0 | ✓ |
| Dark | graphic | `accent/live` | `surface/base` | #03B4FE | #050505 | 8.70 | 3.0 | ✓ |
| Dark | graphic | `accent/live` | `surface/raised` | #03B4FE | #171717 | 7.65 | 3.0 | ✓ |
| Dark | graphic | `accent/live` | `surface/overlay` | #03B4FE | #1C1C1C | 7.27 | 3.0 | ✓ |
| Dark | graphic | `accent/live` | `surface/inset` | #03B4FE | #0F0F0F | 8.18 | 3.0 | ✓ |
| Dark | graphic | `accent/live` | `surface/hover` | #03B4FE | #1F1F1F | 7.04 | 3.0 | ✓ |
| Dark | graphic | `accent/live` | `surface/selected` | #03B4FE | #242424 | 6.63 | 3.0 | ✓ |
| Dark | decorative | `border/subtle` | `surface/base` | #1F1F1F | #050505 | 1.24 | — | ✓ |
| Dark | decorative | `border/default` | `surface/base` | #343434 | #050505 | 1.64 | — | ✓ |
| Dark | decorative | `accent/default` | `surface/base` | #03B4FE | #050505 | 8.70 | — | ✓ |
| Dark | decorative | `action/secondary` | `surface/base` | #262626 | #050505 | 1.35 | — | ✓ |
| Dark | exempt (disabled) | `text/disabled` | `surface/base` | #4D4D4D | #050505 | 2.41 | — | ✓ |
| Light | text | `text/primary` | `surface/base` | #0A0A0A | #FFFFFF | 19.80 | 4.5 | ✓ |
| Light | text | `text/primary` | `surface/raised` | #0A0A0A | #FFFFFF | 19.80 | 4.5 | ✓ |
| Light | text | `text/primary` | `surface/overlay` | #0A0A0A | #FFFFFF | 19.80 | 4.5 | ✓ |
| Light | text | `text/primary` | `surface/inset` | #0A0A0A | #F4F4F4 | 18.00 | 4.5 | ✓ |
| Light | text | `text/primary` | `surface/hover` | #0A0A0A | #F4F4F4 | 18.00 | 4.5 | ✓ |
| Light | text | `text/primary` | `surface/selected` | #0A0A0A | #F0F0F0 | 17.37 | 4.5 | ✓ |
| Light | text | `text/secondary` | `surface/base` | #4D4D4D | #FFFFFF | 8.45 | 4.5 | ✓ |
| Light | text | `text/secondary` | `surface/raised` | #4D4D4D | #FFFFFF | 8.45 | 4.5 | ✓ |
| Light | text | `text/secondary` | `surface/overlay` | #4D4D4D | #FFFFFF | 8.45 | 4.5 | ✓ |
| Light | text | `text/secondary` | `surface/inset` | #4D4D4D | #F4F4F4 | 7.69 | 4.5 | ✓ |
| Light | text | `text/secondary` | `surface/hover` | #4D4D4D | #F4F4F4 | 7.69 | 4.5 | ✓ |
| Light | text | `text/secondary` | `surface/selected` | #4D4D4D | #F0F0F0 | 7.42 | 4.5 | ✓ |
| Light | text | `text/tertiary` | `surface/base` | #676767 | #FFFFFF | 5.66 | 4.5 | ✓ |
| Light | text | `text/tertiary` | `surface/raised` | #676767 | #FFFFFF | 5.66 | 4.5 | ✓ |
| Light | text | `text/tertiary` | `surface/overlay` | #676767 | #FFFFFF | 5.66 | 4.5 | ✓ |
| Light | text | `text/tertiary` | `surface/inset` | #676767 | #F4F4F4 | 5.14 | 4.5 | ✓ |
| Light | text | `text/tertiary` | `surface/hover` | #676767 | #F4F4F4 | 5.14 | 4.5 | ✓ |
| Light | text | `text/tertiary` | `surface/selected` | #676767 | #F0F0F0 | 4.96 | 4.5 | ✓ |
| Light | text | `accent/text` | `surface/base` | #026895 | #FFFFFF | 6.15 | 4.5 | ✓ |
| Light | text | `accent/text` | `surface/raised` | #026895 | #FFFFFF | 6.15 | 4.5 | ✓ |
| Light | text | `accent/text` | `surface/overlay` | #026895 | #FFFFFF | 6.15 | 4.5 | ✓ |
| Light | text | `accent/text` | `surface/inset` | #026895 | #F4F4F4 | 5.59 | 4.5 | ✓ |
| Light | text | `accent/text` | `surface/hover` | #026895 | #F4F4F4 | 5.59 | 4.5 | ✓ |
| Light | text | `accent/text` | `surface/selected` | #026895 | #F0F0F0 | 5.39 | 4.5 | ✓ |
| Light | text | `text/primary` | `accent/subtle` | #0A0A0A | #ECF7FE | 18.20 | 4.5 | ✓ |
| Light | text | `text/secondary` | `accent/subtle` | #4D4D4D | #ECF7FE | 7.77 | 4.5 | ✓ |
| Light | text | `accent/on-accent` | `accent/default` | #050505 | #03B4FE | 8.70 | 4.5 | ✓ |
| Light | text | `accent/on-accent` | `accent/hover` | #050505 | #78CCFF | 11.53 | 4.5 | ✓ |
| Light | text | `accent/on-accent` | `accent/pressed` | #050505 | #0A9AD9 | 6.44 | 4.5 | ✓ |
| Light | text | `action/on-primary` | `action/primary` | #FFFFFF | #171717 | 17.93 | 4.5 | ✓ |
| Light | text | `action/on-primary` | `action/primary-hover` | #FFFFFF | #343434 | 12.45 | 4.5 | ✓ |
| Light | text | `action/on-primary` | `action/primary-pressed` | #FFFFFF | #050505 | 20.38 | 4.5 | ✓ |
| Light | text | `text/primary` | `action/secondary` | #0A0A0A | #EBEBEB | 16.61 | 4.5 | ✓ |
| Light | text | `text/primary` | `action/secondary-hover` | #0A0A0A | #E5E5E5 | 15.72 | 4.5 | ✓ |
| Light | text | `text/primary` | `action/secondary-pressed` | #0A0A0A | #D6D6D6 | 13.62 | 4.5 | ✓ |
| Light | graphic | `action/primary` | `surface/base` | #171717 | #FFFFFF | 17.93 | 3.0 | ✓ |
| Light | graphic | `action/primary` | `surface/raised` | #171717 | #FFFFFF | 17.93 | 3.0 | ✓ |
| Light | graphic | `action/primary` | `surface/overlay` | #171717 | #FFFFFF | 17.93 | 3.0 | ✓ |
| Light | graphic | `action/primary` | `surface/inset` | #171717 | #F4F4F4 | 16.30 | 3.0 | ✓ |
| Light | graphic | `action/primary` | `surface/hover` | #171717 | #F4F4F4 | 16.30 | 3.0 | ✓ |
| Light | graphic | `action/primary` | `surface/selected` | #171717 | #F0F0F0 | 15.73 | 3.0 | ✓ |
| Light | text | `text/unselected` | `surface/track` | #676767 | #F0F0F0 | 4.96 | 4.5 | ✓ |
| Light | text | `text/primary` | `surface/track-selected` | #0A0A0A | #FFFFFF | 19.80 | 4.5 | ✓ |
| Light | state | `text/primary` | `text/unselected` | #0A0A0A | #676767 | 3.50 | 3.0 | ✓ |
| Light | text | `text/secondary` | `action/secondary` | #4D4D4D | #EBEBEB | 7.09 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `surface/base` | #4D4D4D | #FFFFFF | 8.45 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `surface/raised` | #4D4D4D | #FFFFFF | 8.45 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `surface/overlay` | #4D4D4D | #FFFFFF | 8.45 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `surface/inset` | #4D4D4D | #F4F4F4 | 7.69 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `surface/hover` | #4D4D4D | #F4F4F4 | 7.69 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `surface/selected` | #4D4D4D | #F0F0F0 | 7.42 | 4.5 | ✓ |
| Light | text | `status/neutral/fg` | `status/neutral/bg` | #4D4D4D | #F0F0F0 | 7.42 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/neutral/bg` | #0A0A0A | #F0F0F0 | 17.37 | 4.5 | ✓ |
| Light | graphic | `status/neutral/border` | `surface/base` | #848484 | #FFFFFF | 3.74 | 3.0 | ✓ |
| Light | graphic | `status/neutral/border` | `surface/raised` | #848484 | #FFFFFF | 3.74 | 3.0 | ✓ |
| Light | graphic | `status/neutral/border` | `surface/overlay` | #848484 | #FFFFFF | 3.74 | 3.0 | ✓ |
| Light | graphic | `status/neutral/border` | `surface/inset` | #848484 | #F4F4F4 | 3.40 | 3.0 | ✓ |
| Light | graphic | `status/neutral/border` | `surface/hover` | #848484 | #F4F4F4 | 3.40 | 3.0 | ✓ |
| Light | graphic | `status/neutral/border` | `surface/selected` | #848484 | #F0F0F0 | 3.28 | 3.0 | ✓ |
| Light | text | `status/attention/fg` | `surface/base` | #7E5902 | #FFFFFF | 6.33 | 4.5 | ✓ |
| Light | text | `status/attention/fg` | `surface/raised` | #7E5902 | #FFFFFF | 6.33 | 4.5 | ✓ |
| Light | text | `status/attention/fg` | `surface/overlay` | #7E5902 | #FFFFFF | 6.33 | 4.5 | ✓ |
| Light | text | `status/attention/fg` | `surface/inset` | #7E5902 | #F4F4F4 | 5.76 | 4.5 | ✓ |
| Light | text | `status/attention/fg` | `surface/hover` | #7E5902 | #F4F4F4 | 5.76 | 4.5 | ✓ |
| Light | text | `status/attention/fg` | `surface/selected` | #7E5902 | #F0F0F0 | 5.56 | 4.5 | ✓ |
| Light | text | `status/attention/fg` | `status/attention/bg` | #7E5902 | #FFE6BD | 5.22 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/attention/bg` | #0A0A0A | #FFE6BD | 16.32 | 4.5 | ✓ |
| Light | graphic | `status/attention/border` | `surface/base` | #9B6E01 | #FFFFFF | 4.54 | 3.0 | ✓ |
| Light | graphic | `status/attention/border` | `surface/raised` | #9B6E01 | #FFFFFF | 4.54 | 3.0 | ✓ |
| Light | graphic | `status/attention/border` | `surface/overlay` | #9B6E01 | #FFFFFF | 4.54 | 3.0 | ✓ |
| Light | graphic | `status/attention/border` | `surface/inset` | #9B6E01 | #F4F4F4 | 4.13 | 3.0 | ✓ |
| Light | graphic | `status/attention/border` | `surface/hover` | #9B6E01 | #F4F4F4 | 4.13 | 3.0 | ✓ |
| Light | graphic | `status/attention/border` | `surface/selected` | #9B6E01 | #F0F0F0 | 3.98 | 3.0 | ✓ |
| Light | text | `status/positive/fg` | `surface/base` | #127248 | #FFFFFF | 5.96 | 4.5 | ✓ |
| Light | text | `status/positive/fg` | `surface/raised` | #127248 | #FFFFFF | 5.96 | 4.5 | ✓ |
| Light | text | `status/positive/fg` | `surface/overlay` | #127248 | #FFFFFF | 5.96 | 4.5 | ✓ |
| Light | text | `status/positive/fg` | `surface/inset` | #127248 | #F4F4F4 | 5.41 | 4.5 | ✓ |
| Light | text | `status/positive/fg` | `surface/hover` | #127248 | #F4F4F4 | 5.41 | 4.5 | ✓ |
| Light | text | `status/positive/fg` | `surface/selected` | #127248 | #F0F0F0 | 5.23 | 4.5 | ✓ |
| Light | text | `status/positive/fg` | `status/positive/bg` | #127248 | #CDF5DC | 5.02 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/positive/bg` | #0A0A0A | #CDF5DC | 16.68 | 4.5 | ✓ |
| Light | graphic | `status/positive/border` | `surface/base` | #278C5C | #FFFFFF | 4.21 | 3.0 | ✓ |
| Light | graphic | `status/positive/border` | `surface/raised` | #278C5C | #FFFFFF | 4.21 | 3.0 | ✓ |
| Light | graphic | `status/positive/border` | `surface/overlay` | #278C5C | #FFFFFF | 4.21 | 3.0 | ✓ |
| Light | graphic | `status/positive/border` | `surface/inset` | #278C5C | #F4F4F4 | 3.82 | 3.0 | ✓ |
| Light | graphic | `status/positive/border` | `surface/hover` | #278C5C | #F4F4F4 | 3.82 | 3.0 | ✓ |
| Light | graphic | `status/positive/border` | `surface/selected` | #278C5C | #F0F0F0 | 3.69 | 3.0 | ✓ |
| Light | text | `status/negative/fg` | `surface/base` | #A5360B | #FFFFFF | 6.70 | 4.5 | ✓ |
| Light | text | `status/negative/fg` | `surface/raised` | #A5360B | #FFFFFF | 6.70 | 4.5 | ✓ |
| Light | text | `status/negative/fg` | `surface/overlay` | #A5360B | #FFFFFF | 6.70 | 4.5 | ✓ |
| Light | text | `status/negative/fg` | `surface/inset` | #A5360B | #F4F4F4 | 6.10 | 4.5 | ✓ |
| Light | text | `status/negative/fg` | `surface/hover` | #A5360B | #F4F4F4 | 6.10 | 4.5 | ✓ |
| Light | text | `status/negative/fg` | `surface/selected` | #A5360B | #F0F0F0 | 5.88 | 4.5 | ✓ |
| Light | text | `status/negative/fg` | `status/negative/bg` | #A5360B | #FEE3DA | 5.50 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/negative/bg` | #0A0A0A | #FEE3DA | 16.23 | 4.5 | ✓ |
| Light | graphic | `status/negative/border` | `surface/base` | #C5491E | #FFFFFF | 4.83 | 3.0 | ✓ |
| Light | graphic | `status/negative/border` | `surface/raised` | #C5491E | #FFFFFF | 4.83 | 3.0 | ✓ |
| Light | graphic | `status/negative/border` | `surface/overlay` | #C5491E | #FFFFFF | 4.83 | 3.0 | ✓ |
| Light | graphic | `status/negative/border` | `surface/inset` | #C5491E | #F4F4F4 | 4.39 | 3.0 | ✓ |
| Light | graphic | `status/negative/border` | `surface/hover` | #C5491E | #F4F4F4 | 4.39 | 3.0 | ✓ |
| Light | graphic | `status/negative/border` | `surface/selected` | #C5491E | #F0F0F0 | 4.24 | 3.0 | ✓ |
| Light | text | `status/fault/fg` | `surface/base` | #9E3065 | #FFFFFF | 6.85 | 4.5 | ✓ |
| Light | text | `status/fault/fg` | `surface/raised` | #9E3065 | #FFFFFF | 6.85 | 4.5 | ✓ |
| Light | text | `status/fault/fg` | `surface/overlay` | #9E3065 | #FFFFFF | 6.85 | 4.5 | ✓ |
| Light | text | `status/fault/fg` | `surface/inset` | #9E3065 | #F4F4F4 | 6.23 | 4.5 | ✓ |
| Light | text | `status/fault/fg` | `surface/hover` | #9E3065 | #F4F4F4 | 6.23 | 4.5 | ✓ |
| Light | text | `status/fault/fg` | `surface/selected` | #9E3065 | #F0F0F0 | 6.01 | 4.5 | ✓ |
| Light | text | `status/fault/fg` | `status/fault/bg` | #9E3065 | #FFE0EB | 5.58 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/fault/bg` | #0A0A0A | #FFE0EB | 16.13 | 4.5 | ✓ |
| Light | graphic | `status/fault/border` | `surface/base` | #BE437C | #FFFFFF | 4.90 | 3.0 | ✓ |
| Light | graphic | `status/fault/border` | `surface/raised` | #BE437C | #FFFFFF | 4.90 | 3.0 | ✓ |
| Light | graphic | `status/fault/border` | `surface/overlay` | #BE437C | #FFFFFF | 4.90 | 3.0 | ✓ |
| Light | graphic | `status/fault/border` | `surface/inset` | #BE437C | #F4F4F4 | 4.46 | 3.0 | ✓ |
| Light | graphic | `status/fault/border` | `surface/hover` | #BE437C | #F4F4F4 | 4.46 | 3.0 | ✓ |
| Light | graphic | `status/fault/border` | `surface/selected` | #BE437C | #F0F0F0 | 4.30 | 3.0 | ✓ |
| Light | text | `status/unavailable/fg` | `surface/base` | #5E5D77 | #FFFFFF | 6.35 | 4.5 | ✓ |
| Light | text | `status/unavailable/fg` | `surface/raised` | #5E5D77 | #FFFFFF | 6.35 | 4.5 | ✓ |
| Light | text | `status/unavailable/fg` | `surface/overlay` | #5E5D77 | #FFFFFF | 6.35 | 4.5 | ✓ |
| Light | text | `status/unavailable/fg` | `surface/inset` | #5E5D77 | #F4F4F4 | 5.77 | 4.5 | ✓ |
| Light | text | `status/unavailable/fg` | `surface/hover` | #5E5D77 | #F4F4F4 | 5.77 | 4.5 | ✓ |
| Light | text | `status/unavailable/fg` | `surface/selected` | #5E5D77 | #F0F0F0 | 5.57 | 4.5 | ✓ |
| Light | text | `status/unavailable/fg` | `status/unavailable/bg` | #5E5D77 | #E8E8F7 | 5.23 | 4.5 | ✓ |
| Light | text | `text/primary` | `status/unavailable/bg` | #0A0A0A | #E8E8F7 | 16.33 | 4.5 | ✓ |
| Light | graphic | `status/unavailable/border` | `surface/base` | #747491 | #FFFFFF | 4.52 | 3.0 | ✓ |
| Light | graphic | `status/unavailable/border` | `surface/raised` | #747491 | #FFFFFF | 4.52 | 3.0 | ✓ |
| Light | graphic | `status/unavailable/border` | `surface/overlay` | #747491 | #FFFFFF | 4.52 | 3.0 | ✓ |
| Light | graphic | `status/unavailable/border` | `surface/inset` | #747491 | #F4F4F4 | 4.11 | 3.0 | ✓ |
| Light | graphic | `status/unavailable/border` | `surface/hover` | #747491 | #F4F4F4 | 4.11 | 3.0 | ✓ |
| Light | graphic | `status/unavailable/border` | `surface/selected` | #747491 | #F0F0F0 | 3.96 | 3.0 | ✓ |
| Light | graphic | `border/strong` | `surface/base` | #848484 | #FFFFFF | 3.74 | 3.0 | ✓ |
| Light | graphic | `border/strong` | `surface/raised` | #848484 | #FFFFFF | 3.74 | 3.0 | ✓ |
| Light | graphic | `border/strong` | `surface/overlay` | #848484 | #FFFFFF | 3.74 | 3.0 | ✓ |
| Light | graphic | `border/strong` | `surface/inset` | #848484 | #F4F4F4 | 3.40 | 3.0 | ✓ |
| Light | graphic | `border/strong` | `surface/hover` | #848484 | #F4F4F4 | 3.40 | 3.0 | ✓ |
| Light | graphic | `border/strong` | `surface/selected` | #848484 | #F0F0F0 | 3.28 | 3.0 | ✓ |
| Light | graphic | `accent/focus-ring` | `surface/base` | #0880B6 | #FFFFFF | 4.40 | 3.0 | ✓ |
| Light | graphic | `accent/focus-ring` | `surface/raised` | #0880B6 | #FFFFFF | 4.40 | 3.0 | ✓ |
| Light | graphic | `accent/focus-ring` | `surface/overlay` | #0880B6 | #FFFFFF | 4.40 | 3.0 | ✓ |
| Light | graphic | `accent/focus-ring` | `surface/inset` | #0880B6 | #F4F4F4 | 4.00 | 3.0 | ✓ |
| Light | graphic | `accent/focus-ring` | `surface/hover` | #0880B6 | #F4F4F4 | 4.00 | 3.0 | ✓ |
| Light | graphic | `accent/focus-ring` | `surface/selected` | #0880B6 | #F0F0F0 | 3.86 | 3.0 | ✓ |
| Light | graphic | `accent/live` | `surface/base` | #0880B6 | #FFFFFF | 4.40 | 3.0 | ✓ |
| Light | graphic | `accent/live` | `surface/raised` | #0880B6 | #FFFFFF | 4.40 | 3.0 | ✓ |
| Light | graphic | `accent/live` | `surface/overlay` | #0880B6 | #FFFFFF | 4.40 | 3.0 | ✓ |
| Light | graphic | `accent/live` | `surface/inset` | #0880B6 | #F4F4F4 | 4.00 | 3.0 | ✓ |
| Light | graphic | `accent/live` | `surface/hover` | #0880B6 | #F4F4F4 | 4.00 | 3.0 | ✓ |
| Light | graphic | `accent/live` | `surface/selected` | #0880B6 | #F0F0F0 | 3.86 | 3.0 | ✓ |
| Light | decorative | `border/subtle` | `surface/base` | #EBEBEB | #FFFFFF | 1.19 | — | ✓ |
| Light | decorative | `border/default` | `surface/base` | #D6D6D6 | #FFFFFF | 1.45 | — | ✓ |
| Light | decorative | `accent/default` | `surface/base` | #03B4FE | #FFFFFF | 2.34 | — | ✓ |
| Light | decorative | `action/secondary` | `surface/base` | #EBEBEB | #FFFFFF | 1.19 | — | ✓ |
| Light | exempt (disabled) | `text/disabled` | `surface/base` | #B9B9B9 | #FFFFFF | 1.96 | — | ✓ |

## All component pairs

| Mode | Kind | Foreground | Background | Ratio | Min | Used in |
|---|---|---|---|---|---|---|
| Dark | graphic | `border/strong` | `surface/selected` | 3.32 | 3.0 | Sign-off panel |
| Dark | graphic | `border/strong` | `surface/inset` | 4.10 | 3.0 | Sign-off panel |
| Dark | text | `text/unselected` | `* (worst: surface/selected)` | 4.56 | 4.5 | Tab |
| Dark | text | `text/unselected` | `surface/track` | 4.84 | 4.5 | Tabs,Tool-call card |
| Dark | text | `text/tertiary` | `* (worst: surface/selected)` | 5.79 | 4.5 | Data freshness indicator,Diff row,Input,Page header,Pre-flight check item,Rule cell,Rule check row,Table cell,Table row,Timeline row,Timeline row · special |
| Dark | graphic | `text/tertiary` | `* (worst: surface/selected)` | 5.79 | 3.0 | Table header cell,Timeline row · special |
| Dark | text | `text/tertiary` | `surface/selected` | 5.79 | 4.5 | Decision timeline,Timeline row |
| Dark | text | `text/tertiary` | `accent/subtle` | 6.03 | 4.5 | Decision timeline |
| Dark | text | `text/tertiary` | `surface/hover` | 6.15 | 4.5 | Input,Select |
| Dark | text | `text/tertiary` | `surface/overlay` | 6.36 | 4.5 | Select,Side drawer,Toast |
| Dark | graphic | `accent/live` | `* (worst: surface/selected)` | 6.63 | 3.0 | Data freshness indicator |
| Dark | graphic | `text/tertiary` | `surface/raised` | 6.69 | 3.0 | Data table,Decision timeline,Review panel,Sign-off panel |
| Dark | text | `text/tertiary` | `surface/raised` | 6.69 | 4.5 | Data table,Decision timeline,Diff view,Explanation card,Metric tile,Pre-flight check,Review panel,Sign-off panel,Tool-call card |
| Dark | text | `text/tertiary` | `surface/inset` | 7.15 | 4.5 | Explanation card,Sign-off panel |
| Dark | graphic | `accent/live` | `surface/raised` | 7.65 | 3.0 | Decision timeline,Run status banner |
| Dark | graphic | `text/secondary` | `action/secondary` | 7.71 | 3.0 | Icon button |
| Dark | text | `text/secondary` | `action/secondary` | 7.71 | 4.5 | Badge,Data freshness indicator,Decision timeline,Metric tile,Page header,Qualifier tag,Review panel,Timeline row · special |
| Dark | graphic | `status/neutral/fg` | `status/neutral/bg` | 7.71 | 3.0 | Decision badge,Review panel,Sign-off panel |
| Dark | text | `status/neutral/fg` | `status/neutral/bg` | 7.71 | 4.5 | Decision badge,Review panel,Sign-off panel |
| Dark | graphic | `text/secondary` | `* (worst: surface/selected)` | 7.91 | 3.0 | Icon button,Select,Switch,Timeline row · special |
| Dark | text | `text/secondary` | `* (worst: surface/selected)` | 7.91 | 4.5 | Confidence indicator,Data freshness indicator,Diff row,Outage state,Pre-flight check item,Rule check row,Switch,Table header cell,Table row,Timeline row,Timeline row · special |
| Dark | graphic | `status/neutral/fg` | `* (worst: surface/selected)` | 7.91 | 3.0 | Timeline row |
| Dark | text | `status/neutral/fg` | `* (worst: surface/selected)` | 7.91 | 4.5 | Timeline row |
| Dark | graphic | `status/neutral/fg` | `surface/selected` | 7.91 | 3.0 | Timeline row |
| Dark | text | `status/neutral/fg` | `surface/selected` | 7.91 | 4.5 | Timeline row |
| Dark | text | `text/secondary` | `surface/selected` | 7.91 | 4.5 | Decision timeline,Sign-off panel,Timeline row |
| Dark | text | `status/fault/fg` | `* (worst: surface/selected)` | 8.14 | 4.5 | Input,Pre-flight check item,Select,Timeline row |
| Dark | graphic | `status/fault/fg` | `* (worst: surface/selected)` | 8.14 | 3.0 | Timeline row |
| Dark | graphic | `status/fault/fg` | `surface/selected` | 8.14 | 3.0 | Timeline row |
| Dark | text | `status/fault/fg` | `surface/selected` | 8.14 | 4.5 | Timeline row |
| Dark | text | `text/secondary` | `accent/subtle` | 8.23 | 4.5 | Decision timeline |
| Dark | graphic | `status/fault/fg` | `status/fault/bg` | 8.28 | 3.0 | Decision badge |
| Dark | text | `status/fault/fg` | `status/fault/bg` | 8.28 | 4.5 | Decision badge |
| Dark | graphic | `status/negative/fg` | `* (worst: surface/selected)` | 8.28 | 3.0 | Table cell,Table row,Timeline row |
| Dark | graphic | `status/negative/fg` | `surface/selected` | 8.28 | 3.0 | Data table,Decision timeline,Table row,Timeline row |
| Dark | text | `status/negative/fg` | `* (worst: surface/selected)` | 8.28 | 4.5 | Rule cell,Rule check row,Timeline row |
| Dark | text | `status/negative/fg` | `surface/selected` | 8.28 | 4.5 | Decision timeline,Timeline row |
| Dark | graphic | `text/secondary` | `surface/hover` | 8.40 | 3.0 | Icon button |
| Dark | text | `text/secondary` | `surface/hover` | 8.40 | 4.5 | Input |
| Dark | graphic | `status/negative/fg` | `status/negative/bg` | 8.43 | 3.0 | Decision badge,Explanation card,Review panel |
| Dark | text | `status/negative/fg` | `status/negative/bg` | 8.43 | 4.5 | Decision badge,Explanation card,Review panel |
| Dark | graphic | `status/attention/fg` | `* (worst: surface/selected)` | 8.49 | 3.0 | Timeline row |
| Dark | text | `status/attention/fg` | `* (worst: surface/selected)` | 8.49 | 4.5 | Pre-flight check item,Timeline row |
| Dark | graphic | `status/attention/fg` | `surface/selected` | 8.49 | 3.0 | Timeline row |
| Dark | text | `status/attention/fg` | `surface/selected` | 8.49 | 4.5 | Timeline row |
| Dark | graphic | `status/unavailable/fg` | `* (worst: surface/selected)` | 8.53 | 3.0 | Outage state,Timeline row,Timeline row · special |
| Dark | text | `status/unavailable/fg` | `* (worst: surface/selected)` | 8.53 | 4.5 | Outage state,Timeline row,Timeline row · special |
| Dark | graphic | `status/unavailable/fg` | `surface/selected` | 8.53 | 3.0 | Timeline row |
| Dark | text | `status/unavailable/fg` | `surface/selected` | 8.53 | 4.5 | Timeline row |
| Dark | graphic | `status/attention/fg` | `status/attention/bg` | 8.56 | 3.0 | Decision badge,Review panel,Sign-off panel |
| Dark | text | `status/attention/fg` | `status/attention/bg` | 8.56 | 4.5 | Decision badge,Review panel,Sign-off panel |
| Dark | graphic | `status/unavailable/fg` | `status/unavailable/bg` | 8.58 | 3.0 | Decision badge,Explanation card |
| Dark | text | `status/unavailable/fg` | `status/unavailable/bg` | 8.58 | 4.5 | Decision badge,Explanation card |
| Dark | text | `text/secondary` | `surface/overlay` | 8.69 | 4.5 | Dialog,Side drawer,Toast |
| Dark | graphic | `text/secondary` | `surface/overlay` | 8.69 | 3.0 | Dialog,Side drawer,Toast |
| Dark | text | `accent/text` | `* (worst: surface/selected)` | 8.78 | 4.5 | Timeline row · special |
| Dark | graphic | `status/negative/fg` | `surface/hover` | 8.79 | 3.0 | Table row |
| Dark | graphic | `status/attention/fg` | `accent/subtle` | 8.83 | 3.0 | Decision timeline |
| Dark | text | `status/attention/fg` | `accent/subtle` | 8.83 | 4.5 | Decision timeline |
| Dark | graphic | `status/positive/fg` | `status/positive/bg` | 8.84 | 3.0 | Decision badge,Diff view,Explanation card,Review panel,Sign-off panel |
| Dark | text | `status/positive/fg` | `status/positive/bg` | 8.84 | 4.5 | Decision badge,Diff view,Explanation card,Review panel,Sign-off panel |
| Dark | graphic | `status/positive/fg` | `* (worst: surface/selected)` | 8.94 | 3.0 | Timeline row,Timeline row · special |
| Dark | text | `status/positive/fg` | `* (worst: surface/selected)` | 8.94 | 4.5 | Timeline row,Timeline row · special |
| Dark | graphic | `status/positive/fg` | `surface/selected` | 8.94 | 3.0 | Timeline row |
| Dark | text | `status/positive/fg` | `surface/selected` | 8.94 | 4.5 | Timeline row |
| Dark | graphic | `status/fault/fg` | `surface/overlay` | 8.94 | 3.0 | Toast |
| Dark | text | `text/secondary` | `surface/raised` | 9.14 | 4.5 | Card,Data table,Decision timeline,Diff view,Explanation card,Metric tile,Pre-flight check,Review panel,Run status banner,Sign-off panel,Tool-call card |
| Dark | graphic | `status/neutral/fg` | `surface/raised` | 9.14 | 3.0 | Data table,Decision timeline,Pre-flight check,Run status banner |
| Dark | graphic | `text/secondary` | `surface/raised` | 9.14 | 3.0 | Decision timeline,Review panel,Tool-call card |
| Dark | text | `status/neutral/fg` | `surface/raised` | 9.14 | 4.5 | Decision timeline |
| Dark | graphic | `status/attention/fg` | `surface/overlay` | 9.32 | 3.0 | Toast |
| Dark | graphic | `status/fault/fg` | `surface/raised` | 9.41 | 3.0 | Run status banner,Tool-call card |
| Dark | text | `status/fault/fg` | `surface/raised` | 9.41 | 4.5 | Pre-flight check,Run status banner,Tool-call card |
| Dark | text | `status/negative/fg` | `surface/raised` | 9.56 | 4.5 | Explanation card |
| Dark | text | `text/secondary` | `surface/inset` | 9.77 | 4.5 | Card,Sign-off panel |
| Dark | graphic | `status/attention/fg` | `surface/raised` | 9.80 | 3.0 | Data table,Decision timeline,Run status banner |
| Dark | text | `status/attention/fg` | `surface/raised` | 9.80 | 4.5 | Decision timeline,Pre-flight check,Review panel,Run status banner |
| Dark | graphic | `status/positive/fg` | `surface/overlay` | 9.81 | 3.0 | Toast |
| Dark | graphic | `status/unavailable/fg` | `surface/raised` | 9.86 | 3.0 | Data table,Decision timeline,Tool-call card |
| Dark | text | `status/unavailable/fg` | `surface/raised` | 9.86 | 4.5 | Data table,Decision timeline,Tool-call card |
| Dark | text | `accent/text` | `surface/raised` | 10.14 | 4.5 | Decision timeline |
| Dark | text | `status/negative/fg` | `surface/inset` | 10.22 | 4.5 | Explanation card |
| Dark | graphic | `status/positive/fg` | `surface/raised` | 10.32 | 3.0 | Data table,Decision timeline,Review panel,Tool-call card |
| Dark | text | `status/positive/fg` | `surface/raised` | 10.32 | 4.5 | Decision timeline,Tool-call card |
| Dark | text | `text/secondary` | `surface/base` | 10.39 | 4.5 | Card |
| Dark | text | `status/attention/fg` | `surface/inset` | 10.48 | 4.5 | Sign-off panel |
| Dark | text | `text/primary` | `action/secondary-hover` | 11.32 | 4.5 | Button,Sign-off panel |
| Dark | graphic | `text/primary` | `action/secondary-hover` | 11.32 | 3.0 | Button,Icon button |
| Dark | text | `text/primary` | `surface/track-selected` | 11.32 | 4.5 | Tab,Tabs,Tool-call card |
| Dark | text | `text/primary` | `action/secondary` | 13.76 | 4.5 | Button,Decision timeline,Dialog,Explanation card,Outage state,Pre-flight check,Pre-flight check item,Review panel,Run status banner,Side drawer,Sign-off panel,Tool-call card |
| Dark | graphic | `text/primary` | `action/secondary` | 13.76 | 3.0 | Button,Dialog,Icon button |
| Dark | text | `action/on-primary` | `action/primary-pressed` | 14.02 | 4.5 | Button |
| Dark | graphic | `action/on-primary` | `action/primary-pressed` | 14.02 | 3.0 | Icon button |
| Dark | text | `text/primary` | `* (worst: surface/selected)` | 14.11 | 4.5 | Button,Checkbox,Confidence indicator,Data freshness indicator,Diff row,Input,Outage state,Page header,Pre-flight check item,Rule cell,Rule check row,Select,Switch,Tab,Table cell,Table header cell,Table row,Timeline row · special |
| Dark | graphic | `text/primary` | `* (worst: surface/selected)` | 14.11 | 3.0 | Button,Table header cell,Timeline row · special |
| Dark | text | `text/primary` | `surface/selected` | 14.11 | 4.5 | Data table,Sign-off panel,Table row |
| Dark | graphic | `text/primary` | `surface/selected` | 14.11 | 3.0 | Sign-off panel |
| Dark | text | `text/primary` | `surface/hover` | 14.99 | 4.5 | Button,Select,Table row |
| Dark | text | `text/primary` | `action/secondary-pressed` | 15.49 | 4.5 | Button |
| Dark | graphic | `text/primary` | `action/secondary-pressed` | 15.49 | 3.0 | Button,Icon button |
| Dark | text | `text/primary` | `surface/overlay` | 15.49 | 4.5 | Dialog,Select,Side drawer,Toast,Tooltip |
| Dark | graphic | `text/primary` | `surface/overlay` | 15.49 | 3.0 | Select |
| Dark | text | `text/primary` | `surface/raised` | 16.30 | 4.5 | Card,Data table,Decision timeline,Diff view,Explanation card,Metric tile,Pre-flight check,Review panel,Run status banner,Sign-off panel,Tool-call card |
| Dark | graphic | `text/primary` | `surface/raised` | 16.30 | 3.0 | Data table,Decision timeline,Review panel,Sign-off panel |
| Dark | text | `text/primary` | `surface/inset` | 17.43 | 4.5 | Card,Code block,Explanation card,Review panel,Sign-off panel,Tool-call card |
| Dark | text | `action/on-primary` | `action/primary` | 18.53 | 4.5 | Button,Dialog,Pre-flight check,Review panel,Run status banner,Sign-off panel |
| Dark | graphic | `action/on-primary` | `action/primary` | 18.53 | 3.0 | Button,Icon button,Review panel |
| Dark | graphic | `text/inverse` | `text/primary` | 18.53 | 3.0 | Checkbox,Switch |
| Dark | text | `text/primary` | `surface/base` | 18.53 | 4.5 | Card |
| Dark | text | `action/on-primary` | `action/primary-hover` | 20.38 | 4.5 | Button |
| Dark | graphic | `action/on-primary` | `action/primary-hover` | 20.38 | 3.0 | Icon button |
| Light | graphic | `border/strong` | `surface/selected` | 3.28 | 3.0 | Sign-off panel |
| Light | graphic | `border/strong` | `surface/inset` | 3.40 | 3.0 | Sign-off panel |
| Light | graphic | `accent/live` | `* (worst: surface/selected)` | 3.86 | 3.0 | Data freshness indicator |
| Light | graphic | `accent/live` | `surface/raised` | 4.40 | 3.0 | Decision timeline,Run status banner |
| Light | text | `text/tertiary` | `* (worst: surface/selected)` | 4.96 | 4.5 | Data freshness indicator,Diff row,Input,Page header,Pre-flight check item,Rule cell,Rule check row,Table cell,Table row,Timeline row,Timeline row · special |
| Light | text | `text/unselected` | `* (worst: surface/selected)` | 4.96 | 4.5 | Tab |
| Light | text | `text/unselected` | `surface/track` | 4.96 | 4.5 | Tabs,Tool-call card |
| Light | graphic | `text/tertiary` | `* (worst: surface/selected)` | 4.96 | 3.0 | Table header cell,Timeline row · special |
| Light | text | `text/tertiary` | `surface/selected` | 4.96 | 4.5 | Decision timeline,Timeline row |
| Light | graphic | `status/positive/fg` | `status/positive/bg` | 5.02 | 3.0 | Decision badge,Diff view,Explanation card,Review panel,Sign-off panel |
| Light | text | `status/positive/fg` | `status/positive/bg` | 5.02 | 4.5 | Decision badge,Diff view,Explanation card,Review panel,Sign-off panel |
| Light | text | `text/tertiary` | `surface/hover` | 5.14 | 4.5 | Input,Select |
| Light | text | `text/tertiary` | `surface/inset` | 5.14 | 4.5 | Explanation card,Sign-off panel |
| Light | text | `text/tertiary` | `accent/subtle` | 5.20 | 4.5 | Decision timeline |
| Light | graphic | `status/attention/fg` | `status/attention/bg` | 5.22 | 3.0 | Decision badge,Review panel,Sign-off panel |
| Light | text | `status/attention/fg` | `status/attention/bg` | 5.22 | 4.5 | Decision badge,Review panel,Sign-off panel |
| Light | graphic | `status/positive/fg` | `* (worst: surface/selected)` | 5.23 | 3.0 | Timeline row,Timeline row · special |
| Light | text | `status/positive/fg` | `* (worst: surface/selected)` | 5.23 | 4.5 | Timeline row,Timeline row · special |
| Light | graphic | `status/positive/fg` | `surface/selected` | 5.23 | 3.0 | Timeline row |
| Light | text | `status/positive/fg` | `surface/selected` | 5.23 | 4.5 | Timeline row |
| Light | graphic | `status/unavailable/fg` | `status/unavailable/bg` | 5.23 | 3.0 | Decision badge,Explanation card |
| Light | text | `status/unavailable/fg` | `status/unavailable/bg` | 5.23 | 4.5 | Decision badge,Explanation card |
| Light | text | `accent/text` | `* (worst: surface/selected)` | 5.39 | 4.5 | Timeline row · special |
| Light | graphic | `status/negative/fg` | `status/negative/bg` | 5.50 | 3.0 | Decision badge,Explanation card,Review panel |
| Light | text | `status/negative/fg` | `status/negative/bg` | 5.50 | 4.5 | Decision badge,Explanation card,Review panel |
| Light | graphic | `status/attention/fg` | `* (worst: surface/selected)` | 5.56 | 3.0 | Timeline row |
| Light | text | `status/attention/fg` | `* (worst: surface/selected)` | 5.56 | 4.5 | Pre-flight check item,Timeline row |
| Light | graphic | `status/attention/fg` | `surface/selected` | 5.56 | 3.0 | Timeline row |
| Light | text | `status/attention/fg` | `surface/selected` | 5.56 | 4.5 | Timeline row |
| Light | graphic | `status/unavailable/fg` | `* (worst: surface/selected)` | 5.57 | 3.0 | Outage state,Timeline row,Timeline row · special |
| Light | text | `status/unavailable/fg` | `* (worst: surface/selected)` | 5.57 | 4.5 | Outage state,Timeline row,Timeline row · special |
| Light | graphic | `status/unavailable/fg` | `surface/selected` | 5.57 | 3.0 | Timeline row |
| Light | text | `status/unavailable/fg` | `surface/selected` | 5.57 | 4.5 | Timeline row |
| Light | graphic | `status/fault/fg` | `status/fault/bg` | 5.58 | 3.0 | Decision badge |
| Light | text | `status/fault/fg` | `status/fault/bg` | 5.58 | 4.5 | Decision badge |
| Light | text | `text/tertiary` | `surface/overlay` | 5.66 | 4.5 | Select,Side drawer,Toast |
| Light | graphic | `text/tertiary` | `surface/raised` | 5.66 | 3.0 | Data table,Decision timeline,Review panel,Sign-off panel |
| Light | text | `text/tertiary` | `surface/raised` | 5.66 | 4.5 | Data table,Decision timeline,Diff view,Explanation card,Metric tile,Pre-flight check,Review panel,Sign-off panel,Tool-call card |
| Light | text | `status/attention/fg` | `surface/inset` | 5.76 | 4.5 | Sign-off panel |
| Light | graphic | `status/attention/fg` | `accent/subtle` | 5.82 | 3.0 | Decision timeline |
| Light | text | `status/attention/fg` | `accent/subtle` | 5.82 | 4.5 | Decision timeline |
| Light | graphic | `status/negative/fg` | `* (worst: surface/selected)` | 5.88 | 3.0 | Table cell,Table row,Timeline row |
| Light | graphic | `status/negative/fg` | `surface/selected` | 5.88 | 3.0 | Data table,Decision timeline,Table row,Timeline row |
| Light | text | `status/negative/fg` | `* (worst: surface/selected)` | 5.88 | 4.5 | Rule cell,Rule check row,Timeline row |
| Light | text | `status/negative/fg` | `surface/selected` | 5.88 | 4.5 | Decision timeline,Timeline row |
| Light | graphic | `status/positive/fg` | `surface/overlay` | 5.96 | 3.0 | Toast |
| Light | graphic | `status/positive/fg` | `surface/raised` | 5.96 | 3.0 | Data table,Decision timeline,Review panel,Tool-call card |
| Light | text | `status/positive/fg` | `surface/raised` | 5.96 | 4.5 | Decision timeline,Tool-call card |
| Light | text | `status/fault/fg` | `* (worst: surface/selected)` | 6.01 | 4.5 | Input,Pre-flight check item,Select,Timeline row |
| Light | graphic | `status/fault/fg` | `* (worst: surface/selected)` | 6.01 | 3.0 | Timeline row |
| Light | graphic | `status/fault/fg` | `surface/selected` | 6.01 | 3.0 | Timeline row |
| Light | text | `status/fault/fg` | `surface/selected` | 6.01 | 4.5 | Timeline row |
| Light | graphic | `status/negative/fg` | `surface/hover` | 6.10 | 3.0 | Table row |
| Light | text | `status/negative/fg` | `surface/inset` | 6.10 | 4.5 | Explanation card |
| Light | text | `accent/text` | `surface/raised` | 6.15 | 4.5 | Decision timeline |
| Light | graphic | `status/attention/fg` | `surface/overlay` | 6.33 | 3.0 | Toast |
| Light | graphic | `status/attention/fg` | `surface/raised` | 6.33 | 3.0 | Data table,Decision timeline,Run status banner |
| Light | text | `status/attention/fg` | `surface/raised` | 6.33 | 4.5 | Decision timeline,Pre-flight check,Review panel,Run status banner |
| Light | graphic | `status/unavailable/fg` | `surface/raised` | 6.35 | 3.0 | Data table,Decision timeline,Tool-call card |
| Light | text | `status/unavailable/fg` | `surface/raised` | 6.35 | 4.5 | Data table,Decision timeline,Tool-call card |
| Light | text | `status/negative/fg` | `surface/raised` | 6.70 | 4.5 | Explanation card |
| Light | graphic | `status/fault/fg` | `surface/overlay` | 6.85 | 3.0 | Toast |
| Light | graphic | `status/fault/fg` | `surface/raised` | 6.85 | 3.0 | Run status banner,Tool-call card |
| Light | text | `status/fault/fg` | `surface/raised` | 6.85 | 4.5 | Pre-flight check,Run status banner,Tool-call card |
| Light | graphic | `text/secondary` | `action/secondary` | 7.09 | 3.0 | Icon button |
| Light | text | `text/secondary` | `action/secondary` | 7.09 | 4.5 | Badge,Data freshness indicator,Decision timeline,Metric tile,Page header,Qualifier tag,Review panel,Timeline row · special |
| Light | graphic | `text/secondary` | `* (worst: surface/selected)` | 7.42 | 3.0 | Icon button,Select,Switch,Timeline row · special |
| Light | text | `text/secondary` | `* (worst: surface/selected)` | 7.42 | 4.5 | Confidence indicator,Data freshness indicator,Diff row,Outage state,Pre-flight check item,Rule check row,Switch,Table header cell,Table row,Timeline row,Timeline row · special |
| Light | graphic | `status/neutral/fg` | `status/neutral/bg` | 7.42 | 3.0 | Decision badge,Review panel,Sign-off panel |
| Light | text | `status/neutral/fg` | `status/neutral/bg` | 7.42 | 4.5 | Decision badge,Review panel,Sign-off panel |
| Light | graphic | `status/neutral/fg` | `* (worst: surface/selected)` | 7.42 | 3.0 | Timeline row |
| Light | text | `status/neutral/fg` | `* (worst: surface/selected)` | 7.42 | 4.5 | Timeline row |
| Light | graphic | `status/neutral/fg` | `surface/selected` | 7.42 | 3.0 | Timeline row |
| Light | text | `status/neutral/fg` | `surface/selected` | 7.42 | 4.5 | Timeline row |
| Light | text | `text/secondary` | `surface/selected` | 7.42 | 4.5 | Decision timeline,Sign-off panel,Timeline row |
| Light | graphic | `text/secondary` | `surface/hover` | 7.69 | 3.0 | Icon button |
| Light | text | `text/secondary` | `surface/hover` | 7.69 | 4.5 | Input |
| Light | text | `text/secondary` | `surface/inset` | 7.69 | 4.5 | Card,Sign-off panel |
| Light | text | `text/secondary` | `accent/subtle` | 7.77 | 4.5 | Decision timeline |
| Light | text | `text/secondary` | `surface/base` | 8.45 | 4.5 | Card |
| Light | text | `text/secondary` | `surface/raised` | 8.45 | 4.5 | Card,Data table,Decision timeline,Diff view,Explanation card,Metric tile,Pre-flight check,Review panel,Run status banner,Sign-off panel,Tool-call card |
| Light | text | `text/secondary` | `surface/overlay` | 8.45 | 4.5 | Dialog,Side drawer,Toast |
| Light | graphic | `text/secondary` | `surface/overlay` | 8.45 | 3.0 | Dialog,Side drawer,Toast |
| Light | graphic | `status/neutral/fg` | `surface/raised` | 8.45 | 3.0 | Data table,Decision timeline,Pre-flight check,Run status banner |
| Light | graphic | `text/secondary` | `surface/raised` | 8.45 | 3.0 | Decision timeline,Review panel,Tool-call card |
| Light | text | `status/neutral/fg` | `surface/raised` | 8.45 | 4.5 | Decision timeline |
| Light | text | `action/on-primary` | `action/primary-hover` | 12.45 | 4.5 | Button |
| Light | graphic | `action/on-primary` | `action/primary-hover` | 12.45 | 3.0 | Icon button |
| Light | text | `text/primary` | `action/secondary-pressed` | 13.62 | 4.5 | Button |
| Light | graphic | `text/primary` | `action/secondary-pressed` | 13.62 | 3.0 | Button,Icon button |
| Light | text | `text/primary` | `action/secondary-hover` | 15.72 | 4.5 | Button,Sign-off panel |
| Light | graphic | `text/primary` | `action/secondary-hover` | 15.72 | 3.0 | Button,Icon button |
| Light | text | `text/primary` | `action/secondary` | 16.61 | 4.5 | Button,Decision timeline,Dialog,Explanation card,Outage state,Pre-flight check,Pre-flight check item,Review panel,Run status banner,Side drawer,Sign-off panel,Tool-call card |
| Light | graphic | `text/primary` | `action/secondary` | 16.61 | 3.0 | Button,Dialog,Icon button |
| Light | text | `text/primary` | `* (worst: surface/selected)` | 17.37 | 4.5 | Button,Checkbox,Confidence indicator,Data freshness indicator,Diff row,Input,Outage state,Page header,Pre-flight check item,Rule cell,Rule check row,Select,Switch,Tab,Table cell,Table header cell,Table row,Timeline row · special |
| Light | graphic | `text/primary` | `* (worst: surface/selected)` | 17.37 | 3.0 | Button,Table header cell,Timeline row · special |
| Light | text | `text/primary` | `surface/selected` | 17.37 | 4.5 | Data table,Sign-off panel,Table row |
| Light | graphic | `text/primary` | `surface/selected` | 17.37 | 3.0 | Sign-off panel |
| Light | text | `action/on-primary` | `action/primary` | 17.93 | 4.5 | Button,Dialog,Pre-flight check,Review panel,Run status banner,Sign-off panel |
| Light | graphic | `action/on-primary` | `action/primary` | 17.93 | 3.0 | Button,Icon button,Review panel |
| Light | text | `text/primary` | `surface/hover` | 18.00 | 4.5 | Button,Select,Table row |
| Light | text | `text/primary` | `surface/inset` | 18.00 | 4.5 | Card,Code block,Explanation card,Review panel,Sign-off panel,Tool-call card |
| Light | text | `text/primary` | `surface/overlay` | 19.80 | 4.5 | Dialog,Select,Side drawer,Toast,Tooltip |
| Light | graphic | `text/primary` | `surface/overlay` | 19.80 | 3.0 | Select |
| Light | graphic | `text/inverse` | `text/primary` | 19.80 | 3.0 | Checkbox,Switch |
| Light | text | `text/primary` | `surface/track-selected` | 19.80 | 4.5 | Tab,Tabs,Tool-call card |
| Light | text | `text/primary` | `surface/base` | 19.80 | 4.5 | Card |
| Light | text | `text/primary` | `surface/raised` | 19.80 | 4.5 | Card,Data table,Decision timeline,Diff view,Explanation card,Metric tile,Pre-flight check,Review panel,Run status banner,Sign-off panel,Tool-call card |
| Light | graphic | `text/primary` | `surface/raised` | 19.80 | 3.0 | Data table,Decision timeline,Review panel,Sign-off panel |
| Light | text | `action/on-primary` | `action/primary-pressed` | 20.38 | 4.5 | Button |
| Light | graphic | `action/on-primary` | `action/primary-pressed` | 20.38 | 3.0 | Icon button |

**Exempt (disabled states, WCAG 1.4.3 / 1.4.11 exception):**

| Mode | Kind | Foreground | Background | Ratio | Used in |
|---|---|---|---|---|---|
| Dark | graphic | `text/disabled` | `border/default` | 1.47 | Checkbox,Switch |
| Dark | text | `text/disabled` | `* (worst: surface/selected)` | 1.84 | Button,Checkbox,Input,Select,Switch,Tab |
| Dark | graphic | `text/disabled` | `* (worst: surface/selected)` | 1.84 | Icon button |
| Dark | text | `text/disabled` | `surface/hover` | 1.95 | Button,Input,Review panel,Select,Sign-off panel |
| Dark | graphic | `text/disabled` | `surface/hover` | 1.95 | Button,Icon button,Select |
| Dark | text | `text/tertiary` | `* (worst: surface/selected)` | 5.79 | Input |
| Light | graphic | `text/disabled` | `border/default` | 1.35 | Checkbox,Switch |
| Light | text | `text/disabled` | `* (worst: surface/selected)` | 1.72 | Button,Checkbox,Input,Select,Switch,Tab |
| Light | graphic | `text/disabled` | `* (worst: surface/selected)` | 1.72 | Icon button |
| Light | text | `text/disabled` | `surface/hover` | 1.78 | Button,Input,Review panel,Select,Sign-off panel |
| Light | graphic | `text/disabled` | `surface/hover` | 1.78 | Button,Icon button,Select |
| Light | text | `text/tertiary` | `* (worst: surface/selected)` | 4.96 | Input |

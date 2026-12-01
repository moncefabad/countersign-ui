# Tokens And Contrast

Every text and status pair, in both modes, measured on the final sRGB hex values that are in Figma.

## Summary

- **194 pairs** checked: 114 text pairs (minimum 4.5:1), 72 graphic pairs (minimum 3:1), 8 reported but exempt. **0 fail.**
- Standard: WCAG 2.2. Text 4.5:1 (1.4.3). Glyphs, control borders and focus rings 3:1 (1.4.11).
- Exempt and reported: decorative borders (`border/subtle`, `border/default`), the primary button fill against the page (`accent/default`, identified by its label), and disabled text.

| Mode | Lowest text pair | Lowest graphic pair |
|---|---|---|
| Dark | `text/tertiary` on `surface/overlay` · **5.78:1** | `status/fault/border` on `surface/overlay` · **3.13:1** |
| Light | `accent/on-accent` on `accent/pressed` · **4.53:1** | `status/neutral/border` on `surface/inset` · **3.62:1** |

## Method

1. Primitives are defined in OKLCH in `scripts/tokens.py`. Each is converted to sRGB with the OKLab matrices (Björn Ottosson's published conversion). If a colour is out of the sRGB gamut, chroma is reduced in 0.002 steps until it fits, then the channels are rounded to 8-bit hex.
2. Semantic tokens alias primitives per mode (`tokens/tokens.json`). The same file was used to create the Figma variables, so the measured hex values are the ones in the file.
3. Contrast uses the WCAG relative-luminance formula on those hex values: (L1 + 0.05) / (L2 + 0.05).
4. Pairs checked, per mode:
   - text/primary, secondary, tertiary and accent/text on all four surfaces;
   - text/primary and secondary on accent/subtle (selected row);
   - accent/on-accent on accent/default, hover and pressed;
   - each status fg on all four surfaces and on its own status bg;
   - text/primary on each status bg;
   - each status border on all four surfaces;
   - border/strong, accent/focus-ring and accent/live on all four surfaces.
5. Run it: `python3 scripts/tokens.py`. It rewrites `tokens/tokens.json` and `tokens/contrast.md` and prints any failure.

## Changes the check forced

| Change | Why |
|---|---|
| Light primary button fill changed from ion/600 with white text to ion/400 with dark text (hover ion/500, pressed ion/600) | White text on ion/600 measured 4.40:1. Dark text on ion/400 is 8.50:1, on pressed ion/600 4.53:1, and the light theme keeps the vivid ion |
| Light status borders moved from step 500 to step 600 | positive/border on light base was 2.92:1 |
| Light status/neutral/border moved from gray/400 to gray/500 | 2.54:1 on base |
| Dark status/neutral/border moved from gray/600 to gray/500 | 2.79:1 on overlay. Found when the check was widened from base and raised to all four surfaces |

## All pairs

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
| Light | text | `accent/on-accent` | `accent/hover` | #08090C | #0A9AD9 | 6.29 | 4.5 | ✓ |
| Light | text | `accent/on-accent` | `accent/pressed` | #08090C | #0880B6 | 4.53 | 4.5 | ✓ |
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


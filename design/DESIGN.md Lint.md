# DESIGN.md lint (`@google/design.md` 0.4.0)

Run on 2026-12-03, approved by Moncef: the package unmodified, installed with `npm install --ignore-scripts @google/design.md@0.4.0` in a scratch folder outside the repo, never added to package.json. It's a dev-only check, run by hand, not part of `npm run check`.

## The package

- npm `@google/design.md` 0.4.0, repository `git+https://github.com/google-labs-code/design.md.git`, published through Google's npm publishing proxy (wombat-dressing-room).
- **Licence:** the package.json has **no `license` field**. The tarball and the repository ship a `LICENSE` file that is Apache-2.0 (OSI-approved). Allowed for a dev-only tool under the licence rule.
- Install scripts: none in the package or in any of its 92 dependencies. Installed with `--ignore-scripts` anyway.

## Command

```
node node_modules/@google/design.md/dist/index.js lint DESIGN.md     # JSON output
```

## Results

| Run | Errors | Warnings | Info |
|---|---|---|---|
| Before (DESIGN.md as committed in Step 6) | 0 | 68 (67 orphaned-tokens, 1 token-like-ignored) | 1 |
| After the fixes below | 0 | 27 (24 orphaned-tokens, 2 contrast-ratio, 1 token-like-ignored) | 1 |

## Real findings, fixed (in scripts/design-md.mjs)

1. **Light tokens were all orphaned.** The front-matter `components:` map had 6 entries, all pointing at the dark theme, so a tool reading the tokens never saw how the light theme applies. The generator now writes the component map for both themes (each entry ends in `-dark` or `-light`, since the format has no theme concept): page, panel, panel overlay, code block, primary and secondary buttons with hover, pressed and disabled, secondary text, caption, link, selected row, tooltip, and the decision badge for all six status roles. 44 components, up from 6.
2. **Only 2 of the 6 status roles had a badge entry** (negative, unavailable). All six now do (neutral, attention, positive, negative, fault, unavailable).

## Findings I disagree with (left as they are)

- **24 orphaned-tokens: borders, the focus ring, the live pulse, `text-inverse`** (12 per theme). The format's component properties are backgroundColor, textColor, typography, rounded, padding, size, height and width. There is no border, outline or ring property, so `border-*`, `status-*-border` and `accent-focus-ring` can't be referenced from a component without an "unknown property" warning instead. `accent-live` is an animated dot, and `text-inverse` is the checkmark on a filled checkbox. All are documented in the colour table and the prose.
- **2 contrast-ratio: `button-primary-disabled-*` text at 1.90:1 and 1.87:1.** That is the real disabled style. WCAG 1.4.3 exempts inactive controls, and Countersign never relies on a disabled button to explain itself: every unavailable action carries a visible reason (`approveUnavailable`, the disabled hint). Raising it to 4.5:1 would make disabled buttons look enabled.
- **1 token-like-ignored: `motion`.** The format has no motion key, so exports skip it. The spec says consumers should preserve unknown content, and the motion values (durations and easings for the four motion moments) are useful to agents reading the file. They're also in the Motion section in prose.

A side effect, logged so nobody "fixes" it back: the linter reads `backgroundColor: transparent` as black and reported the light secondary button at 1.08:1. The secondary button is transparent over whatever surface holds it, so the entry now has no backgroundColor rather than a made-up surface.

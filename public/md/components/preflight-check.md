# Pre-flight check

Catches settings that will make a run fail or reject, with one-click fixes and Undo.

Catches settings that will make a run fail or reject, with one-click fixes.

## Install

```sh
npx shadcn@latest add @countersign/preflight-check
```

Brings: button, glyph, tokens, utils.

```tsx
import { PreflightCheck, preflightResult, MonoNumbers } from "@/components/ui/preflight-check";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `items` | `PreflightItem[]` | required | Pre-flight check item (severity; state open | fixed from the chosen fix) |
| `checkCount` | `number` | required | count |
| `chosen / defaultChosen / onChosenChange` | `Record<itemId, fixId>` | {} | result (derived: warnings | fix-chosen | blocking | clear) |
| `onRun / onRunAnyway` | `callbacks` | — | footer buttons |
| `runAnywayNote` | `string` | — | footer reason (fix-chosen) |
| `clearNote` | `string` | — | clear note |

## States

warnings (no fix chosen: only a neutral ghost Run anyway), fix-chosen (primary names the fix: "Run with quantity 66"), blocking (no run button; the reason says to choose a fix), clear (primary Run); item open / fixed with Undo

## Accessibility

- role: list; Run disabled exposes the reason via aria-describedby
- keyboard: fixes are buttons
- screen reader: severity word read first

## Do

- Label fixes with their result ("Set quantity to 66").
- Show the primary only once a fix is chosen, and name the fix it applies.
- Write the maths in plain words with the numbers in Mono.

## Don't

- Don't block on warnings.
- Don't make Run anyway an ion button: it's a neutral ghost.
- Don't fix silently; show the new value and Undo.

## Copy

- "Most BUYs will be rejected. With 100 shares and a $10,000 cap, any BUY above $100.00 is over the cap."

Figma: Pre-flight check (36:855, 4 variants), Pre-flight check item (36:770, 4 variants).

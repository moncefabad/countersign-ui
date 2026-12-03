# Confidence indicator

Model confidence as a number, a 3-step meter and a band word.

Model confidence as a number, a 3-step meter and a band word.

## Install

```sh
npx shadcn@latest add @countersign/confidence-indicator
```

Brings: tokens, utils.

```tsx
import { ConfidenceIndicator, confidenceBand } from "@/components/ui/confidence-indicator";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `value` | `number (0–1)` | required | value text |
| `band` | `"high" \| "medium" \| "low"` | derived | band |
| `thresholds` | `{ high, medium }` | { 0.8, 0.5 } | — (code only) |
| `showLabel` | `boolean` | true | label |

## States

high, medium, low

## Accessibility

- role: none (text) or meter with aria-valuenow
- screen reader: "Confidence 0.82, high"

## Do

- Round to 2 decimals at most.
- Add the Low confidence qualifier where the decision is shown.

## Don't

- Don't show a colour-only bar.
- Don't show confidence on Unavailable.

## Copy

- "Confidence 0.82 · High".

Figma: Confidence indicator (30:202, 3 variants).

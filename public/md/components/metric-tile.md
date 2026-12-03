# Labelled metric tile

One number with its label, delta and qualifier. Missing values read Not logged.

One number with its label, delta and qualifier.

## Install

```sh
npx shadcn@latest add @countersign/metric-tile
```

Brings: badge, tokens, utils.

```tsx
import { MetricTile } from "@/components/ui/metric-tile";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `label` | `string` | required | label |
| `value` | `string` | — | value |
| `delta` | `string` | — | delta |
| `size` | `"md" \| "lg"` | "md" | size (lg-narrow = lg below 480 px, automatic in code) |
| `state` | `"default" \| "not-logged" \| "loading"` | "default" | state |
| `reason` | `string` | — | not-logged caption |
| `qualifier` | `QualifierTagProps` | — | showQualifier + qualifier |

## States

default, not-logged, loading (static)

## Accessibility

- role: group labelled by the label
- screen reader: "Portfolio, $99,491, simulated, down $509 since step 0"

## Do

- Give the delta its reference ("since step 0").
- Tag simulated or estimated values.

## Don't

- Don't colour deltas green/red.
- Don't show 0 for a missing value.

## Copy

- "−$509 since step 0" with a true minus.

Figma: Metric tile (30:267, 9 variants).

# Run status banner

The one place that says what the run is doing, with exactly one action.

The one place that says what the run is doing.

## Install

```sh
npx shadcn@latest add @countersign/run-status-banner
```

Brings: button, decision, glyph, tokens, utils.

```tsx
import { RunStatusBanner } from "@/components/ui/run-status-banner";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `state` | `RunState (9)` | required | state |
| `summary` | `ReactNode` | required | summary |
| `action` | `{ label, onClick, variant }` | — | showAction + action |
| `progress` | `{ current, total }` | — | progress (running) |
| `live` | `boolean` | true | — (pulse while running) |
| `announcement` | `string` | summary | — (live region text) |

## States

all nine run states

## Accessibility

- role: status (aria-live polite); faults use alert once
- keyboard: action is a button
- screen reader: label + summary; progress as "step 143 of 500"

## Do

- Count faults and rejections separately in the summary.
- Offer exactly one next action.

## Don't

- Don't show Completed when any step had a fault.
- Don't colour Completed green.

## Copy

- From the vocabulary: "Completed with errors · 9 steps had no risk review because Risk check was unavailable."

Figma: Run status banner (35:587, 9 variants).

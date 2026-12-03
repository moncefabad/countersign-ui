# Tooltip

Short supplementary text on hover or focus. Never essential information.

Short supplementary text on hover or focus.

## Install

```sh
npx shadcn@latest add @countersign/tooltip
```

Brings: tokens, utils; npm: radix-ui.

```tsx
import { Tooltip } from "@/components/ui/tooltip";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `text` | `string` | required | text |
| `placement` | `"top" \| "bottom"` | "top" | placement |
| `delayDuration` | `number (ms)` | 500 | — (500 ms in the spec) |

## States

visible on hover (after 500 ms) and on focus

## Accessibility

- role: tooltip, referenced by aria-describedby
- keyboard: shows on focus, Esc dismisses
- focus: stays on the trigger
- screen reader: read as the description of the trigger

## Do

- Explain a term or formula ("Value of the trade at execution: quantity × price.").
- Keep it to one sentence.

## Don't

- Don't hide essential information or actions in a tooltip.
- Don't put interactive content inside.

## Copy

- One sentence, plain, no trailing "click here".

Figma: Tooltip (27:219, 2 variants).

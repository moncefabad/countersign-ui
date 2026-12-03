# Card

Groups related content on a surface step.

Groups related content on a surface step.

## Install

```sh
npx shadcn@latest add @countersign/card
```

Brings: tokens, utils.

```tsx
import { Card } from "@/components/ui/card";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `surface` | `"base" \| "raised" \| "inset"` | "raised" | surface |
| `title` | `ReactNode` | — | title + showTitle |
| `titleAs` | `"h2" \| "h3" \| "h4"` | "h3" | — (heading level, code only) |
| `region` | `boolean` | false | — (landmark, code only) |

## States

static

## Accessibility

- role: none, or region with a label when it's a landmark-worthy panel
- keyboard: not focusable
- screen reader: title as heading

## Do

- Use raised for panels, inset for code and raw JSON.
- Keep Compact density inside, whatever the page spacing.

## Don't

- Don't nest raised inside raised; step to inset.
- Don't use a card as a button; make the whole thing a link or add an action.

## Copy

- Title names the content ("Explanation", "Raw response").

Figma: Card (27:213, 3 variants).

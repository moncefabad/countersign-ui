# Decision badge

One decision's state: glyph, vocabulary label and status role in a pill.

Shows one decision's state with glyph, label and status role.

## Install

```sh
npx shadcn@latest add @countersign/decision-badge
```

Brings: badge, decision, glyph, tokens, utils.

```tsx
import { DecisionBadge } from "@/components/ui/decision-badge";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `state` | `DecisionState (except "proposed")` | required | state |
| `size` | `"md" \| "sm"` | "md" | size |
| `trade` | `"buy" \| "sell"` | — | — (Executed shows Bought / Sold with its glyph) |
| `qualifier` | `QualifierTagProps` | — | showQualifier + qualifier (instance swap) |

## States

nine decision states × two sizes (Proposed appears only in the timeline and the tool-call card)

## Accessibility

- role: none (text); accessible name = label
- keyboard: not focusable
- screen reader: glyph is aria-hidden; label read; qualifier appended ("Approved, simulated")

## Do

- Use the exact vocabulary labels ("Held · no action", "Unavailable · no decision").
- For trading, swap the Executed glyph to Bought/Sold and override the label.

## Don't

- Don't show Proposed as a standalone badge; it appears only in the timeline and tool-call card.
- Don't use the rejected badge for outages.

## Copy

- Labels from Decision State Vocabulary.md, verbatim.

Figma: Decision badge (30:175, 20 variants).

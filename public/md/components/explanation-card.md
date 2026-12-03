# Explanation card

Why a decision came out the way it did: rule, limit, actual, margin, then each rule in order.

Why a decision came out the way it did: rule, limit, actual, margin; then each rule in order.

## Install

```sh
npx shadcn@latest add @countersign/explanation-card
```

Brings: decision-badge, tokens, utils.

```tsx
import { ExplanationCard, RuleCell, RuleCheckRow } from "@/components/ui/explanation-card";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `outcome` | `"rejected" \| "approved" \| "unavailable"` | required | outcome |
| `title` | `string` | required (not for unavailable) | title |
| `cells` | `{ rule, limit, actual, margin }` | required (not for unavailable) | Rule cell × 4; margin.tone = Rule cell tone over | under |
| `checks` | `RuleCheck[]` | required (not for unavailable) | Rule check row result; layout follows the container width (stacked under 480 px) |
| `explanation` | `string` | required for unavailable | explanation text |
| `subject / time` | `string` | required | header |
| `note / actions` | `ReactNode` | — | note, actions |

## States

rejected, approved, unavailable (no rules ran: no cells, no rows)

## Accessibility

- role: region labelled by the title
- keyboard: actions are buttons
- screen reader: cells read "Limit, $10,000, per trade"; results read as words

## Do

- Always show all four cells for rule decisions.
- List rules that didn't run as Not checked.

## Don't

- Don't show rule rows for Unavailable.
- Don't imply later rules passed when evaluation stopped.

## Copy

- "Rejected by {actor} · {rule}. {actual} against a {limit} limit, over by {margin}."

Figma: Explanation card (32:350, 3 variants), Rule cell (32:204, 3 variants), Rule check row (32:217, 6 variants).

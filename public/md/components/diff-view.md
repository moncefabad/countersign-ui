# Before/after diff view

What a person changed before approving, with a symbol and a word for every change.

What a person changed before approving (Edited before running).

## Install

```sh
npx shadcn@latest add @countersign/diff-view
```

Brings: decision-badge, tokens, utils.

```tsx
import { DiffView, diffChange } from "@/components/ui/diff-view";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `fields` | `{ field, before?, after?, change? }[]` | required | Diff row (change derived: changed | added | removed | unchanged) |
| `editedBy / editedAt` | `string` | required | header meta |
| `beforeLabel / afterLabel` | `string` | "Proposed" / "Edited" | column labels |
| `note` | `ReactNode` | original-kept note | note |
| `showBadge` | `boolean` | true | Edited badge |
| `surface` | `"raised" \| "flat"` | "raised" | — (flat inside another panel) |

## States

changed (~), added (+), removed (− struck), unchanged (·)

## Accessibility

- role: table
- screen reader: "amount, changed from 240.00 to 180.00"

## Do

- Show the symbol and the word for every change.
- Keep the count equal to the rows.

## Don't

- Don't rely on red/green.
- Don't drop unchanged fields that matter for context.

## Copy

- Count: "3 of 4 fields changed"; note: "The original proposal is kept in the audit trail."

Figma: Diff view (33:422, 1 variants), Diff row (33:419, 4 variants).

# Data table

Dense, sortable rows of decisions or tool calls. Numbers right-aligned in Mono; missing values say Not logged.

Dense, sortable rows of decisions or tool calls. Numbers right-aligned in Mono. A stacked list for narrow screens is v0.2.

## Install

```sh
npx shadcn@latest add @countersign/data-table
```

Brings: glyph, tokens, utils; npm: lucide-react.

```tsx
import { DataTable } from "@/components/ui/data-table";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `width` | `"hug" \| "fill"` | "hug" | Data table › width |
| `columns[].kind` | `"text" \| "numeric" \| "mono" \| "decision" \| "muted"` | "text" | Table cell › kind |
| `columns[].align` | `"start" \| "end"` | end for numeric | Table header cell › align |
| `columns[].sortable + sort` | `{ key, direction }` | — | Table header cell › sort off | none | ascending | descending |
| `selectedKey / onSelect` | `string / (key) => void` | — | Table row › state=selected |
| `loading` | `boolean` | false | Table row › kind=loading |
| `emptyMessage` | `string` | "No rows." | Table row › kind=empty |
| `footer` | `ReactNode` | — | footer count |
| `label` | `string` | required | — (accessible name, code only) |

## States

row hover, selected (soft rounded fill + short ion marker), focus; sorted column; empty; loading (static)

## Accessibility

- role: table (or grid when cells are interactive), columnheader with aria-sort, row with aria-selected
- keyboard: ↑/↓ move rows, Enter opens detail, header buttons toggle sort
- focus: focus ring on the row; selection isn't colour-only (bar + aria-selected)
- screen reader: decision cell reads its label; aria-busy while loading

## Do

- Right-align numeric columns and keep signs on changes.
- Make the footer count match the visible rows ("5 of 12 tool calls").

## Don't

- Don't show a missing value as 0 or "—"; use the muted Not logged cell.
- Don't animate loading rows (no shimmer).

## Copy

- Empty row says what's missing: "No rejected decisions in this run."
- Loading: "Loading rows…"

Figma: Table header cell (29:249, 14 variants), Table cell (29:265, 5 variants), Table row (29:322, 6 variants), Data table (57:395, 2 variants).

# Data freshness indicator

How old the data behind a view is: live, updated, stale or unknown.

How old the data behind a view is.

## Install

```sh
npx shadcn@latest add @countersign/data-freshness
```

Brings: badge, glyph, tokens, utils.

```tsx
import { DataFreshness } from "@/components/ui/data-freshness";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `status` | `"live" \| "updated" \| "stale" \| "unknown"` | required | status |
| `time` | `string` | — | absolute time |
| `age` | `string` | — | relative / stale age |
| `detail` | `string` | — | detail text |
| `label` | `string` | "Updated" | label (updated) |

## States

live (status indicator rules), updated, stale (after the freshness budget), unknown

## Accessibility

- role: status (polite) when it changes
- screen reader: "Live, last update 14:05:12"; pulse is decorative

## Do

- Show the absolute time, then the relative age.
- Use one live indicator per view.

## Don't

- Don't pulse per row.
- Don't show unknown freshness as a time.

## Copy

- "Updated 14:05:12 · 2 min ago", "Stale · 14 min", "Freshness unknown: the source sent no timestamp."

Figma: Data freshness indicator (30:223, 4 variants).

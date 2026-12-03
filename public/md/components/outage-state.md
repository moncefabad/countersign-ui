# Outage state

A whole view has no decisions because a system failed. Never drawn as a rejection.

A whole view has no decisions because a system failed. Full-panel case only: one decision's outage uses Explanation card (unavailable); an approved action that failed uses Tool-call card (error).

## Install

```sh
npx shadcn@latest add @countersign/outage-state
```

Brings: glyph, tokens, utils.

```tsx
import { OutageState } from "@/components/ui/outage-state";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `body` | `ReactNode` | required | body |
| `actions` | `ReactNode` | — | actions |
| `scope` | `"panel"` | "panel" | scope |

## States

panel

## Accessibility

- role: status (alert for panel scope)
- screen reader: label + body

## Do

- Say "no decision" and "nothing ran".
- Offer Retry and a link to the raw call or service status.

## Don't

- Don't use the rejection glyph, colour or word.
- Don't count outages as rejections anywhere.

## Copy

- "No decision. {system} didn't respond, so nothing ran. This isn't a rejection."

Figma: Outage state (35:643, 1 variants).

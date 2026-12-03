# Badge and qualifier tag

Badge is neutral metadata. Qualifier tag marks evidence as simulated, estimated, stale, low confidence, flagged or not logged.

Badge: neutral metadata pill. Qualifier tag: marks evidence as Simulated, Estimated, Stale, Low confidence, Flagged or Not logged.

## Install

```sh
npx shadcn@latest add @countersign/badge
```

Brings: tokens, utils.

```tsx
import { Badge, QualifierTag } from "@/components/ui/badge";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `Badge.size` | `"md" \| "sm"` | "md" | size |
| `Badge.label` | `ReactNode` | required | label |
| `QualifierTag.qualifier` | `"simulated" \| "estimated" \| "stale" \| "low-confidence" \| "flagged" \| "not-logged"` | required | qualifier |
| `QualifierTag.text` | `string` | qualifier name | text |

## States

static

## Accessibility

- role: none (text); include in the accessible name of what it qualifies
- keyboard: not focusable
- screen reader: "Portfolio, $99,491, simulated"

## Do

- Put the specifics in the qualifier text ("Stale · 14 min", "Confidence 0.58 · low").
- Show Simulated on every view built on synthetic data.

## Don't

- Don't use a badge or qualifier to show a decision state; use the Decision badge.
- Don't colour qualifiers; they have no status role.

## Copy

- Qualifiers are nouns or adjectives plus the number, uppercase by style.

Figma: Badge (27:188, 2 variants), Qualifier tag (27:202, 6 variants).

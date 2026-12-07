# Tabs

Switch between views of the same subject, with counts in Mono so people see where the problems are.

Switch between views of the same subject (Timeline, Rejected, Problems, Raw messages).

## Install

```sh
npx shadcn@latest add @countersign/tabs
```

Brings: tokens, utils; npm: radix-ui.

```tsx
import { Tabs, TabsList, Tab, TabsPanel } from "@/components/ui/tabs";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `Tab.label` | `string` | required | label |
| `Tab.count` | `number \| string` | — | count |
| `Tab.showCount` | `boolean` | true when count is set | showCount |
| `Tab.disabled` | `boolean` | false | state=disabled |
| `Tabs.value / defaultValue` | `string` | — | state=selected |

## States

default, hover, selected, focus, disabled (zero count)

## Accessibility

- role: tablist / tab / tabpanel; aria-selected
- keyboard: ←/→ move between tabs, Home/End jump; Tab enters the panel
- focus: focus ring on the tab
- screen reader: "Rejected, 2, tab, 2 of 4"

## Do

- Show counts in Mono so people see where the problems are before they click.
- Keep zero-count tabs visible but disabled ("Problems 0").

## Don't

- Don't use ion for the selected tab; the two label tones (3:1 apart) and the soft fill carry it.
- Don't hide a tab when its count is zero.

## Copy

- One or two words: Timeline, Rejected, Problems, Raw messages.

Figma: Tab (27:164, 5 variants), Tabs (27:167, 1 variants).

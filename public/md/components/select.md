# Select

Pick one option from a short list, with the consequential number next to each option.

Pick one option from a short list.

## Install

```sh
npx shadcn@latest add @countersign/select
```

Brings: tokens, utils; npm: lucide-react, radix-ui.

```tsx
import { Select } from "@/components/ui/select";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `label` | `string` | required | label |
| `options` | `{ value, label, detail?, disabled? }[]` | required | listbox options (name + detail in Mono) |
| `value / defaultValue` | `string` | — | value |
| `onValueChange` | `(value: string) => void` | — | — |
| `error` | `string` | — | state=error |
| `disabled` | `boolean` | false | state=disabled |
| `hint` | `string` | — | — (code only) |
| `(open)` | `Radix state` | — | state=open |

## States

default, hover, focus, open (listbox), error, disabled (exempt)

## Accessibility

- role: combobox + listbox / option
- keyboard: Enter/Space/↓ open; ↑/↓ move; Enter selects; Esc closes and returns focus; type-ahead
- focus: focus ring on the trigger; active option highlighted with surface/raised
- screen reader: aria-expanded, aria-activedescendant, aria-selected on the chosen option

## Do

- Show the consequential number next to each option ("$10,000 cap").
- Keep lists under ~10 options; use a combobox with search beyond that.

## Don't

- Don't mark the selected option with colour only; the check icon is required.
- Don't open on hover.

## Copy

- Option: name, then detail ("Default · $10,000 cap").
- Error: "Choose a policy before running."

Figma: Select (26:225, 6 variants).

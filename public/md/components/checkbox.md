# Checkbox and switch

Checkbox includes or excludes an item. Switch turns a setting on or off immediately, with the state written.

Checkbox: include or exclude an item. Switch: turn a setting on or off immediately.

## Install

```sh
npx shadcn@latest add @countersign/checkbox
```

Brings: tokens, utils; npm: lucide-react, radix-ui.

```tsx
import { Checkbox, Switch } from "@/components/ui/checkbox";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `Checkbox.checked` | `boolean \| "mixed"` | false | checked false | true | mixed |
| `Checkbox.label` | `ReactNode` | required | label |
| `Checkbox.onCheckedChange` | `(checked) => void` | — | — |
| `Switch.on` | `boolean` | false | on false | true |
| `Switch.label` | `ReactNode` | required | label |
| `Switch.onOnChange` | `(on: boolean) => void` | — | — |
| `Switch.showStateText` | `boolean` | true | stateText (On / Off) |
| `disabled` | `boolean` | false | state=disabled |

## States

unchecked, checked, mixed, hover, focus, disabled (exempt); switch off/on with written state

## Accessibility

- role: checkbox (aria-checked true/false/mixed) / switch (aria-checked)
- keyboard: Space toggles
- focus: focus ring on the box or track
- screen reader: label + state; mixed reads "partially checked"

## Do

- Use a switch for settings that apply immediately ("Auto-approve under $100").
- Make the whole row (control + label) the 24 px hit target.

## Don't

- Don't colour checked controls ion: checked is monochrome (ion is reserved).
- Don't use a switch inside a form that needs a Save; use a checkbox.

## Copy

- Labels say what happens when on: "Notify the customer".
- Switch state text: On / Off.

Figma: Checkbox (26:280, 12 variants), Switch (26:323, 8 variants).

# Input

Single-line text or number entry with a label, unit prefix or suffix, a hint and an error message.

Single-line text or number entry with label, hint, prefix/suffix units and an error message.

## Install

```sh
npx shadcn@latest add @countersign/input
```

Brings: tokens, utils.

```tsx
import { Input } from "@/components/ui/input";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `label` | `string` | required | label |
| `showLabel` | `boolean` | true | showLabel (false keeps it as the accessible name) |
| `value / defaultValue` | `string` | — | value |
| `prefix` | `string` | — | prefix + showPrefix |
| `suffix` | `string` | — | suffix + showSuffix |
| `unitLabel` | `string` | — | — (spoken unit, code only) |
| `hint` | `string` | — | hint text + showHint |
| `error` | `string` | — | state=error (message replaces the hint) |
| `disabled` | `boolean` | false | state=disabled |
| `readOnly` | `boolean` | false | state=readonly |
| `mono` | `boolean` | true | value style Data/M |

## States

default, hover, focus (focus ring + focus-ring border), error (1.5 px fault border + message), disabled (exempt), readonly

## Accessibility

- role: textbox (native <input>), labelled by the label
- keyboard: standard text editing
- focus: focus ring on the field
- screen reader: aria-describedby → hint or error; aria-invalid="true" on error; prefix/suffix read as part of the label ("Max trade size, US dollars")

## Do

- Put the unit in the suffix (USD, ms, %) and keep the value pure numbers in Mono.
- Write the error as what to enter: "Must be more than $0."

## Don't

- Don't signal an error with the red border alone; the message is required.
- Don't use placeholder text as the label.

## Copy

- Hint: one line, what the field does ("Risk check rejects any single trade worth more than this.").
- Error: the rule, then the fix. No blame ("Must be between 1 and 500.").

Figma: Input (26:163, 6 variants).

# Tool-call card

One tool call: input, output, timing, status and the raw JSON one click away.

One tool call: input, output, timing, status and the raw JSON.

## Install

```sh
npx shadcn@latest add @countersign/tool-call-card
```

Brings: button, decision, glyph, tabs, tokens, utils; npm: lucide-react.

```tsx
import { ToolCallCard, CodeBlock } from "@/components/ui/tool-call-card";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `tool` | `string` | required | tool |
| `status` | `"proposed" \| "running" \| "executed" \| "not-executed" \| "unavailable"` | required | state=running | error | unavailable; status glyph + word |
| `expanded / defaultExpanded` | `boolean` | false | state=collapsed | expanded |
| `(Raw JSON tab)` | `—` | — | Formatted / Raw JSON tabs in every expanded state (state=raw selects Raw JSON) |
| `input / output / error` | `unknown` | — | Code block code |
| `timing / meta` | `string` | — | timing, start/finish line |
| `explanation / actions` | `ReactNode` | — | error explanation + actions |

## States

collapsed, expanded, raw JSON, error output, running

## Accessibility

- role: group; disclosure button with aria-expanded
- keyboard: Enter toggles; Copy JSON is a button
- screen reader: status word read with the tool name; code is selectable text

## Do

- Show exact timestamps and duration in Mono.
- Keep the raw JSON one click away.

## Don't

- Don't syntax-colour JSON; colour is reserved for states.
- Don't show Executed until the tool returns.

## Copy

- Error: "Approved, but it didn't run: {reason}. {next step}."

Figma: Tool-call card (33:390, 6 variants), Code block (33:261, 1 variants).

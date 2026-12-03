# Toast

A transient notice after an event, mirrored in the audit trail.

Transient notice after an event, mirrored in the audit trail.

## Install

```sh
npx shadcn@latest add @countersign/toast
```

Brings: button, glyph, tokens, utils; npm: lucide-react, radix-ui.

```tsx
import { Toast, ToastProvider } from "@/components/ui/toast";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `kind` | `"info" \| "executed" \| "not-executed" \| "needs-review"` | "info" | kind |
| `title` | `string` | required | title |
| `body` | `string` | — | body |
| `action` | `{ label, onClick }` | — | action (ghost button) |
| `duration` | `number (ms)` | 6000 for info/executed, ∞ otherwise | — (spec) |

## States

info (auto-dismiss 6 s), executed (6 s), not-executed and needs-review (stay until dismissed)

## Accessibility

- role: status (aria-live polite); fault uses role alert
- keyboard: reachable via landmark; close is a button; F6 or a shortcut moves to the toast region
- focus: never stolen on appear
- screen reader: title + body announced once

## Do

- Use the state label in the title ("Executed · refunds.issue").
- Offer the next step as the action (Retry, Review).

## Don't

- Don't make a toast the only record of anything.
- Don't auto-dismiss faults.

## Copy

- Title: state + subject. Body: one sentence with the number.

Figma: Toast (27:282, 4 variants).

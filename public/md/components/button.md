# Button and icon button

Starts an action. Pill shaped, one filled primary per view, and destructive actions stay neutral.

Starts an action. Pill shaped. One filled primary (ink: near-white in Dark, near-black in Light) per view. Destructive actions are neutral: colour only ever means a state.

## Install

```sh
npx shadcn@latest add @countersign/button
```

Brings: tokens, utils; npm: class-variance-authority, lucide-react.

```tsx
import { Button, IconButton } from "@/components/ui/button";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `variant` | `"primary" \| "secondary" \| "ghost" \| "destructive"` | "primary" | variant |
| `size` | `"md" \| "sm"` | "md" | size |
| `label` | `ReactNode` | — | label (text property, every variant) |
| `showIcon` | `boolean` | true for destructive | showIcon |
| `icon` | `LucideIcon` | Trash2 for destructive | icon (instance swap) |
| `loading` | `boolean` | false | state=loading |
| `disabled` | `boolean` | false | state=disabled |
| `(interaction)` | `CSS` | — | state=hover | focus | pressed |
| `IconButton.variant` | `"primary" \| "secondary" \| "ghost"` | "ghost" | Icon button › variant |
| `IconButton.icon` | `LucideIcon` | required | Icon button › icon swap |
| `IconButton.aria-label` | `string` | required | — (code only) |

## States

default, hover, focus-visible (focus ring), pressed, disabled (exempt), loading (spinner + label, aria-busy)

## Accessibility

- role: button (native <button>)
- keyboard: Enter and Space activate; Tab order follows reading order
- focus: focus ring, 2 px outline, 2 px offset, transparent gap, 3:1 on every surface
- screen reader: label; icon button needs aria-label; loading sets aria-busy and keeps the label

## Do

- Use one primary per view; it's the action the screen exists for (Approve, Run).
- Send every irreversible destructive action through a destructive Dialog that names the object and the consequence ("Delete strategy “Crossover 5/30”?").
- Write the label as the verb plus object when it's ambiguous: "Approve refund", "Retry step 97".

## Don't

- Don't use ion as a button fill: ion is for focus, selection, links and live signals.
- Don't use destructive for Reject: rejecting a proposal is a decision, not an irreversible delete.
- Don't colour destructive buttons: fault (pink) means the system broke, and no status colour is ever borrowed for an action.
- Don't tint ghost with ion in any state: the label is text/primary, hover is surface/hover, pressed is action/secondary.

## Copy

- Verbs, sentence case: Approve, Edit before running, Reject, Run anyway.
- Never OK, Submit or Continue.
- Loading label says what's happening: "Approving…".
- Destructive labels name the verb and the object: "Delete strategy", never "OK" or "Delete" alone.

Figma: Button (25:315, 48 variants), Icon button (25:468, 30 variants).

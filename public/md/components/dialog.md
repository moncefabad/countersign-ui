# Dialog

Interrupts to confirm a consequential action. Every irreversible destructive action goes through kind=destructive.

Interrupts to confirm a consequential action. Every irreversible destructive action goes through kind=destructive.

## Install

```sh
npx shadcn@latest add @countersign/dialog
```

Brings: button, tokens, utils; npm: lucide-react, radix-ui.

```tsx
import { Dialog, DialogClose, DialogCancel, DialogAction } from "@/components/ui/dialog";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `kind` | `"default" \| "destructive"` | "default" | kind |
| `title` | `ReactNode` | required | title |
| `body` | `ReactNode` | required | body |
| `actions` | `ReactNode` | required | actions (Button instances) |
| `open / onOpenChange / trigger` | `—` | — | — |

## States

default, destructive; focus on the least destructive action when opened

## Accessibility

- role: dialog (alertdialog for destructive), aria-modal, aria-labelledby title
- keyboard: Esc closes; focus trapped; Tab cycles
- focus order: least destructive action first, then close; focus returns to the trigger
- screen reader: title then body are announced on open

## Do

- Name the object in the title and the consequence in the body, including what is kept ("Delete strategy “Crossover 5/30”?" · "The audit records of past decisions are kept.").
- Repeat the verb + object on the confirm button ("Approve refund", "Delete strategy"); destructive confirm is the neutral destructive button, never a status colour.

## Don't

- Don't use a dialog for information that could be inline.
- Don't stack dialogs.

## Copy

- Title as a question with the number: "Approve refund of $240.00?"
- No "Are you sure?"

Figma: Dialog (29:461, 2 variants).

# Sign-off panel

One person's view of a request that needs one or two signatures. Asks for the key fact before showing it.

One person's view of a request that needs one or two signatures. A signature says who signed, what they were shown, and what it covers.

## Install

```sh
npx shadcn@latest add @countersign/sign-off-panel
```

Brings: button, countersign-stroke, decision-badge, glyph, input, review, review-undo, tokens, utils; npm: lucide-react.

```tsx
import { SignOffPanel, SignOffHistory } from "@/components/ui/sign-off-panel";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `view` | `ReviewView` | required | state |
| `approveLabel` | `string` | Approve | actions |
| `expiry` | `string` | — | meta |
| `refusal` | `string` | — | — (the server's reason) |
| `unavailable` | `string` | — | — (offline, or a check is down) |
| `pending` | `boolean` | false | Button state=loading |
| `defaultAnswer` | `Answer` | — | same, different, not-confirmed |
| `formatTime` | `(iso) => string` | UTC hh:mm | — |
| `onSign, onWithdraw, onReject, onSendBack` | `functions` | — | — |
| `undo, onUndo, onReceipt, formatDate` | `UndoView, () => void` | — | state=permitted | undone | undo-failed |
| `titleAs` | `h2 \| h3` | h3 | — |

## States

asked, same, different, signed (one of two), new-version (the request changed while open), voided (the same, with your signature on it: grey stroke, "no longer counts", 0 of 2), confirm (the key fact is new), not-confirmed, sent-back, executed; new in 0.4: permitted (approved by a standing permission, no stroke, Reject until it runs), not-permitted (the reason on top, then a normal review), undone and undo-failed (it stays Executed); plus approved, rejected, expired, not-executed, undo running, too late and not yours in code

## Accessibility

- role: region labelled by the title; the question is a group
- keyboard: the answers are buttons, so moving through them doesn't pick one; Enter or Space picks
- focus: never moves when the request changes; Show version 2 moves it to the title
- screen reader: the result of a pick and a new version are announced politely; Approve says why it's unavailable; Send back with no question marks the field and announces "Write what's wrong, or what should change."; Undone and a failed undo are announced
- pointer: a press on Undo in the first half second after it appears is ignored, so a double press on Approve can't undo; the keyboard always works

## Do

- Ask about the one fact that would do the most harm if it were wrong.
- Take the choices from your own data: the supplier's accounts, your databases.
- Put "Not confirmed" first, so the honest answer is the easy one.
- On your server, save changes with update() and run the action with runOnce().

## Don't

- Don't put the key fact in the title, the queue or an ordinary fact. The core refuses it.
- Don't invent wrong answers as decoys.
- Don't use it for small actions that can be undone; use the Review panel.
- Don't show who signed first until this person has decided.

## Copy

- "1 of 2 signed", never "half approved".
- "Sam Reyes signed version 1 · no longer counts".
- Say "signed", not "checked": we know who signed, not who looked.
- "Approved by the permission Late refunds under $50, owned by Sam Reyes", with no stroke.
- "Undone by Sam Reyes" only once the undo has run; "The undo didn't run: {reason}. It stays Executed."
- "Can't undo after 24 hours." There's no Undo button unless the policy and your app give a real one.

Figma: Sign-off panel (125:1798, 10 variants).

# Review panel

Approve, Edit before running or Reject before anything runs, with the countdown, the countersign and the override flow.

Where a person approves, edits or rejects before anything runs.

## Install

```sh
npx shadcn@latest add @countersign/review-panel
```

Brings: badge, button, countersign-stroke, decision, decision-badge, glyph, input, tokens, tool-call-card, utils; npm: lucide-react.

```tsx
import { ReviewPanel } from "@/components/ui/review-panel";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `state` | `ReviewState (12)` | required | state (incl. rejecting, approved-edited) |
| `actor / time / expiry` | `string` | required / required / — | header |
| `title / explanation` | `string` | required | title, explanation |
| `details` | `{ key, value }[]` | — | details rows |
| `toolCall` | `{ name, input }` | — | tool call (Code block) |
| `consequence` | `string` | — | consequence |
| `approveUnavailable` | `string (the reason)` | — | state=approve-unavailable |
| `signedBy / signedAt` | `HumanActor / string` | — | countersign (human-only in the type system) |
| `countdown` | `number (s)` | — | consequence "Runs in 3 s" (approved) |
| `edited / diff` | `boolean / ReactNode` | false | — (Edited before running, with the Diff view) |
| `allowOverride` | `boolean` | false | rejected-check (policy option, off by default) |
| `overrideReason / original` | `string` | — | overridden |
| `result` | `string` | — | executed |
| `onApprove, onEdit, onReject(reason), onCancel, onRun, onOverride(reason), onKeepRejected, onRequestReview, onViewTimeline, onOpenRaw` | `callbacks` | — | — (code only) |

## States

needs-review, approving (loading), approved (countersigned), rejected (reason), expired, rejected-check (policy allows an override: Override… entry), override (reason empty → disabled), override-ready, overridden (marker + original + countersign), executed (result, countersign, links to the timeline entry and the raw call; the panel stays where the person acted and never just disappears)

## Accessibility

- role: region labelled by the title
- keyboard: Tab order header → details → actions; Esc never approves
- focus order: Approve, Edit before running, Reject; override reason field before its buttons
- screen reader: "Override and approve" has aria-describedby pointing at "Write a reason to enable Override and approve." (and aria-disabled while empty); countersign read as "countersigned by Sam Reyes"

## Do

- Keep the three actions in the same order every time.
- Show the expiry and the consequence before the buttons.
- Approve runs exactly what's on screen: when that breaks a policy or runs an unchecked item, use approve-unavailable with the reason, so Edit before running is the primary.

## Don't

- Don't allow Override without a written reason.
- Don't make "Override and approve" the filled primary: it is a secondary with the same weight as "Keep rejected"; overriding a risk rule is never nudged.
- Don't hide the original rejection after an override.

## Copy

- Consequence: "Approve runs refunds.issue once. A sent refund can't be recalled from here."
- Override note: saved with your name and the time; the rejection stays visible.

Figma: Review panel (34:717, 13 variants).

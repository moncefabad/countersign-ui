# Permission panel

A standing permission, from the draft and what it would have done in the past, to in force, near a limit, paused and ended. Signed once by its owner.

A standing permission: one action that passed one rule, with limits and an end date, signed once by its owner. The requests it approves get no signature. The risk is a rubber stamp, so the draft shows what it would have done in the past.

## Install

```sh
npx shadcn@latest add @countersign/permission-panel
```

Brings: badge, button, countersign-stroke, glyph, review-permission, tokens, utils; npm: lucide-react.

```tsx
import { PermissionPanel, PermissionDraft } from "@/components/ui/permission-panel";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `view` | `PermissionView` | required | state |
| `refusal` | `string` | — | — (the server's reason) |
| `onPause, onResume, onRevoke, onChange, onReviewDraft` | `functions` | — | buttons (shown as view.can allows) |
| `PermissionDraft: terms, onChange, preview, who, doing, ranges, now, onSign` | `PermissionTerms, Preview…` | required: terms, now | state=draft |
| `timeZone` | `string` | the runtime's | — |
| `titleAs` | `h2 \| h3` | h3 | — |

## States

draft (with the past 30 days), in-force, near-limit, paused, used-up, ended, revoked; plus a changed version waiting for the owner's signature

## Accessibility

- role: region labelled by the title; the preview's summary is a polite status, so moving a limit announces the new numbers
- keyboard: the limits are native sliders with their value in words (aria-valuetext)
- focus: never moves when the preview changes
- on a phone the past comes before Sign

## Do

- Replay the draft on real past requests with previewPermission(), and pass the ones later sent back.
- Keep end dates short by default. 30 days is the most.
- Pass permissions: permissionsIn(store) to runOnce(), so the limits are checked as each request runs.
- Let anyone pause it.

## Don't

- Don't offer "always allow": every permission has limits and an end date.
- Don't use it for permanent, two-person or key-fact requests; the core refuses them.
- Don't draw a stroke on a request a permission approved.
- Don't call the preview a promise.

## Copy

- "Last 30 days, this would have approved 23 refunds, $611.00. 2 of them were later sent back."
- "A look at the past, not a promise."
- "The permission has $5.00 left of $50.00, and this is $15.00. A person has to review it."
- "Anyone can pause it. Only Sam Reyes can resume, change or revoke it."

Figma: Permission panel (144:1625, 7 variants).

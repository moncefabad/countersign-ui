# Review desk

The queue, the review and its history in one block, for desktop and phones. Nothing moves by itself.

The queue, the review and its history in one block, for desktop and phones.

## Install

```sh
npx shadcn@latest add @countersign/review-desk
```

Brings: button, checkbox, decision, dialog, glyph, review, review-group, sign-off-panel, tokens, utils; npm: lucide-react.

```tsx
import { ReviewDesk, deskRequest, deskGroup, inGroups } from "@/components/ui/review-desk";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `items` | `DeskItem[]` | required | queue rows |
| `renderItem` | `(id, { unavailable, open }) => ReactNode` | required | review |
| `history` | `(id) => HistoryItem[]` | — | history |
| `status` | `ready \| loading \| outage` | ready | — |
| `asOf` | `string` | — | updated line |
| `onRetry` | `() => void` | — | — |
| `titleAs` | `h1 \| h2` | h2 | — |

## States

ready, new requests waiting, decided (Next appears), empty, loading, outage, offline

## Accessibility

- role: region labelled by the count; the review is a group; the rows are buttons, the open one has aria-current
- keyboard: J and K move between rows, ? shows the help; they can be turned off, and no key approves anything
- focus: opening a row moves to the review; on phones, Back returns to the same row and place
- screen reader: rows read state, title, note, amount; new requests and lost connections are announced politely

## Do

- Build rows with deskRequest() and deskGroup(), so a key fact can't end up in the queue.
- Pass unavailable on to your panel, so nothing can be approved offline.
- Set --cs-desk-top to the height of your own sticky header.

## Don't

- Don't load the next request by yourself after a decision. People press Next.
- Don't keep answers made offline to send later.
- Don't add a key that approves.

## Copy

- "4 to review", with "14 refunds" as one row.
- "Show 2 new", never a list that moves.
- "You're offline. You can read, but not approve. Nothing is saved up to send later."

Figma: Review desk (129:6490, 3 variants).

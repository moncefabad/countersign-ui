# Decision timeline

Every step in order with its state, actor and time, including countersigned, override and grouped rows.

Every step in order, with its state, actor and time. Nothing happens off the record. Also carries a live run (streaming=true), replacing the former Streaming progress component.

## Install

```sh
npx shadcn@latest add @countersign/decision-timeline
```

Brings: badge, button, countersign-stroke, decision, glyph, tokens, utils; npm: lucide-react.

```tsx
import { DecisionTimeline, TimelineRow, entryAnnouncement } from "@/components/ui/decision-timeline";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `entries` | `TimelineEntry[]` | required | Timeline row (state) and Timeline row · special (kind countersigned | override | grouped) |
| `streaming` | `boolean` | false | streaming |
| `showRunControls` | `boolean` | true | showRunControls |
| `run` | `{ current, total, onCancel }` | — | — (header progress and Cancel when streaming) |
| `selectedId` | `string` | — | Timeline row selected=true |
| `onSelect` | `(entry) => void` | — | — (rows become buttons) |
| `showMore` | `{ label, meta, onClick }` | — | Timeline row · special kind=show-more |
| `count` | `string` | — | header count |
| `drawSignatureFor` | `string` | — | — (draw the countersign stroke for a signature that just happened) |
| `(row line)` | `last row has none` | — | showLine |
| `signedBy (countersigned, override)` | `HumanActor` | required | — (code only: human-only in the type system) |

## States

all ten states, selected, countersigned, override, grouped ("Unavailable · no decision · steps 88–96 (9)", "Show the 9 steps" expands the rows below, indented), show more; streaming (Running square, progress, Cancel, arriving row with signature motion 3, "N new decisions" queue)

## Accessibility

- role: an ordered list; selectable rows are buttons (one tab stop, roving focus)
- keyboard: ↑/↓ move, Home/End jump, Enter/Space select or expand a grouped row
- focus: focus ring drawn inside the row; selected adds a soft fill + a short marker + aria-current
- screen reader: "Rejected, max trade size $10,469 against $10,000, Risk check 14:04:31"; new entries via polite live region

## Do

- End with "Show N more" and keep the header count equal to the visible entries.
- Keep the original rejection visible on an override.
- Collapse consecutive entries in the same state into one grouped row, with the step range and count.

## Don't

- Don't leave empty space below the last entry.
- Don't draw the countersign stroke on an automated approval.

## Copy

- Summary uses the rule · limit · actual pattern; meta is actor · time.

Figma: Decision timeline (46:1182, 2 variants), Timeline row (31:295, 20 variants), Timeline row · special (31:335, 4 variants).

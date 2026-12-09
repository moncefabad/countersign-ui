# Group review panel

Requests that passed the same rule, approved together after opening a few picked at random. For noticing a wrong rule.

Many ordinary requests that passed the same rule, approved together after opening a few picked at random. The sample is for noticing that the rule is wrong, not for finding one bad request.

## Install

```sh
npx shadcn@latest add @countersign/group-review-panel
```

Brings: button, checkbox, countersign-stroke, decision, decision-badge, glyph, input, review-group, sign-off-panel, tokens, utils; npm: lucide-react.

```tsx
import { GroupReviewPanel } from "@/components/ui/group-review-panel";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `view` | `GroupView` | required | state |
| `refusal` | `string` | — | — (the server's reason) |
| `unavailable` | `string` | — | — (offline, or a check is down) |
| `pending` | `boolean` | false | Button state=loading |
| `onOpen, onAnswer, onSign, onSendBack, onSplit, onReview` | `functions` | — | — |
| `titleAs` | `h2 \| h3` | h3 | — |

## States

before, during, stopped (an answer didn't fit, so they can't be approved together any more), ready, signed (each failure on its own line); plus saving (the server stopped halfway), sent-back, split and empty in code

## Accessibility

- role: region labelled by the title; each opened request and its question are groups
- keyboard: the answers are buttons, so moving through them doesn't pick one
- focus: opening moves to the evidence, saving an answer to the next request, and finishing the sample to its result, never to Approve
- screen reader: Open, Change and Save answer name their request; pressing the unavailable Approve says why, and an empty Send back says what to write, both announced

## Do

- Look the evidence up when it's opened, at the source. If the rule's own data was wrong, people would be shown the same mistake.
- Ask what the evidence says, with more than one answer that fits, so there's a reason to read it.
- Set the odd ones apart with your own rules, and always say why.
- Use chanceToNotice() to decide how many to open.

## Don't

- Don't call a group safe or checked.
- Don't use it to look for one bad request: opening 3 of 11 finds it 27% of the time.
- Don't pin Approve over the sample.
- Don't ask a person what your app could read itself: fix the rule.

## Copy

- "Sam Reyes signed 11 refunds, $412.50 in total, and opened 3".
- "You opened 3. Your answers fit the rule." Never "they fit the rule": the answers may be wrong.
- "Nobody has looked at the other 8."
- "Open 3 picked at random, and 1 you chose": only the server's picks are random.
- "Open and answer the 3 picked refunds first." when the unavailable Approve is pressed.
- "This is to notice a wrong rule, not to find one bad refund."

Figma: Group review panel (129:6265, 5 variants).

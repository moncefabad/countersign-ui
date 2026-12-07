# Motion Spec

Three signature motions, plus one status indicator (the live pulse). Everything else stays still. Storyboards are on the Figma page "Motion", built from the same tokens.

## Tokens

| Token | Value | Use |
|---|---|---|
| `duration/instant` | 0 ms | Reduced motion, toggles |
| `duration/fast` | 120 ms | State cross-fades, hover, press, reduced-motion fades |
| `duration/base` | 200 ms | Dialog, drawer, tooltip in |
| `duration/slow` | 320 ms | Large panels |
| `duration/stream` | 240 ms | Streaming row arrival |
| `duration/audit-line` | 420 ms | Audit line draw |
| `duration/countersign` | 640 ms | Countersign stroke draw |
| `easing/standard` | cubic-bezier(0.2, 0, 0, 1) | State changes |
| `easing/enter` | cubic-bezier(0, 0, 0, 1) | Things arriving |
| `easing/exit` | cubic-bezier(0.3, 0, 1, 1) | Things leaving |
| `easing/pen` | cubic-bezier(0.65, 0, 0.35, 1) | The countersign stroke: slow start, confident middle, soft finish |

In Figma these are TIMING and EASING variables in the Motion collection. In code: `--cs-motion-duration-*` and `--cs-motion-easing-*`.

## 1. Countersign stroke (human sign-off only)

**When:** a person approves a decision, approves an edit, or overrides an automated rejection. **Never** on an automated approval, and never replayed when a past decision scrolls back into view.

**What:** the `Countersign stroke` component, a 120 × 16 single-stroke flourish (a small loop, then a long rising sweep). 1.5 px, round caps and joins, colour `text/primary`. Ink, not accent: a signature isn't a live signal or a primary action. It sits under the "Approved by {person}" line, with "countersigned · {time}" in Data/2XS below.

| Time | Frame |
|---|---|
| 0 ms | Stroke hidden (`stroke-dashoffset` = path length) |
| 0–640 ms | Stroke draws along its path on `easing/pen`. At 120 ms it's at 4%, at 240 ms 21%, at 400 ms 79% |
| 640 ms | Stroke complete |
| 640–760 ms | Signer line fades in (`duration/fast`, `easing/standard`) |

**Two signatures:** the second person's stroke has its own shape, with the same pen, weight and timing. A signature that no longer counts has no stroke.

**Reduced motion:** the stroke and signer line appear complete in one 120 ms fade.

**Accessibility:** the stroke is decorative (`aria-hidden`). The meaning is in the text "countersigned by Sam Reyes" and in the audit trail entry.

## 2. Audit line drawing to a new entry

**When:** a new entry joins the decision timeline or audit trail while the person is watching.

| Time | Frame |
|---|---|
| 0 ms | Previous entry visible; connector length 0 |
| 0–420 ms | Connector (1 px, `border/default`) grows downward on `easing/enter`: 68% at 100 ms, 88% at 200 ms, 97% at 300 ms |
| 420 ms | New entry's glyph appears at the end of the line |
| 420–540 ms | New entry's text fades in (`duration/fast`) |

**Rules:** one line at a time. A burst of entries draws only the last connector; the others appear complete.

**Reduced motion:** connector and entry appear together, instantly.

**Accessibility:** focus doesn't move. A polite live region announces "{state}: {summary}".

## 3. Streaming row arriving

**When:** a decision arrives in a streaming list (timeline, tool-call log) during a run.

| Time | Frame |
|---|---|
| 0 ms | Row at +8 px, opacity 0, `accent/subtle` wash at full strength |
| 0–240 ms | Row rises to 0 and fades to opacity 1 on `easing/enter` (78% at 80 ms, 96% at 160 ms) |
| 240–1,200 ms | Wash fades out linearly |
| After | Rows below shifted down without animation |

The wash may use the accent because a new arrival is a live signal. The row's state colour stays on its glyph.

**Reduced motion:** the row appears in place with no rise and no wash.

**Rules:** the list never reflows under the reader. If focus or the pointer is inside the list, new rows queue behind a "{n} new decisions" button.

## Status indicator: the live pulse (not a signature motion)

The signature set stays at three: the countersign stroke, the audit line and the streaming row. The live pulse is a **status indicator**: it shows that a run is live right now. It's the ring inside the Running square, and the "Live" dot in the data freshness indicator.

**What it does:** the ring scales from 1 to 1.6 and fades from 45% to 0 over 1,600 ms, on `easing/standard`, then repeats.

**Rules:**
1. It loops only while a run is live, and stops the moment the state changes (to Waiting for review, Completed, Cancelled or any fault). It stops on the frame where the ring is static at 45%, so there's no jump.
2. It's slow and low-contrast: one cycle per 1.6 s (0.625 Hz, far below 3 flashes per second), a 16 px area, and the ring at 45% opacity or less. There's no flashing and no change in the square or the label.
3. It's static under reduced motion: the ring stays at 45% and doesn't move.
4. It pauses when the tab is hidden (`document.visibilityState === "hidden"`) and resumes on return.
5. There's one pulse per run, never one per row. A table of 40 live rows still has one pulse, in the run status banner or the freshness indicator.

**Why it meets WCAG 2.2.2 (Pause, Stop, Hide):**
- 2.2.2 applies to moving content that starts automatically, lasts more than 5 seconds and sits next to other content, so a long run's pulse is in scope.
- It's a status indicator: it carries one fact (the run is live), which the "Running" label and the square glyph also carry. Stopping it loses no information.
- People have a way to stop it:
  - the operating system's reduce-motion preference;
  - Countersign's own "Reduce motion" setting, which any product using the system must expose in its settings. The OS preference alone isn't enough, because not every user knows it exists or can change it;
  - Cancel, which ends the run and the pulse.
- It also stays clear of 2.3.1 (Three Flashes): 0.625 Hz, low contrast, small area.

## Everything else

- **State changes:** cross-fade colour and opacity over `duration/fast` on `easing/standard`. No movement, no scale.
- **Overlays:** dialogs fade, and drawers fade plus slide 16 px, over `duration/base`. Reduced motion: fade only.
- **Never:** bounce, spring overshoot, parallax, skeleton shimmer, numbers counting up, confetti, or any motion on an automated approval.
- **Motion never carries meaning alone.** Every animated change also exists as a static state, a label and, where relevant, a live-region announcement.

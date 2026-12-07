# Demo Screens

Step 4. Two product screens built only from Countersign component instances plus plain layout frames, in Direction B (page-level spacing generous, every panel in Compact density). All data is fictional and the trading screens are simulations ("Simulated" and "Seed 1234" stay visible; no real tickers, no profit or returns headlines).

- Figma page **Demo Screens**: https://www.figma.com/design/MVpDNiTesFds85zGJX91RN?node-id=48-24
- Figma page **Prototype**: https://www.figma.com/design/MVpDNiTesFds85zGJX91RN?node-id=48-25
- PNGs at 2x: `design/screenshots/demos/`

## Screen 1 · Trading: "Strategy run review"

| Frame | Headline | What it shows |
|---|---|---|
| Trading · Run review · Dark / Light (1440) | "9 steps had no risk review" (one line at 1440; the rejections are in the banner) | A finished simulated run with problems |
| Trading · Live run · Dark / Light (1440) | "Run 7f3a is at step 143 of 500" | The same screen while a run streams |
| Trading · 390 · Dark · explanation open | same as run review | Key state on a phone: the rejected step explained |

**Components used, run review:**
- Page header (lg; eyebrow, headline, Simulated and Seed tags);
- Run status banner (completed-errors, "View problems");
- 4 × Metric tile (lg). "Simulated" shows once at page level (Page header tag) and on the Portfolio tile only;
- Decision timeline (streaming=false), with rows Bought, Held, Rejected (selected, the same step 177 the explanation shows), Bought, one grouped row "Unavailable · no decision · steps 88–96 (9)" with "Show the 9 steps", and Sold, plus "Show 486 more steps" (count 14 of 500 steps);
- Explanation card (rejected, step 177: rule, limit, actual, margin; passed / failed / not checked);
- Outage state (panel: steps 88–96, "Re-run steps 88–96");
- Pre-flight check (warnings, no fix chosen yet) with a check item: "Exits will hit the max trade size", one-click "Set quantity to 66" / "Raise cap to $15,000", the maths in plain words with the numbers in Mono, and only a neutral ghost "Run anyway". The primary appears once a fix is chosen and names it ("Run with quantity 66"; see `result=fix-chosen`).

**Live run:**
- Run status banner (running: the one pulse and the one Cancel);
- Decision timeline (streaming=true, `showRunControls` off so the timeline adds no second pulse or Cancel; the newest row has the arrival wash; "2 new decisions" queue);
- Metric tiles with live counts;
- Explanation card for the step 131 rejection.

**390:**
- Page header (sm);
- Run status banner;
- 2 × Metric tile (md);
- Explanation card with Rule check rows in `layout=stacked`.

## Screen 2 · Copilot: "Ops copilot review queue"

| Frame | Headline | What it shows |
|---|---|---|
| Copilot · Review queue · Dark / Light (1440) | "Three actions need your signature" | The queue of proposed actions with one item open |
| Copilot · 390 · Dark · review open | same | Key state on a phone: the review panel open |

**Components used:**
- Page header (lg, no tags);
- Run status banner (waiting: "3 actions need you…"). "Review now" is secondary while the review panel is open, so Approve is the only filled primary; it is primary only in C1, where the panel is closed;
- Data freshness indicator (updated: "Customer data updated 14:05:12 · 2 min ago");
- Data table (`width=fill`, so its right edge lines up with the cards below) as the queue, newest first. Decision cells show 3 × Needs review, Edited before running, Rejected (order 4790, "over $500") and Expired (order 4799, "no review in 30 min"). The selected row is order 4821, and the timeline highlights the same item (its Needs review entry); the footer says "6 of 14 actions today · newest first".
- Review panel (needs-review, order 4821: expiry, consequence line, Approve · Edit before running · Reject);
- Tool-call card (expanded: input and output for the edited order 4815, timings in Mono);
- Before/after diff view (Edited before running: amount 240.00 → 180.00, coupon removed, note added);
- Decision timeline (audit trail, newest first: Needs review 4821 (selected), Executed 4815, Edited and approved 4815 (countersigned), the countersigned override of 4790, the duplicate rejection of 4822, Held, Unavailable);
- 2 × Toast (executed) in a bottom-right toast region.

**390:** Page header (sm), Run status banner, Data freshness indicator, Review panel.

## Step 4 review fixes (2026-12-02)

Before/after at 2x in `design/screenshots/fixes/`: `CopilotReviewQueue{Dark,Light}{Before,After}.png`, `TradingRunReview{Dark,Light}{Before,After}.png`.

**Copilot**
- One selection per screen: the table and the timeline both highlight order 4821.
- One filled primary per view: banner "Review now" is secondary while the panel is open.
- One fact, one time, everywhere. Order 4815 was edited at 14:05:02 and ran 14:05:05 → 14:05:06 (840 ms) in the table, tool call, diff, timeline and toast; order 4821 was proposed at 14:05:10 and expires in 28 min in the table, panel and timeline. Amounts were checked: $240.00 / $180.00 / $620.00 / $95.00 / $1,180.00, 312 emails, 3 need review, 5 of 14 actions, 7 of 19 timeline entries. The second toast moved to order 4834, which isn't used elsewhere.
- Tool-call header: the empty spacer is gone; the status takes the free space, so the header sits on the Compact rhythm.
- The queue table uses `width=fill`.

**Trading**
- "Simulated" appears once at page level, plus on the Portfolio tile.
- The headline "9 steps had no risk review" (27 characters) fits on one line at 1440.
- Steps 88–96 are one grouped Timeline row.
- Pre-flight: no primary until a fix is chosen; then it names the fix ("Run with quantity 66"). "Run anyway" is a neutral ghost button. The maths is in plain words with the numbers in Mono.

**Library additions (approved):**
- Review panel `state=executed`;
- Data table `width=hug | fill`;
- Timeline row · special `kind=grouped`;
- Pre-flight `result=fix-chosen`;
- destructive Button label driven by the `label` property;
- ghost Button label set to `text/primary` (neutral in every state).

## Layer counts

Counted by a read-only script that walks each frame and stops at instances.

| Frames | Top-level instances | Plain layout frames | Raw layers | Detached instances |
|---|---|---|---|---|
| 8 demo frames | 65 | 23 | **0** | **0** |
| 20 prototype frames | 168 | 65 | **0** | **0** |
| 4 rebuilt specimens (Step 3) | 30 | 8 | **0** | **0** |

The canvas frame of each screen (its `surface/base` background) isn't counted.

## Prototype flows (Figma prototyping, built-in features only)

Each flow starts from a named flow starting point on the Prototype page. Timings follow `Motion Spec.md`.

### Copilot · approve and countersign
Link: https://www.figma.com/proto/MVpDNiTesFds85zGJX91RN/Countersign?node-id=60-7184&starting-point-node-id=60%3A7184

1. **C1 Queue:** click the order 4821 row → C2 (Smart Animate 200 ms, standard).
2. **C2 Item open:** click Approve → C3 (Smart Animate 120 ms).
3. **C3 Approving:** after 600 ms → C4.
4. **C4 → C5:** the Countersign stroke goes from `progress=0` to `progress=100` with Smart Animate **640 ms on easing/pen**, so it draws left to right. C5 shows "Runs in 3 s. You can cancel until it runs." Cancel before it runs → C2.
5. **C5 → C6:** after 3 s (Smart Animate 240 ms, enter): Executed. The review panel stays in place in `state=executed` (result, countersign, "View in timeline", "Open raw call"); the queue row turns Executed; the new timeline entry at the top is selected, so the one selection stays aligned; a toast arrives.
6. **C6 → C7:** the new entry's audit line appears (Smart Animate **420 ms**, enter).

### Copilot · approve (reduced motion)
Link: https://www.figma.com/proto/MVpDNiTesFds85zGJX91RN/Countersign?node-id=60-9251&starting-point-node-id=60%3A9251

R1 → R5 follow the same steps. Every transition is a 120 ms dissolve, and the countersign appears complete; nothing draws.

### Override · countersigned override
Link: https://www.figma.com/proto/MVpDNiTesFds85zGJX91RN/Countersign?node-id=50-4953&starting-point-node-id=50%3A4953

1. **O1:** Rejected by Risk check, policy allows an override. Click "Override…" → O2.
2. **O2:** reason empty, "Override and approve" disabled (secondary). Click the reason field → O3.
3. **O3:** reason written. Click "Override and approve" (secondary, the same weight as "Keep rejected") → O4.
4. **O4 → O5:** overridden: the marker and the ghosted original rejection appear, and the countersign draws in 640 ms on easing/pen.

### Trading · banner to outage to rejected step
Link: https://www.figma.com/proto/MVpDNiTesFds85zGJX91RN/Countersign?node-id=60-10582&starting-point-node-id=60%3A10582

1. **T1:** click "View problems" in the banner → T2 (Smart Animate 200 ms). The outage panel moves to the top, and the grouped Unavailable row (steps 88–96) is highlighted in the timeline.
2. **T2:** click the step 177 row → T3. The rejected step is selected and its explanation is on top.

**Prototype limitation:** Figma can't animate a line's length inside an instance, so the audit-line draw is approximated by a 420 ms fade-in of the new entry's connector. Code does the real draw (see `Motion Spec.md`).

## Gaps found while building

| # | Gap | Handled now? | Recommendation |
|---|---|---|---|
| 1 | Page header had no phone size; a 56 px title at 390 overflowed | Yes: new `size=sm` variant (Heading/1, tags below) | Keep. It's a helper, still not counted in the 24 |
| 2 | Review panel had no entry state for the override flow | Yes: new `state=rejected-check` with an "Override…" secondary | Keep in v0.1 |
| 3 | Streaming timeline plus Running banner gave two pulses and two Cancels | Yes: new `showRunControls` boolean on Decision timeline | Keep. It enforces "one pulse per run" |
| 4 | Pre-flight footer text didn't wrap in a narrow panel | Yes: footer wraps | Fixed in the component |
| 5 | The countersign stroke couldn't draw in a prototype | Yes: Countersign stroke has `progress=0/100` | Keep. In code, use stroke-dashoffset |
| 6 | No Review panel state after execution; the prototype hides the panel and the result lives in the timeline and a toast | Yes (Step 4 review) | `state=executed` added in v0.1; the copilot flow ends there |
| 7 | No toast region; toasts sit in a plain layout frame aligned bottom-right | Partly (layout frame) | **v0.2:** a `Toast region` component (fixed position, max 3, newest on top, F6 landmark) |
| 8 | Data table has fixed 720 px columns, so it can't fill wider panels or work at 390 (the 390 screens avoid it) | Yes, fill (Step 4 review) | `width=fill` added in v0.1. **v0.2:** a stacked-list layout below 480 px |
| 9 | No section heading component; the screens rely on each component's own title | No | Leave out of v0.1. Page header sm covers phone titles. Section header is a v0.2 candidate if docs need it |
| 10 | Audit-line draw can't be shown in Figma prototypes (see limitation above) | Approximated | No component change. Show the real draw in the Step 5 build and the case study video |

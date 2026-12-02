# Demo Screens

Step 4. Two product screens built only from Countersign component instances plus plain layout frames, in Direction B (page-level spacing generous, every panel in Compact density). All data is fictional and the trading screens are simulations ("Simulated" and "Seed 1234" stay visible; no real tickers, no profit or returns headlines).

- Figma page **Demo Screens**: https://www.figma.com/design/MVpDNiTesFds85zGJX91RN?node-id=48-24
- Figma page **Prototype**: https://www.figma.com/design/MVpDNiTesFds85zGJX91RN?node-id=48-25
- PNGs at 2x: `design/screenshots/demos/`

## Screen 1 · Trading: "Strategy run review"

| Frame | Headline | What it shows |
|---|---|---|
| Trading · Run review · Dark / Light (1440) | "2 trades were rejected and 9 steps had no risk review" | A finished simulated run with problems |
| Trading · Live run · Dark / Light (1440) | "Run 7f3a is at step 143 of 500" | The same screen while a run streams |
| Trading · 390 · Dark · explanation open | same as run review | Key state on a phone: the rejected step explained |

**Components used, run review:**
- Page header (lg; eyebrow, headline, Simulated and Seed tags);
- Run status banner (completed-errors, "View problems");
- 4 × Metric tile (lg, Simulated qualifier on each);
- Decision timeline (streaming=false), with timeline rows overridden to Bought, Held, Rejected (selected), Bought, Unavailable ×2 and Sold, plus "Show 493 more" (count 7 of 500);
- Explanation card (rejected, step 177: rule, limit, actual, margin; passed / failed / not checked);
- Outage state (panel: steps 88–96, "Re-run steps 88–96");
- Pre-flight check (warnings) with a check item: "Exits will hit the max trade size", one-click "Set quantity to 66" / "Raise cap to $15,000", the maths, Run / Run anyway.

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
- Run status banner (waiting: "3 actions need you…");
- Data freshness indicator (updated: "Customer data updated 14:05:12 · 2 min ago");
- Data table as the queue. Decision cells show 3 × Needs review, Edited before running and Expired (order 4799, "no review in 30 min"). The selected row is order 4821; the footer says "5 of 14 actions today".
- Review panel (needs-review, order 4821: expiry, consequence line, Approve · Edit before running · Reject);
- Tool-call card (expanded: input and output for the edited order 4815, timings in Mono);
- Before/after diff view (Edited before running: amount 240.00 → 180.00, coupon removed, note added);
- Decision timeline (audit trail: the countersigned approval of 4815, the countersigned override, the duplicate rejection, Executed, Held, Unavailable);
- 2 × Toast (executed) in a bottom-right toast region.

**390:** Page header (sm), Run status banner, Data freshness indicator, Review panel.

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
Link: https://www.figma.com/proto/MVpDNiTesFds85zGJX91RN/Countersign?node-id=50-24&starting-point-node-id=50%3A24

1. **C1 Queue:** click the order 4821 row → C2 (Smart Animate 200 ms, standard).
2. **C2 Item open:** click Approve → C3 (Smart Animate 120 ms).
3. **C3 Approving:** after 600 ms → C4.
4. **C4 → C5:** the Countersign stroke goes from `progress=0` to `progress=100` with Smart Animate **640 ms on easing/pen**, so it draws left to right. C5 shows "Runs in 3 s. You can cancel until it runs." Cancel before it runs → C2.
5. **C5 → C6:** after 3 s (Smart Animate 240 ms, enter): Executed. The queue row turns Executed, a new timeline entry appears at the top, and a toast arrives.
6. **C6 → C7:** the new entry's audit line appears (Smart Animate **420 ms**, enter).

### Copilot · approve (reduced motion)
Link: https://www.figma.com/proto/MVpDNiTesFds85zGJX91RN/Countersign?node-id=50-2497&starting-point-node-id=50%3A2497

R1 → R5 follow the same steps. Every transition is a 120 ms dissolve, and the countersign appears complete; nothing draws.

### Override · countersigned override
Link: https://www.figma.com/proto/MVpDNiTesFds85zGJX91RN/Countersign?node-id=50-4953&starting-point-node-id=50%3A4953

1. **O1:** Rejected by Risk check, policy allows an override. Click "Override…" → O2.
2. **O2:** reason empty, "Override and approve" disabled (secondary). Click the reason field → O3.
3. **O3:** reason written. Click "Override and approve" (secondary, the same weight as "Keep rejected") → O4.
4. **O4 → O5:** overridden: the marker and the ghosted original rejection appear, and the countersign draws in 640 ms on easing/pen.

### Trading · banner to outage to rejected step
Link: https://www.figma.com/proto/MVpDNiTesFds85zGJX91RN/Countersign?node-id=50-5546&starting-point-node-id=50%3A5546

1. **T1:** click "View problems" in the banner → T2 (Smart Animate 200 ms). The outage panel moves to the top, and step 97 (Unavailable) is selected in the timeline.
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
| 6 | No Review panel state after execution; the prototype hides the panel and the result lives in the timeline and a toast | No | **Add `state=executed` in v0.1:** outcome line, countersign, link to the tool call. The copilot flow ends there |
| 7 | No toast region; toasts sit in a plain layout frame aligned bottom-right | Partly (layout frame) | **v0.2:** a `Toast region` component (fixed position, max 3, newest on top, F6 landmark) |
| 8 | Data table has fixed 720 px columns, so it can't fill wider panels or work at 390 (the 390 screens avoid it) | No | **v0.1:** `width=fill` with a flexible Action column. **v0.2:** a stacked-list layout below 480 px |
| 9 | No section heading component; the screens rely on each component's own title | No | Leave out of v0.1. Page header sm covers phone titles. Section header is a v0.2 candidate if docs need it |
| 10 | Audit-line draw can't be shown in Figma prototypes (see limitation above) | Approximated | No component change. Show the real draw in the Step 5 build and the case study video |

# Components

Countersign v0.2 components in Figma (file "Countersign", pages Core and Trust; docs on page Component Docs). 25 components, 43 component sets or components, 311 variants. Page-level rhythm is generous; every panel, table, timeline and card keeps Compact density.

v0.2 has 25 components. Streaming progress is part of Decision timeline (`streaming`), and Outage state covers the full-panel case. Build rules: every fill, stroke, padding, gap and radius is bound to a variable (Dark/Light and Compact/Comfortable switch by mode); interface icons are Lucide instances, never framed; state glyphs come only from the glyph sets; status is never colour alone; numbers, IDs and times are Geist Mono; targets ≥ 24 × 24 and primary actions 34 px tall in Compact; fictional data only.

## Inventory

| # | Component | Page | Figma sets (variants) | Properties |
|---|---|---|---|---|
| 1 | Button and icon button | Core | Button (48); Icon button (30) | variant · size · state · label · showIcon · icon · Icon button |
| 2 | Input | Core | Input (6) | state · label, value, prefix, suffix · showLabel, showHint, showPrefix, showSuffix |
| 3 | Select | Core | Select (6) | state · label, value |
| 4 | Checkbox and switch | Core | Checkbox (12); Switch (8) | Checkbox · Switch |
| 5 | Tabs | Core | Tab (5); Tabs (1) | Tab state · label, count · showCount |
| 6 | Data table | Core | Table header cell (14); Table cell (5); Table row (6); Data table (2) | Header cell · Cell · Row · Data table |
| 7 | Dialog | Core | Dialog (2) | kind |
| 8 | Side drawer | Core | Side drawer (1) | title · showFooter |
| 9 | Tooltip | Core | Tooltip (2) | placement · text |
| 10 | Toast | Core | Toast (4) | kind |
| 11 | Badge and qualifier tag | Core | Badge (2); Qualifier tag (6) | Badge size · Qualifier |
| 12 | Card | Core | Card (3) | surface · title · showTitle |
| 13 | Decision badge | Trust | Decision badge (20) | state · size · showQualifier · qualifier |
| 14 | Decision timeline / audit trail | Trust | Timeline row (20); Timeline row · special (4); Decision timeline (2) | Timeline row · Special · Decision timeline · showRunControls |
| 15 | Explanation card | Trust | Explanation card (3); Rule cell (3); Rule check row (6) | outcome · Rule cell tone · Rule check row result |
| 16 | Review panel | Trust | Review panel (13) | state · width |
| 17 | Sign-off panel | Trust | Sign-off panel (14) | state · width |
| 18 | Group review panel | Trust | Group review panel (5) | state |
| 19 | Review desk | Trust | Review desk (3) | layout |
| 20 | Permission panel | Trust | Permission panel (7) | state |
| 21 | Receipt | Trust | Receipt (2) | layout |
| 22 | Tool-call card | Trust | Tool-call card (6); Code block (1) | state · Code block |
| 23 | Confidence indicator | Trust | Confidence indicator (3) | band |
| 24 | Data freshness indicator | Trust | Data freshness indicator (4) | status |
| 25 | Run status banner | Trust | Run status banner (9) | state · showAction |
| 26 | Outage state | Trust | Outage state (1) | scope |
| 27 | Before/after diff view | Trust | Diff view (1); Diff row (4) | Diff row change |
| 28 | Pre-flight check | Trust | Pre-flight check (4); Pre-flight check item (4) | result · Item |
| 29 | Labelled metric tile | Trust | Metric tile (9) | size · state · label · showQualifier, qualifier swap |

Composition helper (not counted): `Page header` (Core; size lg | sm) for page titles in specimens and demo screens.

Glyphs, the Countersign stroke and the Lucide icon components live on the Glyphs, Motion and Core pages and are used by the components above.

The Countersign stroke's `progress=0 | 100` variants exist for the Figma prototype only (Smart Animate between them). In code the draw-in is a stroke animation (`stroke-dashoffset` over `duration/countersign` on `easing/pen`), not a prop.

## 1. Button and icon button

Starts an action. Pill shaped. One filled primary (ink: near-white in Dark, near-black in Light) per view. Destructive actions are neutral: colour only ever means a state.

**Anatomy**

- container (pill, height density/control-height-*)
- icon (optional Lucide instance)
- spinner (loading only)
- label (Label/M or Label/S)

**Properties and variants**

- variant: primary | secondary | ghost | destructive (neutral fill + Lucide trash + explicit verb)
- size: md (34 compact / 40 comfortable) | sm (28 / 32)
- state: default | hover | focus | pressed | disabled | loading
- label: text (every variant, destructive included; 1:1 with the code prop, no per-instance text edits)
- showIcon: boolean
- icon: instance swap (Lucide)
- Icon button: variant primary | secondary | ghost, size, state; icon swap; aria-label required

**States:** default, hover, focus-visible (focus ring), pressed, disabled (exempt), loading (spinner + label, aria-busy)

**Do**

- Use one primary per view; it's the action the screen exists for (Approve, Run).
- Send every irreversible destructive action through a destructive Dialog that names the object and the consequence ("Delete strategy “Crossover 5/30”?").
- Write the label as the verb plus object when it's ambiguous: "Approve refund", "Retry step 97".

**Don't**

- Don't use ion as a button fill: ion is for focus, selection, links and live signals.
- Don't use destructive for Reject: rejecting a proposal is a decision, not an irreversible delete.
- Don't colour destructive buttons: fault (pink) means the system broke, and no status colour is ever borrowed for an action.
- Don't tint ghost with ion in any state: the label is text/primary, hover is surface/hover, pressed is action/secondary.

**Copy**

- Verbs, sentence case: Approve, Edit before running, Reject, Run anyway.
- Never OK, Submit or Continue.
- Loading label says what's happening: "Approving…".
- Destructive labels name the verb and the object: "Delete strategy", never "OK" or "Delete" alone.

**Accessibility**

- role: button (native <button>)
- keyboard: Enter and Space activate; Tab order follows reading order
- focus: focus ring, 2 px outline, 2 px offset, transparent gap, 3:1 on every surface
- screen reader: label; icon button needs aria-label; loading sets aria-busy and keeps the label

**Tokens:** action/primary, primary-hover, primary-pressed, on-primary; action/secondary, secondary-hover, secondary-pressed; surface/hover (ghost hover, disabled fill); density/control-height-sm/md, control-pad-x, inline-gap; radius/pill; focus ring

## 2. Input

Single-line text or number entry with label, hint, prefix/suffix units and an error message.

**Anatomy**

- label (Label/M)
- field (radius/sm, border/strong outline; soft surface/hover fill when disabled or read-only)
- prefix (Data/M, optional)
- value (Data/M)
- suffix (Data/XS, optional)
- hint or error (Caption)

**Properties and variants**

- state: default | hover | focus | error | disabled | readonly
- label, value, prefix, suffix: text
- showLabel, showHint, showPrefix, showSuffix: boolean

**States:** default, hover, focus (focus ring + focus-ring border), error (1.5 px fault border + message), disabled (exempt), readonly

**Do**

- Put the unit in the suffix (USD, ms, %) and keep the value pure numbers in Mono.
- Write the error as what to enter: "Must be more than $0."

**Don't**

- Don't signal an error with the red border alone; the message is required.
- Don't use placeholder text as the label.

**Copy**

- Hint: one line, what the field does ("Risk check rejects any single trade worth more than this.").
- Error: the rule, then the fix. No blame ("Must be between 1 and 500.").

**Accessibility**

- role: textbox (native <input>), labelled by the label
- keyboard: standard text editing
- focus: focus ring on the field
- screen reader: aria-describedby → hint or error; aria-invalid="true" on error; prefix/suffix read as part of the label ("Max trade size, US dollars")

**Tokens:** surface/hover (disabled, read-only); border/strong; accent/focus-ring; status/fault/border, fg; text/primary, secondary, tertiary, disabled; density/control-height-md, control-pad-x; radius/sm

## 3. Select

Pick one option from a short list.

**Anatomy**

- label
- trigger (value + chevrons-up-down icon)
- listbox (surface/overlay, Floating/Overlay shadow)
- option (check icon when selected, value, detail)
- error message

**Properties and variants**

- state: default | hover | focus | open | error | disabled
- label, value: text

**States:** default, hover, focus, open (listbox), error, disabled (exempt)

**Do**

- Show the consequential number next to each option ("$10,000 cap").
- Keep lists under ~10 options; use a combobox with search beyond that.

**Don't**

- Don't mark the selected option with colour only; the check icon is required.
- Don't open on hover.

**Copy**

- Option: name, then detail ("Default · $10,000 cap").
- Error: "Choose a policy before running."

**Accessibility**

- role: combobox + listbox / option
- keyboard: Enter/Space/↓ open; ↑/↓ move; Enter selects; Esc closes and returns focus; type-ahead
- focus: focus ring on the trigger; active option highlighted with surface/hover
- screen reader: aria-expanded, aria-activedescendant, aria-selected on the chosen option

**Tokens:** surface/overlay, hover; border/strong, default; accent/focus-ring; text/primary, tertiary; density/control-height-md, row-height; radius/sm, md

## 4. Checkbox and switch

Checkbox: include or exclude an item. Switch: turn a setting on or off immediately.

**Anatomy**

- control (16 × 16 box / 32 × 20 track)
- mark (Lucide check or minus) / thumb
- label
- state text (switch: On / Off)

**Properties and variants**

- Checkbox: checked false | true | mixed × state default | hover | focus | disabled; label
- Switch: on false | true × state default | hover | focus | disabled; label

**States:** unchecked, checked, mixed, hover, focus, disabled (exempt); switch off/on with written state

**Do**

- Use a switch for settings that apply immediately ("Auto-approve under $100").
- Make the whole row (control + label) the 24 px hit target.

**Don't**

- Don't colour checked controls ion: checked is monochrome (ion is reserved).
- Don't use a switch inside a form that needs a Save; use a checkbox.

**Copy**

- Labels say what happens when on: "Notify the customer".
- Switch state text: On / Off.

**Accessibility**

- role: checkbox (aria-checked true/false/mixed) / switch (aria-checked)
- keyboard: Space toggles
- focus: focus ring on the box or track
- screen reader: label + state; mixed reads "partially checked"

**Tokens:** text/primary (checked fill), text/inverse (mark); border/strong, default (disabled fill); space/2, radius/xs, radius/pill

## 5. Tabs

Switch between views of the same subject (Timeline, Rejected, Problems, Raw messages).

**Anatomy**

- tab list (pill track, surface/track)
- tab: label + count (Data/XS)
- selected pill (surface/track-selected)

**Properties and variants**

- Tab state: default | hover | selected | focus | disabled
- label, count: text
- showCount: boolean

**States:** default, hover, selected, focus, disabled (zero count)

**Do**

- Show counts in Mono so people see where the problems are before they click.
- Keep zero-count tabs visible but disabled ("Problems 0").

**Don't**

- Don't use ion for the selected tab; the two label tones (3:1 apart) and the soft fill carry it.
- Don't hide a tab when its count is zero.

**Copy**

- One or two words: Timeline, Rejected, Problems, Raw messages.

**Accessibility**

- role: tablist / tab / tabpanel; aria-selected
- keyboard: ←/→ move between tabs, Home/End jump; Tab enters the panel
- focus: focus ring on the tab
- screen reader: "Rejected, 2, tab, 2 of 4"

**Tokens:** text/primary, unselected, disabled; surface/track, track-selected; density/control-height-sm; space/3, radius/pill

## 6. Data table

Dense, sortable rows of decisions or tool calls. Numbers right-aligned in Mono. A stacked list for narrow screens is v0.2.

**Anatomy**

- header cell (label + sort icon)
- row (cells, bottom border/subtle)
- cell kinds: text, numeric, mono, decision (glyph + label), muted (Not logged)
- footer count

**Properties and variants**

- Header cell: align start | end, sort off | none | ascending | descending, state default | focus
- Cell: kind text | numeric | mono | decision | muted
- Row: kind data | empty | loading × state default | hover | selected | focus
- Data table: width hug (fixed 720 px columns) | fill (fills its container; Time, Decision and Amount keep their widths, Action takes the rest)

**States:** row hover, selected (soft rounded fill + short ion marker), focus; sorted column; empty; loading (static)

**Do**

- Right-align numeric columns and keep signs on changes.
- Make the footer count match the visible rows ("5 of 12 tool calls").

**Don't**

- Don't show a missing value as 0 or "—"; use the muted Not logged cell.
- Don't animate loading rows (no shimmer).

**Copy**

- Empty row says what's missing: "No rejected decisions in this run."
- Loading: "Loading rows…"

**Accessibility**

- role: table (or grid when cells are interactive), columnheader with aria-sort, row with aria-selected
- keyboard: ↑/↓ move rows, Enter opens detail, header buttons toggle sort
- focus: focus ring on the row; selection isn't colour-only (bar + aria-selected)
- screen reader: decision cell reads its label; aria-busy while loading

**Tokens:** surface/raised, selected, hover; accent/focus-ring (marker); border/card, subtle; text/primary, secondary, tertiary; density/row-height, cell-pad-x; radius/md, sm

## 7. Dialog

Interrupts to confirm a consequential action. Every irreversible destructive action goes through kind=destructive.

**Anatomy**

- overlay surface (radius/lg, Elevation overlay)
- title (Heading/3)
- close icon button
- body (consequence)
- actions (secondary + primary or destructive)

**Properties and variants**

- kind: default | destructive

**States:** default, destructive; focus on the least destructive action when opened

**Do**

- Name the object in the title and the consequence in the body, including what is kept ("Delete strategy “Crossover 5/30”?" · "The audit records of past decisions are kept.").
- Repeat the verb + object on the confirm button ("Approve refund", "Delete strategy"); destructive confirm is the neutral destructive button, never a status colour.

**Don't**

- Don't use a dialog for information that could be inline.
- Don't stack dialogs.

**Copy**

- Title as a question with the number: "Approve refund of $240.00?"
- No "Are you sure?"

**Accessibility**

- role: dialog (alertdialog for destructive), aria-modal, aria-labelledby title
- keyboard: Esc closes; focus trapped; Tab cycles
- focus order: least destructive action first, then close; focus returns to the trigger
- screen reader: title then body are announced on open

**Tokens:** surface/overlay; border/default; Elevation/Overlay; space/6, space/4; radius/lg

## 8. Side drawer

Shows detail beside the work (an explanation, a tool call, a diff) without leaving the timeline.

**Anatomy**

- panel (width panel/drawer 480, radius/lg on the left)
- header: title, ID + time, close
- body (Compact content)
- footer actions (optional)

**Properties and variants**

- title: text
- showFooter: boolean

**States:** open (non-modal by default); modal option traps focus

**Do**

- Name the subject with its ID in Mono ("Step 177 · Rejected", "run_7f2e").
- Keep the timeline usable while it's open (non-modal).

**Don't**

- Don't put a second drawer inside a drawer.
- Don't put primary decisions only in the drawer; the Review panel owns them.

**Copy**

- Footer: "Open raw call", "Close".

**Accessibility**

- role: complementary (non-modal) or dialog (modal); labelled by the title
- keyboard: Esc closes; focus moves to the title on open and back on close
- focus order: close, body, footer
- screen reader: title + subtitle announced

**Tokens:** surface/overlay; border/default, subtle; Elevation/Overlay; panel/drawer; space/4, space/6; radius/lg

## 9. Tooltip

Short supplementary text on hover or focus.

**Anatomy**

- bubble (surface/overlay, border/default, radius/sm, Floating shadow)
- text (Body/S, max 260 px)

**Properties and variants**

- placement: top | bottom
- text: text

**States:** visible on hover (after 500 ms) and on focus

**Do**

- Explain a term or formula ("Value of the trade at execution: quantity × price.").
- Keep it to one sentence.

**Don't**

- Don't hide essential information or actions in a tooltip.
- Don't put interactive content inside.

**Copy**

- One sentence, plain, no trailing "click here".

**Accessibility**

- role: tooltip, referenced by aria-describedby
- keyboard: shows on focus, Esc dismisses
- focus: stays on the trigger
- screen reader: read as the description of the trigger

**Tokens:** surface/overlay; border/default; Elevation/Floating; space/2, space/1-5; radius/sm

## 10. Toast

Transient notice after an event, mirrored in the audit trail.

**Anatomy**

- container (surface/overlay, radius/md)
- glyph (decision-related) or Info label
- title (Label/M) + body (Body/S)
- action (ghost button, optional)
- close icon button

**Properties and variants**

- kind: info | executed | not-executed | needs-review

**States:** info (auto-dismiss 6 s), executed (6 s), not-executed and needs-review (stay until dismissed)

**Do**

- Use the state label in the title ("Executed · refunds.issue").
- Offer the next step as the action (Retry, Review).

**Don't**

- Don't make a toast the only record of anything.
- Don't auto-dismiss faults.

**Copy**

- Title: state + subject. Body: one sentence with the number.

**Accessibility**

- role: status (aria-live polite); fault uses role alert
- keyboard: reachable via landmark; close is a button; F6 or a shortcut moves to the toast region
- focus: never stolen on appear
- screen reader: title + body announced once

**Tokens:** surface/overlay; border/default; status/*/fg (glyph); Elevation/Overlay; space/3, radius/md

## 11. Badge and qualifier tag

Badge: neutral metadata pill. Qualifier tag: marks evidence as Simulated, Estimated, Stale, Low confidence, Flagged or Not logged.

**Anatomy**

- pill (radius/pill)
- label (Label/S; small badge Data/2XS size, words in Geist, numbers in Mono)

**Properties and variants**

- Badge size: md | sm
- Qualifier: simulated | estimated | stale | low-confidence | flagged | not-logged (text includes specifics)

**States:** static

**Do**

- Put the specifics in the qualifier text ("Stale · 14 min", "Confidence 0.58 · low").
- Show Simulated on every view built on synthetic data.

**Don't**

- Don't use a badge or qualifier to show a decision state; use the Decision badge.
- Don't colour qualifiers; they have no status role.

**Copy**

- Qualifiers are nouns or adjectives plus the number, in sentence case.

**Accessibility**

- role: none (text); include in the accessible name of what it qualifies
- keyboard: not focusable
- screen reader: "Portfolio, $99,491, simulated"

**Tokens:** action/secondary; text/secondary; space/0-5, space/2; radius/pill

## 12. Card

Groups related content on a surface step.

**Anatomy**

- container (radius/md, density/panel-pad)
- title (optional)
- content

**Properties and variants**

- surface: base | raised | inset
- title: text
- showTitle: boolean

**States:** static

**Do**

- Use raised for panels, inset for code and raw JSON.
- Keep Compact density inside, whatever the page spacing.

**Don't**

- Don't nest raised inside raised; step to inset.
- Don't use a card as a button; make the whole thing a link or add an action.

**Copy**

- Title names the content ("Explanation", "Raw response").

**Accessibility**

- role: none, or region with a label when it's a landmark-worthy panel
- keyboard: not focusable
- screen reader: title as heading

**Tokens:** surface/base, raised, inset; border/card (base and raised); density/panel-pad, stack-gap; radius/md

## 13. Decision badge

Shows one decision's state with glyph, label and status role.

**Anatomy**

- pill (soft status bg, no outline, radius/pill)
- state glyph (16 or 12 px, from the glyph sets)
- label (Label/S, status fg)
- qualifier tag (optional, beside, not inside)

**Properties and variants**

- state: needs-review | approved | edited | rejected | held | executed | expired | not-executed | unavailable (no proposed: never a standalone badge)
- size: md | sm
- showQualifier: boolean
- qualifier: instance swap (Qualifier tag)

**States:** nine decision states × two sizes (Proposed appears only in the timeline and the tool-call card)

**Do**

- Use the exact vocabulary labels ("Held · no action", "Unavailable · no decision").
- For trading, swap the Executed glyph to Bought/Sold and override the label.

**Don't**

- Don't show Proposed as a standalone badge; it appears only in the timeline and tool-call card.
- Don't use the rejected badge for outages.

**Copy**

- Labels from Decision State Vocabulary.md, verbatim.

**Accessibility**

- role: none (text); accessible name = label
- keyboard: not focusable
- screen reader: glyph is aria-hidden; label read; qualifier appended ("Approved, simulated")

**Tokens:** status/{role}/fg, bg; space/0-5, space/1-5, space/2; radius/pill

## 14. Decision timeline / audit trail

Every step in order, with its state, actor and time. Nothing happens off the record. Also carries a live run (streaming=true), replacing the former Streaming progress component.

**Anatomy**

- rail (glyph + 1 px audit line, border/default)
- label (state fg) + summary + meta (actor in Sans, time in Mono)
- amount (Mono)
- special rows: countersigned (stroke), override (ghost original + marker + reason + stroke), grouped (consecutive same-state entries in one row with a disclosure), show more
- header count

**Properties and variants**

- Timeline row: state (10) × selected false | true; showLine
- Special: kind countersigned | override | grouped | show-more
- Decision timeline: streaming false | true
- showRunControls: boolean (streaming only; hide pulse, Cancel and progress when a Run status banner is on screen)

**States:** all ten states, selected, countersigned, override, grouped ("Unavailable · no decision · steps 88–96 (9)", "Show the 9 steps" expands the rows below, indented), show more; streaming (Running square, progress, Cancel, arriving row with signature motion 3, "N new decisions" queue)

**Do**

- End with "Show N more" and keep the header count equal to the visible entries.
- Keep the original rejection visible on an override.
- Collapse consecutive entries in the same state into one grouped row, with the step range and count.

**Don't**

- Don't leave empty space below the last entry.
- Don't draw the countersign stroke on an automated approval.

**Copy**

- Summary uses the rule · limit · actual pattern; meta is actor · time.

**Accessibility**

- role: an ordered list; selectable rows are buttons (one tab stop, roving focus)
- keyboard: ↑/↓ move, Home/End jump, Enter/Space select or expand a grouped row
- focus: focus ring drawn inside the row; selected adds a soft fill + a short marker + aria-current
- screen reader: "Rejected, max trade size $10,469 against $10,000, Risk check 14:04:31"; new entries via polite live region

**Tokens:** status/*/fg; border/default (line); surface/selected, accent/focus-ring (marker), accent/subtle (arrival); text/secondary, tertiary; density/panel-pad; space/1 to space/3

## 15. Explanation card

Why a decision came out the way it did: rule, limit, actual, margin; then each rule in order.

**Anatomy**

- header (Decision badge, subject, time)
- title
- cells: Rule · Limit · Actual · Margin (wrap 2 × 2 under 600 px)
- rule checks: passed / failed / not checked
- note + actions

**Properties and variants**

- outcome: rejected | approved | unavailable
- Rule cell tone: neutral | over | under
- Rule check row result: passed | failed | not-checked × layout inline | stacked (below 480 px: name and result on one line, detail below)

**States:** rejected, approved, unavailable (no rules ran: no cells, no rows)

**Do**

- Always show all four cells for rule decisions.
- List rules that didn't run as Not checked.

**Don't**

- Don't show rule rows for Unavailable.
- Don't imply later rules passed when evaluation stopped.

**Copy**

- "Rejected by {actor} · {rule}. {actual} against a {limit} limit, over by {margin}."

**Accessibility**

- role: region labelled by the title
- keyboard: actions are buttons
- screen reader: cells read "Limit, $10,000, per trade"; results read as words

**Tokens:** surface/raised, inset; status/negative/fg; text/*; density/panel-pad; radius/md, sm

## 16. Review panel

Where a person approves, edits or rejects before anything runs.

**Anatomy**

- header (badge, actor · time, expiry)
- title + explanation
- details (key-values, confidence)
- tool-call input (Code block)
- consequence line
- actions: Approve · Edit before running · Reject
- countersign (approved)
- override section (policy on)

**Properties and variants**

- state: needs-review | approving | approved | rejected | expired | rejected-check | override | override-ready | overridden | executed | rejecting (inline reject reason, optional) | approved-edited (Edited before running badge, the Diff view, "Edited and approved by") | approve-unavailable (code: approveUnavailable reason; Approve unavailable and explained, Edit before running primary)
- width: panel/review (480)

**States:** needs-review, approving (loading), approved (countersigned), rejected (reason), expired, rejected-check (policy allows an override: Override… entry), override (reason empty → disabled), override-ready, overridden (marker + original + countersign), executed (result, countersign, links to the timeline entry and the raw call; the panel stays where the person acted and never just disappears)

**Do**

- Keep the three actions in the same order every time.
- Show the expiry and the consequence before the buttons.
- Approve runs exactly what's on screen: when that breaks a policy or runs an unchecked item, use approve-unavailable with the reason, so Edit before running is the primary.

**Don't**

- Don't allow Override without a written reason.
- Don't make "Override and approve" the filled primary: it is a secondary with the same weight as "Keep rejected"; overriding a risk rule is never nudged.
- Don't hide the original rejection after an override.

**Copy**

- Consequence: "Approve runs refunds.issue once. A sent refund can't be recalled from here."
- Override note: saved with your name and the time; the rejection stays visible.

**Accessibility**

- role: region labelled by the title
- keyboard: Tab order header → details → actions; Esc never approves
- focus order: Approve, Edit before running, Reject; override reason field before its buttons
- screen reader: "Override and approve" has aria-describedby pointing at "Write a reason to enable Override and approve." (and aria-disabled while empty); countersign read as "countersigned by Sam Reyes"

**Tokens:** surface/raised, inset; status/*; action/primary, secondary; border/card; panel/review; space/5, space/3; Countersign stroke

## 17. Sign-off panel

One person's view of a request that needs one or two signatures. A signature says who signed, what they were shown, and what it covers.

**Anatomy**

- header (badge, agent, version, how many have signed)
- title + consequence, or the agent's answer
- change block (only when the key fact is new or changed)
- facts; the key fact says "Shown after you answer"
- key fact question with real choices
- signatures, one line each; voided ones in grey
- actions: Approve, Reject, Send back

**Properties and variants**

- state: asked | same | different | signed | new-version | voided | confirm | not-confirmed | sent-back | executed | permitted | not-permitted | undone | undo-failed
- width: content/prose (680) at most

**States:** asked, same, different, signed (one of two), new-version (the request changed while open), voided (the same, with your signature on it: grey stroke, "no longer counts", 0 of 2), confirm (the key fact is new), not-confirmed, sent-back, executed; new in 0.4: permitted (approved by a standing permission, no stroke, Reject until it runs), not-permitted (the reason on top, then a normal review), undone and undo-failed (it stays Executed); plus approved, rejected, expired, not-executed, undo running, too late and not yours in code

**Do**

- Ask about the one fact that would do the most harm if it were wrong.
- Take the choices from your own data: the supplier's accounts, your databases.
- Put "Not confirmed" first, so the honest answer is the easy one.
- On your server, save changes with update() and run the action with runOnce().

**Don't**

- Don't put the key fact in the title, the queue or an ordinary fact. The core refuses it.
- Don't invent wrong answers as decoys.
- Don't use it for small actions that can be undone; use the Review panel.
- Don't show who signed first until this person has decided.

**Copy**

- "1 of 2 signed", never "half approved".
- "Sam Reyes signed version 1 · no longer counts".
- Say "signed", not "checked": we know who signed, not who looked.
- "Approved by the permission Late refunds under $50, owned by Sam Reyes", with no stroke.
- "Undone by Sam Reyes" only once the undo has run; "The undo didn't run: {reason}. It stays Executed."
- "Can't undo after 24 hours." There's no Undo button unless the policy and your app give a real one.

**Accessibility**

- role: region labelled by the title; the question is a group
- keyboard: the answers are buttons, so moving through them doesn't pick one; Enter or Space picks
- focus: never moves when the request changes; Show version 2 moves it to the title
- screen reader: the result of a pick and a new version are announced politely; Approve says why it's unavailable; Send back with no question marks the field and announces "Write what's wrong, or what should change."; Undone and a failed undo are announced
- pointer: a press on Undo in the first half second after it appears is ignored, so a double press on Approve can't undo; the keyboard always works

**Tokens:** surface/raised, inset, selected; border/card, strong; status/attention/fg; action/primary, secondary; content/prose; Countersign stroke, first and second

## 18. Group review panel

Many ordinary requests that passed the same rule, approved together after opening a few picked at random. The sample is for noticing that the rule is wrong, not for finding one bad request.

**Anatomy**

- header (badge, agent)
- count and total, and the rule they passed
- the sample: each opened request shows its evidence and one question
- all requests, with a checkbox each (closed)
- the ones set apart, with the reason (closed)
- what the signature will cover
- actions: Approve, Send all back

**Properties and variants**

- state: before | during | stopped | ready | signed

**States:** before, during, stopped (an answer didn't fit, so they can't be approved together any more), ready, signed (each failure on its own line); plus saving (the server stopped halfway), sent-back, split and empty in code

**Do**

- Look the evidence up when it's opened, at the source. If the rule's own data was wrong, people would be shown the same mistake.
- Ask what the evidence says, with more than one answer that fits, so there's a reason to read it.
- Set the odd ones apart with your own rules, and always say why.
- Use chanceToNotice() to decide how many to open.

**Don't**

- Don't call a group safe or checked.
- Don't use it to look for one bad request: opening 3 of 11 finds it 27% of the time.
- Don't pin Approve over the sample.
- Don't ask a person what your app could read itself: fix the rule.

**Copy**

- "Sam Reyes signed 11 refunds, $412.50 in total, and opened 3".
- "You opened 3. Your answers fit the rule." Never "they fit the rule": the answers may be wrong.
- "Nobody has looked at the other 8."
- "Open 3 picked at random, and 1 you chose": only the server's picks are random.
- "Open and answer the 3 picked refunds first." when the unavailable Approve is pressed.
- "This is to notice a wrong rule, not to find one bad refund."

**Accessibility**

- role: region labelled by the title; each opened request and its question are groups
- keyboard: the answers are buttons, so moving through them doesn't pick one
- focus: opening moves to the evidence, saving an answer to the next request, and finishing the sample to its result, never to Approve
- screen reader: Open, Change and Save answer name their request; pressing the unavailable Approve says why, and an empty Send back says what to write, both announced

**Tokens:** surface/raised, inset, selected; border/card, strong; action/primary, secondary; Countersign stroke

## 19. Review desk

The queue, the review and its history in one block, for desktop and phones.

**Anatomy**

- count, Next and the ? help
- a line for the last update, or for being offline
- filters: To review, Waiting, Done
- rows: glyph, title, note, amount
- the review: any panel
- history, closed, under the review

**Properties and variants**

- layout: desktop | phone list | phone review (from 768 px down)

**States:** ready, new requests waiting, decided (Next appears), empty, loading, outage, offline

**Do**

- Build rows with deskRequest() and deskGroup(), so a key fact can't end up in the queue.
- Pass unavailable on to your panel, so nothing can be approved offline.
- Set --cs-desk-top to the height of your own sticky header.

**Don't**

- Don't load the next request by yourself after a decision. People press Next.
- Don't keep answers made offline to send later.
- Don't add a key that approves.

**Copy**

- "4 to review", with "14 refunds" as one row.
- "Show 2 new", never a list that moves.
- "You're offline. You can read, but not approve. Nothing is saved up to send later."

**Accessibility**

- role: region labelled by the count; the review is a group; the rows are buttons, the open one has aria-current
- keyboard: J and K move between rows, ? shows the help; they can be turned off, and no key approves anything
- focus: opening a row moves to the review; on phones, Back returns to the same row and place
- screen reader: rows read state, title, note, amount; new requests and lost connections are announced politely

**Tokens:** surface/raised, selected; border/card; accent/default (the open row's marker); text/*

## 20. Permission panel

A standing permission: one action that passed one rule, with limits and an end date, signed once by its owner. The requests it approves get no signature. The risk is a rubber stamp, so the draft shows what it would have done in the past.

**Anatomy**

- badge (state) and version
- title
- usage line: "Used 12 of 50 · $380.00 of $500.00 · ends 8 January", and a meter for the fullest limit
- a note when near a limit, paused, used up, ended or revoked
- covers, each, owner
- the owner's signature, with the stroke
- actions (as view.can allows)
- uses (closed)
- draft: sliders for the limits and the end date, never covered, the past 30 days, the summary above Sign

**Properties and variants**

- state: draft | in-force | near-limit | paused | used-up | ended | revoked

**States:** draft (with the past 30 days), in-force, near-limit, paused, used-up, ended, revoked; plus a changed version waiting for the owner's signature

**Do**

- Replay the draft on real past requests with previewPermission(), and pass the ones later sent back.
- Keep end dates short by default. 30 days is the most.
- Pass permissions: permissionsIn(store) to runOnce(), so the limits are checked as each request runs.
- Let anyone pause it.

**Don't**

- Don't offer "always allow": every permission has limits and an end date.
- Don't use it for permanent, two-person or key-fact requests; the core refuses them.
- Don't draw a stroke on a request a permission approved.
- Don't call the preview a promise.

**Copy**

- "Last 30 days, this would have approved 23 refunds, $611.00. 2 of them were later sent back."
- "A look at the past, not a promise."
- "The permission has $5.00 left of $50.00, and this is $15.00. A person has to review it."
- "Anyone can pause it. Only Sam Reyes can resume, change or revoke it."

**Accessibility**

- role: region labelled by the title; the preview's summary is a polite status, so moving a limit announces the new numbers
- keyboard: the limits are native sliders with their value in words (aria-valuetext)
- focus: never moves when the preview changes
- on a phone the past comes before Sign

**Tokens:** surface/raised, inset, track; border/card; status/attention/bg, fg (near a limit); status/neutral/bg; Countersign stroke

## 21. Receipt

A record of one request, to print or export as JSON: who signed, what they were shown, what the signature covers, and the whole timeline. A record, not legal proof.

**Anatomy**

- Print, Download JSON, Check the fingerprint (not printed)
- title, request and "This is a record, not legal proof."
- what was asked
- what was shown, with the fingerprint
- who approved it and what that covers: signatures with the stroke, or the permission and who signed it
- what ran, and the undo
- timeline, with withdrawn signatures and ones that no longer count
- what the check means
- footer: exported, format, the note again

**Properties and variants**

- layout: screen | print

**States:** screen, print (one A4 page, black on white)

**Do**

- Make it with receiptOf(review, { now, permission }).
- Check it on your server with verifyReceipt(json, { review }) to compare names and times too.
- Treat the JSON like the request itself: it contains its input.

**Don't**

- Don't call it proof, or say it shows who signed.
- Don't add a receipt page: it's a view, a print style and an export.

**Copy**

- "This is a record, not legal proof."
- "Consistent with itself. Not checked against your records." when only the file was checked; "Matches the version that was signed" only when checked against your store; "Doesn't match", with what doesn't.
- "It detects changes, not who signed."

**Accessibility**

- role: article labelled by its title
- print: black on white, the glyphs keep their meaning by shape
- the check result is announced politely

**Tokens:** surface/raised, inset; border/card; text/*; Countersign stroke

## 22. Tool-call card

One tool call: input, output, timing, status and the raw JSON.

**Anatomy**

- header (disclosure, tool name in Mono, status glyph + word, timing, copy)
- input / output Code blocks
- start/finish timestamps
- raw tab
- error explanation + actions

**Properties and variants**

- state: collapsed | expanded | raw | error | running | unavailable (Formatted / Raw JSON tabs in every expanded state)
- Code block: code text

**States:** collapsed, expanded, raw JSON, error output, running

**Do**

- Show exact timestamps and duration in Mono.
- Keep the raw JSON one click away.

**Don't**

- Don't syntax-colour JSON; colour is reserved for states.
- Don't show Executed until the tool returns.

**Copy**

- Error: "Approved, but it didn't run: {reason}. {next step}."

**Accessibility**

- role: group; disclosure button with aria-expanded
- keyboard: Enter toggles; Copy JSON is a button
- screen reader: status word read with the tool name; code is selectable text

**Tokens:** surface/raised, inset, track; border/card; status/positive/fg, fault/fg; text/*; radius/md, sm

## 23. Confidence indicator

Model confidence as a number, a 3-step meter and a band word.

**Anatomy**

- label
- value (Data/S, max 2 decimals)
- meter (3 segments)
- band word

**Properties and variants**

- band: high | medium | low (defaults: ≥ 0.80, 0.50–0.79, < 0.50)

**States:** high, medium, low

**Do**

- Round to 2 decimals at most.
- Add the Low confidence qualifier where the decision is shown.

**Don't**

- Don't show a colour-only bar.
- Don't show confidence on Unavailable.

**Copy**

- "Confidence 0.82 · High".

**Accessibility**

- role: none (text) or meter with aria-valuenow
- screen reader: "Confidence 0.82, high"

**Tokens:** text/primary, secondary; border/strong; radius/xs, space/2

## 24. Data freshness indicator

How old the data behind a view is.

**Anatomy**

- live pulse (ion) or qualifier tag
- label
- absolute time (Mono) + relative

**Properties and variants**

- status: live | updated | stale | unknown

**States:** live (status indicator rules), updated, stale (after the freshness budget), unknown

**Do**

- Show the absolute time, then the relative age.
- Use one live indicator per view.

**Don't**

- Don't pulse per row.
- Don't show unknown freshness as a time.

**Copy**

- "Updated 14:05:12 · 2 min ago", "Stale · 14 min", "Freshness unknown: the source sent no timestamp."

**Accessibility**

- role: status (polite) when it changes
- screen reader: "Live, last update 14:05:12"; pulse is decorative

**Tokens:** accent/live; text/*; Qualifier tag

## 25. Run status banner

The one place that says what the run is doing.

**Anatomy**

- run glyph (square family; Ready has none)
- label (state colour) + summary
- one action
- progress bar (Running)

**Properties and variants**

- state: ready | checking | running | waiting | cancelled | completed | completed-errors | stopped | couldnt-start
- showAction: boolean

**States:** all nine run states

**Do**

- Count faults and rejections separately in the summary.
- Offer exactly one next action.

**Don't**

- Don't show Completed when any step had a fault.
- Don't colour Completed green.

**Copy**

- From the vocabulary: "Completed with errors · 9 steps had no risk review because Risk check was unavailable."

**Accessibility**

- role: status (aria-live polite); faults use alert once
- keyboard: action is a button
- screen reader: label + summary; progress as "step 143 of 500"

**Tokens:** surface/raised; status/attention/fg, fault/fg; border/card; accent/live (pulse); text/secondary; radius/md, space/3, space/4

## 26. Outage state

A whole view has no decisions because a system failed. Full-panel case only: one decision's outage uses Explanation card (unavailable); an approved action that failed uses Tool-call card (error).

**Anatomy**

- diamond glyph
- label
- body ("nothing ran", "This isn't a rejection")
- actions

**Properties and variants**

- scope: panel (single variant)

**States:** panel

**Do**

- Say "no decision" and "nothing ran".
- Offer Retry and a link to the raw call or service status.

**Don't**

- Don't use the rejection glyph, colour or word.
- Don't count outages as rejections anywhere.

**Copy**

- "No decision. {system} didn't respond, so nothing ran. This isn't a rejection."

**Accessibility**

- role: status (alert for panel scope)
- screen reader: label + body

**Tokens:** status/unavailable/fg, border; radius/md; space/3 to space/8

## 27. Before/after diff view

What a person changed before approving (Edited before running).

**Anatomy**

- header (Edited badge, who · when, count)
- column labels
- rows: symbol, field, before, →, after, change word
- original-kept note

**Properties and variants**

- Diff row change: changed | added | removed | unchanged

**States:** changed (~), added (+), removed (−), unchanged (·)

**Do**

- Show the symbol and the word for every change.
- Keep the count equal to the rows.

**Don't**

- Don't rely on red/green.
- Don't drop unchanged fields that matter for context.

**Copy**

- Count: "3 of 4 fields changed"; note: "The original proposal is kept in the audit trail."

**Accessibility**

- role: table
- screen reader: "amount, changed from 240.00 to 180.00"

**Tokens:** surface/raised; text/*; border/card, subtle; radius/md, sm

## 28. Pre-flight check

Catches settings that will make a run fail or reject, with one-click fixes.

**Anatomy**

- header (Checking glyph, count)
- items: severity word, consequence, mechanism with numbers, fixes, maths
- footer (wraps): primary naming the fix · ghost Run anyway · reason

**Properties and variants**

- result: warnings | fix-chosen | blocking | clear
- Item: severity warning | blocking × state open | fixed

**States:** warnings (no fix chosen: only a neutral ghost Run anyway), fix-chosen (primary names the fix: "Run with quantity 66"), blocking (no run button; the reason says to choose a fix), clear (primary Run); item open / fixed with Undo

**Do**

- Label fixes with their result ("Set quantity to 66").
- Show the primary only once a fix is chosen, and name the fix it applies.
- Write the maths in plain words with the numbers in Mono.

**Don't**

- Don't block on warnings.
- Don't make Run anyway a filled button: it's a ghost.
- Don't fix silently; show the new value and Undo.

**Copy**

- "Most BUYs will be rejected. With 100 shares and a $10,000 cap, any BUY above $100.00 is over the cap."

**Accessibility**

- role: list; Run disabled exposes the reason via aria-describedby
- keyboard: fixes are buttons
- screen reader: severity word read first

**Tokens:** surface/raised; status/attention/fg, fault/fg; border/card; radius/md

## 29. Labelled metric tile

One number with its label, delta and qualifier.

**Anatomy**

- label
- qualifier tag (optional)
- value (Metric/L or XL)
- delta line

**Properties and variants**

- size: md | lg | lg-narrow (lg below 480 px: Metric/L, so two tiles fit on a phone)
- state: default | not-logged | loading
- label: text
- showQualifier, qualifier swap

**States:** default, not-logged, loading (static)

**Do**

- Give the delta its reference ("since step 0").
- Tag simulated or estimated values.

**Don't**

- Don't colour deltas green/red.
- Don't show 0 for a missing value.

**Copy**

- "−$509 since step 0" with a true minus.

**Accessibility**

- role: group labelled by the label
- screen reader: "Portfolio, $99,491, simulated, down $509 since step 0"

**Tokens:** surface/raised, hover (loading); border/card; text/*; Qualifier tag; density/panel-pad; radius/md

## Figma ↔ code mapping (core and trust components)

Code props use the Figma property names. Figma `state` variants for hover, focus and pressed are interaction states in code (CSS `:hover`, `:focus-visible`, `:active`); `loading`, `disabled`, `error` and `readOnly` are props. Figma `show*` booleans are implied by passing the content, except where a prop is listed. Code Connect isn't used: it needs a Figma Organization or Enterprise plan (checked 2026-12-02), so this table is the mapping.

| Component | Figma set (node) | Code export(s) | Registry item | Source |
|---|---|---|---|---|
| Button and icon button | Button (25:315, 48)<br>Icon button (25:468, 30) | `Button`, `IconButton` | `@countersign/button` | `registry/countersign/ui/button.tsx` |
| Input | Input (26:163, 6) | `Input` | `@countersign/input` | `registry/countersign/ui/input.tsx` |
| Select | Select (26:225, 6) | `Select` | `@countersign/select` | `registry/countersign/ui/select.tsx` |
| Checkbox and switch | Checkbox (26:280, 12)<br>Switch (26:323, 8) | `Checkbox`, `Switch` | `@countersign/checkbox` | `registry/countersign/ui/checkbox.tsx` |
| Tabs | Tab (27:164, 5)<br>Tabs (27:167, 1) | `Tabs`, `TabsList`, `Tab`, `TabsPanel` | `@countersign/tabs` | `registry/countersign/ui/tabs.tsx` |
| Data table | Table header cell (29:249, 14)<br>Table cell (29:265, 5)<br>Table row (29:322, 6)<br>Data table (57:395, 2) | `DataTable` | `@countersign/data-table` | `registry/countersign/ui/data-table.tsx` |
| Dialog | Dialog (29:461, 2) | `Dialog`, `DialogClose`, `DialogCancel`, `DialogAction` | `@countersign/dialog` | `registry/countersign/ui/dialog.tsx` |
| Side drawer | Side drawer (29:463, 1) | `SideDrawer`, `SideDrawerClose` | `@countersign/side-drawer` | `registry/countersign/ui/side-drawer.tsx` |
| Tooltip | Tooltip (27:219, 2) | `Tooltip` | `@countersign/tooltip` | `registry/countersign/ui/tooltip.tsx` |
| Toast | Toast (27:282, 4) | `Toast`, `ToastProvider` | `@countersign/toast` | `registry/countersign/ui/toast.tsx` |
| Badge and qualifier tag | Badge (27:188, 2)<br>Qualifier tag (27:202, 6) | `Badge`, `QualifierTag` | `@countersign/badge` | `registry/countersign/ui/badge.tsx` |
| Card | Card (27:213, 3) | `Card` | `@countersign/card` | `registry/countersign/ui/card.tsx` |
| Decision badge | Decision badge (30:175, 20) | `DecisionBadge` | `@countersign/decision-badge` | `registry/countersign/ui/decision-badge.tsx` |
| Decision timeline | Decision timeline (46:1182, 2)<br>Timeline row (31:295, 20)<br>Timeline row · special (31:335, 4) | `DecisionTimeline`, `TimelineRow`, `entryAnnouncement` | `@countersign/decision-timeline` | `registry/countersign/ui/decision-timeline.tsx` |
| Explanation card | Explanation card (32:350, 3)<br>Rule cell (32:204, 3)<br>Rule check row (32:217, 6) | `ExplanationCard`, `RuleCell`, `RuleCheckRow` | `@countersign/explanation-card` | `registry/countersign/ui/explanation-card.tsx` |
| Review panel | Review panel (34:717, 13) | `ReviewPanel` | `@countersign/review-panel` | `registry/countersign/ui/review-panel.tsx` |
| Sign-off panel | Sign-off panel (125:1798, 10) | `SignOffPanel`, `SignOffHistory` | `@countersign/sign-off-panel` | `registry/countersign/ui/sign-off-panel.tsx` |
| Group review panel | Group review panel (129:6265, 5) | `GroupReviewPanel` | `@countersign/group-review-panel` | `registry/countersign/ui/group-review-panel.tsx` |
| Review desk | Review desk (129:6490, 3) | `ReviewDesk`, `deskRequest`, `deskGroup`, `inGroups` | `@countersign/review-desk` | `registry/countersign/ui/review-desk.tsx` |
| Permission panel | Permission panel (144:1625, 7) | `PermissionPanel`, `PermissionDraft` | `@countersign/permission-panel` | `registry/countersign/ui/permission-panel.tsx` |
| Receipt | Receipt (144:1786, 2) | `Receipt` | `@countersign/receipt` | `registry/countersign/ui/receipt.tsx` |
| Tool-call card | Tool-call card (33:390, 6)<br>Code block (33:261, 1) | `ToolCallCard`, `CodeBlock` | `@countersign/tool-call-card` | `registry/countersign/ui/tool-call-card.tsx` |
| Confidence indicator | Confidence indicator (30:202, 3) | `ConfidenceIndicator`, `confidenceBand` | `@countersign/confidence-indicator` | `registry/countersign/ui/confidence-indicator.tsx` |
| Data freshness indicator | Data freshness indicator (30:223, 4) | `DataFreshness` | `@countersign/data-freshness` | `registry/countersign/ui/data-freshness.tsx` |
| Run status banner | Run status banner (35:587, 9) | `RunStatusBanner` | `@countersign/run-status-banner` | `registry/countersign/ui/run-status-banner.tsx` |
| Outage state | Outage state (35:643, 1) | `OutageState` | `@countersign/outage-state` | `registry/countersign/ui/outage-state.tsx` |
| Before/after diff view | Diff view (33:422, 1)<br>Diff row (33:419, 4) | `DiffView`, `diffChange` | `@countersign/diff-view` | `registry/countersign/ui/diff-view.tsx` |
| Pre-flight check | Pre-flight check (36:855, 4)<br>Pre-flight check item (36:770, 4) | `PreflightCheck`, `preflightResult`, `MonoNumbers` | `@countersign/preflight-check` | `registry/countersign/ui/preflight-check.tsx` |
| Labelled metric tile | Metric tile (30:267, 9) | `MetricTile` | `@countersign/metric-tile` | `registry/countersign/ui/metric-tile.tsx` |

### Button and icon button

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `variant` | `"primary" &#124; "secondary" &#124; "ghost" &#124; "destructive"` | "primary" | variant |
| `size` | `"md" &#124; "sm"` | "md" | size |
| `label` | `ReactNode` | — | label (text property, every variant) |
| `showIcon` | `boolean` | true for destructive | showIcon |
| `icon` | `LucideIcon` | Trash2 for destructive | icon (instance swap) |
| `loading` | `boolean` | false | state=loading |
| `disabled` | `boolean` | false | state=disabled |
| `(interaction)` | `CSS` | — | state=hover | focus | pressed |
| `IconButton.variant` | `"primary" &#124; "secondary" &#124; "ghost"` | "ghost" | Icon button › variant |
| `IconButton.icon` | `LucideIcon` | required | Icon button › icon swap |
| `IconButton.aria-label` | `string` | required | — (code only) |

### Input

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `label` | `string` | required | label |
| `showLabel` | `boolean` | true | showLabel (false keeps it as the accessible name) |
| `value / defaultValue` | `string` | — | value |
| `prefix` | `string` | — | prefix + showPrefix |
| `suffix` | `string` | — | suffix + showSuffix |
| `unitLabel` | `string` | — | — (spoken unit, code only) |
| `hint` | `string` | — | hint text + showHint |
| `error` | `string` | — | state=error (message replaces the hint) |
| `disabled` | `boolean` | false | state=disabled |
| `readOnly` | `boolean` | false | state=readonly |
| `mono` | `boolean` | true | value style Data/M |

### Select

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `label` | `string` | required | label |
| `options` | `{ value, label, detail?, disabled? }[]` | required | listbox options (name + detail) |
| `value / defaultValue` | `string` | — | value |
| `onValueChange` | `(value: string) => void` | — | — |
| `error` | `string` | — | state=error |
| `disabled` | `boolean` | false | state=disabled |
| `hint` | `string` | — | — (code only) |
| `(open)` | `Radix state` | — | state=open |

### Checkbox and switch

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `Checkbox.checked` | `boolean &#124; "mixed"` | false | checked false | true | mixed |
| `Checkbox.label` | `ReactNode` | required | label |
| `Checkbox.onCheckedChange` | `(checked) => void` | — | — |
| `Switch.on` | `boolean` | false | on false | true |
| `Switch.label` | `ReactNode` | required | label |
| `Switch.onOnChange` | `(on: boolean) => void` | — | — |
| `Switch.showStateText` | `boolean` | true | stateText (On / Off) |
| `disabled` | `boolean` | false | state=disabled |

### Tabs

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `Tab.label` | `string` | required | label |
| `Tab.count` | `number &#124; string` | — | count |
| `Tab.showCount` | `boolean` | true when count is set | showCount |
| `Tab.disabled` | `boolean` | false | state=disabled |
| `Tabs.value / defaultValue` | `string` | — | state=selected |

### Data table

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `width` | `"hug" &#124; "fill"` | "hug" | Data table › width |
| `columns[].kind` | `"text" &#124; "numeric" &#124; "mono" &#124; "decision" &#124; "muted"` | "text" | Table cell › kind |
| `columns[].align` | `"start" &#124; "end"` | end for numeric | Table header cell › align |
| `columns[].sortable + sort` | `{ key, direction }` | — | Table header cell › sort off | none | ascending | descending |
| `selectedKey / onSelect` | `string / (key) => void` | — | Table row › state=selected |
| `loading` | `boolean` | false | Table row › kind=loading |
| `emptyMessage` | `string` | "No rows." | Table row › kind=empty |
| `footer` | `ReactNode` | — | footer count |
| `label` | `string` | required | — (accessible name, code only) |

### Dialog

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `kind` | `"default" &#124; "destructive"` | "default" | kind |
| `title` | `ReactNode` | required | title |
| `body` | `ReactNode` | required | body |
| `actions` | `ReactNode` | required | actions (Button instances) |
| `open / onOpenChange / trigger` | `—` | — | — |

### Side drawer

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `title` | `ReactNode` | required | title |
| `subtitle` | `ReactNode` | — | subtitle (ID · time) |
| `footer` | `ReactNode` | — | showFooter + footer actions |
| `modal` | `boolean` | false | — (Figma documents the modal option) |
| `open / onOpenChange / trigger` | `—` | — | — |

### Tooltip

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `text` | `string` | required | text |
| `placement` | `"top" &#124; "bottom"` | "top" | placement |
| `delayDuration` | `number (ms)` | 500 | — (500 ms in the spec) |

### Toast

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `kind` | `"info" &#124; "executed" &#124; "not-executed" &#124; "needs-review"` | "info" | kind |
| `title` | `string` | required | title |
| `body` | `string` | — | body |
| `action` | `{ label, onClick }` | — | action (ghost button) |
| `duration` | `number (ms)` | 6000 for info/executed, ∞ otherwise | — (spec) |

### Badge and qualifier tag

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `Badge.size` | `"md" &#124; "sm"` | "md" | size |
| `Badge.label` | `ReactNode` | required | label |
| `QualifierTag.qualifier` | `"simulated" &#124; "estimated" &#124; "stale" &#124; "low-confidence" &#124; "flagged" &#124; "not-logged"` | required | qualifier |
| `QualifierTag.text` | `string` | qualifier name | text |

### Card

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `surface` | `"base" &#124; "raised" &#124; "inset"` | "raised" | surface |
| `title` | `ReactNode` | — | title + showTitle |
| `titleAs` | `"h2" &#124; "h3" &#124; "h4"` | "h3" | — (heading level, code only) |
| `region` | `boolean` | false | — (landmark, code only) |

### Decision badge

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `state` | `DecisionState (except "proposed")` | required | state |
| `size` | `"md" &#124; "sm"` | "md" | size |
| `trade` | `"buy" &#124; "sell"` | — | — (Executed shows Bought / Sold with its glyph) |
| `qualifier` | `QualifierTagProps` | — | showQualifier + qualifier (instance swap) |

### Decision timeline

| Code prop | Type | Default | Figma property |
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

### Explanation card

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `outcome` | `"rejected" &#124; "approved" &#124; "unavailable"` | required | outcome |
| `title` | `string` | required (not for unavailable) | title |
| `cells` | `{ rule, limit, actual, margin }` | required (not for unavailable) | Rule cell × 4; margin.tone = Rule cell tone over | under |
| `checks` | `RuleCheck[]` | required (not for unavailable) | Rule check row result; layout follows the container width (stacked under 480 px) |
| `explanation` | `string` | required for unavailable | explanation text |
| `subject / time` | `string` | required | header |
| `note / actions` | `ReactNode` | — | note, actions |

### Review panel

| Code prop | Type | Default | Figma property |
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

### Sign-off panel

| Code prop | Type | Default | Figma property |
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
| `titleAs` | `h2 &#124; h3` | h3 | — |

### Group review panel

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `view` | `GroupView` | required | state |
| `refusal` | `string` | — | — (the server's reason) |
| `unavailable` | `string` | — | — (offline, or a check is down) |
| `pending` | `boolean` | false | Button state=loading |
| `onOpen, onAnswer, onSign, onSendBack, onSplit, onReview` | `functions` | — | — |
| `titleAs` | `h2 &#124; h3` | h3 | — |

### Review desk

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `items` | `DeskItem[]` | required | queue rows |
| `renderItem` | `(id, { unavailable, open }) => ReactNode` | required | review |
| `history` | `(id) => HistoryItem[]` | — | history |
| `status` | `ready &#124; loading &#124; outage` | ready | — |
| `asOf` | `string` | — | updated line |
| `onRetry` | `() => void` | — | — |
| `titleAs` | `h1 &#124; h2` | h2 | — |

### Permission panel

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `view` | `PermissionView` | required | state |
| `refusal` | `string` | — | — (the server's reason) |
| `onPause, onResume, onRevoke, onChange, onReviewDraft` | `functions` | — | buttons (shown as view.can allows) |
| `PermissionDraft: terms, onChange, preview, who, doing, ranges, now, onSign` | `PermissionTerms, Preview…` | required: terms, now | state=draft |
| `timeZone` | `string` | the runtime's | — |
| `titleAs` | `h2 &#124; h3` | h3 | — |

### Receipt

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `receipt` | `Receipt (from receiptOf())` | required | content |
| `verify` | `(receipt) => Promise<ReceiptCheck>` | verifyReceipt | — |
| `formatDate, formatTime` | `(iso) => string` | UTC | — |
| `fileName` | `string` | receipt-<id>.json | — |
| `hideActions` | `boolean` | false | layout=print hides them |
| `titleAs` | `h1 &#124; h2` | h2 | — |

### Tool-call card

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `tool` | `string` | required | tool |
| `status` | `"proposed" &#124; "running" &#124; "executed" &#124; "not-executed" &#124; "unavailable"` | required | state=running | error | unavailable; status glyph + word |
| `expanded / defaultExpanded` | `boolean` | false | state=collapsed | expanded |
| `(Raw JSON tab)` | `—` | — | Formatted / Raw JSON tabs in every expanded state (state=raw selects Raw JSON) |
| `input / output / error` | `unknown` | — | Code block code |
| `timing / meta` | `string` | — | timing, start/finish line |
| `explanation / actions` | `ReactNode` | — | error explanation + actions |

### Confidence indicator

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `value` | `number (0–1)` | required | value text |
| `band` | `"high" &#124; "medium" &#124; "low"` | derived | band |
| `thresholds` | `{ high, medium }` | { 0.8, 0.5 } | — (code only) |
| `showLabel` | `boolean` | true | label |

### Data freshness indicator

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `status` | `"live" &#124; "updated" &#124; "stale" &#124; "unknown"` | required | status |
| `time` | `string` | — | absolute time |
| `age` | `string` | — | relative / stale age |
| `detail` | `string` | — | detail text |
| `label` | `string` | "Updated" | label (updated) |

### Run status banner

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `state` | `RunState (9)` | required | state |
| `summary` | `ReactNode` | required | summary |
| `action` | `{ label, onClick, variant }` | — | showAction + action |
| `progress` | `{ current, total }` | — | progress (running) |
| `live` | `boolean` | true | — (pulse while running) |
| `announcement` | `string` | summary | — (live region text) |

### Outage state

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `body` | `ReactNode` | required | body |
| `actions` | `ReactNode` | — | actions |
| `scope` | `"panel"` | "panel" | scope |

### Before/after diff view

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `fields` | `{ field, before?, after?, change? }[]` | required | Diff row (change derived: changed | added | removed | unchanged) |
| `editedBy / editedAt` | `string` | required | header meta |
| `beforeLabel / afterLabel` | `string` | "Proposed" / "Edited" | column labels |
| `note` | `ReactNode` | original-kept note | note |
| `showBadge` | `boolean` | true | Edited badge |
| `surface` | `"raised" &#124; "flat"` | "raised" | — (flat inside another panel) |

### Pre-flight check

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `items` | `PreflightItem[]` | required | Pre-flight check item (severity; state open | fixed from the chosen fix) |
| `checkCount` | `number` | required | count |
| `chosen / defaultChosen / onChosenChange` | `Record<itemId, fixId>` | {} | result (derived: warnings | fix-chosen | blocking | clear) |
| `onRun / onRunAnyway` | `callbacks` | — | footer buttons |
| `runAnywayNote` | `string` | — | footer reason (fix-chosen) |
| `clearNote` | `string` | — | clear note |

### Labelled metric tile

| Code prop | Type | Default | Figma property |
|---|---|---|---|
| `label` | `string` | required | label |
| `value` | `string` | — | value |
| `delta` | `string` | — | delta |
| `size` | `"md" &#124; "lg"` | "md" | size (lg-narrow = lg below 480 px, automatic in code) |
| `state` | `"default" &#124; "not-logged" &#124; "loading"` | "default" | state |
| `reason` | `string` | — | not-logged caption |
| `qualifier` | `QualifierTagProps` | — | showQualifier + qualifier |

# Countersign component catalogue

Every component, its install command, import and props (named like the Figma properties). Generated from content/components.json by scripts/design-md.mjs.

## Button and icon button

Starts an action. Pill shaped, one filled primary per view, and destructive actions stay neutral.

Starts an action. Pill shaped. One filled primary (ink: near-white in Dark, near-black in Light) per view. Destructive actions are neutral: colour only ever means a state.

### Install

```sh
npx shadcn@latest add @countersign/button
```

Brings: tokens, utils; npm: class-variance-authority, lucide-react.

```tsx
import { Button, IconButton } from "@/components/ui/button";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `variant` | `"primary" \| "secondary" \| "ghost" \| "destructive"` | "primary" | variant |
| `size` | `"md" \| "sm"` | "md" | size |
| `label` | `ReactNode` | — | label (text property, every variant) |
| `showIcon` | `boolean` | true for destructive | showIcon |
| `icon` | `LucideIcon` | Trash2 for destructive | icon (instance swap) |
| `loading` | `boolean` | false | state=loading |
| `disabled` | `boolean` | false | state=disabled |
| `(interaction)` | `CSS` | — | state=hover | focus | pressed |
| `IconButton.variant` | `"primary" \| "secondary" \| "ghost"` | "ghost" | Icon button › variant |
| `IconButton.icon` | `LucideIcon` | required | Icon button › icon swap |
| `IconButton.aria-label` | `string` | required | — (code only) |

### States

default, hover, focus-visible (focus ring), pressed, disabled (exempt), loading (spinner + label, aria-busy)

### Accessibility

- role: button (native <button>)
- keyboard: Enter and Space activate; Tab order follows reading order
- focus: focus ring, 2 px outline, 2 px offset, transparent gap, 3:1 on every surface
- screen reader: label; icon button needs aria-label; loading sets aria-busy and keeps the label

### Do

- Use one primary per view; it's the action the screen exists for (Approve, Run).
- Send every irreversible destructive action through a destructive Dialog that names the object and the consequence ("Delete strategy “Crossover 5/30”?").
- Write the label as the verb plus object when it's ambiguous: "Approve refund", "Retry step 97".

### Don't

- Don't use ion as a button fill: ion is for focus, selection, links and live signals.
- Don't use destructive for Reject: rejecting a proposal is a decision, not an irreversible delete.
- Don't colour destructive buttons: fault (pink) means the system broke, and no status colour is ever borrowed for an action.
- Don't tint ghost with ion in any state: the label is text/primary, hover is surface/hover, pressed is action/secondary.

### Copy

- Verbs, sentence case: Approve, Edit before running, Reject, Run anyway.
- Never OK, Submit or Continue.
- Loading label says what's happening: "Approving…".
- Destructive labels name the verb and the object: "Delete strategy", never "OK" or "Delete" alone.

Figma: Button (25:315, 48 variants), Icon button (25:468, 30 variants).

## Input

Single-line text or number entry with a label, unit prefix or suffix, a hint and an error message.

Single-line text or number entry with label, hint, prefix/suffix units and an error message.

### Install

```sh
npx shadcn@latest add @countersign/input
```

Brings: tokens, utils.

```tsx
import { Input } from "@/components/ui/input";
```

### Props

| Prop | Type | Default | Figma property |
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

### States

default, hover, focus (focus ring + focus-ring border), error (1.5 px fault border + message), disabled (exempt), readonly

### Accessibility

- role: textbox (native <input>), labelled by the label
- keyboard: standard text editing
- focus: focus ring on the field
- screen reader: aria-describedby → hint or error; aria-invalid="true" on error; prefix/suffix read as part of the label ("Max trade size, US dollars")

### Do

- Put the unit in the suffix (USD, ms, %) and keep the value pure numbers in Mono.
- Write the error as what to enter: "Must be more than $0."

### Don't

- Don't signal an error with the red border alone; the message is required.
- Don't use placeholder text as the label.

### Copy

- Hint: one line, what the field does ("Risk check rejects any single trade worth more than this.").
- Error: the rule, then the fix. No blame ("Must be between 1 and 500.").

Figma: Input (26:163, 6 variants).

## Select

Pick one option from a short list, with the consequential number next to each option.

Pick one option from a short list.

### Install

```sh
npx shadcn@latest add @countersign/select
```

Brings: tokens, utils; npm: lucide-react, radix-ui.

```tsx
import { Select } from "@/components/ui/select";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `label` | `string` | required | label |
| `options` | `{ value, label, detail?, disabled? }[]` | required | listbox options (name + detail) |
| `value / defaultValue` | `string` | — | value |
| `onValueChange` | `(value: string) => void` | — | — |
| `error` | `string` | — | state=error |
| `disabled` | `boolean` | false | state=disabled |
| `hint` | `string` | — | — (code only) |
| `(open)` | `Radix state` | — | state=open |

### States

default, hover, focus, open (listbox), error, disabled (exempt)

### Accessibility

- role: combobox + listbox / option
- keyboard: Enter/Space/↓ open; ↑/↓ move; Enter selects; Esc closes and returns focus; type-ahead
- focus: focus ring on the trigger; active option highlighted with surface/hover
- screen reader: aria-expanded, aria-activedescendant, aria-selected on the chosen option

### Do

- Show the consequential number next to each option ("$10,000 cap").
- Keep lists under ~10 options; use a combobox with search beyond that.

### Don't

- Don't mark the selected option with colour only; the check icon is required.
- Don't open on hover.

### Copy

- Option: name, then detail ("Default · $10,000 cap").
- Error: "Choose a policy before running."

Figma: Select (26:225, 6 variants).

## Checkbox and switch

Checkbox includes or excludes an item. Switch turns a setting on or off immediately, with the state written.

Checkbox: include or exclude an item. Switch: turn a setting on or off immediately.

### Install

```sh
npx shadcn@latest add @countersign/checkbox
```

Brings: tokens, utils; npm: lucide-react, radix-ui.

```tsx
import { Checkbox, Switch } from "@/components/ui/checkbox";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `Checkbox.checked` | `boolean \| "mixed"` | false | checked false | true | mixed |
| `Checkbox.label` | `ReactNode` | required | label |
| `Checkbox.onCheckedChange` | `(checked) => void` | — | — |
| `Switch.on` | `boolean` | false | on false | true |
| `Switch.label` | `ReactNode` | required | label |
| `Switch.onOnChange` | `(on: boolean) => void` | — | — |
| `Switch.showStateText` | `boolean` | true | stateText (On / Off) |
| `disabled` | `boolean` | false | state=disabled |

### States

unchecked, checked, mixed, hover, focus, disabled (exempt); switch off/on with written state

### Accessibility

- role: checkbox (aria-checked true/false/mixed) / switch (aria-checked)
- keyboard: Space toggles
- focus: focus ring on the box or track
- screen reader: label + state; mixed reads "partially checked"

### Do

- Use a switch for settings that apply immediately ("Auto-approve under $100").
- Make the whole row (control + label) the 24 px hit target.

### Don't

- Don't colour checked controls ion: checked is monochrome (ion is reserved).
- Don't use a switch inside a form that needs a Save; use a checkbox.

### Copy

- Labels say what happens when on: "Notify the customer".
- Switch state text: On / Off.

Figma: Checkbox (26:280, 12 variants), Switch (26:323, 8 variants).

## Tabs

Switch between views of the same subject, with counts in Mono so people see where the problems are.

Switch between views of the same subject (Timeline, Rejected, Problems, Raw messages).

### Install

```sh
npx shadcn@latest add @countersign/tabs
```

Brings: tokens, utils; npm: radix-ui.

```tsx
import { Tabs, TabsList, Tab, TabsPanel } from "@/components/ui/tabs";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `Tab.label` | `string` | required | label |
| `Tab.count` | `number \| string` | — | count |
| `Tab.showCount` | `boolean` | true when count is set | showCount |
| `Tab.disabled` | `boolean` | false | state=disabled |
| `Tabs.value / defaultValue` | `string` | — | state=selected |

### States

default, hover, selected, focus, disabled (zero count)

### Accessibility

- role: tablist / tab / tabpanel; aria-selected
- keyboard: ←/→ move between tabs, Home/End jump; Tab enters the panel
- focus: focus ring on the tab
- screen reader: "Rejected, 2, tab, 2 of 4"

### Do

- Show counts in Mono so people see where the problems are before they click.
- Keep zero-count tabs visible but disabled ("Problems 0").

### Don't

- Don't use ion for the selected tab; the two label tones (3:1 apart) and the soft fill carry it.
- Don't hide a tab when its count is zero.

### Copy

- One or two words: Timeline, Rejected, Problems, Raw messages.

Figma: Tab (27:164, 5 variants), Tabs (27:167, 1 variants).

## Data table

Dense, sortable rows of decisions or tool calls. Numbers right-aligned in Mono; missing values say Not logged.

Dense, sortable rows of decisions or tool calls. Numbers right-aligned in Mono. A stacked list for narrow screens is v0.2.

### Install

```sh
npx shadcn@latest add @countersign/data-table
```

Brings: glyph, tokens, utils; npm: lucide-react.

```tsx
import { DataTable } from "@/components/ui/data-table";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `width` | `"hug" \| "fill"` | "hug" | Data table › width |
| `columns[].kind` | `"text" \| "numeric" \| "mono" \| "decision" \| "muted"` | "text" | Table cell › kind |
| `columns[].align` | `"start" \| "end"` | end for numeric | Table header cell › align |
| `columns[].sortable + sort` | `{ key, direction }` | — | Table header cell › sort off | none | ascending | descending |
| `selectedKey / onSelect` | `string / (key) => void` | — | Table row › state=selected |
| `loading` | `boolean` | false | Table row › kind=loading |
| `emptyMessage` | `string` | "No rows." | Table row › kind=empty |
| `footer` | `ReactNode` | — | footer count |
| `label` | `string` | required | — (accessible name, code only) |

### States

row hover, selected (soft rounded fill + short ion marker), focus; sorted column; empty; loading (static)

### Accessibility

- role: table (or grid when cells are interactive), columnheader with aria-sort, row with aria-selected
- keyboard: ↑/↓ move rows, Enter opens detail, header buttons toggle sort
- focus: focus ring on the row; selection isn't colour-only (bar + aria-selected)
- screen reader: decision cell reads its label; aria-busy while loading

### Do

- Right-align numeric columns and keep signs on changes.
- Make the footer count match the visible rows ("5 of 12 tool calls").

### Don't

- Don't show a missing value as 0 or "—"; use the muted Not logged cell.
- Don't animate loading rows (no shimmer).

### Copy

- Empty row says what's missing: "No rejected decisions in this run."
- Loading: "Loading rows…"

Figma: Table header cell (29:249, 14 variants), Table cell (29:265, 5 variants), Table row (29:322, 6 variants), Data table (57:395, 2 variants).

## Dialog

Interrupts to confirm a consequential action. Every irreversible destructive action goes through kind=destructive.

Interrupts to confirm a consequential action. Every irreversible destructive action goes through kind=destructive.

### Install

```sh
npx shadcn@latest add @countersign/dialog
```

Brings: button, tokens, utils; npm: lucide-react, radix-ui.

```tsx
import { Dialog, DialogClose, DialogCancel, DialogAction } from "@/components/ui/dialog";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `kind` | `"default" \| "destructive"` | "default" | kind |
| `title` | `ReactNode` | required | title |
| `body` | `ReactNode` | required | body |
| `actions` | `ReactNode` | required | actions (Button instances) |
| `open / onOpenChange / trigger` | `—` | — | — |

### States

default, destructive; focus on the least destructive action when opened

### Accessibility

- role: dialog (alertdialog for destructive), aria-modal, aria-labelledby title
- keyboard: Esc closes; focus trapped; Tab cycles
- focus order: least destructive action first, then close; focus returns to the trigger
- screen reader: title then body are announced on open

### Do

- Name the object in the title and the consequence in the body, including what is kept ("Delete strategy “Crossover 5/30”?" · "The audit records of past decisions are kept.").
- Repeat the verb + object on the confirm button ("Approve refund", "Delete strategy"); destructive confirm is the neutral destructive button, never a status colour.

### Don't

- Don't use a dialog for information that could be inline.
- Don't stack dialogs.

### Copy

- Title as a question with the number: "Approve refund of $240.00?"
- No "Are you sure?"

Figma: Dialog (29:461, 2 variants).

## Side drawer

Shows detail beside the work without leaving it. Non-modal by default.

Shows detail beside the work (an explanation, a tool call, a diff) without leaving the timeline.

### Install

```sh
npx shadcn@latest add @countersign/side-drawer
```

Brings: button, tokens, utils; npm: lucide-react, radix-ui.

```tsx
import { SideDrawer, SideDrawerClose } from "@/components/ui/side-drawer";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `title` | `ReactNode` | required | title |
| `subtitle` | `ReactNode` | — | subtitle (ID · time) |
| `footer` | `ReactNode` | — | showFooter + footer actions |
| `modal` | `boolean` | false | — (Figma documents the modal option) |
| `open / onOpenChange / trigger` | `—` | — | — |

### States

open (non-modal by default); modal option traps focus

### Accessibility

- role: complementary (non-modal) or dialog (modal); labelled by the title
- keyboard: Esc closes; focus moves to the title on open and back on close
- focus order: close, body, footer
- screen reader: title + subtitle announced

### Do

- Name the subject with its ID in Mono ("Step 177 · Rejected", "run_7f2e").
- Keep the timeline usable while it's open (non-modal).

### Don't

- Don't put a second drawer inside a drawer.
- Don't put primary decisions only in the drawer; the Review panel owns them.

### Copy

- Footer: "Open raw call", "Close".

Figma: Side drawer (29:463, 1 variants).

## Tooltip

Short supplementary text on hover or focus. Never essential information.

Short supplementary text on hover or focus.

### Install

```sh
npx shadcn@latest add @countersign/tooltip
```

Brings: tokens, utils; npm: radix-ui.

```tsx
import { Tooltip } from "@/components/ui/tooltip";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `text` | `string` | required | text |
| `placement` | `"top" \| "bottom"` | "top" | placement |
| `delayDuration` | `number (ms)` | 500 | — (500 ms in the spec) |

### States

visible on hover (after 500 ms) and on focus

### Accessibility

- role: tooltip, referenced by aria-describedby
- keyboard: shows on focus, Esc dismisses
- focus: stays on the trigger
- screen reader: read as the description of the trigger

### Do

- Explain a term or formula ("Value of the trade at execution: quantity × price.").
- Keep it to one sentence.

### Don't

- Don't hide essential information or actions in a tooltip.
- Don't put interactive content inside.

### Copy

- One sentence, plain, no trailing "click here".

Figma: Tooltip (27:219, 2 variants).

## Toast

A transient notice after an event, mirrored in the audit trail.

Transient notice after an event, mirrored in the audit trail.

### Install

```sh
npx shadcn@latest add @countersign/toast
```

Brings: button, glyph, tokens, utils; npm: lucide-react, radix-ui.

```tsx
import { Toast, ToastProvider } from "@/components/ui/toast";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `kind` | `"info" \| "executed" \| "not-executed" \| "needs-review"` | "info" | kind |
| `title` | `string` | required | title |
| `body` | `string` | — | body |
| `action` | `{ label, onClick }` | — | action (ghost button) |
| `duration` | `number (ms)` | 6000 for info/executed, ∞ otherwise | — (spec) |

### States

info (auto-dismiss 6 s), executed (6 s), not-executed and needs-review (stay until dismissed)

### Accessibility

- role: status (aria-live polite); fault uses role alert
- keyboard: reachable via landmark; close is a button; F6 or a shortcut moves to the toast region
- focus: never stolen on appear
- screen reader: title + body announced once

### Do

- Use the state label in the title ("Executed · refunds.issue").
- Offer the next step as the action (Retry, Review).

### Don't

- Don't make a toast the only record of anything.
- Don't auto-dismiss faults.

### Copy

- Title: state + subject. Body: one sentence with the number.

Figma: Toast (27:282, 4 variants).

## Badge and qualifier tag

Badge is neutral metadata. Qualifier tag marks evidence as simulated, estimated, stale, low confidence, flagged or not logged.

Badge: neutral metadata pill. Qualifier tag: marks evidence as Simulated, Estimated, Stale, Low confidence, Flagged or Not logged.

### Install

```sh
npx shadcn@latest add @countersign/badge
```

Brings: tokens, utils.

```tsx
import { Badge, QualifierTag } from "@/components/ui/badge";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `Badge.size` | `"md" \| "sm"` | "md" | size |
| `Badge.label` | `ReactNode` | required | label |
| `QualifierTag.qualifier` | `"simulated" \| "estimated" \| "stale" \| "low-confidence" \| "flagged" \| "not-logged"` | required | qualifier |
| `QualifierTag.text` | `string` | qualifier name | text |

### States

static

### Accessibility

- role: none (text); include in the accessible name of what it qualifies
- keyboard: not focusable
- screen reader: "Portfolio, $99,491, simulated"

### Do

- Put the specifics in the qualifier text ("Stale · 14 min", "Confidence 0.58 · low").
- Show Simulated on every view built on synthetic data.

### Don't

- Don't use a badge or qualifier to show a decision state; use the Decision badge.
- Don't colour qualifiers; they have no status role.

### Copy

- Qualifiers are nouns or adjectives plus the number, in sentence case.

Figma: Badge (27:188, 2 variants), Qualifier tag (27:202, 6 variants).

## Card

Groups related content on a surface step.

Groups related content on a surface step.

### Install

```sh
npx shadcn@latest add @countersign/card
```

Brings: tokens, utils.

```tsx
import { Card } from "@/components/ui/card";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `surface` | `"base" \| "raised" \| "inset"` | "raised" | surface |
| `title` | `ReactNode` | — | title + showTitle |
| `titleAs` | `"h2" \| "h3" \| "h4"` | "h3" | — (heading level, code only) |
| `region` | `boolean` | false | — (landmark, code only) |

### States

static

### Accessibility

- role: none, or region with a label when it's a landmark-worthy panel
- keyboard: not focusable
- screen reader: title as heading

### Do

- Use raised for panels, inset for code and raw JSON.
- Keep Compact density inside, whatever the page spacing.

### Don't

- Don't nest raised inside raised; step to inset.
- Don't use a card as a button; make the whole thing a link or add an action.

### Copy

- Title names the content ("Explanation", "Raw response").

Figma: Card (27:213, 3 variants).

## Decision badge

One decision's state: glyph, vocabulary label and status role in a pill.

Shows one decision's state with glyph, label and status role.

### Install

```sh
npx shadcn@latest add @countersign/decision-badge
```

Brings: badge, decision, glyph, tokens, utils.

```tsx
import { DecisionBadge } from "@/components/ui/decision-badge";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `state` | `DecisionState (except "proposed")` | required | state |
| `size` | `"md" \| "sm"` | "md" | size |
| `trade` | `"buy" \| "sell"` | — | — (Executed shows Bought / Sold with its glyph) |
| `qualifier` | `QualifierTagProps` | — | showQualifier + qualifier (instance swap) |

### States

nine decision states × two sizes (Proposed appears only in the timeline and the tool-call card)

### Accessibility

- role: none (text); accessible name = label
- keyboard: not focusable
- screen reader: glyph is aria-hidden; label read; qualifier appended ("Approved, simulated")

### Do

- Use the exact vocabulary labels ("Held · no action", "Unavailable · no decision").
- For trading, swap the Executed glyph to Bought/Sold and override the label.

### Don't

- Don't show Proposed as a standalone badge; it appears only in the timeline and tool-call card.
- Don't use the rejected badge for outages.

### Copy

- Labels from Decision State Vocabulary.md, verbatim.

Figma: Decision badge (30:175, 20 variants).

## Decision timeline

Every step in order with its state, actor and time, including countersigned, override and grouped rows.

Every step in order, with its state, actor and time. Nothing happens off the record. Also carries a live run (streaming=true), replacing the former Streaming progress component.

### Install

```sh
npx shadcn@latest add @countersign/decision-timeline
```

Brings: badge, button, countersign-stroke, decision, glyph, tokens, utils; npm: lucide-react.

```tsx
import { DecisionTimeline, TimelineRow, entryAnnouncement } from "@/components/ui/decision-timeline";
```

### Props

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

### States

all ten states, selected, countersigned, override, grouped ("Unavailable · no decision · steps 88–96 (9)", "Show the 9 steps" expands the rows below, indented), show more; streaming (Running square, progress, Cancel, arriving row with signature motion 3, "N new decisions" queue)

### Accessibility

- role: an ordered list; selectable rows are buttons (one tab stop, roving focus)
- keyboard: ↑/↓ move, Home/End jump, Enter/Space select or expand a grouped row
- focus: focus ring drawn inside the row; selected adds a soft fill + a short marker + aria-current
- screen reader: "Rejected, max trade size $10,469 against $10,000, Risk check 14:04:31"; new entries via polite live region

### Do

- End with "Show N more" and keep the header count equal to the visible entries.
- Keep the original rejection visible on an override.
- Collapse consecutive entries in the same state into one grouped row, with the step range and count.

### Don't

- Don't leave empty space below the last entry.
- Don't draw the countersign stroke on an automated approval.

### Copy

- Summary uses the rule · limit · actual pattern; meta is actor · time.

Figma: Decision timeline (46:1182, 2 variants), Timeline row (31:295, 20 variants), Timeline row · special (31:335, 4 variants).

## Explanation card

Why a decision came out the way it did: rule, limit, actual, margin, then each rule in order.

Why a decision came out the way it did: rule, limit, actual, margin; then each rule in order.

### Install

```sh
npx shadcn@latest add @countersign/explanation-card
```

Brings: decision-badge, tokens, utils.

```tsx
import { ExplanationCard, RuleCell, RuleCheckRow } from "@/components/ui/explanation-card";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `outcome` | `"rejected" \| "approved" \| "unavailable"` | required | outcome |
| `title` | `string` | required (not for unavailable) | title |
| `cells` | `{ rule, limit, actual, margin }` | required (not for unavailable) | Rule cell × 4; margin.tone = Rule cell tone over | under |
| `checks` | `RuleCheck[]` | required (not for unavailable) | Rule check row result; layout follows the container width (stacked under 480 px) |
| `explanation` | `string` | required for unavailable | explanation text |
| `subject / time` | `string` | required | header |
| `note / actions` | `ReactNode` | — | note, actions |

### States

rejected, approved, unavailable (no rules ran: no cells, no rows)

### Accessibility

- role: region labelled by the title
- keyboard: actions are buttons
- screen reader: cells read "Limit, $10,000, per trade"; results read as words

### Do

- Always show all four cells for rule decisions.
- List rules that didn't run as Not checked.

### Don't

- Don't show rule rows for Unavailable.
- Don't imply later rules passed when evaluation stopped.

### Copy

- "Rejected by {actor} · {rule}. {actual} against a {limit} limit, over by {margin}."

Figma: Explanation card (32:350, 3 variants), Rule cell (32:204, 3 variants), Rule check row (32:217, 6 variants).

## Review panel

Approve, Edit before running or Reject before anything runs, with the countdown, the countersign and the override flow.

Where a person approves, edits or rejects before anything runs.

### Install

```sh
npx shadcn@latest add @countersign/review-panel
```

Brings: badge, button, countersign-stroke, decision, decision-badge, glyph, input, tokens, tool-call-card, utils; npm: lucide-react.

```tsx
import { ReviewPanel } from "@/components/ui/review-panel";
```

### Props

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

### States

needs-review, approving (loading), approved (countersigned), rejected (reason), expired, rejected-check (policy allows an override: Override… entry), override (reason empty → disabled), override-ready, overridden (marker + original + countersign), executed (result, countersign, links to the timeline entry and the raw call; the panel stays where the person acted and never just disappears)

### Accessibility

- role: region labelled by the title
- keyboard: Tab order header → details → actions; Esc never approves
- focus order: Approve, Edit before running, Reject; override reason field before its buttons
- screen reader: "Override and approve" has aria-describedby pointing at "Write a reason to enable Override and approve." (and aria-disabled while empty); countersign read as "countersigned by Sam Reyes"

### Do

- Keep the three actions in the same order every time.
- Show the expiry and the consequence before the buttons.
- Approve runs exactly what's on screen: when that breaks a policy or runs an unchecked item, use approve-unavailable with the reason, so Edit before running is the primary.

### Don't

- Don't allow Override without a written reason.
- Don't make "Override and approve" the filled primary: it is a secondary with the same weight as "Keep rejected"; overriding a risk rule is never nudged.
- Don't hide the original rejection after an override.

### Copy

- Consequence: "Approve runs refunds.issue once. A sent refund can't be recalled from here."
- Override note: saved with your name and the time; the rejection stays visible.

Figma: Review panel (34:717, 13 variants).

## Sign-off panel

One person's view of a request that needs one or two signatures. Asks for the key fact before showing it.

One person's view of a request that needs one or two signatures. A signature says who signed, what they were shown, and what it covers.

### Install

```sh
npx shadcn@latest add @countersign/sign-off-panel
```

Brings: button, countersign-stroke, decision-badge, glyph, input, review, review-undo, tokens, utils; npm: lucide-react.

```tsx
import { SignOffPanel, SignOffHistory } from "@/components/ui/sign-off-panel";
```

### Props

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

### States

asked, same, different, signed (one of two), new-version (the request changed while open), voided (the same, with your signature on it: grey stroke, "no longer counts", 0 of 2), confirm (the key fact is new), not-confirmed, sent-back, executed; new in 0.4: permitted (approved by a standing permission, no stroke, Reject until it runs), not-permitted (the reason on top, then a normal review), undone and undo-failed (it stays Executed); plus approved, rejected, expired, not-executed, undo running, too late and not yours in code

### Accessibility

- role: region labelled by the title; the question is a group
- keyboard: the answers are buttons, so moving through them doesn't pick one; Enter or Space picks
- focus: never moves when the request changes; Show version 2 moves it to the title
- screen reader: the result of a pick and a new version are announced politely; Approve says why it's unavailable; Send back with no question marks the field and announces "Write what's wrong, or what should change."; Undone and a failed undo are announced
- pointer: a press on Undo in the first half second after it appears is ignored, so a double press on Approve can't undo; the keyboard always works

### Do

- Ask about the one fact that would do the most harm if it were wrong.
- Take the choices from your own data: the supplier's accounts, your databases.
- Put "Not confirmed" first, so the honest answer is the easy one.
- On your server, save changes with update() and run the action with runOnce().

### Don't

- Don't put the key fact in the title, the queue or an ordinary fact. The core refuses it.
- Don't invent wrong answers as decoys.
- Don't use it for small actions that can be undone; use the Review panel.
- Don't show who signed first until this person has decided.

### Copy

- "1 of 2 signed", never "half approved".
- "Sam Reyes signed version 1 · no longer counts".
- Say "signed", not "checked": we know who signed, not who looked.
- "Approved by the permission Late refunds under $50, owned by Sam Reyes", with no stroke.
- "Undone by Sam Reyes" only once the undo has run; "The undo didn't run: {reason}. It stays Executed."
- "Can't undo after 24 hours." There's no Undo button unless the policy and your app give a real one.

Figma: Sign-off panel (125:1798, 10 variants).

## Group review panel

Requests that passed the same rule, approved together after opening a few picked at random. For noticing a wrong rule.

Many ordinary requests that passed the same rule, approved together after opening a few picked at random. The sample is for noticing that the rule is wrong, not for finding one bad request.

### Install

```sh
npx shadcn@latest add @countersign/group-review-panel
```

Brings: button, checkbox, countersign-stroke, decision, decision-badge, glyph, input, review-group, sign-off-panel, tokens, utils; npm: lucide-react.

```tsx
import { GroupReviewPanel } from "@/components/ui/group-review-panel";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `view` | `GroupView` | required | state |
| `refusal` | `string` | — | — (the server's reason) |
| `unavailable` | `string` | — | — (offline, or a check is down) |
| `pending` | `boolean` | false | Button state=loading |
| `onOpen, onAnswer, onSign, onSendBack, onSplit, onReview` | `functions` | — | — |
| `titleAs` | `h2 \| h3` | h3 | — |

### States

before, during, stopped (an answer didn't fit, so they can't be approved together any more), ready, signed (each failure on its own line); plus saving (the server stopped halfway), sent-back, split and empty in code

### Accessibility

- role: region labelled by the title; each opened request and its question are groups
- keyboard: the answers are buttons, so moving through them doesn't pick one
- focus: opening moves to the evidence, saving an answer to the next request, and finishing the sample to its result, never to Approve
- screen reader: Open, Change and Save answer name their request; pressing the unavailable Approve says why, and an empty Send back says what to write, both announced

### Do

- Look the evidence up when it's opened, at the source. If the rule's own data was wrong, people would be shown the same mistake.
- Ask what the evidence says, with more than one answer that fits, so there's a reason to read it.
- Set the odd ones apart with your own rules, and always say why.
- Use chanceToNotice() to decide how many to open.

### Don't

- Don't call a group safe or checked.
- Don't use it to look for one bad request: opening 3 of 11 finds it 27% of the time.
- Don't pin Approve over the sample.
- Don't ask a person what your app could read itself: fix the rule.

### Copy

- "Sam Reyes signed 11 refunds, $412.50 in total, and opened 3".
- "You opened 3. Your answers fit the rule." Never "they fit the rule": the answers may be wrong.
- "Nobody has looked at the other 8."
- "Open 3 picked at random, and 1 you chose": only the server's picks are random.
- "Open and answer the 3 picked refunds first." when the unavailable Approve is pressed.
- "This is to notice a wrong rule, not to find one bad refund."

Figma: Group review panel (129:6265, 5 variants).

## Review desk

The queue, the review and its history in one block, for desktop and phones. Nothing moves by itself.

The queue, the review and its history in one block, for desktop and phones.

### Install

```sh
npx shadcn@latest add @countersign/review-desk
```

Brings: button, checkbox, decision, dialog, glyph, review, review-group, sign-off-panel, tokens, utils; npm: lucide-react.

```tsx
import { ReviewDesk, deskRequest, deskGroup, inGroups } from "@/components/ui/review-desk";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `items` | `DeskItem[]` | required | queue rows |
| `renderItem` | `(id, { unavailable, open }) => ReactNode` | required | review |
| `history` | `(id) => HistoryItem[]` | — | history |
| `status` | `ready \| loading \| outage` | ready | — |
| `asOf` | `string` | — | updated line |
| `onRetry` | `() => void` | — | — |
| `titleAs` | `h1 \| h2` | h2 | — |

### States

ready, new requests waiting, decided (Next appears), empty, loading, outage, offline

### Accessibility

- role: region labelled by the count; the review is a group; the rows are buttons, the open one has aria-current
- keyboard: J and K move between rows, ? shows the help; they can be turned off, and no key approves anything
- focus: opening a row moves to the review; on phones, Back returns to the same row and place
- screen reader: rows read state, title, note, amount; new requests and lost connections are announced politely

### Do

- Build rows with deskRequest() and deskGroup(), so a key fact can't end up in the queue.
- Pass unavailable on to your panel, so nothing can be approved offline.
- Set --cs-desk-top to the height of your own sticky header.

### Don't

- Don't load the next request by yourself after a decision. People press Next.
- Don't keep answers made offline to send later.
- Don't add a key that approves.

### Copy

- "4 to review", with "14 refunds" as one row.
- "Show 2 new", never a list that moves.
- "You're offline. You can read, but not approve. Nothing is saved up to send later."

Figma: Review desk (129:6490, 3 variants).

## Permission panel

A standing permission, from the draft and what it would have done in the past, to in force, near a limit, paused and ended. Signed once by its owner.

A standing permission: one action that passed one rule, with limits and an end date, signed once by its owner. The requests it approves get no signature. The risk is a rubber stamp, so the draft shows what it would have done in the past.

### Install

```sh
npx shadcn@latest add @countersign/permission-panel
```

Brings: badge, button, countersign-stroke, glyph, review-permission, tokens, utils; npm: lucide-react.

```tsx
import { PermissionPanel, PermissionDraft } from "@/components/ui/permission-panel";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `view` | `PermissionView` | required | state |
| `refusal` | `string` | — | — (the server's reason) |
| `onPause, onResume, onRevoke, onChange, onReviewDraft` | `functions` | — | buttons (shown as view.can allows) |
| `PermissionDraft: terms, onChange, preview, who, doing, ranges, now, onSign` | `PermissionTerms, Preview…` | required: terms, now | state=draft |
| `timeZone` | `string` | the runtime's | — |
| `titleAs` | `h2 \| h3` | h3 | — |

### States

draft (with the past 30 days), in-force, near-limit, paused, used-up, ended, revoked; plus a changed version waiting for the owner's signature

### Accessibility

- role: region labelled by the title; the preview's summary is a polite status, so moving a limit announces the new numbers
- keyboard: the limits are native sliders with their value in words (aria-valuetext)
- focus: never moves when the preview changes
- on a phone the past comes before Sign

### Do

- Replay the draft on real past requests with previewPermission(), and pass the ones later sent back.
- Keep end dates short by default. 30 days is the most.
- Pass permissions: permissionsIn(store) to runOnce(), so the limits are checked as each request runs.
- Let anyone pause it.

### Don't

- Don't offer "always allow": every permission has limits and an end date.
- Don't use it for permanent, two-person or key-fact requests; the core refuses them.
- Don't draw a stroke on a request a permission approved.
- Don't call the preview a promise.

### Copy

- "Last 30 days, this would have approved 23 refunds, $611.00. 2 of them were later sent back."
- "A look at the past, not a promise."
- "The permission has $5.00 left of $50.00, and this is $15.00. A person has to review it."
- "Anyone can pause it. Only Sam Reyes can resume, change or revoke it."

Figma: Permission panel (144:1625, 7 variants).

## Receipt

A record of one request, to print or export as JSON, with a check of its fingerprints. A record, not legal proof.

A record of one request, to print or export as JSON: who signed, what they were shown, what the signature covers, and the whole timeline. A record, not legal proof.

### Install

```sh
npx shadcn@latest add @countersign/receipt
```

Brings: button, countersign-stroke, glyph, review-permission, review-receipt, tokens, utils.

```tsx
import { Receipt } from "@/components/ui/receipt";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `receipt` | `Receipt (from receiptOf())` | required | content |
| `verify` | `(receipt) => Promise<ReceiptCheck>` | verifyReceipt | — |
| `formatDate, formatTime` | `(iso) => string` | UTC | — |
| `fileName` | `string` | receipt-<id>.json | — |
| `hideActions` | `boolean` | false | layout=print hides them |
| `titleAs` | `h1 \| h2` | h2 | — |

### States

screen, print (one A4 page, black on white)

### Accessibility

- role: article labelled by its title
- print: black on white, the glyphs keep their meaning by shape
- the check result is announced politely

### Do

- Make it with receiptOf(review, { now, permission }).
- Check it on your server with verifyReceipt(json, { review }) to compare names and times too.
- Treat the JSON like the request itself: it contains its input.

### Don't

- Don't call it proof, or say it shows who signed.
- Don't add a receipt page: it's a view, a print style and an export.

### Copy

- "This is a record, not legal proof."
- "Consistent with itself. Not checked against your records." when only the file was checked; "Matches the version that was signed" only when checked against your store; "Doesn't match", with what doesn't.
- "It detects changes, not who signed."

Figma: Receipt (144:1786, 2 variants).

## Tool-call card

One tool call: input, output, timing, status and the raw JSON one click away.

One tool call: input, output, timing, status and the raw JSON.

### Install

```sh
npx shadcn@latest add @countersign/tool-call-card
```

Brings: button, decision, glyph, tabs, tokens, utils; npm: lucide-react.

```tsx
import { ToolCallCard, CodeBlock } from "@/components/ui/tool-call-card";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `tool` | `string` | required | tool |
| `status` | `"proposed" \| "running" \| "executed" \| "not-executed" \| "unavailable"` | required | state=running | error | unavailable; status glyph + word |
| `expanded / defaultExpanded` | `boolean` | false | state=collapsed | expanded |
| `(Raw JSON tab)` | `—` | — | Formatted / Raw JSON tabs in every expanded state (state=raw selects Raw JSON) |
| `input / output / error` | `unknown` | — | Code block code |
| `timing / meta` | `string` | — | timing, start/finish line |
| `explanation / actions` | `ReactNode` | — | error explanation + actions |

### States

collapsed, expanded, raw JSON, error output, running

### Accessibility

- role: group; disclosure button with aria-expanded
- keyboard: Enter toggles; Copy JSON is a button
- screen reader: status word read with the tool name; code is selectable text

### Do

- Show exact timestamps and duration in Mono.
- Keep the raw JSON one click away.

### Don't

- Don't syntax-colour JSON; colour is reserved for states.
- Don't show Executed until the tool returns.

### Copy

- Error: "Approved, but it didn't run: {reason}. {next step}."

Figma: Tool-call card (33:390, 6 variants), Code block (33:261, 1 variants).

## Confidence indicator

Model confidence as a number, a 3-step meter and a band word.

Model confidence as a number, a 3-step meter and a band word.

### Install

```sh
npx shadcn@latest add @countersign/confidence-indicator
```

Brings: tokens, utils.

```tsx
import { ConfidenceIndicator, confidenceBand } from "@/components/ui/confidence-indicator";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `value` | `number (0–1)` | required | value text |
| `band` | `"high" \| "medium" \| "low"` | derived | band |
| `thresholds` | `{ high, medium }` | { 0.8, 0.5 } | — (code only) |
| `showLabel` | `boolean` | true | label |

### States

high, medium, low

### Accessibility

- role: none (text) or meter with aria-valuenow
- screen reader: "Confidence 0.82, high"

### Do

- Round to 2 decimals at most.
- Add the Low confidence qualifier where the decision is shown.

### Don't

- Don't show a colour-only bar.
- Don't show confidence on Unavailable.

### Copy

- "Confidence 0.82 · High".

Figma: Confidence indicator (30:202, 3 variants).

## Data freshness indicator

How old the data behind a view is: live, updated, stale or unknown.

How old the data behind a view is.

### Install

```sh
npx shadcn@latest add @countersign/data-freshness
```

Brings: badge, glyph, tokens, utils.

```tsx
import { DataFreshness } from "@/components/ui/data-freshness";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `status` | `"live" \| "updated" \| "stale" \| "unknown"` | required | status |
| `time` | `string` | — | absolute time |
| `age` | `string` | — | relative / stale age |
| `detail` | `string` | — | detail text |
| `label` | `string` | "Updated" | label (updated) |

### States

live (status indicator rules), updated, stale (after the freshness budget), unknown

### Accessibility

- role: status (polite) when it changes
- screen reader: "Live, last update 14:05:12"; pulse is decorative

### Do

- Show the absolute time, then the relative age.
- Use one live indicator per view.

### Don't

- Don't pulse per row.
- Don't show unknown freshness as a time.

### Copy

- "Updated 14:05:12 · 2 min ago", "Stale · 14 min", "Freshness unknown: the source sent no timestamp."

Figma: Data freshness indicator (30:223, 4 variants).

## Run status banner

The one place that says what the run is doing, with exactly one action.

The one place that says what the run is doing.

### Install

```sh
npx shadcn@latest add @countersign/run-status-banner
```

Brings: button, decision, glyph, tokens, utils.

```tsx
import { RunStatusBanner } from "@/components/ui/run-status-banner";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `state` | `RunState (9)` | required | state |
| `summary` | `ReactNode` | required | summary |
| `action` | `{ label, onClick, variant }` | — | showAction + action |
| `progress` | `{ current, total }` | — | progress (running) |
| `live` | `boolean` | true | — (pulse while running) |
| `announcement` | `string` | summary | — (live region text) |

### States

all nine run states

### Accessibility

- role: status (aria-live polite); faults use alert once
- keyboard: action is a button
- screen reader: label + summary; progress as "step 143 of 500"

### Do

- Count faults and rejections separately in the summary.
- Offer exactly one next action.

### Don't

- Don't show Completed when any step had a fault.
- Don't colour Completed green.

### Copy

- From the vocabulary: "Completed with errors · 9 steps had no risk review because Risk check was unavailable."

Figma: Run status banner (35:587, 9 variants).

## Outage state

A whole view has no decisions because a system failed. Never drawn as a rejection.

A whole view has no decisions because a system failed. Full-panel case only: one decision's outage uses Explanation card (unavailable); an approved action that failed uses Tool-call card (error).

### Install

```sh
npx shadcn@latest add @countersign/outage-state
```

Brings: glyph, tokens, utils.

```tsx
import { OutageState } from "@/components/ui/outage-state";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `body` | `ReactNode` | required | body |
| `actions` | `ReactNode` | — | actions |
| `scope` | `"panel"` | "panel" | scope |

### States

panel

### Accessibility

- role: status (alert for panel scope)
- screen reader: label + body

### Do

- Say "no decision" and "nothing ran".
- Offer Retry and a link to the raw call or service status.

### Don't

- Don't use the rejection glyph, colour or word.
- Don't count outages as rejections anywhere.

### Copy

- "No decision. {system} didn't respond, so nothing ran. This isn't a rejection."

Figma: Outage state (35:643, 1 variants).

## Before/after diff view

What a person changed before approving, with a symbol and a word for every change.

What a person changed before approving (Edited before running).

### Install

```sh
npx shadcn@latest add @countersign/diff-view
```

Brings: decision-badge, tokens, utils.

```tsx
import { DiffView, diffChange } from "@/components/ui/diff-view";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `fields` | `{ field, before?, after?, change? }[]` | required | Diff row (change derived: changed | added | removed | unchanged) |
| `editedBy / editedAt` | `string` | required | header meta |
| `beforeLabel / afterLabel` | `string` | "Proposed" / "Edited" | column labels |
| `note` | `ReactNode` | original-kept note | note |
| `showBadge` | `boolean` | true | Edited badge |
| `surface` | `"raised" \| "flat"` | "raised" | — (flat inside another panel) |

### States

changed (~), added (+), removed (−), unchanged (·)

### Accessibility

- role: table
- screen reader: "amount, changed from 240.00 to 180.00"

### Do

- Show the symbol and the word for every change.
- Keep the count equal to the rows.

### Don't

- Don't rely on red/green.
- Don't drop unchanged fields that matter for context.

### Copy

- Count: "3 of 4 fields changed"; note: "The original proposal is kept in the audit trail."

Figma: Diff view (33:422, 1 variants), Diff row (33:419, 4 variants).

## Pre-flight check

Catches settings that will make a run fail or reject, with one-click fixes and Undo.

Catches settings that will make a run fail or reject, with one-click fixes.

### Install

```sh
npx shadcn@latest add @countersign/preflight-check
```

Brings: button, glyph, tokens, utils.

```tsx
import { PreflightCheck, preflightResult, MonoNumbers } from "@/components/ui/preflight-check";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `items` | `PreflightItem[]` | required | Pre-flight check item (severity; state open | fixed from the chosen fix) |
| `checkCount` | `number` | required | count |
| `chosen / defaultChosen / onChosenChange` | `Record<itemId, fixId>` | {} | result (derived: warnings | fix-chosen | blocking | clear) |
| `onRun / onRunAnyway` | `callbacks` | — | footer buttons |
| `runAnywayNote` | `string` | — | footer reason (fix-chosen) |
| `clearNote` | `string` | — | clear note |

### States

warnings (no fix chosen: only a neutral ghost Run anyway), fix-chosen (primary names the fix: "Run with quantity 66"), blocking (no run button; the reason says to choose a fix), clear (primary Run); item open / fixed with Undo

### Accessibility

- role: list; Run disabled exposes the reason via aria-describedby
- keyboard: fixes are buttons
- screen reader: severity word read first

### Do

- Label fixes with their result ("Set quantity to 66").
- Show the primary only once a fix is chosen, and name the fix it applies.
- Write the maths in plain words with the numbers in Mono.

### Don't

- Don't block on warnings.
- Don't make Run anyway a filled button: it's a ghost.
- Don't fix silently; show the new value and Undo.

### Copy

- "Most BUYs will be rejected. With 100 shares and a $10,000 cap, any BUY above $100.00 is over the cap."

Figma: Pre-flight check (36:855, 4 variants), Pre-flight check item (36:770, 4 variants).

## Labelled metric tile

One number with its label, delta and qualifier. Missing values read Not logged.

One number with its label, delta and qualifier.

### Install

```sh
npx shadcn@latest add @countersign/metric-tile
```

Brings: badge, tokens, utils.

```tsx
import { MetricTile } from "@/components/ui/metric-tile";
```

### Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `label` | `string` | required | label |
| `value` | `string` | — | value |
| `delta` | `string` | — | delta |
| `size` | `"md" \| "lg"` | "md" | size (lg-narrow = lg below 480 px, automatic in code) |
| `state` | `"default" \| "not-logged" \| "loading"` | "default" | state |
| `reason` | `string` | — | not-logged caption |
| `qualifier` | `QualifierTagProps` | — | showQualifier + qualifier |

### States

default, not-logged, loading (static)

### Accessibility

- role: group labelled by the label
- screen reader: "Portfolio, $99,491, simulated, down $509 since step 0"

### Do

- Give the delta its reference ("since step 0").
- Tag simulated or estimated values.

### Don't

- Don't colour deltas green/red.
- Don't show 0 for a missing value.

### Copy

- "−$509 since step 0" with a true minus.

Figma: Metric tile (30:267, 9 variants).

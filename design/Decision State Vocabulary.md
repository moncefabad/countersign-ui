# Decision State Vocabulary

One set of words, shapes and colour roles for every decision Countersign shows, in any domain. Figma variants, component props, tests, copy and DESIGN.md all use these names. If a screen needs a state that isn't here, we add it here first.

Adapted from an earlier trading console's decision states, generalised so the same states work for an AI copilot. The console's rules carry over: every decision ends in exactly one state, an outage is never drawn as a decision, and meaning never relies on colour alone.

## The three layers

1. **Decision states.** What happened to one proposed action. Exactly one at a time.
2. **Run states.** What happened to the job that produces decisions (a backtest, an agent session, a batch). Exactly one at a time.
3. **Qualifiers.** Facts about the evidence behind a decision: simulated, estimated, stale, low confidence, flagged. Any number can apply. They are **not states**: they never change the decision's glyph or colour, and they're shown as text tags.

## Glyph system

Each frame shape means one thing.

| Frame | Meaning | Used for |
|---|---|---|
| **Circle** | A decision was made, or is being made | Decision states |
| **Diamond** | The system failed. No decision, or the decision didn't run | Unavailable, Approved, not executed |
| **Square** | The run, not a single decision | Run states. Running is a square with the ion-blue live pulse inside, never a bare dot, so it can't be confused with Executed `●` |
| No frame | Interface chrome | Close ✕, checkbox tick, chevrons, info icon |

Rules:
- A framed glyph means its state and nothing else. Interface icons never use a circle, diamond or square frame, so a dialog's close ✕ can't be mistaken for Rejected, and a checkbox tick can't be mistaken for Approved.
- Glyphs are drawn as 16 px SVG on one grid. The Unicode characters below are references for plain text, logs and DESIGN.md only. In the interface we never rely on a font having these characters.
- Next to a visible label, the glyph is `aria-hidden`. Without a visible label (chart markers, dense table cells), the element gets the screen-reader label.
- Glyphs never show direction of price or value change. Stat tiles use the sign alone (`−$1,183`).

## Decision states

Fictional examples throughout. Trading: a simulated strategy agent proposes orders on a synthetic ticker (ORBT), a rule-based risk check reviews them, and a simulator fills them. Copilot: an operations copilot for a fictional online shop proposes tool calls (`refunds.issue`, `db.migrate`, `email.send`). Some go through a person, some through an automated policy.

| State | UI label | Glyph (reference) | Colour role | Can the user act? |
|---|---|---|---|---|
| Proposed | Proposed | Dotted circle `◌` | `status.neutral` | No. It's routed straight to a check or a person |
| Needs review | Needs review | Half-filled circle `◐` | `status.attention` | **Approve, Edit, Reject** |
| Approved | Approved | Circle with check `✓` | `status.positive` | Cancel, only until it runs |
| Edited before running | Edited before running | Circle with delta `Δ` | `status.positive` | Cancel until it runs; view the diff |
| Rejected | Rejected | Circle with cross `⊗` | `status.negative` | View the reason. Override only if the policy allows it, with a reason that goes on the record |
| Held | Held · no action | Circle with pause bars `‖` | `status.neutral` | No. View why |
| Executed | Executed (trading: Bought / Sold) | Filled circle `●` (trading: filled circle with `▲` / `▼` knocked out) | `status.positive` | View the result; Undo where the tool supports it |
| Expired | Expired | Circle with hourglass `⧖` | `status.neutral` | Request review again |
| Approved, not executed | Approved, not executed | Solid diamond with `!` | `status.fault` | **Retry**; open the raw call |
| Unavailable | Unavailable · no decision | Dashed hollow diamond `◇` | `status.unavailable` | **Retry**; check the system |
| Sent back | Sent back | Circle with a return arrow `↩` | `status.neutral` | Wait for the new version |

### Definitions and examples

**Proposed.** Automation produced a candidate action. Nothing and no one has decided on it yet. Usually brief: it moves to an automated check or to Needs review.
- Trading: the strategy agent proposes BUY 60 ORBT at $151.20 after the moving averages cross.
- Copilot: the copilot drafts `refunds.issue` for $180.00 on order 88213.
- Screen reader: "Proposed: buy 60 ORBT at $151.20, by Strategy agent, day 214."
- Default copy: "Proposed by {actor}. Not reviewed yet."

**Needs review.** The policy says a person must decide before it runs. It waits until someone acts or the request expires.
- Trading: orders above $10,000 need a person; this one is $12,400.
- Copilot: any refund over $100 needs a person.
- Screen reader: "Needs review: refund $180.00 on order 88213, proposed by Ops copilot, expires in 28 minutes."
- Default copy: "Needs your review before it runs. {Policy}: {actual} is over {limit}."

**Approved.** A check or a person said yes, as proposed. It hasn't run yet, or it's running now.
- Trading: the risk check passed all 3 rules.
- Copilot: Sam Reyes approved the refund.
- Screen reader: "Approved by Risk check: buy 60 ORBT, 3 of 3 rules passed."
- Default copy: "Approved by {actor}. {k} of {n} rules passed." / "Approved by {person} at {time}."

**Edited before running.** A person changed the proposal, then approved the changed version. The original and the edit are both kept.
- Trading: a reviewer cut the quantity from 80 to 60 so the order fits the $10,000 cap.
- Copilot: a reviewer changed the refund from $180.00 to $120.00 and added a note to the customer email.
- Screen reader: "Edited before running by you: quantity 80 changed to 60."
- Default copy: "Edited by {person} before running: {field} {before} → {after}."

**Rejected.** A check or a person said no. This is a decision, and often the system working as intended. It's never used for outages.
- Trading: the risk check blocked an order worth $10,469 against a $10,000 cap.
- Copilot: the policy blocked `db.migrate` on production outside the change window.
- Screen reader: "Rejected by Risk check: max trade size, $10,469 against a $10,000 limit."
- Default copy: "Rejected by {actor} · {rule}. {actual} against a {limit} limit, over by {margin}."

**Held.** The decider ran and chose not to act. Nothing failed. It's a decision with a reason, so it's never left blank.
- Trading: the averages crossed upward, but the strategy is already in a position.
- Copilot: the copilot checked order 88214 and found nothing to refund (already refunded on 28 Nov).
- Screen reader: "Held, no action: already in a position, day 186."
- Default copy: "No action. {reason}."

**Executed.** The approved action ran and the result came back.
- Trading: Bought 60 ORBT at $151.20, cash −$9,072.
- Copilot: `refunds.issue` returned `status: succeeded` in 840 ms.
- Screen reader: "Bought 60 ORBT at $151.20, day 214." / "Executed: refund $120.00 on order 88213."
- Default copy: "{Action} ran at {time}. {result}."

**Expired.** It needed review and nobody acted in time. Nothing ran.
- Trading: an order review window closed at market close.
- Copilot: the refund request waited 30 minutes with no reviewer.
- Screen reader: "Expired: refund $180.00 on order 88213, no review within 30 minutes."
- Default copy: "Expired after {duration} with no review. Nothing ran."

**Approved, not executed.** It was approved, but the action failed when it tried to run. A system fault, not a decision.
- Trading: approved BUY needed $10,050 at fill time; cash was $9,800.
- Copilot: `refunds.issue` returned `402 card_expired`.
- Screen reader: "Approved, not executed: not enough cash at execution, day 120."
- Default copy: "Approved, but it didn't run: {reason}. {next step}."

**Unavailable.** A system that had to decide (strategy, risk check, model, tool or policy service) didn't respond or returned something unusable, so no decision was made. Shown with its own diamond, never as Rejected, even when the system fails closed.
- Trading: the risk check timed out after 10 s. The order wasn't placed, and wasn't rejected either.
- Copilot: the model returned malformed JSON for the tool call. Nothing ran.
- Screen reader: "Unavailable, no decision: Risk check didn't respond, day 97."
- Default copy: "No decision. {system} didn't respond, so nothing ran. This isn't a rejection."

**Sent back.** A person asked a question or for a change. Nothing ran, and it isn't a rejection: the agent's answer comes back as a new version.
- Copilot: the reviewer asks who confirmed a supplier's new bank account.
- Screen reader: "Sent back by Dana Okafor, version 2: Who confirmed the new account?"
- Default copy: "You'll see the answer as a new version. Nothing can run until then."

### Sign-off words

A signature says who signed, what they were shown, and what it covers. Say "signed", never "checked": we know who signed, not who looked.

| Word | Meaning |
|---|---|
| Version | One exact form of a request. Any change makes a new one |
| 1 of 2 signed | One signature counts. The state is still Needs review, because nothing can run |
| No longer counts | The request changed after the signature, even if it later changed back |
| Withdrawn | The signer took it back before the last signature |
| Key fact | The one fact the person answers before a permanent or large action |
| Group | Ordinary requests that passed the same rule, approved together. Never "safe" or "checked" |
| Set apart | Left out of a group, always with the reason |
| Sample | The few requests in a group picked at random to open. For noticing a wrong rule, not one bad request |
| Opened | The evidence was shown, and the person answered a question about it. It doesn't say the answer is right |

### Who acted

Every state after Proposed names its actor: an automated check ("Risk check", "Refund policy"), the agent ("Strategy agent", "Ops copilot"), or a person ("you", "Sam Reyes"). The timeline and screen-reader labels always say who. A person overriding a check is recorded as the person's decision, with the check's original decision kept beside it (see Override marker).

### Override marker

Used when a person overrides an automated rejection. Overrides are a policy option, **off by default**.

- **Requires** a written reason. The Override button stays disabled until the reason field has text.
- **Recorded** with the actor, time and reason, in the audit trail and in the tool-call card's raw record.
- **Shown** as its own marker on the decision. The original Rejected glyph stays visible, ghosted (`text.tertiary`, no status colour, 12 px), with an arrow to the new Approved glyph and the tag `Overridden · {person}`. The reason appears in the explanation card under the original rule, limit, actual and margin, which are never removed.
- Because a person approved it, the countersign stroke draws under it (see `Motion Spec.md`).
- Screen reader: "Approved by Sam Reyes, overriding Risk check's rejection: max trade size, $10,469 against a $10,000 limit. Reason: hedging an existing short."

### Countersign stroke

A short, signature-like stroke drawn under a decision **only when a person approves it or approves an edit** (Approved by a person, Edited before running, an override). It never appears on an automated approval. The stroke makes principle 4 visible: a second signature on what automation proposed. It's a mark, not a state: it adds no glyph and no colour role, and screen readers hear it as "countersigned by {person}".

## Qualifiers (not states)

Shown as soft neutral text tags (no outline) next to the value or decision. They have no framed glyph and no status colour, so they can't be read as states.

| Qualifier | Tag text | Applies to | Effect on routing |
|---|---|---|---|
| Simulated | `Simulated` | Any value or decision made on synthetic data | None. Always visible on simulated views |
| Estimated | `Estimated` | Derived or projected values (e.g. P&L if executed, tokens remaining) | None. The method is one click away |
| Stale | `Stale · 14 min` | Inputs older than their freshness budget | The policy may send Proposed to Needs review |
| Low confidence | `Confidence 0.58 · low` | Model-made proposals | The policy may send Proposed to Needs review. Never shown on Unavailable (no decision, no confidence) |
| Flagged | `Flagged · {reason}` | A check raised a concern but didn't block it | None. The reason is always shown |
| Not logged | `Not logged` | A value that was never recorded | Never shown as 0, "—" or blank |

## Run states

| State | UI label | Glyph (reference) | Colour role | When | Can the user act? |
|---|---|---|---|---|---|
| Ready | Ready | none | `text.secondary` | Configured, not started | Run |
| Checking | Checking | Square with two short lines, a checklist `▤` | `status.neutral` | Pre-flight checks running or showing results | Apply fix, Run anyway, Edit settings |
| Running | Running | Square with the ion-blue live pulse inside `⊡` + progress bar. The pulse is the only ion-blue mark in any glyph | Frame `status.neutral`, pulse `accent.live` (text stays neutral) | Decisions are arriving | Cancel |
| Waiting for review | Waiting for review | Half-filled square `◧` | `status.attention` | The run is paused until a person acts on a Needs review item | Review now |
| Cancelled | Cancelled | Hollow square `□` | `status.neutral` | A person stopped it | Run again; results so far stay visible |
| Completed | Completed | Filled square `■` | `status.neutral` (no success green) | Finished; every decision has a state; no faults | Run again, Export |
| Completed with errors | Completed with errors | Square with a diamond inside `▣` | `status.fault` | Finished, but ≥ 1 decision is Unavailable or Approved, not executed | View problems, Run again |
| Stopped | Stopped | Square with cross `⊠` | `status.fault` | The system halted mid-run | Retry from {step}, Run again |
| Couldn't start | Couldn't start | Square with bar `⊟` | `status.fault` | Failed before the first decision (service down, invalid settings) | Fix, then Run |

Default copy:
- Running: "Running · step 143 of 500 · 6 executed, 2 rejected"
- Waiting for review: "Waiting for review · 2 actions need you. The run continues after."
- Completed: "Completed · 500 steps · 6 executed, 2 rejected"
- Completed with errors: "Completed with errors · 9 steps had no risk review because Risk check was unavailable."
- Stopped: "Stopped at step 212: the simulator didn't respond. Results to step 211 are kept."
- Couldn't start: "Couldn't start: Risk check isn't responding. Check the service, then run again."

## State flow

```mermaid
flowchart TD
    T["Trigger: new price · user request"] --> D{"Decider responded?"}
    D -- no --> U["◇ Unavailable"]
    D -- yes --> A{"Wants to act?"}
    A -- no --> H["‖ Held · no action"]
    A -- yes --> P["◌ Proposed"]
    P --> R{"Policy: who decides?"}
    R -- automated check --> K{"Check responded?"}
    K -- no --> U
    K -- yes --> KV{"Passed?"}
    KV -- no --> RJ["⊗ Rejected"]
    KV -- yes --> AP["✓ Approved"]
    R -- "a person (over limit, low confidence, stale)" --> NR["◐ Needs review"]
    NR -- approve --> AP
    NR -- edit --> ED["Δ Edited before running"]
    NR -- reject --> RJ
    NR -- no answer in time --> EX["⧖ Expired"]
    RJ -. "override (only if policy allows, reason required)" .-> AP
    AP --> X{"Ran?"}
    ED --> X
    X -- yes --> DONE["● Executed"]
    X -- no --> NX["◆! Approved, not executed"]
```

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Checking: Run
    Checking --> Ready: Edit settings
    Checking --> Running: Run / Run anyway
    Checking --> CouldntStart: service down / invalid settings
    Running --> WaitingForReview: an action needs a person
    WaitingForReview --> Running: reviewed or expired
    Running --> Cancelled: Cancel
    WaitingForReview --> Cancelled: Cancel
    Running --> Stopped: system halted
    Running --> Completed: done, no faults
    Running --> CompletedWithErrors: done, ≥1 Unavailable or not executed
    Cancelled --> Ready
    Completed --> Ready
    CompletedWithErrors --> Ready
    Stopped --> Ready
    CouldntStart --> Ready
```

## Which components use which states

| # | Trust component | States it shows |
|---|---|---|
| 1 | Decision badge | Nine decision states (not Proposed, which is never a standalone badge). Glyph + label, pill shape |
| 2 | Decision timeline / audit trail | All decision states, each transition with actor and time; qualifiers inline; the run state as its header |
| 3 | Explanation card | Approved and Rejected (rule · limit · actual · margin), Held (reason), Edited (what changed), Approved, not executed (what failed). On Unavailable it shows what failed and **no rule rows**, so it can't look like a rejection |
| 4 | Review panel | Needs review (Approve · Edit before running · Reject), Expired (request again), Rejected (override, where allowed) |
| 5 | Tool-call card | Proposed (input), Executed (output, timing), Approved, not executed and Unavailable (error, timing, raw JSON) |
| 6 | Confidence indicator | Low confidence qualifier on Proposed, Needs review, Approved. Never on Unavailable |
| 7 | Data freshness indicator | Stale qualifier on any decision or value |
| 8 | Run status banner | All 9 run states |
| 9 | Outage state | Unavailable, Approved, not executed; runs Completed with errors, Stopped, Couldn't start |
| 10 | Before/after diff view | Needs review (what would change), Edited before running (proposed vs edited), Executed (before vs after) |
| 11 | Streaming progress | Running; rows arrive already in their state |
| 12 | Pre-flight check with one-click fixes | Checking; prevents avoidable Rejected and Couldn't start |
| 13 | Labelled metric tile | Simulated and Estimated qualifiers; counts by state ("Rejected 2", "Unavailable 9") |

## Colour roles (semantic names; values in `Foundations.md`)

| Role | States | Note |
|---|---|---|
| `status.neutral` | Proposed, Held, Expired; runs Checking, Cancelled, Completed | Quiet. Most of any screen |
| `status.attention` | Needs review; run Waiting for review | Asks for a person |
| `status.positive` | Approved, Edited before running, Executed | Muted. Never celebratory |
| `status.negative` | Rejected | A rule worked. Not the error colour |
| `status.fault` | Approved, not executed; runs Completed with errors, Stopped, Couldn't start | Something broke |
| `status.unavailable` | Unavailable | Distinct from neutral and fault; dashed stroke |
| `accent.live` | The pulse inside the Running square only | Ion blue. Ion is also used for focus, selection and links, never for a status or a button fill |

Each role needs 4.5:1 as text and 3:1 as a graphic on every surface, in both themes. The results are in `Tokens And Contrast.md`.

## Decisions

- **Proposed** appears only in the timeline and the tool-call card, never as a standalone badge.
- **Override** of an automated rejection is in v0.1, as a policy option that's off by default (see Override marker).
- **Flagged** is a qualifier tag, not a state.

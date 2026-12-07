# Countersign Principles

Countersign is for interfaces where automation makes decisions and AI copilots propose them. Every decision it shows can be read, checked and overridden.

These five principles come from what worked in the trading console (its Define principles, Decision State Model and Microcopy, 2026-12-01), generalised beyond trading. When two options both look right, the principle decides. Examples are fictional: a simulated strategy agent trading a synthetic ticker (ORBT), and an operations copilot for a fictional online shop.

---

## 1. Show the working

**A decision is only as trustworthy as the numbers behind it, so every decision shows its rule, limit, actual value and margin.**

This means we…
- never show "Rejected", "Approved" or "Low confidence" on its own. The explanation card always names the rule and the numbers, and lists rules that weren't checked as "not checked" rather than implying they passed;
- keep the raw record one click from any summary: the exact tool call, request and response, with timing and a copyable JSON view.

- **Trading:** "Rejected by Risk check · max trade size. $10,469 against a $10,000 limit, over by $469 (4.7%)." The row opens the raw request.
- **Copilot:** "Needs review · refund policy. $180.00 against a $100.00 auto-approve limit." The tool-call card shows the `refunds.issue` input the copilot drafted.

## 2. A failure is never a decision

**When a system fails, Countersign says so with its own shape, label and colour. Silence, timeouts and errors are never drawn as a "no".**

This means we…
- give outages their own state: the diamond family (`◇` Unavailable, `◆!` Approved, not executed). The rejection cross is never used for one, even when the system correctly fails closed;
- end a run that hit any fault as "Completed with errors" with a count, never as "Completed". Fault counts and rejection counts are always shown apart.

- **Trading:** the risk check times out from step 88. Nine steps show `◇` "Unavailable · no decision", the tile reads "Rejected 0 · Unavailable 9", and the banner says "Completed with errors".
- **Copilot:** the model returns malformed JSON for `email.send`. The card shows "Unavailable · no decision. The copilot's reply couldn't be read, so nothing was sent. This isn't a rejection." and offers Retry.

## 3. Nothing happens off the record

**Every step has a state, an actor and a time, and every value says where it came from, including "nothing happened" and "we don't know".**

This means we…
- give every step in the timeline a state and a one-line reason, including Held ("no action, already in a position"). A run with no actions explains why instead of showing an empty chart;
- label what isn't plain observed fact: `Simulated`, `Estimated`, `Stale · 14 min`, `Not logged`. A value that was never recorded is never shown as 0, a dash or a blank.

- **Trading:** a 500-step run with zero trades says "No trades. Risk check rejected all 3 BUY signals: each was over the $10,000 cap." Every tile carries `Simulated`.
- **Copilot:** the audit trail reads "Proposed by Ops copilot 14:02 → Edited by Sam Reyes 14:05 (refund $180.00 → $120.00) → Executed 14:05, 840 ms". The "customer lifetime value" tile is tagged `Estimated`, with the method one click away.

## 4. The person has the last word

**Automation proposes, and a person can always step in before it runs, change it, or stop it, and that choice is recorded as theirs.**

This means we…
- always offer the same three review actions in the same order: Approve, Edit before running, Reject. Edit shows a before/after diff, and the original proposal is kept;
- make anything still cancellable visibly cancellable until the moment it runs, and record overrides with the person, the time, the reason and the decision they overrode. The original rejection stays visible next to the override marker.

- **Trading:** an order over the review threshold waits as `◐` "Needs review". The reviewer cuts quantity from 80 to 60, and the timeline shows "Edited before running: quantity 80 → 60".
- **Copilot:** `db.migrate` on production waits for review. The panel shows the SQL diff, and Reject asks for an optional reason that's saved in the trail.

## 5. Quiet until it matters

**The surface stays monochrome and still, so the few things that carry meaning, the decisions, the faults and one ion-blue live signal, are impossible to miss.**

This means we…
- use colour as the third carrier of meaning, never the only one: every state has a shape, a label and a colour role. Ion blue is kept for focus, selection, links and the live "running" pulse, never for a status or a button fill;
- keep motion for three moments only: the countersign stroke drawing under a decision a person has approved, an audit line drawing to a new entry, a streaming row arriving. Everything else stays still, and reduced motion swaps all three for a fade or an instant change.

- **Trading:** during a run, the only moving, coloured thing is the ion pulse inside the Running square beside "Running · step 143 of 500". Numbers are Geist Mono with tabular figures. Gains and losses carry a true minus sign, not green and red.
- **Copilot:** a 40-row tool-call log is grey Geist Mono. The single `◐` "Needs review" row is the only one with a status colour, and it arrives once without fanfare. When Sam Reyes approves it, a short countersign stroke draws under the decision: the only motion that means "a person signed this".

---

## One line each

1. **Show the working:** rule, limit, actual, margin, every time.
2. **A failure is never a decision:** outages get their own shape and never look like a "no".
3. **Nothing happens off the record:** every step has a state, an actor, a time and a source.
4. **The person has the last word:** approve, edit or reject before it runs, on the record.
5. **Quiet until it matters:** monochrome and still, so decisions and faults stand out.

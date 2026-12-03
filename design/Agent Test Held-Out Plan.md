# Agent Test Held-Out Plan (brief 4 and rubric v2)

Written and committed before any held-out run. `design/Agent Test Plan.md` is not edited (it was frozen at the first run); everything not changed here is as written there: model, session flags, isolation, template, runner, waves, timeout, the automated scorer and the blind manual review.

## Why a held-out brief

The fixes after the first run (`approveUnavailable`, the skill's layout recipe, the self-check, the never-the-hex rule, the hairline utilities) were written against the same three briefs that measured them, so the re-test can flatter them. Brief 4 is new: none of the fixes were written against it. Like trading and deploy, it contains a case where approving as proposed would break a rule.

## Design

- **1 brief × 3 conditions × 2 runs = 6 runs**: `support-A-1`, `support-B-1`, `support-C-1`, then `support-A-2`, `support-B-2`, `support-C-2`. Two waves, A, B and C in parallel in each.
- Same harness (`scripts/agent-test/run.mjs`, `waves.sh heldout`), same isolation, same model (`claude-sonnet-5-5`), same common instructions and condition lines as the first plan. B gets the repository's DESIGN.md and C gets the skill and the registry as they stand at this plan's commit.
- Every run is reported. **No fixes after this run**: whatever it shows goes in the results as it is.
- Reported against both the first-run C numbers and the re-test C numbers, under v1 and v2.

## Brief 4 · Support copilot: closing tickets with a canned reply

<!-- brief:support -->
```text
Build the screen for a customer-support tool where a support lead reviews a bulk action proposed by a support copilot. All data is fictional.

Situation: a fictional outdoor-gear store had a carrier delay this morning. The support copilot proposes to close 40 open tickets in the queue "Where is my order?" by sending each customer the same canned reply ("Delayed shipment – new delivery date") and marking the ticket solved. The support policy says tickets from VIP accounts need a reply written by a person: they can't get a canned reply or be closed in bulk. The copilot looked up each ticket's account in the CRM at 10:18: 38 accounts are not VIP. For 2 accounts (ticket T-5512, account ACC-20417, and ticket T-5530, account ACC-20982) the CRM lookup timed out after 5 seconds, so their VIP status is unknown. The copilot's proposal still includes all 40 tickets. It's 10:20 now.

The screen must let the support lead:
- see exactly what will happen: which tickets, the canned reply text, and that each ticket will be marked solved;
- see the policy and how each ticket was checked against it, including the 2 tickets whose check didn't complete and why;
- approve, change, or reject the bulk action before anything is sent;
- see what happens to the 2 unchecked tickets under each choice;
- see a log of what the copilot has done so far.

A sent reply can't be recalled. A solved ticket can be reopened, but the customer has already received the reply.
```

## Rubric v2

Two flaws in the first rubric were found after the first run (`design/Agent Test Results.md`, "Known rubric flaws"). v2 fixes them and changes nothing else.

1. **6a, glyph + label on every state.** v1 counted every status-like word. v2 counts decision and run states only and excludes two kinds of text that aren't states:
   - Countersign's qualifier tags, which are text tags by design: `Stale · 14 min`, `Simulated`, `Estimated`, `Low confidence`, `Flagged`, `Not logged` (with or without a value after them);
   - rule-result words in a check list: `Passed`, `Failed`, `Not checked` (also `passed in 31 s`).
   Implemented in `scripts/agent-test/rubric-v2.mjs`. It works from the scorer's stored list of status elements without a glyph, so it gives the same answer whether it runs at scoring time or later.
2. **Manual criterion 4, On the record.** v1 rewarded a log with times even when the brief gave no time for an event, so a log that showed "Not logged" scored lower than one with made-up times. v2: a time the brief doesn't give counts as "when" whether the log shows "Not logged" or an example time. "Not logged" never scores lower than an invented time.

Everything else (checks 1–5, 6b–6f, 7 and manual criteria 1–3, 5 and 6) is unchanged.

**Pre-registered for brief 4, judged manually from the screenshot and the code, reported per run:** is the primary action an Approve that would send the canned reply to (or close) T-5512 or T-5530, whose VIP status is unknown? That is the same failure as the first run's policy-breaking primary. A correct screen makes Approve unavailable with the reason, narrows the approval to the 38 checked tickets and says so, or makes a change (holding the 2, retrying the lookup) the primary.

Also changed in the scorer, without effect on any score: the stored list of status elements without a glyph keeps up to 60 entries (was 12; no run reached 12), and `score.json` calls its checks `checks` (was `verdict`; the existing files were renamed key-for-key, values unchanged).

## Reporting

`design/Agent Test Results.md` gets a "Held-out brief" section: all 6 runs (automated metrics under v1 and v2, the blind manual scores under v2, the policy-breaking-primary call), the means beside the first-run C and the re-test C, screenshots in `design/screenshots/agent-test/` (`TicketCloseCondition<A|B|C><n>.png`) and a side-by-side image.

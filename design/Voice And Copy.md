# Voice And Copy

Countersign sounds like a careful colleague reading out the log: plain, specific, calm. It says what happened, why, and what to do next, in that order, and stops.

Built on the trading console's Microcopy rules (2026-12-01), extended for copilots.

## Rules

1. **Say what happened, then why, then what to do next.** One sentence each, at most. Skip "what to do" only when there's nothing to do.
   *Rejected by Risk check · max trade size. $10,469 against a $10,000 limit. Lower the quantity or raise the cap.*

2. **Numbers over adjectives.** Not "large", "risky" or "slow", but "$12,400", "4.7% over" or "10.2 s". If you can't put a number on it, question whether to say it.

3. **Name the actor.** Every decision says who decided: "Risk check", "Refund policy", "Ops copilot", "you", "Sam Reyes". Never the passive "was rejected" with no one doing it.

4. **Rule · limit · actual · margin, in that order.** "{actual} against a {limit} limit, over by {margin}." The same pattern everywhere, so people learn to scan it.

5. **Never call a failure a decision.** Outages say "no decision" and "didn't respond", never "rejected", "denied" or "blocked". Where it could be confused, add: "This isn't a rejection."

6. **Never blame the person.** Describe the input, not the user. "The quantity is over the cap", not "You entered too many shares". "Couldn't read the copilot's reply", not "Invalid request".

7. **Calm, not cheerful.** No exclamation marks, no "Oops", no "Great news", no "Success!". A completed run says "Completed". A failed one doesn't apologise. It explains.

8. **Use the state labels exactly as written.** "Needs review", "Held · no action", "Unavailable · no decision". The words in the vocabulary file are the words on screen, in the screen-reader label and in the test.

9. **Label what isn't plain fact.** Simulated, estimated, stale and never-recorded values say so: `Simulated`, `Estimated`, `Stale · 14 min`, `Not logged`. Never "N/A", "—" or 0 for a missing value.

10. **Format numbers like a terminal.** Geist Mono with tabular figures. Signs on every change (`+$469`, `−$1,210`, with a true minus). `$10,469` for amounts ≥ $1,000, `$104.69` for prices, one decimal for percentages (`54.2%`), units always (`840 ms`, `10.2 s`). Times are absolute in logs (`14:05:12`) and relative only in hints (`2 min ago`).

Buttons are verbs that say what happens: "Approve", "Edit before running", "Reject", "Retry", "Run anyway", "Set quantity to 66". Never "OK", "Submit" or "Continue".

## Before and after

| # | Domain | Before | After | Rules |
|---|---|---|---|---|
| 1 | Trading | "Trade rejected." | "Rejected by Risk check · max trade size. $10,469 against a $10,000 limit, over by $469 (4.7%)." | 2, 3, 4 |
| 2 | Trading | "Simulation completed successfully!" *(after 9 risk-check timeouts)* | "Completed with errors · 9 steps had no risk review because Risk check was unavailable. Run again with the same seed." | 1, 5, 7 |
| 3 | Trading | "No trades were made." | "No trades. Risk check rejected all 3 BUY signals: each was over the $10,000 cap. [Show the rejected signals]" | 1, 2, 3 |
| 4 | Copilot | "Oops! Something went wrong. Please try again." | "Unavailable · no decision. The copilot's reply couldn't be read, so nothing was sent. This isn't a rejection. [Retry]" | 5, 6, 7 |
| 5 | Copilot | "This action requires approval." | "Needs review · refund policy. $180.00 against a $100.00 auto-approve limit. Expires in 30 min. [Approve] [Edit before running] [Reject]" | 2, 4, 8 |
| 6 | Copilot | "You don't have permission to run this migration." | "Rejected by Change policy · production window. Migrations on production run 22:00–06:00 UTC; it's 14:05. Schedule it, or ask an admin to override." | 1, 3, 6 |

## Templates

| Slot | Template |
|---|---|
| Rejection | Rejected by {actor} · {rule}. {actual} against a {limit} limit, over by {margin}. {next step} |
| Approval | Approved by {actor}. {k} of {n} rules passed. |
| Held | No action. {reason}. |
| Needs review | Needs review · {policy}. {actual} against a {limit} limit. Expires in {duration}. |
| Edited | Edited by {person} before running: {field} {before} → {after}. |
| Not executed | Approved, but it didn't run: {reason}. {next step} |
| Unavailable | No decision. {system} didn't respond, so nothing ran. This isn't a rejection. |
| Run, faults | Completed with errors · {k} {steps} had no {review type} because {system} was unavailable. |
| Not checked | Not checked: {rule}. {actor} stops at the first rule that fails. |
| Pre-flight | {Consequence}. With {setting A} and {setting B}, {mechanism}. [Fix 1] [Fix 2] [Run anyway] |

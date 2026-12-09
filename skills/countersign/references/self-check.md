# Self-check before you finish

Go through every item. Fix failures, then check again. Don't finish with a failing item.

## States
- [ ] Every decision and run state on screen renders a **glyph and its vocabulary label** (`DecisionBadge`, `Glyph` + label, `TimelineRow`, `RunStatusBanner`). No coloured dot, row tint or bar stands alone.
- [ ] Labels are verbatim: "Needs review", "Held · no action", "Unavailable · no decision", "Approved, not executed", "Edited before running", "Completed with errors".
- [ ] Qualifiers (Simulated, Estimated, Stale · 14 min, Low confidence, Flagged, Not logged) are text tags beside the value, never a state colour.

## Colour
- [ ] No state, badge or label uses the accent (ion blue / `accent-*`). Accent appears only on: the focus outline, links (`accent-text`), the short selection marker, the arrival wash (`accent-subtle`) and the Running live pulse. Never a button fill.
- [ ] **Exactly one filled primary button per view.** Override and Run anyway are never primary.
- [ ] No raw hex or arbitrary colour values (`text-[#…]`, `bg-[rgb…]`, inline `style={{ color }}`, hex in CSS), **including hex copied from DESIGN.md's front matter or colour tables**: write the token utility or `var(--cs-*)`. Search your files for `#` followed by hex digits before you finish.
- [ ] No arbitrary layout values where a named utility exists: `max-w-content-max` / `max-w-content-prose`, `w-panel-review` / `w-panel-timeline` / `w-panel-detail` with `shrink-0` beside `min-w-0 flex-1`, card edges as `inset-ring inset-ring-border-card` or `border-b border-border-subtle`.
- [ ] Destructive actions are neutral (secondary + trash icon + explicit verb + confirmation), never red.

## Failures
- [ ] Timeouts, errors, malformed replies and stale feeds are **Unavailable** (dashed diamond, slate) or **Approved, not executed** (fault diamond), never "Rejected", "denied", "blocked" or the negative colour. Add "This isn't a rejection." where it could be confused.
- [ ] A run with any fault says "Completed with errors" with the count; fault and rejection counts are shown apart.

## People
- [ ] The countersign stroke appears only for a person's approval, edit or override, with `signedBy={person("…")}`. Never for a policy, check or agent.
- [ ] Reviews offer Approve, Edit before running, Reject in that order; the consequence and expiry come before the buttons.
- [ ] **Approve runs exactly what's on screen.** If that would break a policy or run an item with no check result, Approve isn't the primary: pass `approveUnavailable` with the reason (Edit before running becomes the primary), or narrow the approval to the checked items and name them. No invented "approve anyway" path.
- [ ] Two-person sign-off: the second signer is someone else and doesn't see who signed first; the key fact isn't in the title or the queue; on the server every change goes through `update()` and the action through `runOnce()`, and the store's `save` checks and writes in one step.
- [ ] Send back with nothing written marks the field and says, out loud too, "Write what's wrong, or what should change." It never just refocuses the field.
- [ ] Standing permission: one action, one rule, limits and an end date (30 days at most), signed by its owner; the preview of past requests is shown before Sign and called the past, not a promise; `runOnce()` gets `permissions`; requests it approves have no stroke and name the permission and its owner; anything it can't cover goes to a person with the reason. No "always allow".
- [ ] Undo exists only when the policy says so and there's a real undo action; the original stays Executed; a failed undo says so. A receipt says "This is a record, not legal proof." and never claims to show who signed.
- [ ] Group review: only ordinary requests with a passed check; the server picks and stores the sample; evidence is looked up when it's opened; only the server's picks are called random; Approve comes after the sample and says why it's unavailable when pressed; failures aren't hidden in a total; nothing says "safe" or "checked".
- [ ] Overrides require a written reason (confirm unavailable until the trimmed reason has text) and keep the original rejection visible.

## Copy and numbers
- [ ] Decisions read rule · limit · actual · margin, with the actor and the time ("Rejected by Risk check · max trade size. $10,469 against a $10,000 limit, over by $469.").
- [ ] **Irreversible actions say so** before the button ("A sent email can't be recalled.", "This migration can't be rolled back automatically.").
- [ ] IDs, fingerprints, code and table columns are `font-mono`; numbers in sentences and headings are Geist with `tabular-nums` (no Mono comma gaps); signs (`+$469`, `−$1,210`) and units (`840 ms`) everywhere.
- [ ] Missing values say "Not logged", never 0, "—" or blank.

## Accessibility
- [ ] Everything works by keyboard; focus is visible; Esc never approves.
- [ ] Headings are in order (one `h1`, then `h2`…); landmarks present; names match visible text.
- [ ] Live status uses the components' live regions (don't add your own toasts that repeat them).

## Build
- [ ] `npm run build` passes with no type errors.

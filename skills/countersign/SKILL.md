---
name: countersign
description: Build interfaces where automation or an AI agent proposes or makes decisions and a person reviews, approves, edits, rejects or overrides them (review queues, approval flows, audit trails, agent tool calls, run status, outages, pre-flight checks), using the Countersign design system and its @countersign shadcn registry components. Use whenever a screen shows decisions, agent actions, approvals or automated runs.
---

# Countersign

Countersign is a design system for trust UIs: every decision shows its working, failures never look like decisions, and a person has the last word. Build from the `@countersign` registry components; don't hand-roll badges, timelines or review panels.

## Workflow

1. **Read** `references/DESIGN.md` (tokens, the decision-state vocabulary, rules) and skim `references/components.md` (props and install commands).
2. **Map the brief to states.** Name every decision state (vocabulary labels, verbatim), run state, actor and qualifier the screen needs. If something failed or timed out, it's Unavailable or Approved, not executed, never Rejected.
3. **Pick a recipe** from `references/patterns.md` (review and approve, override with a reason, outage, explanation, streaming run, pre-flight, irreversible actions).
4. **Install** what you use: `npx shadcn@latest add @countersign/<item>` (registry dependencies come automatically). Import `styles/countersign.css` after Tailwind in the global CSS.
5. **Build** with the components and Tailwind utilities from the tokens (`bg-surface-raised`, `text-text-secondary`, `text-status-negative-fg`, `font-mono`). No raw hex and no arbitrary values where a named utility exists (`max-w-content-max`, `w-panel-review`, `inset-ring inset-ring-border-card`).
6. **Run `references/self-check.md`** before you finish, and fix anything that fails. Then build the app.

## Non-negotiables

- Every state: glyph + vocabulary label (never colour alone).
- Ion blue (accent) is never a status and never a button fill. One filled primary per view.
- A surface gets a fill or a hairline, not both, and never more than two visible containers deep. Badges and tags have no outline.
- An outage is never worded or coloured as a rejection.
- The countersign stroke is for a person only (`signedBy` takes a `HumanActor`).
- IDs, fingerprints, code and table columns in Geist Mono (`font-mono`). Numbers, money and times inside sentences stay in Geist with `tabular-nums` (`mixed()` does both). Signs and units always.
- Irreversible actions say so before the button.
- Permanent or large actions, or ones that need two people: `@countersign/sign-off-panel`, with `update()` for every change and `runOnce()` for the action, from `@countersign/review`, on the server. With the AI SDK, wrap the tool in `guarded()` from `@countersign/review-ai-sdk`.
- Many small requests that passed the same rule: `@countersign/group-review-panel` with `openGroup()`, `signGroup()` and `runGroup()` from `@countersign/review-group`, on the server. The random sample is for noticing a wrong rule; never call a group safe or checked, and say "your answers fit the rule", not "they fit the rule". A queue: `@countersign/review-desk`.
- Let an agent stop asking for one kind of small, undoable action: `@countersign/permission-panel` with `@countersign/review-permission`. One action that passed one rule, limits and an end date at most 30 days away, signed once by its owner; replay it on past requests with `previewPermission()` first. Pass `permissions: permissionsIn(store)` to `runOnce()`, so the limits are checked as each request runs. Requests it approves get no stroke: "Approved by the permission {title}, owned by {owner}". Never "always allow".
- Undo only when the policy has `undo: { minutes }` and your app has a real undo action: `undo()` and `undoView()` from `@countersign/review-undo`, `undo` and `onUndo` on the Sign-off panel. A receipt: `receiptOf()` and `@countersign/receipt`; say "This is a record, not legal proof." With LangGraph: `waitForPeople()` from `@countersign/review-langgraph` in a node of its own, nothing before it.
- The app has its own shadcn theme: add `@countersign/app-theme`, import `countersign-theme.css` after `countersign.css`, and run `node scripts/countersign-contrast.mjs <globals.css>`.
- Approve runs exactly what's on screen: if that breaks a policy or runs something unchecked, Approve is unavailable with the reason (`approveUnavailable`) and Edit before running is the primary.

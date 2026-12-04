# Case study draft: Countersign (for moncef.co)

Draft for review. Not published. Every claim has its source in the repository in brackets; anything without one was cut. No users, adoption or usage numbers: there are none yet.

## One line

Countersign is an open-source design system for interfaces where automation makes decisions and AI agents propose them, and a person can read, check and override every one. [README.md]

## The problem

Automation and AI agents now take actions that someone is accountable for: a refund, a trade, a production migration, a bulk email. The screens around those actions tend to fail in the same ways:
- a bare "Rejected" or "Low confidence" with no rule or numbers behind it;
- a timeout drawn as a "no", so a system failure reads like a decision;
- actions with no record of who did what, and when;
- an approve button that runs more than the person actually checked. [design/Countersign Principles.md]

The principles come from my earlier trading console project (its decision-state model and microcopy), generalised so the same states work for an AI copilot. [design/Countersign Principles.md, design/Decision State Vocabulary.md]

## Principles

1. **Show the working:** rule, limit, actual value, margin.
2. **A failure is never a decision:** outages get their own shape (a diamond), label ("Unavailable · no decision") and colour.
3. **Nothing happens off the record:** a state, an actor and a time on every step; "Not logged" when a value was never recorded.
4. **The person has the last word:** Approve, Edit before running, Reject, before anything runs. The countersign stroke, the system's one signature motion, is drawn only for a person: `signedBy` accepts only a `HumanActor`, so passing a policy or an agent is a type error.
5. **Quiet until it matters:** colour is the third carrier of meaning after shape and label, and the accent is never a status.
[design/Countersign Principles.md, registry/countersign/lib/decision.ts, tests/types/human-only.tsx]

## Figma → code → DESIGN.md → agent test

**Figma.** Foundations as Figma variables (colour in two themes, density, elevation), a glyph set for decision, fault and run states, and the component library. [design/Foundations.md, design/Progress Log.md]

**Code.** 24 React components (12 core, 12 trust) as a shadcn registry, so teams copy the source and own it. Tokens are generated from the Figma variables snapshot, and a check fails if code and Figma drift. 194 contrast pairs pass in both themes. [README.md, registry/countersign/ui/, scripts/tokens/parity.mjs, design/Tokens And Contrast.md]

**Parity.** 52 sheets compare every component and both demos, Figma beside code, in both themes. When they disagreed, whichever matched the foundations won, and every case is logged. [design/Code Parity.md]

**Tests.** `npm run check` runs token parity, contrast, the DESIGN.md drift check, typecheck, lint, 138 unit and principle tests, the production build and 175 Playwright tests: keyboard, demo flows, reduced motion, axe on every page in both themes, no horizontal scroll at 390 px. [README.md, design/Progress Log.md]

**DESIGN.md and a Claude skill.** The system describes itself in DESIGN.md, generated from the tokens, the decision model and the component catalogue, so it can't drift. Google's `@google/design.md` linter reports 0 errors; I fixed what it found and wrote down where I disagree. A Claude skill adds a workflow, recipes and a self-check list. [DESIGN.md, design/DESIGN.md Lint.md, skills/countersign/SKILL.md]

**Agent test.** Does a coding agent build a better trust UI with Countersign? Same brief, same model, a fresh app per run, three conditions: A the brief only, B plus DESIGN.md, C plus the skill and the registry. I committed the plan and rubric before the first run. [design/Agent Test Plan.md, design/Agent Test Results.md]

## Where it failed, and the fix

The first run (18 runs) showed what Countersign does well: no axe violations in any C app, against violations in 3 of 6 A apps; no raw colour values; every number in Mono. [design/Agent Test Results.md]

It also showed the kit making one decision worse. On the two briefs where approving as proposed broke a rule (a migration outside its change window, an order with no risk-check result), 3 of 4 C runs made Approve the primary button: it would have run the change anyway. The A and B runs got all 4 right. The review panel had a fixed Approve primary, and a component encodes a wrong default more firmly than prose does. [design/Agent Test Results.md]

The fix went into the component API, not just the docs: `approveUnavailable` keeps Approve in its place but makes it unavailable, with the reason on screen, and Edit before running becomes the primary. I added the same state to Figma and the rule to DESIGN.md and the skill. In a re-test of C, 0 of 4 runs got it wrong. [registry/countersign/ui/review-panel.tsx, design/Code Parity.md, design/Agent Test Results.md]

The fix was written against the same briefs that measured it, so I wrote a held-out brief, again with a rule that approving as proposed would break, and committed it before running. 0 of 6 runs in any condition made the policy-breaking action the primary, and B did as well as C or better. C didn't repeat the error on the new brief, but neither did A or B, so the held-out run can't credit the fix. It does confirm the honest reading: with a detailed brief, a strong model gets the decision right. Countersign's measurable value is consistency, accessibility and restraint. [design/Agent Test Held-Out Plan.md, design/Agent Test Results.md]

Also reported as they happened: an invalid first launch (a shell bug), kept and not scored; two rubric flaws found after the first run, listed with a post-hoc sensitivity table rather than rescored; one manual reviewer from the same model family, scoring blind. [design/Agent Test Results.md, design/agent-test/README.md]

## What's next

- Publish the repository, the docs site and the registry (names checked free: GitHub, vercel.app, npm). [design/Name And Availability.md, design/Progress Log.md]
- v0.2: toast region, stacked list for narrow screens, section header. [design/Progress Log.md]
- A next round of the agent test: split the raw-hex metric into token declarations and component code, and run more briefs and more runs per condition. [design/Agent Test Results.md]

## Images to use

- design/screenshots/demos-code/CopilotDemoDark1440.png: the copilot review queue demo
- design/screenshots/agent-test/DeployMigrationBeforeAfter2.png: Approve to run now → Approve unavailable, Edit before running primary
- design/screenshots/parity/ReviewPanelParityDark.png: Figma beside code
- design/Recording/CopilotOverrideFlow.mp4: the override flow

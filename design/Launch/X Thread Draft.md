# X thread draft (7 posts)

Draft, not posted. Sources in brackets after each post (not part of the post).

**1/**
I built Countersign: an open-source design system for screens where automation decides or an AI agent proposes, and a person can read, check and override every decision.
Figma library, 24 React components as a shadcn registry, MIT.
[README.md]

**2/**
Five rules carry it:
• show the working (rule, limit, actual, margin)
• a failure is never a decision: a timeout isn't "Rejected"
• nothing off the record
• the person has the last word
• quiet until it matters
[design/Countersign Principles.md]

**3/**
The signature: a countersign stroke, drawn only when a person signs off. In code `signedBy` takes a `HumanActor`, so signing as a policy or an agent doesn't compile.
[registry/countersign/lib/decision.ts, tests/types/human-only.tsx]

**4/**
It also describes itself to coding agents: a generated DESIGN.md (0 errors in Google's design.md linter) and a Claude skill.
So I tested it. Same brief, same model, fresh app: brief only vs + DESIGN.md vs + skill and registry. Plan committed before the first run.
[DESIGN.md, design/DESIGN.md Lint.md, design/Agent Test Plan.md]

**5/**
Good: 0 axe violations in every app built with the kit (3 of 6 brief-only apps in run 1 had some), no raw colours, numbers in mono.
Bad: in 3 of 4 runs where approving as proposed broke a rule, the kit's review panel made that Approve the main button.
[design/Agent Test Results.md]

**6/**
The fix went into the component, not just the docs: `approveUnavailable` keeps Approve in place but unavailable, with the reason on screen, and "Edit before running" becomes the main action.
Re-test: 0 of 4. A new held-out brief: 0 of 6, in every condition.
[registry/countersign/ui/review-panel.tsx, design/Agent Test Results.md]

**7/**
Honest reading: with a detailed brief a strong model already gets the facts and the decision right. The kit's value is consistency, accessibility and restraint.
Every run, the caveats and the rubric flaws are in the repo. [link]
[design/Agent Test Results.md]

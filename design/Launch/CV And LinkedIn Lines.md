# CV and LinkedIn lines (drafts)

Three options. Each claim traces to a file in the repository (in brackets, not part of the line).

1. Designed and built Countersign, an open-source design system for interfaces where AI agents propose actions and a person approves them: Figma library, 24 React components as a shadcn registry, and a DESIGN.md and Claude skill for coding agents, checked by 138 unit and 175 end-to-end tests including axe in both themes.
   [README.md, design/Progress Log.md]

2. Ran a test of whether coding agents build safer approval screens with the design system, with the plan and scoring committed before the first run. It found the system's review panel pushed agents toward a policy-breaking Approve in 3 of 4 runs. I fixed the component API; the re-test had 0 of 4 such cases, and on a new held-out brief no condition made that error.
   [design/Agent Test Plan.md, design/Agent Test Results.md, registry/countersign/ui/review-panel.tsx]

3. Turned the decision model from my trading console into a system: 5 principles, a decision-state vocabulary with its own glyphs, generated tokens kept in parity with Figma variables (194 contrast pairs passing in two themes), and 52 Figma-to-code parity sheets.
   [design/Countersign Principles.md, design/Decision State Vocabulary.md, design/Tokens And Contrast.md, design/Code Parity.md]

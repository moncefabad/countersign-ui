<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/CountersignWhite.svg">
    <img src="public/brand/CountersignBlack.svg" alt="Countersign" width="320">
  </picture>
</h1>

An open-source design system for reviewing what AI agents do.

<p>
<a href="https://countersign.moncef.co/demos/copilot">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="design/Recording/ReviewPanelApprove.png">
    <img src="design/Recording/ReviewPanelApprove.gif" alt="The review panel: an agent proposes a $240 refund, a person presses Approve, a signature draws under “Approved by Sam Reyes”, and the refund runs. Fictional data." width="440">
  </picture>
</a>
</p>

When a person approves an agent's action, a signature draws under their name. Agents and policies can't have one: in code, signing as anything but a person is a type error. It's a rule for the interface, not cryptography or a security control.

**Live demos:** [copilot review queue](https://countersign.moncef.co/demos/copilot), [trading run](https://countersign.moncef.co/demos/trading), [two-person payment](https://countersign.moncef.co/demos/payment), [14 refunds](https://countersign.moncef.co/demos/refunds) and [review desk](https://countersign.moncef.co/demos/desk) · [Docs](https://countersign.moncef.co) · [Agent test results](design/Agent%20Test%20Results.md)

## Install

You need React 19, Tailwind CSS v4 and a project set up for [shadcn](https://ui.shadcn.com). Components are copied into your project as source you own.

1. Add the registry to `components.json`:

   ```json
   {
     "registries": {
       "@countersign": "https://countersign.moncef.co/r/{name}.json"
     }
   }
   ```

2. Install the review panel:

   ```sh
   npx shadcn@latest add @countersign/review-panel
   ```

3. Import the styles after Tailwind in `app/globals.css`:

   ```css
   @import "tailwindcss";
   @import "../styles/countersign.css";
   ```

4. Use it:

   ```tsx
   "use client";
   import { useState } from "react";
   import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
   import { person } from "@/lib/decision";

   export default function Page() {
     const [state, setState] = useState<ReviewState>("needs-review");
     return (
       <ReviewPanel
         state={state}
         actor="Ops copilot"
         time="14:05:10"
         title="Send refund of $240 to order #4821"
         explanation="$240.00 against a $100.00 auto-approve limit."
         signedBy={person("Sam Reyes")}
         signedAt="14:05:14"
         onApprove={() => setState("approved")}
       />
     );
   }
   ```

- **Fonts:** load Geist and Geist Mono for the intended look. Without them, you get system fonts.
- **Theme:** it follows the operating system. If your app is always light, set `data-theme="light"` on `<html>`. To use your own shadcn colours, corners and fonts, see [your app's theme](https://countersign.moncef.co/your-theme).

[Getting started](https://countersign.moncef.co/getting-started) covers the rest. For payments and other permanent actions, see [two-person sign-off](https://countersign.moncef.co/sign-off). For many small ones at once, see [group review](https://countersign.moncef.co/group-review).

## Principles

1. **Show the working.** Every decision shows its rule, limit, actual value and margin.
2. **A failure is never a decision.** A timeout says "Unavailable", never "Rejected".
3. **Nothing happens off the record.** Every step has a state, an actor and a time.
4. **The person has the last word.** Approve, edit or reject before anything runs.
5. **Quiet until it matters.** Monochrome and still, so decisions and faults stand out.

## Does it help coding agents?

One model built the same briefs three ways: alone, with DESIGN.md, and with the skill and components. Runs with the full kit had no axe violations, but its first version made one decision worse: in 3 of 4 runs where approving would break a rule, the main button was still Approve. I fixed the review panel and the repeat runs got it right; in a later round with a new brief every setup did, so that round can't credit the fix. It was a small test (30 scored runs, with an AI reviewer), and the [full results](design/Agent%20Test%20Results.md) list every run and caveat.

## For AI agents

- [DESIGN.md](DESIGN.md): the whole system in one file.
- [The Claude skill](skills/countersign/SKILL.md): a workflow, recipes and a self-check.

## Status

v0.4.2, not on npm. All example data is fictional. To work on it, see [CONTRIBUTING.md](CONTRIBUTING.md).

Licence: [MIT](LICENSE), with [third-party notices](THIRD%20PARTY%20NOTICES.md).

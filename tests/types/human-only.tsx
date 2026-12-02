// Type test: countersigning is human-only. `npm run typecheck` compiles this file. Each line under an
// expect-error directive must be a type error; if any of them ever compiled, TypeScript would report the
// directive as unused and the typecheck would fail.
import { CountersignStroke } from "@/registry/countersign/ui/countersign-stroke";
import { ReviewPanel } from "@/registry/countersign/ui/review-panel";
import type { TimelineEntry } from "@/registry/countersign/ui/decision-timeline";
import { agent, check, person, system } from "@/registry/countersign/lib/decision";

export const ok = [
  <CountersignStroke key="1" signedBy={person("Sam Reyes")} signedAt="14:05:12" />,
  <CountersignStroke key="2" signedBy={{ kind: "person", name: "Sam Reyes" }} signedAt="14:05:12" />,
];

export const notOk = [
  // @ts-expect-error an agent can't countersign
  <CountersignStroke key="a" signedBy={agent("Ops copilot")} signedAt="14:05:12" />,
  // @ts-expect-error an automated check can't countersign
  <CountersignStroke key="c" signedBy={check("Risk check")} signedAt="14:05:12" />,
  // @ts-expect-error a system can't countersign
  <CountersignStroke key="s" signedBy={system("Simulator")} signedAt="14:05:12" />,
  // @ts-expect-error a bare name isn't an actor
  <CountersignStroke key="n" signedBy="Sam Reyes" signedAt="14:05:12" />,
  // @ts-expect-error the review panel's signer is human-only too
  <ReviewPanel key="r" state="approved" actor="Ops copilot" time="14:02:11" title="t" explanation="e" signedBy={agent("Ops copilot")} signedAt="14:05:12" />,
];

// @ts-expect-error a countersigned timeline row needs a person
export const row: TimelineEntry = { id: "x", kind: "countersigned", signedBy: check("Refund policy") };
// @ts-expect-error an override row needs a person
export const overrideRow: TimelineEntry = { id: "y", kind: "override", signedBy: agent("Strategy agent"), overriddenActor: "Risk check", original: "Rejected", reason: "r" };

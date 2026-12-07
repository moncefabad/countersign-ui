// Type test: only a person with an id can sign. `npm run typecheck` compiles this file; each line under an expect-error
// directive must be a type error, or TypeScript reports the directive as unused and the typecheck fails.
import type { DecisionState } from "@/registry/countersign/lib/decision";
import { agent, check } from "@/registry/countersign/lib/decision";
import type { Signer } from "@/registry/countersign/lib/review";

export const ok: Signer = { kind: "person", name: "Sam Reyes", id: "u-sam" };
// @ts-expect-error an agent can't be a signer
export const agentSigner: Signer = { ...agent("Payables agent"), id: "a" };
// @ts-expect-error a check can't be a signer
export const checkSigner: Signer = { ...check("Payment policy"), id: "c" };
// @ts-expect-error a signer needs an id, so two people can be told apart
export const noId: Signer = { kind: "person", name: "Sam Reyes" };

// A v0.1 app that maps all ten states must still compile after an update: Sent back isn't part of DecisionState yet.
export const v01: Record<DecisionState, true> = { proposed: true, "needs-review": true, approved: true, edited: true, rejected: true, held: true, executed: true, expired: true, "not-executed": true, unavailable: true };

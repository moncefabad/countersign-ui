/*
 * The Countersign decision model: states, labels, colour roles and actors, from
 * design/Decision State Vocabulary.md. Components, tests and copy all read from here, so the words on
 * screen, in the screen-reader label and in the test are the same words.
 */

// ---------- Actors ----------

/** A person. The only actor who can countersign. */
export type HumanActor = { readonly kind: "person"; readonly name: string; readonly id?: string };
/** An AI agent or copilot that proposes actions ("Ops copilot", "Strategy agent"). */
export type AgentActor = { readonly kind: "agent"; readonly name: string; readonly id?: string };
/** An automated check or policy that decides ("Risk check", "Refund policy"). */
export type CheckActor = { readonly kind: "check"; readonly name: string; readonly id?: string };
/** A system that runs or fails ("Simulator", "refunds.issue"). */
export type SystemActor = { readonly kind: "system"; readonly name: string; readonly id?: string };
export type Actor = HumanActor | AgentActor | CheckActor | SystemActor;

export const person = (name: string, id?: string): HumanActor => ({ kind: "person", name, id });
export const agent = (name: string, id?: string): AgentActor => ({ kind: "agent", name, id });
export const check = (name: string, id?: string): CheckActor => ({ kind: "check", name, id });
export const system = (name: string, id?: string): SystemActor => ({ kind: "system", name, id });

/** Runtime guard for JavaScript callers, who don't get the type error. */
export function isHuman(actor: unknown): actor is HumanActor {
  return typeof actor === "object" && actor !== null && (actor as Actor).kind === "person" && typeof (actor as Actor).name === "string";
}

// ---------- Decision states ----------

export const DECISION_STATES = ["proposed", "needs-review", "approved", "edited", "rejected", "held", "executed", "expired", "not-executed", "unavailable"] as const;
export type DecisionState = (typeof DECISION_STATES)[number];

export type StatusRole = "neutral" | "attention" | "positive" | "negative" | "fault" | "unavailable";

export const DECISION: Record<DecisionState, { label: string; role: StatusRole }> = {
  proposed: { label: "Proposed", role: "neutral" },
  "needs-review": { label: "Needs review", role: "attention" },
  approved: { label: "Approved", role: "positive" },
  edited: { label: "Edited before running", role: "positive" },
  rejected: { label: "Rejected", role: "negative" },
  held: { label: "Held · no action", role: "neutral" },
  executed: { label: "Executed", role: "positive" },
  expired: { label: "Expired", role: "neutral" },
  "not-executed": { label: "Approved, not executed", role: "fault" },
  unavailable: { label: "Unavailable · no decision", role: "unavailable" },
};

// ---------- Run states ----------

export const RUN_STATES = ["ready", "checking", "running", "waiting", "cancelled", "completed", "completed-errors", "stopped", "couldnt-start"] as const;
export type RunState = (typeof RUN_STATES)[number];

export const RUN: Record<RunState, { label: string; role: StatusRole | "none"; fault: boolean }> = {
  ready: { label: "Ready", role: "none", fault: false },
  checking: { label: "Checking", role: "neutral", fault: false },
  running: { label: "Running", role: "neutral", fault: false },
  waiting: { label: "Waiting for review", role: "attention", fault: false },
  cancelled: { label: "Cancelled", role: "neutral", fault: false },
  completed: { label: "Completed", role: "neutral", fault: false },
  "completed-errors": { label: "Completed with errors", role: "fault", fault: true },
  stopped: { label: "Stopped", role: "fault", fault: true },
  "couldnt-start": { label: "Couldn’t start", role: "fault", fault: true },
};

/** Text colour for a status role's label. Neutral labels read as primary text, like Figma. */
export const ROLE_TEXT: Record<StatusRole | "none", string> = {
  none: "text-text-primary",
  neutral: "text-status-neutral-fg",
  attention: "text-status-attention-fg",
  positive: "text-status-positive-fg",
  negative: "text-status-negative-fg",
  fault: "text-status-fault-fg",
  unavailable: "text-status-unavailable-fg",
};

// ---------- Numbers (Voice and copy rule 10) ----------

const MINUS = "−";

/** $10,469 for amounts ≥ 1,000 without cents unless asked; $104.69 for prices. True minus sign. */
export function money(value: number, { cents, sign = false }: { cents?: boolean; sign?: boolean } = {}) {
  const abs = Math.abs(value);
  const showCents = cents ?? abs < 1000;
  const body = abs.toLocaleString("en-US", { minimumFractionDigits: showCents ? 2 : 0, maximumFractionDigits: showCents ? 2 : 0 });
  const prefix = value < 0 ? MINUS : sign && value > 0 ? "+" : "";
  return `${prefix}$${body}`;
}

/** 4.7% with one decimal. */
export const percent = (value: number) => `${value.toFixed(1)}%`;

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
/**
 * Every decision state, with Sent back (new in 0.2). It isn't part of DecisionState yet, so an app that already maps
 * all ten states still compiles after an update. It joins them in the next version that may break things.
 */
export type AnyDecisionState = DecisionState | "sent-back";
export const ALL_DECISION_STATES = [...DECISION_STATES, "sent-back"] as const satisfies readonly AnyDecisionState[];

export type StatusRole = "neutral" | "attention" | "positive" | "negative" | "fault" | "unavailable";

/**
 * label: the words on screen, in the screen-reader label and in the tests. glyph: the drawn mark (frame + inner
 * mark); ref: its Unicode reference for plain text and docs only (the UI always draws the SVG). meaning: one line.
 */
export const DECISION: Record<AnyDecisionState, { label: string; role: StatusRole; glyph: string; ref: string; meaning: string; act: string }> = {
  proposed: { label: "Proposed", role: "neutral", glyph: "dotted circle", ref: "◌", meaning: "Automation produced a candidate action; nothing and no one has decided yet.", act: "No. It goes straight to a check or a person." },
  "needs-review": { label: "Needs review", role: "attention", glyph: "half-filled circle", ref: "◐", meaning: "The policy says a person must decide before it runs.", act: "Approve, Edit before running, Reject." },
  approved: { label: "Approved", role: "positive", glyph: "circle with a check", ref: "✓", meaning: "A check or a person said yes, as proposed. It hasn't run yet, or is running.", act: "Cancel, only until it runs." },
  edited: { label: "Edited before running", role: "positive", glyph: "circle with a delta", ref: "Δ", meaning: "A person changed the proposal, then approved the changed version. Both are kept.", act: "Cancel until it runs; view the diff." },
  rejected: { label: "Rejected", role: "negative", glyph: "circle with a cross", ref: "⊗", meaning: "A check or a person said no. A decision, often the system working as intended. Never used for outages.", act: "View the reason. Override only if the policy allows it, with a written reason." },
  held: { label: "Held · no action", role: "neutral", glyph: "circle with pause bars", ref: "‖", meaning: "The decider ran and chose not to act. Nothing failed; it always has a reason.", act: "No. View why." },
  executed: { label: "Executed", role: "positive", glyph: "filled circle (trading: with ▲ or ▼ knocked out, labelled Bought or Sold)", ref: "●", meaning: "The approved action ran and the result came back.", act: "View the result; Undo where the tool supports it." },
  expired: { label: "Expired", role: "neutral", glyph: "circle with an hourglass", ref: "⧖", meaning: "It needed review and nobody acted in time. Nothing ran.", act: "Request review again." },
  "not-executed": { label: "Approved, not executed", role: "fault", glyph: "solid diamond with !", ref: "◆!", meaning: "Approved, but the action failed when it tried to run. A system fault, not a decision.", act: "Retry; open the raw call." },
  unavailable: { label: "Unavailable · no decision", role: "unavailable", glyph: "dashed hollow diamond", ref: "◇", meaning: "A system that had to decide didn't respond or returned something unusable, so no decision was made. Never shown as Rejected.", act: "Retry; check the system." },
  "sent-back": { label: "Sent back", role: "neutral", glyph: "circle with a return arrow", ref: "↩", meaning: "A person asked a question or for a change. Nothing ran, and it isn't a rejection: the agent's answer comes back as a new version.", act: "Wait for the new version." },
};

// ---------- Run states ----------

export const RUN_STATES = ["ready", "checking", "running", "waiting", "cancelled", "completed", "completed-errors", "stopped", "couldnt-start"] as const;
export type RunState = (typeof RUN_STATES)[number];

export const RUN: Record<RunState, { label: string; role: StatusRole | "none"; fault: boolean; glyph: string; ref: string; meaning: string }> = {
  ready: { label: "Ready", role: "none", fault: false, glyph: "none", ref: "", meaning: "Configured, not started." },
  checking: { label: "Checking", role: "neutral", fault: false, glyph: "square with two short lines (checklist)", ref: "▤", meaning: "Pre-flight checks are running or showing results." },
  running: { label: "Running", role: "neutral", fault: false, glyph: "square with the ion live pulse inside (the only ion mark in any glyph)", ref: "⊡", meaning: "Decisions are arriving. One pulse per run." },
  waiting: { label: "Waiting for review", role: "attention", fault: false, glyph: "half-filled square", ref: "◧", meaning: "The run is paused until a person acts on a Needs review item." },
  cancelled: { label: "Cancelled", role: "neutral", fault: false, glyph: "hollow square", ref: "□", meaning: "A person stopped it; results so far stay visible." },
  completed: { label: "Completed", role: "neutral", fault: false, glyph: "filled square", ref: "■", meaning: "Finished, every decision has a state, no faults. Never green." },
  "completed-errors": { label: "Completed with errors", role: "fault", fault: true, glyph: "square with a diamond inside", ref: "▣", meaning: "Finished, but at least one decision is Unavailable or Approved, not executed." },
  stopped: { label: "Stopped", role: "fault", fault: true, glyph: "square with a cross", ref: "⊠", meaning: "The system halted mid-run." },
  "couldnt-start": { label: "Couldn’t start", role: "fault", fault: true, glyph: "square with a bar", ref: "⊟", meaning: "Failed before the first decision." },
};

// ---------- Qualifiers (not states) ----------

export const QUALIFIERS: { qualifier: string; text: string; appliesTo: string }[] = [
  { qualifier: "simulated", text: "Simulated", appliesTo: "Any value or decision made on synthetic data" },
  { qualifier: "estimated", text: "Estimated", appliesTo: "Derived or projected values; the method is one click away" },
  { qualifier: "stale", text: "Stale · 14 min", appliesTo: "Inputs older than their freshness budget" },
  { qualifier: "low-confidence", text: "Confidence 0.58 · low", appliesTo: "Model-made proposals; never on Unavailable" },
  { qualifier: "flagged", text: "Flagged · {reason}", appliesTo: "A check raised a concern but didn’t block it" },
  { qualifier: "not-logged", text: "Not logged", appliesTo: "A value that was never recorded; never shown as 0, a dash or blank" },
];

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

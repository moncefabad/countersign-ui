// Writes registry.json: item metadata below, dependencies derived from each file's imports, so
// registryDependencies always match the code. Run: node scripts/registry.mjs (then npm run registry:build).
import { readFileSync, writeFileSync } from "node:fs";

const current = JSON.parse(readFileSync("registry.json", "utf8"));
const meta = Object.fromEntries(current.items.map((i) => [i.name, { title: i.title, description: i.description }]));

const ITEMS = [
  ["tokens", "registry:item", ["styles/countersign.css"]],
  ["utils", "registry:lib", ["lib/utils.ts"]],
  ["decision", "registry:lib", ["lib/decision.ts"], "Decision model", "Decision and run states with their vocabulary labels and colour roles, the actor types (HumanActor, AgentActor, CheckActor, SystemActor) and number formatting with a true minus."],
  ["glyph", "registry:ui", ["lib/glyphs.ts", "ui/glyph.tsx"], "Glyph", "Decision (circle), fault (diamond) and run (square) state glyphs at 12, 16 and 20 px with their optical drawings, plus the live pulse for Running. Decorative: always pair a glyph with the state word."],
  ["countersign-stroke", "registry:ui", ["ui/countersign-stroke.tsx"], "Countersign stroke", "The mark of a person's sign-off, drawn in 640 ms on the pen easing. signedBy accepts only a HumanActor."],
  ["button", "registry:ui", ["ui/button.tsx"]],
  ["input", "registry:ui", ["ui/input.tsx"]],
  ["select", "registry:ui", ["ui/select.tsx"]],
  ["checkbox", "registry:ui", ["ui/checkbox.tsx"]],
  ["tabs", "registry:ui", ["ui/tabs.tsx"]],
  ["data-table", "registry:ui", ["ui/data-table.tsx"]],
  ["dialog", "registry:ui", ["ui/dialog.tsx"]],
  ["side-drawer", "registry:ui", ["ui/side-drawer.tsx"]],
  ["tooltip", "registry:ui", ["ui/tooltip.tsx"]],
  ["toast", "registry:ui", ["ui/toast.tsx"]],
  ["badge", "registry:ui", ["ui/badge.tsx"]],
  ["card", "registry:ui", ["ui/card.tsx"]],
  ["decision-badge", "registry:ui", ["ui/decision-badge.tsx"], "Decision badge", "One decision's state: glyph, vocabulary label and status role in a pill, with an optional qualifier beside it."],
  ["decision-timeline", "registry:ui", ["ui/decision-timeline.tsx"], "Decision timeline", "Every step in order with its state, actor and time: countersigned, override and grouped rows, keyboard navigation, the audit-line and streaming motions, and throttled live announcements."],
  ["explanation-card", "registry:ui", ["ui/explanation-card.tsx"], "Explanation card", "Why a decision came out the way it did: rule, limit, actual and margin, then every rule in order. Unavailable has no rule rows."],
  ["review-panel", "registry:ui", ["ui/review-panel.tsx"], "Review panel", "Approve, Edit before running or Reject before anything runs, with the countdown, the countersign and the override flow (reason required)."],
  ["review", "registry:lib", ["lib/review.ts"], "Review core", "Two-person sign-off with no framework: versions, fingerprints, who may sign and send back. update() keeps two people from overwriting each other, and runOnce() checks, runs and records the action once, on your server."],
  ["review-ai-sdk", "registry:lib", ["lib/review-ai-sdk.ts"], "Review core for the AI SDK", "guarded() wraps a tool so it runs only with real signatures from your store. Maps every tool part status to a decision state. Tested with ai 7.1.1."],
  ["sign-off-panel", "registry:ui", ["ui/sign-off-panel.tsx"], "Sign-off panel", "One person's view of a request that needs one or two signatures: asks for the key fact before showing it, and stops counting signatures when the request changes."],
  ["review-group", "registry:lib", ["lib/review-group.ts"], "Group review core", "Approve many ordinary requests at once, after opening a few picked at random and stored. For noticing that a rule is wrong. High-risk and two-person requests can't be in a group."],
  ["group-review-panel", "registry:ui", ["ui/group-review-panel.tsx"], "Group review panel", "Requests that passed the same rule, with a random sample to open and answer before approving them together. Every failure has its own line."],
  ["review-permission", "registry:lib", ["lib/review-permission.ts"], "Standing permission core", "One action that passed one rule, with limits and an end date at most 30 days away, signed once by its owner. authorize() checks the limits as each request runs. Never covers permanent, two-person, key-fact or unchecked requests."],
  ["review-undo", "registry:lib", ["lib/review-undo.ts"], "Undo core", "Undo as its own request, run through runOnce(), only when the policy says the action can be undone. The signer or the permission's owner can undo, within the app's window."],
  ["review-receipt", "registry:lib", ["lib/review-receipt.ts"], "Receipt core", "receiptOf() makes a plain JSON record of one request; verifyReceipt() works its fingerprints out again. It detects changes, not who signed."],
  ["review-langgraph", "registry:lib", ["lib/review-langgraph.ts"], "Review core for LangGraph", "waitForPeople() pauses a graph with interrupt() and reads your store on every wake-up, never the resume value. Tested with @langchain/langgraph 1.7.5."],
  ["permission-panel", "registry:ui", ["ui/permission-panel.tsx"], "Permission panel", "A standing permission: the draft with what it would have done in the past, then in force, near a limit, paused and ended. The owner's signature has the stroke; what it approves doesn't."],
  ["receipt", "registry:ui", ["ui/receipt.tsx"], "Receipt", "A record of one request to print on one A4 page or export as JSON, with a check of its fingerprints. A record, not legal proof."],
  ["review-desk", "registry:ui", ["ui/review-desk.tsx"], "Review desk", "The queue, the review and its history in one block, for desktop and phones. Nothing moves by itself, and no key approves anything."],
  ["app-theme", "registry:item", ["styles/countersign-theme.css", "scripts/countersign-contrast.mjs"], "Your app's theme", "Opt-in: your shadcn colours, corners and fonts, with Countersign's status colours. Includes a command that checks contrast in your theme."],
  ["tool-call-card", "registry:ui", ["ui/tool-call-card.tsx"], "Tool-call card", "One tool call: input, output, timing, status and the raw JSON one click away."],
  ["confidence-indicator", "registry:ui", ["ui/confidence-indicator.tsx"], "Confidence indicator", "Model confidence as a number, a 3-step meter and a band word. Never a colour-only bar."],
  ["data-freshness", "registry:ui", ["ui/data-freshness.tsx"], "Data freshness indicator", "How old the data behind a view is: live, updated, stale or unknown. One live pulse per view."],
  ["run-status-banner", "registry:ui", ["ui/run-status-banner.tsx"], "Run status banner", "The one place that says what the run is doing, in the nine run states, with one action and a polite live region."],
  ["outage-state", "registry:ui", ["ui/outage-state.tsx"], "Outage state", "A whole view has no decisions because a system failed: the Unavailable diamond, never the rejection."],
  ["diff-view", "registry:ui", ["ui/diff-view.tsx"], "Before/after diff view", "What a person changed before approving: symbol and word for every change, never red and green alone."],
  ["preflight-check", "registry:ui", ["ui/preflight-check.tsx"], "Pre-flight check", "Catches settings that will make a run fail or reject, with one-click fixes, Undo, and a primary that names the chosen fix."],
  ["metric-tile", "registry:ui", ["ui/metric-tile.tsx"], "Labelled metric tile", "One number with its label, delta and qualifier. Missing values read Not logged, never 0."],
];

const fileToItem = {};
for (const [name, , files] of ITEMS) for (const f of files) fileToItem[f.replace(/\.(tsx|ts|css)$/, "")] = name;

const items = ITEMS.map(([name, type, files, title, description]) => {
  const reg = new Set(), npm = new Set();
  for (const f of files) {
    if (!/\.tsx?$/.test(f)) continue;
    const src = readFileSync(`registry/countersign/${f}`, "utf8");
    for (const [, spec] of src.matchAll(/from\s+"([^"]+)"/g)) {
      const local = spec.match(/^@\/registry\/countersign\/(.+)$/);
      if (local) { const dep = fileToItem[local[1]]; if (dep && dep !== name) reg.add(`@countersign/${dep}`); }
      else if (!/^(react|react-dom|next)(\/|$)/.test(spec) && !spec.startsWith(".")) npm.add(spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
    }
  }
  if (type === "registry:ui") { reg.add("@countersign/tokens"); reg.add("@countersign/utils"); }
  const m = meta[name] ?? {};
  const item = { name, type, title: title ?? m.title, description: description ?? m.description };
  if (npm.size) item.dependencies = [...npm].sort();
  if (reg.size) item.registryDependencies = [...reg].sort();
  item.files = files.map((f) => ({ path: `registry/countersign/${f}`, type: /^(styles|scripts)\//.test(f) ? "registry:file" : f.startsWith("lib/") ? "registry:lib" : "registry:ui", ...(/^(styles|scripts)\//.test(f) ? { target: `~/${f}` } : {}) }));
  if (name === "app-theme") item.registryDependencies = ["@countersign/tokens"];
  return item;
});

writeFileSync("registry.json", JSON.stringify({ ...current, items }, null, 2) + "\n");
console.log(items.length, "registry items");
for (const i of items) if (i.registryDependencies) console.log(`  ${i.name}: ${i.registryDependencies.map((d) => d.replace("@countersign/", "")).join(", ")}${i.dependencies ? " | npm: " + i.dependencies.join(", ") : ""}`);

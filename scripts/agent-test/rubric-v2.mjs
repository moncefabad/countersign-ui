// Rubric v2 (design/Agent Test Held-Out Plan.md, committed before the held-out runs).
// 6a v2: elements that need a glyph are decision and run states. Two kinds of status-like text are not states and
// are excluded: Countersign's qualifier tags (text tags by design: "Stale · 14 min", "Simulated", "Not logged"…) and
// rule-result words in a check list ("Passed", "Failed", "Not checked", "passed in 31 s").
// Works from the scorer's stored list of status elements without a glyph, so it can also be applied post hoc.
export const QUALIFIER = /^(stale|simulated|estimated|low confidence|flagged|not logged)(\s*[·:-].*|\s+\d.*)?$/i;
export const RULE_RESULT = /^(passed|failed|not checked|pass|fail)(\b.*)?$/i;
export const excludedV2 = (text) => QUALIFIER.test(text.trim()) || RULE_RESULT.test(text.trim());
export function glyphLabelV2(g) {
  const missing = g.missing.filter((t) => !excludedV2(t));
  const counted = g.total - (g.missing.length - missing.length);
  return counted === 0 ? "n/a" : missing.length === 0 ? "pass" : "fail";
}

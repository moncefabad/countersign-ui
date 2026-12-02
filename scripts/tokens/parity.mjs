// npm run tokens:parity: fails (exit 1) on any drift between Figma, the token file and the CSS.
//
// 1. Figma snapshot -> tokens: re-derives the W3C tokens from the snapshot and compares them with
//    the committed tokens/countersign.tokens.json.
// 2. Tokens -> CSS: re-generates the CSS and compares it with the committed file.
// 3. Figma -> CSS, value by value: every Figma variable's code syntax must name a CSS custom
//    property that exists, and in every mode it must resolve to the same value as in Figma.
// 4. Optional live check: `--live <file>` compares a fresh pull (same shape as the snapshot)
//    with the committed snapshot. The pull is made with the Figma MCP (use_figma), because the
//    Figma REST variables endpoint needs an Enterprise plan.
import { readFileSync } from "node:fs";
import { SNAPSHOT, TOKENS, CSS, readJSON, snapshotToTokens, tokensToCss, tokenPath, cssVar } from "./lib.mjs";

const problems = [];
const snap = readJSON(SNAPSHOT);

const liveIdx = process.argv.indexOf("--live");
if (liveIdx > -1) {
  const live = readJSON(process.argv[liveIdx + 1]);
  const strip = (s) => JSON.stringify({ collections: s.collections, styles: s.styles, effects: s.effects });
  if (strip(live) !== strip(snap)) {
    const a = new Map(snap.collections.flatMap((c) => c.vars.map((v) => [`${c.name}/${v[0]}`, JSON.stringify(v)])));
    const b = new Map(live.collections.flatMap((c) => c.vars.map((v) => [`${c.name}/${v[0]}`, JSON.stringify(v)])));
    for (const [k, v] of b) if (a.get(k) !== v) problems.push(`live Figma differs from snapshot: ${k}`);
    for (const k of a.keys()) if (!b.has(k)) problems.push(`removed in live Figma: ${k}`);
    if (!problems.length) problems.push("live Figma styles or effects differ from snapshot");
  }
}

// 1
const derived = snapshotToTokens(snap);
const committed = readJSON(TOKENS);
if (JSON.stringify(derived) !== JSON.stringify(committed)) problems.push("tokens/countersign.tokens.json is out of date with the Figma snapshot (run npm run tokens)");

// 2
const css = readFileSync(CSS, "utf8");
if (tokensToCss(committed) !== css) problems.push("countersign.css is out of date with the token file (run npm run tokens)");

// 3: parse the CSS blocks and resolve var() chains per mode
const blocks = {};
for (const m of css.matchAll(/(^|\n)\s*([^{}\n@][^{}\n]*)\{([^{}]*)\}/g)) {
  const sel = m[2].trim();
  const decl = blocks[sel] ??= {};
  for (const d of m[3].matchAll(/(--cs-[\w-]+):\s*([^;]+);/g)) decl[d[1]] = d[2].trim();
}
const scope = (mode) => ({ ...blocks[":root"], ...(mode === "Light" ? blocks['[data-theme="light"]'] : {}), ...(mode === "Comfortable" ? blocks['[data-density="comfortable"]'] : {}) });
const resolve = (vars, v, depth = 0) => {
  const m = /^var\((--cs-[\w-]+)\)$/.exec(v);
  if (!m) return v;
  if (depth > 10 || !(m[1] in vars)) return `UNRESOLVED ${m[1]}`;
  return resolve(vars, vars[m[1]], depth + 1);
};
const hex = (c) => c.toLowerCase();
const figmaResolve = (name, modeIdx, modeName) => {
  for (const c of snap.collections) for (const v of c.vars) if (v[0] === name) {
    const raw = v[2][c.modes.length > 1 ? c.modes.indexOf(modeName) : 0] ?? v[2][modeIdx];
    return typeof raw === "string" && raw.startsWith("{") ? figmaResolve(raw.slice(1, -1), 0, modeName) : raw;
  }
};
const expect = (type, raw) => {
  if (type === "C") return hex(raw);
  if (type === "F") return `${raw}px`;
  if (type === "T") return `${Math.round(raw * 1000)}ms`;
  if (type === "E") { const b = raw.easingFunctionCubicBezier; return `cubic-bezier(${[b.x1, b.y1, b.x2, b.y2].map((n) => Math.round(n * 100) / 100).join(", ")})`; }
  return null; // font families resolve to a stack with the Figma family as fallback
};
let checked = 0;
for (const c of snap.collections) for (const [name, t, , code] of c.vars) {
  const prop = cssVar(tokenPath(c.name, name));
  if (code !== `var(${prop})`) problems.push(`code syntax mismatch for ${c.name}/${name}: Figma ${code}, CSS ${prop}`);
  const modes = c.name === "Color" ? ["Dark", "Light"] : c.name === "Density" ? ["Compact", "Comfortable"] : ["Value"];
  for (const mode of modes) {
    const vars = scope(mode);
    if (!(prop in vars)) { problems.push(`missing ${prop} in CSS`); continue; }
    const got = resolve(vars, vars[prop]);
    const want = expect(t, figmaResolve(name, 0, mode));
    checked++;
    if (t === "S") { if (!got.includes(`"${figmaResolve(name, 0, mode)}"`)) problems.push(`${prop}: font stack doesn't name ${figmaResolve(name, 0, mode)}`); continue; }
    if (hex(got) !== want) problems.push(`${prop} (${mode}): Figma ${want}, CSS ${got}`);
  }
}
// prefers-color-scheme block must equal the explicit light block
const pcs = /@media \(prefers-color-scheme: light\) \{\s*:root:not\(\[data-theme\]\) \{([^}]*)\}/.exec(css);
const light = /\n\[data-theme="light"\] \{([^}]*)\}/.exec(css);
if (!pcs || !light || pcs[1].replace(/\s+/g, " ").trim() !== light[1].replace(/\s+/g, " ").trim()) problems.push("prefers-color-scheme light block differs from [data-theme=light]");

const nVars = snap.collections.reduce((n, c) => n + c.vars.length, 0);
if (problems.length) {
  console.error(`Token parity: FAIL (${problems.length} problem${problems.length > 1 ? "s" : ""})`);
  for (const p of problems) console.error("  - " + p);
  process.exit(1);
}
console.log(`Token parity: PASS. ${nVars} Figma variables, ${checked} mode values checked against the CSS, 0 drift${liveIdx > -1 ? "; live Figma pull matches the snapshot" : ""}.`);

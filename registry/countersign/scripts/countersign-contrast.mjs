#!/usr/bin/env node
/*
 * Checks contrast for Countersign in your app's own theme, in light and dark. It only reads: your colours stay as they are.
 *
 *   node scripts/countersign-contrast.mjs app/globals.css
 *
 * Pass every CSS file that sets theme variables. It finds styles/countersign.css and styles/countersign-theme.css by itself,
 * reads :root, .light and .dark, and works out var(), color-mix(), hex, rgb(), hsl(), oklab(), oklch(), and black and white.
 * Text needs 4.5:1. Glyphs, focus rings and outlines need 3:1. Exits 1 if anything fails or can't be read.
 */
import { existsSync, readFileSync } from "node:fs";

const own = ["styles/countersign.css", "styles/countersign-theme.css"].flatMap((f) => [f, `src/${f}`, `registry/countersign/${f}`].find((x) => existsSync(x)) ?? []);
const files = process.argv.slice(2).filter((f) => !f.startsWith("-"));
if (!files.length || own.length < 2) { console.error(own.length < 2 ? "Can't find styles/countersign.css and styles/countersign-theme.css. Run this from your project folder." : "Usage: node scripts/countersign-contrast.mjs app/globals.css"); process.exit(2); }

// ---------- read the variables ----------
const vars = { light: {}, dark: {} };
for (const file of [...own, ...files]) {
  let css;
  try { css = readFileSync(file, "utf8"); } catch { console.error(`Can't read ${file}`); process.exit(2); }
  css = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")); // keep the line numbers
  const stack = [];
  let from = 0, depth = 0;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === "(") depth++; else if (ch === ")") depth--;
    else if (depth) continue;
    else if (ch === "{") { stack.push(css.slice(from, i).trim()); from = i + 1; }
    else if (ch === ";" || ch === "}") {
      const m = css.slice(from, i).match(/^\s*(--[\w-]+)\s*:\s*([\s\S]+)$/), outer = stack.filter((s) => !/^@layer\b/.test(s)); // @theme and @media blocks aren't the app's light or dark values
      if (m && outer.length === 1) {
        const where = { value: m[2].trim(), file, line: css.slice(0, from + css.slice(from, i).indexOf(m[1])).split("\n").length };
        const parts = outer[0].split(",").map((s) => s.trim());
        if (parts.some((s) => /^(html|:root)+$/.test(s) || /^(:root|html)?(\.light)+$/.test(s))) { vars.light[m[1]] = where; if (!vars.dark[m[1]]?.dark) vars.dark[m[1]] = where; }
        if (parts.some((s) => /^(:root|html)?(\.dark)+$/.test(s))) vars.dark[m[1]] = { ...where, dark: true };
      }
      from = i + 1;
      if (ch === "}") stack.pop();
    }
  }
}

// ---------- colours, as oklab with alpha ----------
const rad = Math.PI / 180, lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function fromSrgb([r, g, b], a = 1) {
  [r, g, b] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s, a];
}
function toLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => Math.min(1, Math.max(0, c)));
}
const gamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const num = (t, full = 1) => { const n = parseFloat(t); if (Number.isNaN(n)) throw new Error(`can't read “${t}”`); return t.endsWith("%") ? (n / 100) * full : n; };
const split = (t) => { const out = [""]; let d = 0; for (const c of t) { if (c === "(") d++; if (c === ")") d--; if (c === "," && !d) out.push(""); else out[out.length - 1] += c; } return out.map((x) => x.trim()); };

function resolve(text, mode, seen = []) {
  const at = text.indexOf("var(");
  if (at < 0) return text;
  let end = at + 4, d = 1;
  while (d && end < text.length) { if (text[end] === "(") d++; if (text[end] === ")") d--; end++; }
  const [name, ...rest] = split(text.slice(at + 4, end - 1)), v = vars[mode][name];
  if (seen.includes(name)) throw new Error(`${name} refers to itself`);
  if (!v && !rest.length) throw new Error(`${name} isn't set`);
  return resolve(text.slice(0, at) + (v ? resolve(v.value, mode, [...seen, name]) : rest.join(",")) + text.slice(end), mode, seen);
}
function colour(t) {
  t = t.trim().toLowerCase();
  if (t === "white") return fromSrgb([1, 1, 1]);
  if (t === "black") return fromSrgb([0, 0, 0]);
  if (t === "transparent") return [0, 0, 0, 0];
  const hex = t.match(/^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/)?.[1];
  if (hex) { const h = hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex, n = h.match(/../g).map((x) => parseInt(x, 16) / 255); return fromSrgb(n, n[3] ?? 1); }
  const f = t.match(/^([a-z-]+)\(([\s\S]*)\)$/);
  if (f?.[1] === "color-mix") {
    const [space, ...two] = split(f[2]);
    if (space !== "in oklab" || two.length !== 2) throw new Error(`can't read “${t}”: only color-mix(in oklab, …)`);
    const [p, q] = two.map((x) => { const m = x.match(/\s([\d.]+)%$/); return [colour(m ? x.slice(0, m.index) : x), m ? m[1] / 100 : null]; });
    const w = p[1] ?? (q[1] === null ? 0.5 : 1 - q[1]), a = p[0][3] * w + q[0][3] * (1 - w);
    return [...[0, 1, 2].map((i) => (a ? (p[0][i] * p[0][3] * w + q[0][i] * q[0][3] * (1 - w)) / a : 0)), a];
  }
  if (/^-?[\d.]+\s+[\d.]+%\s+[\d.]+%$/.test(t)) throw new Error(`“${t}” isn't a whole colour. Write hsl(${t})`);
  const n = (f?.[2] ?? "").replace(/\//g, " ").split(/[\s,]+/).filter(Boolean), kind = f?.[1]?.replace(/a$/, ""), alpha = n[3] === undefined ? 1 : num(n[3]);
  if (n.length >= 3) {
    if (kind === "oklch") { const C = num(n[1], 0.4), h = num(n[2] === "none" ? "0" : n[2]) * rad; return [num(n[0]), C * Math.cos(h), C * Math.sin(h), alpha]; }
    if (f?.[1] === "oklab") return [num(n[0]), num(n[1], 0.4), num(n[2], 0.4), alpha];
    if (kind === "rgb") return fromSrgb(n.slice(0, 3).map((x) => num(x, 255) / 255), alpha);
    if (kind === "hsl") { const [h, s, l] = [num(n[0]), num(n[1]), num(n[2])], k = (x) => (((x + h / 30) % 12) + 12) % 12, c = s * Math.min(l, 1 - l); return fromSrgb([0, 8, 4].map((x) => l - c * Math.max(-1, Math.min(k(x) - 3, 9 - k(x), 1))), alpha); }
  }
  throw new Error(`can't read “${t}”`);
}
/** See-through colours are judged on what's behind them, mixed like a browser does it. */
const over = (c, back) => (c[3] >= 1 ? c : fromSrgb(toLinear(c).map(gamma).map((x, i) => x * c[3] + toLinear(back).map(gamma)[i] * (1 - c[3]))));
const light = (c) => { const [r, g, b] = toLinear(c); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// ---------- what Countersign puts on what ----------
const SURFACES = ["surface-base", "surface-raised", "surface-overlay", "surface-inset", "surface-hover", "surface-selected"];
const STATUS = { neutral: "Proposed, Held and Sent back", attention: "Needs review", positive: "Approved and Executed", negative: "Rejected", fault: "Approved, not executed", unavailable: "Unavailable" };
const CHECKS = [
  ...[["text-primary", "titles and values"], ["text-secondary", "body text"], ["text-tertiary", "labels and captions"]].flatMap(([t, use]) => SURFACES.map((s) => [t, s, 4.5, use])),
  ...["action-secondary", "action-secondary-hover", "action-secondary-pressed"].map((s) => ["text-primary", s, 4.5, "secondary buttons"]),
  ...["action-primary", "action-primary-hover", "action-primary-pressed"].map((s) => ["action-on-primary", s, 4.5, "the Approve button"]),
  ...Object.entries(STATUS).flatMap(([k, use]) => [[`status-${k}-fg`, `status-${k}-bg`, 4.5, `the ${use} badge`], ...SURFACES.slice(0, 4).map((s) => [`status-${k}-fg`, s, 4.5, `${use}, glyph and words`])]),
  ["text-inverse", "text-primary", 3, "the tick in a checkbox"],
  ...["surface-base", "surface-raised", "surface-overlay"].flatMap((s) => [["accent-focus-ring", s, 3, "focus rings"], ["border-strong", s, 3, "checkbox and field outlines"], ["accent-default", s, 3, "the selected row's marker"]]),
  ["action-primary", "surface-raised", 3, "the Approve button's shape"],
];

/** The app's own variables behind a Countersign one, with where they're set. */
function sources(name, mode, out = new Map()) {
  const v = vars[mode][name];
  if (v && !name.startsWith("--cs-")) out.set(name, `${name} (${v.file}:${v.line})`);
  else for (const [, n] of v?.value.matchAll(/var\((--[\w-]+)/g) ?? []) sources(n, mode, out);
  return out;
}

let failed = 0;
const missing = new Set();
for (const mode of ["light", "dark"]) {
  const bad = new Map();
  let n = 0;
  for (const [front, back, need, use] of CHECKS) {
    n++;
    try {
      const base = colour(resolve("var(--cs-surface-base)", mode)), b = over(colour(resolve(`var(--cs-${back})`, mode)), base), r = ratio(over(colour(resolve(`var(--cs-${front})`, mode)), b), b);
      if (r >= need) continue;
      const from = [...sources(`--cs-${front}`, mode).values()], on = [...sources(`--cs-${back}`, mode).values()];
      const key = `${front} ${use}`, old = bad.get(key), line = { r, need, use, from: from.length ? from.join(" and ") : "Countersign's status colour", on: on.length ? on.join(" and ") : back, count: (old?.count ?? 0) + 1 };
      bad.set(key, old && old.r < r ? { ...old, count: line.count } : line);
    } catch (e) { missing.add(`${mode}: ${e.message}`); }
  }
  const total = [...bad.values()].reduce((x, b) => x + b.count, 0);
  failed += total;
  console.log(`\n${mode === "light" ? "Light" : "Dark"}: ${n - total} of ${n} pairs pass`);
  for (const b of [...bad.values()].sort((p, q) => p.r / p.need - q.r / q.need)) console.log(`  FAIL  ${(Math.floor(b.r * 100) / 100).toFixed(2)}:1, needs ${b.need}:1  ${b.use}${b.count > 1 ? ` (worst of ${b.count} places)` : ""}\n        ${b.from}\n        on ${b.on}`);
}
if (missing.size) console.log(`\nCouldn't check:\n${[...missing].map((m) => `  ${m}`).join("\n")}`);
console.log(failed || missing.size ? `\n${failed} of ${CHECKS.length * 2} pairs fail. Your colours weren't changed.` : "\nEverything passes.");
process.exit(failed || missing.size ? 1 : 0);

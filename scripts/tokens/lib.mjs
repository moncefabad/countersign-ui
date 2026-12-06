// Shared token pipeline: Figma variable snapshot -> W3C design tokens -> CSS.
// Pure functions so build.mjs writes files and parity.mjs compares them.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const SNAPSHOT = path.join(ROOT, "tokens/figma-variables.snapshot.json");
export const TOKENS = path.join(ROOT, "tokens/countersign.tokens.json");
export const CSS = path.join(ROOT, "registry/countersign/styles/countersign.css");

export const readJSON = (p) => JSON.parse(readFileSync(p, "utf8"));

// Figma collection + variable name -> token path (dot-separated)
const PREFIX = { Primitives: "color", Motion: "motion" };
export const tokenPath = (collection, name) =>
  [PREFIX[collection], ...name.split("/")].filter(Boolean).join(".");
export const cssVar = (p) => `--cs-${p.replaceAll(".", "-")}`;

const TYPE = { C: "color", F: "dimension", S: "fontFamily", T: "duration", E: "cubicBezier" };
const DEFAULT_MODE = { Color: "Dark", Density: "Compact" };
const r4 = (n) => Math.round(n * 10000) / 10000;

function colorValue(hex) {
  const h = hex.replace("#", "");
  const comps = [0, 2, 4].map((i) => r4(parseInt(h.slice(i, i + 2), 16) / 255));
  const v = { colorSpace: "srgb", components: comps, hex: `#${h.slice(0, 6)}` };
  if (h.length === 8) v.alpha = r4(parseInt(h.slice(6, 8), 16) / 255);
  return v;
}

function aliasOf(raw, nameToPath) {
  if (typeof raw === "string" && raw.startsWith("{")) return `{${nameToPath.get(raw.slice(1, -1))}}`;
  return null;
}

function literal(type, raw, name) {
  switch (type) {
    case "color": return colorValue(raw);
    case "dimension": return { value: raw, unit: "px" };
    case "duration": return { value: Math.round(raw * 1000), unit: "ms" };
    case "cubicBezier": {
      const b = raw.easingFunctionCubicBezier;
      return [b.x1, b.y1, b.x2, b.y2].map((n) => Math.round(n * 100) / 100);
    }
    case "fontFamily": return raw;
    default: throw new Error(`Unknown type for ${name}`);
  }
}

function setDeep(obj, p, leaf) {
  const keys = p.split(".");
  let o = obj;
  for (const k of keys.slice(0, -1)) o = o[k] ??= {};
  o[keys.at(-1)] = leaf;
}

const WEIGHT = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 };
const slug = (s) => s.toLowerCase().replaceAll("/", "-").replaceAll(" ", "-");

/** Snapshot -> W3C design tokens (DTCG 2025.10 format, modes in $extensions). */
export function snapshotToTokens(snap) {
  const nameToPath = new Map();
  for (const c of snap.collections) for (const [name] of c.vars) nameToPath.set(name, tokenPath(c.name, name));

  const out = {
    $description: "Countersign design tokens, generated from the Figma variables (file Countersign). Do not edit by hand: run `npm run tokens`.",
    $extensions: { "com.countersign": { source: snap.source, modes: { color: ["Dark", "Light"], density: ["Compact", "Comfortable"] }, defaults: { color: "Dark", density: "Compact" } } },
  };

  for (const c of snap.collections) {
    const def = DEFAULT_MODE[c.name];
    for (const [name, t, vals, code] of c.vars) {
      const type = TYPE[t];
      const p = tokenPath(c.name, name);
      const toVal = (raw) => aliasOf(raw, nameToPath) ?? literal(type, raw, name);
      const leaf = { $type: type };
      if (c.modes.length > 1) {
        leaf.$value = toVal(vals[c.modes.indexOf(def)]);
        leaf.$extensions = { "com.countersign": { collection: c.name, modes: Object.fromEntries(c.modes.map((m, i) => [m, toVal(vals[i])])), figma: name, codeSyntax: code } };
      } else {
        leaf.$value = toVal(vals[0]);
        leaf.$extensions = { "com.countersign": { collection: c.name, figma: name, codeSyntax: code } };
      }
      setDeep(out, p, leaf);
    }
  }

  // Typography composites from text styles
  for (const [name, family, style, size, lh, ls] of snap.styles) {
    const em = typeof ls === "string" ? parseFloat(ls) / 100 : ls / size;
    setDeep(out, `typography.${slug(name)}`, {
      $type: "typography",
      $value: {
        fontFamily: family === "Geist Mono" ? "{font.mono}" : "{font.sans}",
        fontWeight: WEIGHT[style],
        fontSize: { value: size, unit: "px" },
        lineHeight: r4(lh / size),
        letterSpacing: { value: r4(em * size), unit: "px" },
      },
      $extensions: { "com.countersign": { figma: name, lineHeightPx: lh, letterSpacingEm: r4(em) } },
    });
  }

  // Shadows from effect styles. Colours bound to variables stay aliases.
  for (const [name, effects] of snap.effects) {
    // Colours, offsets and blurs bound to variables stay aliases, so the mode-aware
    // Elevation styles resolve per colour mode (Dark/Light) like any other token.
    const dim = (bound, v) => (bound ? `{${nameToPath.get(bound)}}` : { value: v, unit: "px" });
    const layers = effects.map((e) => ({
      color: e.bv?.color ? `{${nameToPath.get(e.bv.color)}}` : colorValue(e.c),
      offsetX: dim(e.bv?.offsetX, e.x),
      offsetY: dim(e.bv?.offsetY, e.y),
      blur: dim(e.bv?.radius, e.r),
      spread: dim(e.bv?.spread, e.s),
    }));
    setDeep(out, `shadow.${slug(name)}`, { $type: "shadow", $value: layers, $extensions: { "com.countersign": { figma: name } } });
  }
  return out;
}

// ---------- CSS generation ----------

function walk(obj, p = [], acc = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith("$")) continue;
    if (v && typeof v === "object" && "$type" in v) acc.push([[...p, k].join("."), v]);
    else if (v && typeof v === "object") walk(v, [...p, k], acc);
  }
  return acc;
}

function cssValue(type, v) {
  if (typeof v === "string" && v.startsWith("{")) return `var(${cssVar(v.slice(1, -1))})`;
  switch (type) {
    case "color": return v.alpha !== undefined ? `${v.hex}${Math.round(v.alpha * 255).toString(16).padStart(2, "0")}` : v.hex;
    case "dimension": return `${v.value}px`;
    case "duration": return `${v.value}ms`;
    case "cubicBezier": return `cubic-bezier(${v.join(", ")})`;
    case "fontFamily": return v;
    default: throw new Error(type);
  }
}

const FONT_STACK = {
  "font.sans": `var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui, sans-serif`,
  "font.mono": `var(--font-geist-mono, "Geist Mono"), ui-monospace, "SFMono-Regular", Menlo, monospace`,
};

// A shadow resolved for one colour mode: aliases are followed to literal values, so each
// mode block in the CSS gets plain numbers and colours (the same output as the Figma style).
function shadowCss(layers, resolve) {
  return layers.map((l) => {
    const d = (x) => `${resolve(x, "dimension").value}px`;
    const c = cssValue("color", resolve(l.color, "color"));
    return `${d(l.offsetX)} ${d(l.offsetY)} ${d(l.blur)} ${d(l.spread)} ${c}`;
  });
}

export function tokensToCss(tokens) {
  const all = walk(tokens);
  const byPath = new Map(all);
  const resolver = (mode) => function resolve(v) {
    if (typeof v !== "string" || !v.startsWith("{")) return v;
    const t = byPath.get(v.slice(1, -1));
    const modes = t.$extensions?.["com.countersign"]?.modes;
    return resolve(modes ? modes[mode] : t.$value);
  };
  const single = [], color = { Dark: [], Light: [] }, density = { Compact: [], Comfortable: [] }, typo = [], shadows = {};
  for (const [p, t] of all) {
    const ext = t.$extensions?.["com.countersign"] ?? {};
    if (t.$type === "typography") { typo.push([p, t]); continue; }
    if (t.$type === "shadow") { shadows[p] = { Dark: shadowCss(t.$value, resolver("Dark")), Light: shadowCss(t.$value, resolver("Light")) }; continue; }
    if (ext.modes) {
      const bucket = ext.collection === "Color" ? color : density;
      for (const [m, v] of Object.entries(ext.modes)) bucket[m].push(`  ${cssVar(p)}: ${cssValue(t.$type, v)};`);
    } else {
      const val = FONT_STACK[p] ?? cssValue(t.$type, t.$value);
      single.push(`  ${cssVar(p)}: ${val};`);
    }
  }
  const typeVars = typo.flatMap(([p, t]) => {
    const n = p.replace("typography.", "");
    const v = t.$value;
    return [
      `  --cs-type-${n}-family: var(${cssVar(v.fontFamily.slice(1, -1))});`,
      `  --cs-type-${n}-size: ${v.fontSize.value}px;`,
      `  --cs-type-${n}-line-height: ${t.$extensions["com.countersign"].lineHeightPx}px;`,
      `  --cs-type-${n}-letter-spacing: ${t.$extensions["com.countersign"].letterSpacingEm}em;`,
      `  --cs-type-${n}-weight: ${v.fontWeight};`,
    ];
  });
  // Semantic shadows from the mode-aware Elevation styles, resolved per colour mode.
  // Dark: depth comes from the surface step, so Raised resolves to transparent layers;
  // Floating (menus, tooltips) and Overlay (dialogs, drawers, toasts) cast a shadow in both modes.
  const elev = Object.fromEntries(["Dark", "Light"].map((m) => [m, ["raised", "floating", "overlay"].map((k) => `  --cs-elevation-${k}: ${shadows[`shadow.elevation-${k}`][m].join(", ")};`)]));

  const block = (sel, lines) => `${sel} {\n${lines.join("\n")}\n}`;
  const darkLines = [`  color-scheme: dark;`, ...color.Dark, ...elev.Dark];
  const lightLines = [`  color-scheme: light;`, ...color.Light, ...elev.Light];

  return `/*
 * Countersign tokens. Generated by scripts/tokens/build.mjs from tokens/countersign.tokens.json,
 * which is generated from the Figma variables. Do not edit by hand: run \`npm run tokens\`.
 *
 * Theme: Dark is the default. Light applies with [data-theme="light"], or from
 * prefers-color-scheme: light when no data-theme is set.
 * Density: Compact is the default. Comfortable applies with [data-density="comfortable"].
 * Motion: prefers-reduced-motion or [data-motion="reduce"] (the product's own setting).
 */

${block(":root", [...single, ...typeVars, ...darkLines, ...density.Compact])}

@media (prefers-color-scheme: light) {
${block(":root:not([data-theme])", lightLines).replace(/^/gm, "  ")}
}

${block('[data-theme="dark"]', darkLines)}

${block('[data-theme="light"]', lightLines)}

${block('[data-density="compact"]', density.Compact)}

${block('[data-density="comfortable"]', density.Comfortable)}

/* Tailwind v4 theme: utilities read the --cs-* variables, so modes switch at runtime. */
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
@custom-variant reduce-motion {
  @media (prefers-reduced-motion: reduce) {
    @slot;
  }
  &:where([data-motion="reduce"], [data-motion="reduce"] *) {
    @slot;
  }
}

@theme {
  --breakpoint-*: initial;
${["sm", "md", "lg", "xl"].map((b) => `  --breakpoint-${b}: ${tokens.breakpoint[b].$value.value}px;`).join("\n")}
}

@theme inline {
  --color-*: initial;
  --color-transparent: transparent;
  --color-current: currentColor;
${all.filter(([p, t]) => t.$type === "color" && t.$extensions?.["com.countersign"]?.collection === "Color" && !p.startsWith("effect.")).map(([p]) => `  --color-${p.replaceAll(".", "-")}: var(${cssVar(p)});`).join("\n")}

  --spacing: var(--cs-space-1);
${all.filter(([p]) => p.startsWith("space.")).map(([p]) => `  --spacing-cs-${p.slice(6)}: var(${cssVar(p)});`).join("\n")}
${all.filter(([p]) => p.startsWith("density.")).map(([p]) => `  --spacing-${p.slice(8)}: var(${cssVar(p)});`).join("\n")}
${all.filter(([p]) => /^(panel|content)\./.test(p)).map(([p]) => `  --spacing-${p.replace(".", "-")}: var(${cssVar(p)});`).join("\n")}
  --container-prose: var(--cs-content-prose);
  --container-max: var(--cs-content-max);

  --radius-*: initial;
${all.filter(([p]) => p.startsWith("radius.")).map(([p]) => `  --radius-${p.slice(7)}: var(${cssVar(p)});`).join("\n")}

  --font-sans: var(--cs-font-sans);
  --font-mono: var(--cs-font-mono);
  /* Countersign's own font utilities (font-cs-sans, font-cs-mono). Components use these, not font-sans or
     font-mono, so a host app's @theme can never swap in another font (or a broken one that falls back to serif). */
  --font-cs-sans: var(--cs-font-sans);
  --font-cs-mono: var(--cs-font-mono);

  --text-*: initial;
${typo.flatMap(([p]) => {
    const n = p.replace("typography.", "");
    return [`  --text-${n}: var(--cs-type-${n}-size);`, `  --text-${n}--line-height: var(--cs-type-${n}-line-height);`, `  --text-${n}--letter-spacing: var(--cs-type-${n}-letter-spacing);`, `  --text-${n}--font-weight: var(--cs-type-${n}-weight);`];
  }).join("\n")}

  --shadow-*: initial;
  --shadow-raised: var(--cs-elevation-raised);
  --shadow-floating: var(--cs-elevation-floating);
  --shadow-overlay: var(--cs-elevation-overlay);

  --ease-standard: var(--cs-motion-easing-standard);
  --ease-enter: var(--cs-motion-easing-enter);
  --ease-exit: var(--cs-motion-easing-exit);
  --ease-pen: var(--cs-motion-easing-pen);
}

/* Overlay motion (Motion Spec): dialogs fade, drawers fade and slide 16 px. Nothing bounces or scales. */
@keyframes cs-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes cs-fade-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes cs-drawer-in { from { opacity: 0; transform: translateX(16px); } to { opacity: 1; transform: none; } }

/* Signature motions (Motion Spec): the countersign stroke, the audit line and the streaming row. */
@keyframes cs-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes cs-line-grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@keyframes cs-row-arrive { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes cs-wash-out { from { background-color: var(--cs-accent-subtle); } to { background-color: transparent; } }

/* Status indicator: the live pulse. Loops only while [data-pulse="on"], pauses when the tab is hidden
   ([data-pulse-paused]) and stays static under reduced motion (OS setting or [data-motion="reduce"]). */
@keyframes cs-pulse { from { transform: scale(1); opacity: 1; } to { transform: scale(1.6); opacity: 0; } }
.cs-pulse-ring { transform-box: fill-box; transform-origin: center; }
[data-pulse="on"] .cs-pulse-ring { animation: cs-pulse 1600ms var(--cs-motion-easing-standard) infinite; }
[data-pulse="on"][data-pulse-paused] .cs-pulse-ring { animation-play-state: paused; }
[data-motion="reduce"] [data-pulse] .cs-pulse-ring, [data-motion="reduce"][data-pulse] .cs-pulse-ring { animation: none; }
@media (prefers-reduced-motion: reduce) { [data-pulse] .cs-pulse-ring { animation: none; } }
`;
}

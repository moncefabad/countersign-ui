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
    const layers = effects.map((e) => ({
      color: e.bv?.color ? `{${nameToPath.get(e.bv.color)}}` : colorValue(e.c),
      offsetX: { value: e.x, unit: "px" },
      offsetY: { value: e.y, unit: "px" },
      blur: { value: e.r, unit: "px" },
      spread: { value: e.s, unit: "px" },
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

function shadowCss(layers) {
  return layers.map((l) => {
    const c = typeof l.color === "string" ? `var(${cssVar(l.color.slice(1, -1))})` : cssValue("color", l.color);
    return `${l.offsetX.value}px ${l.offsetY.value}px ${l.blur.value}px ${l.spread.value}px ${c}`;
  });
}

export function tokensToCss(tokens) {
  const all = walk(tokens);
  const single = [], color = { Dark: [], Light: [] }, density = { Compact: [], Comfortable: [] }, typo = [], shadows = {};
  for (const [p, t] of all) {
    const ext = t.$extensions?.["com.countersign"] ?? {};
    if (t.$type === "typography") { typo.push([p, t]); continue; }
    if (t.$type === "shadow") { shadows[p] = shadowCss(t.$value); continue; }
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
  // Semantic shadows: Light uses its three elevations; Dark has depth by surface step,
  // so only overlays (and floating menus/tooltips) cast a shadow.
  const j = (k) => shadows[k].join(", ");
  const elev = {
    Dark: [`  --cs-elevation-raised: 0 0 0 0 transparent;`, `  --cs-elevation-floating: ${j("shadow.elevation-dark-overlay")};`, `  --cs-elevation-overlay: ${j("shadow.elevation-dark-overlay")};`],
    Light: [`  --cs-elevation-raised: ${j("shadow.elevation-light-raised")};`, `  --cs-elevation-floating: ${j("shadow.elevation-light-floating")};`, `  --cs-elevation-overlay: ${j("shadow.elevation-light-overlay")};`],
  };
  // Figma draws the ring layer first and the gap second; CSS paints the first shadow on top,
  // so the gap comes first here.
  const ring = shadows["shadow.focus-ring"];
  const focus = `  --cs-focus-ring: ${[...ring].reverse().join(", ")};`;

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

${block(":root", [...single, ...typeVars, focus, ...darkLines, ...density.Compact])}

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
${all.filter(([, t]) => t.$extensions?.["com.countersign"]?.collection === "Color").map(([p]) => `  --color-${p.replaceAll(".", "-")}: var(${cssVar(p)});`).join("\n")}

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

  --text-*: initial;
${typo.flatMap(([p]) => {
    const n = p.replace("typography.", "");
    return [`  --text-${n}: var(--cs-type-${n}-size);`, `  --text-${n}--line-height: var(--cs-type-${n}-line-height);`, `  --text-${n}--letter-spacing: var(--cs-type-${n}-letter-spacing);`, `  --text-${n}--font-weight: var(--cs-type-${n}-weight);`];
  }).join("\n")}

  --shadow-*: initial;
  --shadow-raised: var(--cs-elevation-raised);
  --shadow-floating: var(--cs-elevation-floating);
  --shadow-overlay: var(--cs-elevation-overlay);
  --shadow-focus: var(--cs-focus-ring);

  --ease-standard: var(--cs-motion-easing-standard);
  --ease-enter: var(--cs-motion-easing-enter);
  --ease-exit: var(--cs-motion-easing-exit);
  --ease-pen: var(--cs-motion-easing-pen);
}

/* Overlay motion (Motion Spec): dialogs fade, drawers fade and slide 16 px. Nothing bounces or scales. */
@keyframes cs-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes cs-fade-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes cs-drawer-in { from { opacity: 0; transform: translateX(16px); } to { opacity: 1; transform: none; } }
`;
}

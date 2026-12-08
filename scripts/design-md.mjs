// node scripts/design-md.mjs [--check]
// Generates DESIGN.md (repo root) from design/DESIGN.template.md plus the sources of truth:
// tokens/countersign.tokens.json (tokens), registry/countersign/lib/decision.ts (vocabulary) and
// content/components.json + tokens/component-docs.json (catalogue). Also writes the agent-facing copies:
// skills/countersign/references/DESIGN.md and components.md, public/DESIGN.md, docs/site/llms.generated.ts (the
// entries of /llms.txt) and public/md/components/<slug>.md (the Markdown version of each component page).
// --check: writes nothing and exits 1 if any generated file differs (wired into `npm run check`).
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");
const json = (p) => JSON.parse(read(p));
const { DECISION, ALL_DECISION_STATES, RUN, RUN_STATES, QUALIFIERS } = await import(path.join(ROOT, "registry/countersign/lib/decision.ts"));
const T = json("tokens/countersign.tokens.json");
const COMPONENTS = json("content/components.json");
const DOCS = json("tokens/component-docs.json");
const REGISTRY = json("registry.json");

// ---------- token helpers ----------
const get = (p) => p.split(".").reduce((o, k) => o[k], T);
function resolve(v, mode) {
  if (typeof v === "string" && v.startsWith("{")) {
    const leaf = get(v.slice(1, -1));
    const m = leaf.$extensions?.["com.countersign"]?.modes;
    return resolve(m && mode ? m[mode] ?? m[Object.keys(m)[0]] : leaf.$value, mode);
  }
  return v;
}
const hex = (c) => (c.alpha !== undefined && c.alpha < 1 ? `${c.hex}${Math.round(c.alpha * 255).toString(16).padStart(2, "0")}` : c.hex).toUpperCase();
function leaves(obj, prefix = []) {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith("$")) continue;
    if (v && typeof v === "object" && "$type" in v) out.push([[...prefix, k], v]);
    else if (v && typeof v === "object") out.push(...leaves(v, [...prefix, k]));
  }
  return out;
}
const SEMANTIC = ["surface", "border", "text", "action", "accent", "status"];
const colorRows = SEMANTIC.flatMap((g) => leaves(T[g], [g])).map(([p, leaf]) => {
  const m = leaf.$extensions["com.countersign"].modes;
  return { name: p.join("-"), figma: p.join("/"), dark: hex(resolve(m.Dark, "Dark")), light: hex(resolve(m.Light, "Light")) };
});
const PURPOSE = {
  "surface-base": "Page background", "surface-raised": "Cards, panels, table body", "surface-overlay": "Dialogs, drawers, popovers, toasts", "surface-inset": "Code blocks, raw JSON, input wells", "surface-hover": "Row, menu and ghost hover; disabled fills; loading placeholders", "surface-selected": "Selected row", "surface-track": "Tab and switcher track", "surface-track-selected": "Selected tab", "text-unselected": "Unselected tab label: 3:1 against text-primary",
  "border-subtle": "Row dividers, hairlines (decorative)", "border-default": "Panel outlines (decorative)", "border-card": "Card edge: invisible on dark fills, a hairline on white", "border-strong": "Input and checkbox boundaries (3:1)",
  "text-primary": "Body text, headings, primary values", "text-secondary": "Supporting text, explanations", "text-tertiary": "Metadata, timestamps, captions (still 4.5:1)", "text-disabled": "Disabled controls only (exempt)", "text-inverse": "Text on an inverted chip",
  "action-primary": "The one filled primary per view (ink)", "action-primary-hover": "Primary hover", "action-primary-pressed": "Primary pressed", "action-on-primary": "Text on the primary fill", "action-secondary": "Secondary and destructive button fill, badges and tags", "action-secondary-hover": "Secondary hover", "action-secondary-pressed": "Secondary pressed",
  "accent-default": "Ion marks; never a button fill", "accent-hover": "Lighter ion step", "accent-pressed": "Darker ion step", "accent-subtle": "Streaming arrival wash", "accent-focus-ring": "Keyboard focus outline", "accent-live": "The live pulse only", "accent-on-accent": "Text on an ion mark", "accent-text": "Links and text buttons (never a status)",
};
const ROLE_MEANING = {
  neutral: "Proposed, Held, Expired; runs Checking, Running (frame), Cancelled, Completed. Quiet: most of any screen",
  attention: "Needs review; run Waiting for review. Asks for a person",
  positive: "Approved, Edited before running, Executed. Muted, never celebratory",
  negative: "Rejected. A rule worked; not an error colour",
  fault: "Approved, not executed; runs Completed with errors, Stopped, Couldn't start. Something broke",
  unavailable: "Unavailable · no decision. Slate, drawn dashed; distinct from neutral and fault",
};

// ---------- front matter (DESIGN.md spec, version alpha) ----------
const typo = leaves(T.typography).map(([p, leaf]) => {
  const v = leaf.$value, ext = leaf.$extensions["com.countersign"];
  return { name: p[0], figma: ext.figma, family: v.fontFamily.includes("mono") ? "Geist Mono" : "Geist", size: v.fontSize.value, weight: v.fontWeight, line: ext.lineHeightPx, tracking: ext.letterSpacingEm };
});
const dims = (group) => leaves(T[group]).map(([p, leaf]) => ({ name: p.join("-"), leaf }));
const px = (leaf, mode) => resolve(leaf.$extensions?.["com.countersign"]?.modes ? leaf.$extensions["com.countersign"].modes[mode] : leaf.$value, mode).value;
const dur = (k) => `${get(`motion.duration.${k}`).$value.value}ms`;
const ease = (k) => `cubic-bezier(${get(`motion.easing.${k}`).$value.join(", ")})`;
const MOTION = {
  "state-change": { duration: dur("fast"), timingFunction: ease("standard") },
  "overlay-in": { duration: dur("base"), timingFunction: ease("enter") },
  "overlay-out": { duration: dur("fast"), timingFunction: ease("exit") },
  "stream-row": { duration: dur("stream"), timingFunction: ease("enter") },
  "audit-line": { duration: dur("audit-line"), timingFunction: ease("enter") },
  "countersign-stroke": { duration: dur("countersign"), timingFunction: ease("pen") },
  "live-pulse": { duration: "1600ms", timingFunction: ease("standard") },
};
const y = (s) => (/^[\w-]+$/.test(String(s)) ? s : JSON.stringify(s));
function frontmatter() {
  const L = ["---", "version: alpha", "name: Countersign", `description: ${y("Design system for interfaces where automation decides and AI copilots propose, and a person can read, check and override every decision. Monochrome, Geist and Geist Mono, colour only for state, ion blue only for focus, selection, links and live signals.")}`, "colors:"];
  const accent = colorRows.find((r) => r.name === "action-primary");
  L.push(`  primary: ${y(accent.dark)}`);
  for (const mode of ["dark", "light"]) {
    L.push(`  ${mode}:`);
    for (const r of colorRows) L.push(`    ${r.name}: ${y(mode === "dark" ? r.dark : r.light)}`);
  }
  L.push("typography:");
  for (const t of typo) L.push(`  ${t.name}:`, `    fontFamily: ${y(t.family)}`, `    fontSize: ${t.size}px`, `    fontWeight: ${t.weight}`, `    lineHeight: ${t.line}px`, `    letterSpacing: ${t.tracking}em`);
  L.push("rounded:");
  for (const { name, leaf } of dims("radius")) L.push(`  ${name}: ${px(leaf)}px`);
  L.push("spacing:");
  for (const { name, leaf } of dims("space").sort((a, b) => px(a.leaf) - px(b.leaf))) L.push(`  ${name}: ${px(leaf)}px`);
  for (const mode of ["Compact", "Comfortable"]) {
    L.push(`  ${mode.toLowerCase()}:`);
    for (const { name, leaf } of dims("density")) L.push(`    ${name}: ${px(leaf, mode)}px`);
  }
  L.push("motion:");
  for (const [k, v] of Object.entries(MOTION)) L.push(`  ${k}:`, `    duration: ${v.duration}`, `    timingFunction: ${y(v.timingFunction)}`);
  // Component tokens, generated for both themes (the format has no theme concept, so each entry ends in -dark or -light).
  // Borders, outlines and the live pulse have no component property in the format; they stay in the colour map and the prose.
  const C = (t) => (k) => `"{colors.${t}.${k}}"`;
  const comp = (t) => { const c = C(t); return {
    "page": { backgroundColor: c("surface-base"), textColor: c("text-primary"), typography: '"{typography.body-m}"' },
    "panel": { backgroundColor: c("surface-raised"), textColor: c("text-primary"), rounded: '"{rounded.md}"', padding: "16px" },
    "panel-overlay": { backgroundColor: c("surface-overlay"), textColor: c("text-primary"), rounded: '"{rounded.lg}"', padding: "24px" },
    "code-block": { backgroundColor: c("surface-inset"), textColor: c("text-primary"), typography: '"{typography.code-m}"', rounded: '"{rounded.sm}"', padding: "12px" },
    "button-primary": { backgroundColor: c("action-primary"), textColor: c("action-on-primary"), typography: '"{typography.label-m}"', rounded: '"{rounded.pill}"', height: "34px" },
    "button-primary-hover": { backgroundColor: c("action-primary-hover") },
    "button-primary-pressed": { backgroundColor: c("action-primary-pressed") },
    "button-primary-disabled": { backgroundColor: c("surface-hover"), textColor: c("text-disabled") },
    "button-secondary": { backgroundColor: c("action-secondary"), textColor: c("text-primary"), typography: '"{typography.label-m}"', rounded: '"{rounded.pill}"', height: "34px" },
    "button-secondary-hover": { backgroundColor: c("action-secondary-hover") },
    "button-secondary-pressed": { backgroundColor: c("action-secondary-pressed") },
    "text-secondary": { textColor: c("text-secondary"), typography: '"{typography.body-s}"' },
    "caption": { textColor: c("text-tertiary"), typography: '"{typography.caption}"' },
    "link": { textColor: c("accent-text") },
    "row-selected": { backgroundColor: c("surface-selected") },
    "tooltip": { backgroundColor: c("surface-overlay"), textColor: c("text-primary"), typography: '"{typography.body-s}"', rounded: '"{rounded.sm}"' },
    ...Object.fromEntries(["neutral", "attention", "positive", "negative", "fault", "unavailable"].map((r) => [`decision-badge-${r}`, { backgroundColor: c(`status-${r}-bg`), textColor: c(`status-${r}-fg`), typography: '"{typography.label-s}"', rounded: '"{rounded.pill}"' }])),
  }; };
  L.push("components:");
  for (const t of ["dark", "light"]) for (const [name, props] of Object.entries(comp(t))) L.push(`  ${name}-${t}:`, ...Object.entries(props).map(([k, v]) => `    ${k}: ${v}`));
  L.push("---");
  return L.join("\n");
}

// ---------- sections ----------
const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
const colors = () => [
  "### Semantic tokens", "",
  table(["Token", "CSS variable", "Dark", "Light", "Use"], colorRows.filter((r) => !r.name.startsWith("status")).map((r) => [`\`${r.figma}\``, `\`--cs-${r.name}\``, r.dark, r.light, PURPOSE[r.name] ?? ""])),
  "", "### Status roles", "",
  table(["Role", "fg (Dark / Light)", "bg (Dark / Light)", "border", "Means"], Object.keys(ROLE_MEANING).map((role) => {
    const g = (k) => colorRows.find((r) => r.name === `status-${role}-${k}`);
    return [`\`status/${role}\``, `${g("fg").dark} / ${g("fg").light}`, `${g("bg").dark} / ${g("bg").light}`, g("border").dark, ROLE_MEANING[role]];
  })),
].join("\n");
const typography = () => table(["Style", "Family · weight", "Size / line", "Tracking", "Tailwind"], typo.map((t) => [t.figma, `${t.family} ${t.weight}`, `${t.size} / ${t.line}`, t.tracking ? `${(t.tracking * 100).toFixed(1)}%` : "0", `\`text-${t.name}\``]));
const spacing = () => [
  `Space: ${dims("space").sort((a, b) => px(a.leaf) - px(b.leaf)).map(({ name, leaf }) => `\`${name}\` ${px(leaf)}`).join(" · ")} (px).`, "",
  table(["Density token", "Compact (default)", "Comfortable"], dims("density").map(({ name, leaf }) => [`\`${name}\``, `${px(leaf, "Compact")} px`, `${px(leaf, "Comfortable")} px`])),
].join("\n");
const elevation = () => {
  const s = read("registry/countersign/styles/countersign.css");
  const block = (sel) => s.slice(s.indexOf(sel)).split("}")[0];
  const val = (blk, k) => (blk.match(new RegExp(`--cs-elevation-${k}: ([^;]+);`)) ?? [])[1];
  const dark = block('[data-theme="dark"]'), light = block('[data-theme="light"]');
  return table(["Elevation", "Dark", "Light", "Use"], [["raised", "raised", "Cards, panels"], ["floating", "floating", "Menus, listboxes, popovers, tooltips"], ["overlay", "overlay", "Dialogs, drawers, toasts"]].map(([k, , use]) => [`\`--cs-elevation-${k}\``, `\`${val(dark, k)}\``, `\`${val(light, k)}\``, use]));
};
const radius = () => table(["Token", "Value", "Use"], dims("radius").map(({ name, leaf }) => [`\`rounded-${name}\``, `${px(leaf)} px`, { none: "Table cells, full-bleed rows", xs: "Checkboxes, meter segments", sm: "Inputs, code and nested blocks, tooltips", md: "Cards, panels, toasts", lg: "Dialogs, drawers, outer frames", pill: "Buttons, badges, tags, tabs" }[name] ?? ""]));
const motion = () => table(["Motion token", "Duration", "Easing"], Object.entries(MOTION).map(([k, v]) => [`\`${k}\``, v.duration, `\`${v.timingFunction}\``]));
const decisions = () => table(["State (code)", "UI label", "Glyph", "Ref", "Colour role", "Meaning", "Can the person act?"], ALL_DECISION_STATES.map((s) => [`\`${s}\``, `**${DECISION[s].label}**`, DECISION[s].glyph, DECISION[s].ref, `\`status/${DECISION[s].role}\``, DECISION[s].meaning, DECISION[s].act]));
const runs = () => table(["State (code)", "UI label", "Glyph", "Ref", "Colour role", "Meaning"], RUN_STATES.map((s) => [`\`${s}\``, `**${RUN[s].label}**`, RUN[s].glyph, RUN[s].ref || "—", s === "running" ? "`status/neutral` frame + `accent/live` pulse" : RUN[s].role === "none" ? "`text/secondary`" : `\`status/${RUN[s].role}\``, RUN[s].meaning]));
const qualifiers = () => table(["Qualifier", "Tag text", "Applies to"], QUALIFIERS.map((q) => [`\`${q.qualifier}\``, `\`${q.text}\``, q.appliesTo]));
const docOf = (c) => DOCS.find((d) => d.n === c.docs);
const keyProps = (c) => c.props.filter((p) => !p.name.startsWith("(") && !/^on[A-Z]|, on/.test(p.name)).slice(0, 5).map((p) => `\`${p.name}\``).join(", ");
const components = () => ["trust", "core"].map((g) => [
  `### ${g === "trust" ? "Trust components" : "Core components"}`, "",
  table(["Component", "Use it for", "Key props", "Install"], COMPONENTS.filter((c) => c.group === g).map((c) => [`**${c.name}** (\`${c.exports[0]}\`)`, c.summary, keyProps(c), `\`npx shadcn@latest add @countersign/${c.slug}\``])),
].join("\n")).join("\n\n") + "\n\nBuilding blocks: `@countersign/glyph` (Glyph: decision, fault and run glyphs at 12, 16 and 20 px), `@countersign/countersign-stroke` (CountersignStroke, human-only), `@countersign/decision` (states, labels, actors, `money()`), `@countersign/review` (the sign-off core: versions, signatures, `update()` and `runOnce()`), `@countersign/review-ai-sdk` (`guarded()` and `responseFor()` for AI SDK tools), `@countersign/tokens` (the CSS), `@countersign/utils` (`cn`, `focusRing`).";

const out = read("design/DESIGN.template.md")
  .replace("{{frontmatter}}", frontmatter())
  .replace("{{colors}}", colors()).replace("{{typography}}", typography()).replace("{{spacing}}", spacing())
  .replace("{{elevation}}", elevation()).replace("{{radius}}", radius()).replace("{{motion}}", motion())
  .replace("{{decisions}}", decisions()).replace("{{runs}}", runs()).replace("{{qualifiers}}", qualifiers())
  .replace("{{components}}", components());
if (/\{\{\w+\}\}/.test(out)) throw new Error("unfilled placeholder in DESIGN.template.md");

// ---------- per-component Markdown (docs + skill) ----------
const regItem = (slug) => REGISTRY.items.find((i) => i.name === slug);
function componentMd(c) {
  const d = docOf(c), item = regItem(c.slug);
  const deps = (item?.registryDependencies ?? []).map((x) => x.replace("@countersign/", "")).join(", ");
  return [
    `# ${c.name}`, "", c.summary, "", d.purpose, "",
    "## Install", "", "```sh", `npx shadcn@latest add @countersign/${c.slug}`, "```", "",
    `Brings: ${deps || "nothing else"}${item?.dependencies ? `; npm: ${item.dependencies.join(", ")}` : ""}.`, "",
    `\`\`\`tsx\nimport { ${c.exports.join(", ")} } from "@/components/ui/${c.slug}";\n\`\`\``, "",
    "## Props", "", table(["Prop", "Type", "Default", "Figma property"], c.props.map((p) => [`\`${p.name}\``, `\`${p.type.replaceAll("|", "\\|")}\``, p.default, p.figma])), "",
    "## States", "", d.states, "",
    "## Accessibility", "", ...d.a11y.map((a) => `- ${a}`), "",
    "## Do", "", ...d.do.map((a) => `- ${a}`), "",
    "## Don't", "", ...d.dont.map((a) => `- ${a}`), "",
    "## Copy", "", ...d.copy.map((a) => `- ${a}`), "",
    `Figma: ${c.figma.map((f) => `${f.set} (${f.node}, ${f.variants} variants)`).join(", ")}.`, "",
  ].join("\n");
}
const catalogue = ["# Countersign component catalogue", "", "Every component, its install command, import and props (named like the Figma properties). Generated from content/components.json by scripts/design-md.mjs.", "", ...COMPONENTS.map((c) => componentMd(c).replace(/^# /, "## ").replace(/\n## /g, "\n### "))].join("\n");
// llms.txt is served by app/llms.txt/route.ts, which prefixes each path with the site URL (absolute links on every host).
// This module holds the entries so the drift check still covers them.
const llmsEntries = [{ title: "DESIGN.md", path: "/DESIGN.md", summary: "the whole system for agents (tokens, vocabulary, components, patterns, rules)" }, ...COMPONENTS.map((c) => ({ title: c.name, path: `/components/${c.slug}.md`, summary: c.summary }))];
const llms = `// Generated by scripts/design-md.mjs from content/components.json. Don't edit: run \`npm run design-md\`.\nexport const LLMS_ENTRIES: { title: string; path: string; summary: string }[] = ${JSON.stringify(llmsEntries, null, 2)};\n`;

const files = {
  "DESIGN.md": out,
  "public/DESIGN.md": out,
  "skills/countersign/references/DESIGN.md": out,
  "skills/countersign/references/components.md": catalogue,
  "docs/site/llms.generated.ts": llms,
  ...Object.fromEntries(COMPONENTS.map((c) => [`public/md/components/${c.slug}.md`, componentMd(c)])),
};

const check = process.argv.includes("--check");
const stale = [];
for (const [p, content] of Object.entries(files)) {
  const full = path.join(ROOT, p);
  const current = existsSync(full) ? readFileSync(full, "utf8") : null;
  if (current === content) continue;
  if (check) stale.push(p);
  else { mkdirSync(path.dirname(full), { recursive: true }); writeFileSync(full, content); }
}
if (check) {
  const extra = existsSync(path.join(ROOT, "public/md/components")) ? readdirSync(path.join(ROOT, "public/md/components")).filter((f) => !COMPONENTS.some((c) => `${c.slug}.md` === f)) : [];
  if (stale.length || extra.length) {
    console.error(`DESIGN.md drift: ${[...stale, ...extra.map((f) => `public/md/components/${f} (no component)`)].join(", ")} out of date. Run \`npm run design-md\`.`);
    process.exit(1);
  }
  console.log(`DESIGN.md: up to date (${Object.keys(files).length} generated files match their sources).`);
} else {
  console.log(`DESIGN.md: wrote ${Object.keys(files).length} files (${(Buffer.byteLength(out) / 1024).toFixed(1)} kB, ${out.split("\n").length} lines).`);
}

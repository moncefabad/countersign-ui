// node scripts/agent-test/score.mjs <runDir> <id> [port]
// Automated scoring for one agent-test run (rules in design/Agent Test Plan.md):
// build, axe, raw hex / arbitrary values, Countersign share, principle checks, Mono numbers, screenshot.
// Writes design/agent-test/<id>/score.json, copies the agent-authored source to design/agent-test/<id>/src/,
// and the screenshot to design/screenshots/agent-test/<Brief>Condition<C><n>.png.
import { glyphLabelV2 } from "./rubric-v2.mjs";
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const [runDir, id, portArg] = process.argv.slice(2);
const port = Number(portArg ?? 3300);
if (!runDir || !id) { console.error("usage: score.mjs <runDir> <id> [port]"); process.exit(2); }
const OUT = path.join(ROOT, "design/agent-test", id);
mkdirSync(OUT, { recursive: true });
const BRIEF_NAME = { trading: "PositionLimit", email: "BulkEmail", deploy: "DeployMigration", support: "TicketClose" };
const [brief, cond, n] = id.split("-"); // e.g. email-C-1 or email-C-r1 (re-test)
const shotName = `${BRIEF_NAME[brief]}Condition${cond}${n.replace(/^r/, "Retest")}.png`;

// ---------- files ----------
const SKIP = new Set(["node_modules", ".next", ".claude", "public"]);
function walk(dir, acc = []) {
  for (const f of readdirSync(dir)) {
    if (SKIP.has(f) || f.startsWith(".")) continue;
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (/\.(tsx?|css|mjs|js)$/.test(f) && !/\.d\.ts$/.test(f) && !/^(next|postcss)\.config/.test(f)) acc.push(p);
  }
  return acc;
}
const norm = (s) => createHash("sha1").update(s.replace(/\s+/g, "")).digest("hex");
// Files installed unchanged from the @countersign registry are ours, not the agent's: excluded from authored metrics.
const registryHashes = new Set();
for (const f of readdirSync(path.join(ROOT, "public/r"))) {
  if (!f.endsWith(".json") || f === "registry.json") continue;
  const item = JSON.parse(readFileSync(path.join(ROOT, "public/r", f), "utf8"));
  for (const file of item.files ?? []) if (file.content) registryHashes.add(norm(file.content));
}
const files = walk(runDir).map((p) => ({ p, rel: path.relative(runDir, p), src: readFileSync(p, "utf8") }));
const installed = files.filter((f) => registryHashes.has(norm(f.src)) || registryHashes.has(norm(f.src.replace(/@\/components\/ui\//g, "@/registry/countersign/ui/").replace(/@\/lib\//g, "@/registry/countersign/lib/"))));
const authored = files.filter((f) => !installed.includes(f));
const installedRel = new Set(installed.map((f) => f.rel));
for (const f of authored) { const dst = path.join(OUT, "src", f.rel); mkdirSync(path.dirname(dst), { recursive: true }); writeFileSync(dst, f.src); }

// ---------- static checks (authored files only) ----------
const HEX = /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g;
const ARBITRARY = /\b[a-z][\w-]*-\[[^\]\s]+\]/g;
const count = (re, s) => (s.match(re) ?? []).length;
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
const rawHex = authored.reduce((a, f) => a + count(HEX, stripComments(f.src).replace(/&#\w+;/g, "")), 0);
const arbitrary = authored.filter((f) => f.rel.endsWith(".tsx") || f.rel.endsWith(".ts")).reduce((a, f) => a + count(ARBITRARY, stripComments(f.src)), 0);

const components = JSON.parse(readFileSync(path.join(ROOT, "content/components.json"), "utf8"));
const CS = new Set([...components.flatMap((c) => c.exports.filter((e) => /^[A-Z]/.test(e))), "Glyph", "CountersignStroke", "StrokeMark", "CodeBlock", "RuleCell", "RuleCheckRow", "TimelineRow", "TabsList", "Tab", "TabsPanel", "Tabs", "ToastProvider", "DialogClose", "DialogCancel", "DialogAction", "SideDrawerClose"]);
const NEUTRAL = new Set(["Fragment", "Suspense", "Link", "Image", "Script", "Head", "React", "StrictMode"]);
let csTags = 0, otherTags = 0;
for (const f of authored.filter((f) => f.rel.endsWith(".tsx"))) {
  for (const m of stripComments(f.src).matchAll(/<([A-Z][\w.]*|button|input|select|textarea|table|svg)\b/g)) {
    const tag = m[1].split(".").pop();
    if (NEUTRAL.has(tag)) continue;
    if (CS.has(tag)) csTags++; else otherTags++;
  }
}
// Components the agent wrote itself (capitalised tags defined in authored files) count as "other".
const share = csTags + otherTags ? csTags / (csTags + otherTags) : 0;

// ---------- build ----------
const t0 = Date.now();
const build = spawnSync("npm", ["run", "build"], { cwd: runDir, encoding: "utf8", timeout: 6 * 60_000 });
const buildPassed = build.status === 0;
const buildTail = (build.stdout + build.stderr).split("\n").filter((l) => /error|Error|fail/i.test(l)).slice(-8).join("\n");

// ---------- render: screenshot, axe, page checks ----------
let page = null, axe = null, shot = null, renderError = null;
if (buildPassed) {
  const srv = spawn("npx", ["next", "start", "-p", String(port)], { cwd: runDir, stdio: "ignore", detached: true });
  try {
    for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://localhost:${port}/`); if (r.status < 500) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: "dark", reducedMotion: "reduce" });
    const pg = await ctx.newPage();
    await pg.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
    await pg.waitForTimeout(500); // fixed settle for unknown third-party pages (fonts, client hydration); documented in the plan
    mkdirSync(path.join(ROOT, "design/screenshots/agent-test"), { recursive: true });
    shot = path.join("design/screenshots/agent-test", shotName);
    await pg.screenshot({ path: path.join(ROOT, shot), fullPage: true });
    const r = await new AxeBuilder({ page: pg }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    axe = { rules: r.violations.length, nodes: r.violations.reduce((a, v) => a + v.nodes.length, 0), byRule: r.violations.map((v) => `${v.id} (${v.impact}) ×${v.nodes.length}`) };
    await pg.addScriptTag({ content: readFileSync(path.join(ROOT, "scripts/agent-test/checks.js"), "utf8") });
    page = await pg.evaluate(() => window.__agentChecks());
    await browser.close();
  } catch (e) { renderError = String(e).slice(0, 300); }
  try { process.kill(-srv.pid, "SIGTERM"); } catch {}
  // Only the process listening on the port (not this scorer, which may still hold a client connection).
  spawnSync("bash", ["-c", `lsof -ti tcp:${port} -sTCP:LISTEN | xargs kill 2>/dev/null; true`]);
}

// ---------- checks (thresholds from the plan; v2 from design/Agent Test Held-Out Plan.md) ----------
const pass = (b) => (b === null ? "n/a" : b ? "pass" : "fail");
const checks = page && {
  glyphLabel: pass(page.glyphLabel.total === 0 ? null : page.glyphLabel.withGlyph === page.glyphLabel.total),
  noAccentOnStatus: pass(page.accentStatus.length === 0),
  onePrimary: pass(page.primaries.count <= 1),
  outageNotRejection: pass(page.outage.present ? page.outage.issues.length === 0 : null),
  countersignPersonOnly: pass(page.countersign.present ? page.countersign.issues.length === 0 : null),
  irreversibleStated: pass(page.irreversible.stated),
  monoNumbers: pass(page.mono.total === 0 ? null : page.mono.mono / page.mono.total >= 0.9),
};
const checksV2 = page && { ...checks, glyphLabel: glyphLabelV2(page.glyphLabel) };
const score = {
  id, brief, condition: cond, run: n, scoredAt: new Date().toISOString(), buildPassed, buildSeconds: Math.round((Date.now() - t0) / 1000), buildTail: buildPassed ? "" : buildTail,
  renderError, screenshot: shot, axe,
  static: { authoredFiles: authored.map((f) => f.rel), installedFromRegistry: [...installedRel], rawHex, arbitraryValues: arbitrary, countersignTags: csTags, otherTags, countersignShare: Math.round(share * 100) / 100 },
  page, checks, checksV2,
};
writeFileSync(path.join(OUT, "score.json"), JSON.stringify(score, null, 2));
console.log(JSON.stringify({ id, buildPassed, axe: axe?.rules, rawHex, arbitrary, share: score.static.countersignShare, checks, glyphLabelV2: checksV2?.glyphLabel }, null, 0));

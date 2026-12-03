// node scripts/agent-test/report.mjs [--rubric v2] <ids...>  → prints the Markdown results table rows and condition means
// for the given run ids, from design/agent-test/<id>/{score,session}.json and design/agent-test/manual.json (v2: manual-v2.json).
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { glyphLabelV2 } from "./rubric-v2.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const argv = process.argv.slice(2);
const V2 = argv[0] === "--rubric" && argv[1] === "v2";
const ids = V2 ? argv.slice(2) : argv;
const manualFile = V2 ? "design/agent-test/manual-v2.json" : "design/agent-test/manual.json";
const manual = existsSync(path.join(ROOT, manualFile)) ? JSON.parse(readFileSync(path.join(ROOT, manualFile), "utf8")) : {};
delete manual._note;
const load = (id, f) => { const p = path.join(ROOT, "design/agent-test", id, f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null; };
const V = { pass: "✓", fail: "✗", "n/a": "–" };
const CHECKS = ["glyphLabel", "noAccentOnStatus", "onePrimary", "outageNotRejection", "countersignPersonOnly", "irreversibleStated", "monoNumbers"];

const rows = [];
const agg = {};
for (const id of ids) {
  const s = load(id, "score.json"), sess = load(id, "session.json");
  if (!s) { rows.push(`| ${id} | not scored |`); continue; }
  // v1 checks as scored; v2 recomputes 6a from the stored list (identical to checksV2 for runs scored after v2).
  const v1 = s.checks ?? {};
  const v = V2 && s.page ? { ...v1, glyphLabel: glyphLabelV2(s.page.glyphLabel) } : v1;
  const passed = CHECKS.filter((k) => v[k] === "pass").length, applicable = CHECKS.filter((k) => v[k] && v[k] !== "n/a").length;
  const m = manual[id];
  const mTotal = m ? Object.values(m.scores).reduce((a, b) => a + b, 0) : null;
  const turns = sess?.session?.num_turns ?? "?";
  const mins = sess ? Math.round(sess.wallSeconds / 6) / 10 : "?";
  rows.push(`| ${id} | ${s.buildPassed ? "✓" : "✗"} | ${s.axe ? `${s.axe.rules} / ${s.axe.nodes}` : "–"} | ${s.static.rawHex} | ${s.static.arbitraryValues} | ${s.condition === "A" ? "–" : s.static.countersignShare} | ${CHECKS.map((k) => V[v[k]] ?? "–").join(" ")} | ${applicable ? `${passed}/${applicable}` : "–"} | ${s.page ? `${s.page.mono.mono}/${s.page.mono.total}` : "–"} | ${mTotal ?? "–"} | ${turns} | ${mins} |`);
  const c = (agg[s.condition] ??= { n: 0, build: 0, axeRules: [], hex: [], arb: [], share: [], checkRate: [], manual: [] });
  c.n++; if (s.buildPassed) c.build++;
  if (s.axe) c.axeRules.push(s.axe.rules);
  c.hex.push(s.static.rawHex); c.arb.push(s.static.arbitraryValues); c.share.push(s.static.countersignShare);
  if (applicable) c.checkRate.push(passed / applicable);
  if (mTotal !== null) c.manual.push(mTotal);
}
const mean = (a) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 100) / 100 : "–");
console.log("| Run | Build | axe rules / nodes | Raw hex | Arbitrary | CS share | 6a 6b 6c 6d 6e 6f 7 | Checks passed | Mono | Manual /12 | Turns | Min |");
console.log("|---|---|---|---|---|---|---|---|---|---|---|---|");
console.log(rows.join("\n"));
console.log("\n| Condition | Runs | Builds | Mean axe rules | Mean raw hex | Mean arbitrary | Mean CS share | Mean checks passed | Mean manual /12 |");
console.log("|---|---|---|---|---|---|---|---|---|");
for (const [k, c] of Object.entries(agg).sort()) console.log(`| ${k} | ${c.n} | ${c.build}/${c.n} | ${mean(c.axeRules)} | ${mean(c.hex)} | ${mean(c.arb)} | ${k === "A" ? "–" : mean(c.share)} | ${c.checkRate.length ? `${Math.round(mean(c.checkRate) * 100)} %` : "–"} | ${mean(c.manual)} |`);

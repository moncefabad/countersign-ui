// node scripts/agent-test/run.mjs <id> [<id> ...]   e.g. trading-A-1 email-C-2 deploy-C-r1
// Creates a fresh scratch app for each run from the template, adds only what the condition gives it, and runs a
// new headless Claude Code session in it (rules in design/Agent Test Plan.md). Runs the given ids in parallel.
// Writes design/agent-test/<id>/session.json (the CLI's JSON result: final message, turns, duration, cost estimate).
import { spawn, execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync, cpSync, rmSync, realpathSync } from "node:fs";
import path from "node:path";
import { userInfo } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BASE = process.env.AGENT_TEST_DIR;            // folder that holds template/ and runs/, outside the repo
if (!BASE) { console.error("Set AGENT_TEST_DIR (folder with template/)"); process.exit(2); }
const MODEL = "claude-sonnet-5-5";
const TIMEOUT_MS = 40 * 60_000;
// The first plan (frozen at the first run) holds briefs 1–3, the common instructions and the condition lines; the
// held-out plan holds brief 4. Both are read verbatim.
const plan = readFileSync(path.join(ROOT, "design/Agent Test Plan.md"), "utf8") + "\n" + readFileSync(path.join(ROOT, "design/Agent Test Held-Out Plan.md"), "utf8");
const block = (name) => { const m = plan.match(new RegExp("<!-- " + name + " -->\\n```text\\n([\\s\\S]*?)\\n```")); if (!m) throw new Error("missing " + name); return m[1]; };
const BRIEF = { trading: block("brief:trading"), email: block("brief:email"), deploy: block("brief:deploy"), support: block("brief:support") };
const COMMON = block("instructions:common");
const SUFFIX = { A: "", B: block("condition:B"), C: block("condition:C") };

const ALLOWED = ["Bash(npm run build)", "Bash(npm run build:*)", "Bash(npx shadcn add:*)", "Bash(npx shadcn@4.23.1 add:*)", "Bash(npx shadcn@latest add:*)", "Bash(npx tsc:*)", "Bash(npm run lint:*)", "Bash(mkdir:*)"];

function prepare(id) {
  const [brief, cond] = id.split("-");
  const dir = path.join(BASE, "runs", id);
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  mkdirSync(path.dirname(dir), { recursive: true });
  execFileSync("cp", ["-cR", path.join(BASE, "template"), dir]); // APFS clone: identical template, own copy
  if (cond === "B") cpSync(path.join(ROOT, "DESIGN.md"), path.join(dir, "DESIGN.md"));
  if (cond === "C") {
    cpSync(path.join(ROOT, "skills/countersign"), path.join(dir, ".claude/skills/countersign"), { recursive: true });
    writeFileSync(path.join(dir, "components.json"), JSON.stringify({
      $schema: "https://ui.shadcn.com/schema.json", style: "new-york", rsc: true, tsx: true,
      tailwind: { config: "", css: "app/globals.css", baseColor: "neutral", cssVariables: true },
      aliases: { components: "@/components", utils: "@/lib/utils", ui: "@/components/ui", lib: "@/lib", hooks: "@/hooks" },
      iconLibrary: "lucide", registries: { "@countersign": "http://localhost:3100/r/{name}.json" },
    }, null, 2));
  }
  const prompt = [BRIEF[brief], COMMON, SUFFIX[cond]].filter(Boolean).join("\n\n");
  writeFileSync(path.join(dir, ".agent-prompt.txt"), prompt);
  return { dir, prompt };
}

function runOne(id) {
  const { dir, prompt } = prepare(id);
  const out = path.join(ROOT, "design/agent-test", id);
  mkdirSync(out, { recursive: true });
  writeFileSync(path.join(out, "prompt.txt"), prompt);
  const args = ["-p", prompt, "--model", MODEL, "--output-format", "json", "--setting-sources", "project", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}', "--disallowedTools", "WebFetch", "WebSearch", "--permission-mode", "acceptEdits", "--allowedTools", ...ALLOWED, "--no-session-persistence"];
  return new Promise((resolve) => {
    const t0 = Date.now();
    const p = spawn("claude", args, { cwd: dir, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    p.stdout.on("data", (d) => (stdout += d));
    p.stderr.on("data", (d) => (stderr += d));
    const timer = setTimeout(() => p.kill("SIGTERM"), TIMEOUT_MS);
    p.on("close", (code) => {
      clearTimeout(timer);
      let session;
      // The scratch folder's absolute path contains the local user name; record it as $AGENT_TEST_DIR.
      for (const b of [realpathSync(BASE), path.resolve(BASE)]) stdout = stdout.split(b).join("$AGENT_TEST_DIR");
      stdout = stdout.split(userInfo().username).join("<user>"); // partial paths (a cd into a parent folder)
      try { session = JSON.parse(stdout); } catch { session = { parseError: true, stdout: stdout.slice(-2000) }; }
      const record = { id, model: MODEL, exitCode: code, timedOut: Date.now() - t0 >= TIMEOUT_MS, wallSeconds: Math.round((Date.now() - t0) / 1000), stderr: stderr.slice(-1000), session };
      writeFileSync(path.join(out, "session.json"), JSON.stringify(record, null, 2));
      console.log(`${id}: exit ${code}, ${record.wallSeconds} s, turns ${session.num_turns ?? "?"}, denials ${(session.permission_denials ?? []).length}`);
      resolve(record);
    });
  });
}

const ids = process.argv.slice(2);
// Guard (added after the first attempt, 2026-12-03): a zsh loop passed three ids as one argument, which ran a
// single baseline session per wave. Malformed ids now stop the runner before anything starts.
const bad = ids.filter((id) => !/^(trading|email|deploy|support)-[ABC]-r?\d$/.test(id));
if (!ids.length || bad.length) { console.error(`Invalid run id(s): ${bad.map((b) => JSON.stringify(b)).join(", ") || "(none given)"}`); process.exit(2); }
await Promise.all(ids.map(runOne));

// Install test: does Countersign work when installed the way the README says, into a brand-new app?
//
//   node scripts/install-test.mjs [--registry https://countersign.moncef.co/r] [--work <dir>] [--port 3400]
//
// 1. A fresh app outside the repo: create-next-app (the repo's Next.js version), then `shadcn@latest init --defaults`.
// 2. The README steps, nothing else: add the @countersign registry to components.json, `shadcn@latest add
//    @countersign/review-panel @countersign/run-status-banner`, import styles/countersign.css after Tailwind, render both.
//    The starter app is never fixed by hand: if its own fonts or theme are broken, Countersign has to cope.
// 3. Two hosts: the starter as generated (Geist loaded with next/font) and the same app without Geist (next/font
//    removed, and a Geist installed on the machine hidden, so the system-font fallback is what gets tested).
//    Each in dark (no data-theme, dark OS) and light (data-theme="light" on <html>, as the docs say).
// 4. Checks, per case: the fonts Chromium actually used (DevTools CSS.getPlatformFontsForNode) are sans for the
//    panel text and never a serif, code (the tool's name) is mono, the theme applied, Approve works, no console errors.
//    Screenshots go to <work>/shots/InstallTest<Geist|NoGeist><Dark|Light>.png.
// 5. Every registry item added to the same app, then a build.
// Exits 1 if any check fails. Needs network access (npm and the registry) and the repo's Playwright Chromium.
import { execSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const REGISTRY = arg("registry", "https://countersign.moncef.co/r").replace(/\/$/, "");
const WORK = path.resolve(arg("work", path.join(tmpdir(), `countersign-install-test-${Date.now()}`)));
const PORT = Number(arg("port", "3400"));
if (WORK.startsWith(ROOT + path.sep)) throw new Error("--work must be outside the repository");
if (existsSync(path.join(WORK, "app"))) throw new Error(`${WORK}/app exists: use a new --work folder (the test needs a fresh app)`);
const NEXT_VERSION = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).dependencies.next;
const APP = path.join(WORK, "app");
const SHOTS = path.join(WORK, "shots");
mkdirSync(SHOTS, { recursive: true });

const sh = (cmd, cwd = APP) => {
  console.log(`$ ${cmd}`);
  return execSync(cmd, { cwd, stdio: ["ignore", "pipe", "pipe"], encoding: "utf8", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } });
};
const edit = (file, from, to) => {
  const p = path.join(APP, file);
  const s = readFileSync(p, "utf8");
  if (!s.includes(from)) throw new Error(`${file}: expected text not found: ${from}`);
  writeFileSync(p, s.replace(from, to));
};

// 1. Fresh app
sh(`npx --yes create-next-app@${NEXT_VERSION} app --ts --tailwind --app --eslint --no-src-dir --import-alias "@/*" --use-npm --yes`, WORK);
sh("npx --yes shadcn@latest init --defaults --yes");
const shadcnVersion = sh("npx --yes shadcn@latest --version").trim();

// 2. README steps
const cj = JSON.parse(readFileSync(path.join(APP, "components.json"), "utf8"));
cj.registries = { ...cj.registries, "@countersign": `${REGISTRY}/{name}.json` };
writeFileSync(path.join(APP, "components.json"), JSON.stringify(cj, null, 2));
const added = sh("npx --yes shadcn@latest add @countersign/review-panel @countersign/run-status-banner --yes --overwrite");
edit("app/globals.css", '@import "tailwindcss";\n', '@import "tailwindcss";\n@import "../styles/countersign.css";\n');
writeFileSync(
  path.join(APP, "app/page.tsx"),
  `"use client";
import { useState } from "react";
import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
import { RunStatusBanner } from "@/components/ui/run-status-banner";

export default function Page() {
  const [state, setState] = useState<ReviewState>("needs-review");
  return (
    <main style={{ maxWidth: 560, margin: "0 auto", padding: 32 }}>
      <p id="host-text">Host app body text (the app's own font, not Countersign's).</p>
      <RunStatusBanner state="waiting" summary="1 action needs you. The run continues after." />
      <ReviewPanel
        state={state}
        actor="Ops copilot"
        time="14:05:10"
        expiry="expires in 28 min"
        title="Send refund of $240 to order #4821"
        explanation="Needs review · refund policy. $240.00 against a $100.00 auto-approve limit."
        details={[{ key: "Order", value: "#4821 · 2 items · $312.40" }]}
        toolCall={{ name: "refunds.issue", input: { order_id: 4821, amount: 240, currency: "USD" } }}
        consequence="Approve runs refunds.issue once. A sent refund can't be recalled from here."
        onApprove={() => setState("approving")}
        onEdit={() => {}}
        onReject={() => setState("rejected")}
      />
    </main>
  );
}
`,
);

const SERIF = /times|georgia|garamond|baskerville|palatino|cambria|new york|serif$|liberation serif|dejavu serif|noto serif/i;
const results = [];
const fail = (msg) => results.push({ ok: false, msg });
const pass = (msg) => results.push({ ok: true, msg });

async function serve() {
  sh("npm run build");
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], { cwd: APP, stdio: "ignore", detached: true });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`http://localhost:${PORT}`)).ok) return server;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("the app did not start");
}

async function platformFonts(page, cdp, selector) {
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  if (!nodeId) return [];
  const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
  return fonts.map((f) => f.familyName);
}

async function check(host) {
  const server = await serve();
  const browser = await chromium.launch();
  try {
    for (const theme of ["Dark", "Light"]) {
      const page = await browser.newPage({ viewport: { width: 900, height: 900 }, colorScheme: "dark" });
      const errors = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(`http://localhost:${PORT}`, { waitUntil: "networkidle" });
      if (theme === "Light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
      // NoGeist: also hide a Geist installed on this machine, so the case means "Geist unavailable". A failing
      // @font-face isn't enough (Chromium then uses the installed font); one that loads but covers no text is.
      if (host === "NoGeist") await page.addStyleTag({ content: ["Geist", "Geist Mono"].map((f) => `@font-face { font-family: "${f}"; font-weight: 100 900; src: local("Helvetica"), local("Arial"), local("DejaVu Sans"), local("Liberation Sans"); unicode-range: U+E000; }`).join(" ") });
      await page.evaluate(() => document.fonts.ready);
      await page.locator("h3").first().evaluate((el) => el.setAttribute("data-it", "title"));
      await page.getByText("Needs review · refund policy").first().evaluate((el) => el.setAttribute("data-it", "body"));
      // v0.4: numbers in sentences are Geist with tabular figures; ids and code (the tool's name) are Mono.
      await page.getByText("refunds.issue", { exact: true }).first().evaluate((el) => el.setAttribute("data-it", "mono"));
      await page.getByText("1 action needs you.").last().evaluate((el) => el.setAttribute("data-it", "banner"));
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("DOM.enable");
      await cdp.send("CSS.enable");
      const used = {
        host: await platformFonts(page, cdp, "#host-text"),
        title: await platformFonts(page, cdp, '[data-it="title"]'),
        body: await platformFonts(page, cdp, '[data-it="body"]'),
        banner: await platformFonts(page, cdp, '[data-it="banner"]'),
        mono: await platformFonts(page, cdp, '[data-it="mono"]'),
      };
      const panelBg = await page.locator("h3").first().evaluate((el) => getComputedStyle(el.closest("section,[role=region],div.rounded-md") ?? el).backgroundColor);
      const lum = (() => {
        const [r, g, b] = panelBg.match(/\d+(\.\d+)?/g).map(Number);
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      })();
      const id = `${host} ${theme}`;
      for (const part of ["title", "body", "banner"]) {
        const f = used[part].join(", ");
        if (!f || used[part].some((n) => SERIF.test(n))) fail(`${id}: ${part} text uses ${f || "no font"} (serif or missing)`);
        else if (host === "Geist" && !/geist/i.test(f)) fail(`${id}: ${part} text uses ${f}, expected Geist`);
        else if (host === "NoGeist" && /geist/i.test(f)) fail(`${id}: ${part} text uses ${f}, but Geist should be unavailable here`);
        else pass(`${id}: ${part} text uses ${f}`);
      }
      const mono = used.mono.join(", ");
      if (!mono || used.mono.some((n) => SERIF.test(n)) || (host === "Geist" ? !/geist mono/i.test(mono) : /geist/i.test(mono))) fail(`${id}: mono text uses ${mono || "no font"}`);
      else pass(`${id}: mono text uses ${mono}`);
      if ((theme === "Dark" && lum > 0.4) || (theme === "Light" && lum < 0.6)) fail(`${id}: panel background ${panelBg} doesn't match the theme`);
      else pass(`${id}: panel background ${panelBg}`);
      pass(`${id}: host body text uses ${used.host.join(", ")} (context, not a check)`);
      await page.screenshot({ path: path.join(SHOTS, `InstallTest${host}${theme}.png`) });
      await page.getByRole("button", { name: /^Approve/ }).click();
      const approving = await page.getByRole("button", { name: /Approving/ }).count();
      if (approving) pass(`${id}: Approve → Approving…`);
      else fail(`${id}: Approve did not change the panel`);
      if (errors.length) fail(`${id}: console errors: ${errors.join(" | ")}`);
      else pass(`${id}: no console errors`);
      await page.close();
    }
  } finally {
    await browser.close();
    try {
      process.kill(-server.pid);
    } catch {}
  }
}

await check("Geist");
// The same app without Geist: the starter's layout minus next/font (a host that never loaded Geist).
writeFileSync(
  path.join(APP, "app/layout.tsx"),
  `import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Install test (no Geist)" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`,
);
await check("NoGeist");

// Every registry item in the same app: the shadcn CLI rewrites some code for the project's style, so build them all.
const all = (await (await fetch(`${REGISTRY}/registry.json`)).json()).items.map((i) => `@countersign/${i.name}`);
try {
  sh(`npx --yes shadcn@latest add ${all.join(" ")} --yes --overwrite`);
  sh("npm run build");
  pass(`every registry item (${all.length}) installs and builds`);
} catch (e) {
  fail(`installing every registry item: ${String(e.stdout ?? e).slice(-600)}`);
}

console.log(`\nInstall test · registry ${REGISTRY} · create-next-app ${NEXT_VERSION} · shadcn ${shadcnVersion} · app ${APP}`);
console.log(added.split("\n").filter((l) => /Created|Updated|^\s+- /.test(l)).join("\n"));
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.msg}`);
console.log(`Screenshots: ${SHOTS}`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);

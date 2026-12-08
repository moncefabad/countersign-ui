// node scripts/parity-trust.mjs: Figma ↔ code parity sheets for the 15 trust components and the two demos.
// Left: the Figma export at 2x (component sets cropped from design/screenshots/parity/figma-trust/, demo frames
// from design/screenshots/demos/). Right: the same thing in Chromium at 2x (device scale factor 2) from the
// production docs site on :3100: the component page's "Variants and states" section, or the demo page at 1440.
// Then python3 -I scripts/parity_compose.py lays them side by side.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = "http://localhost:3100";
const OUT = "design/screenshots/parity/code-trust";
export const TRUST = [
  ["decision-badge", "DecisionBadge"], ["decision-timeline", "DecisionTimeline"], ["explanation-card", "ExplanationCard"], ["review-panel", "ReviewPanel"],
  ["sign-off-panel", "SignOffPanel"], ["group-review-panel", "GroupReviewPanel"], ["review-desk", "ReviewDesk"], ["tool-call-card", "ToolCallCard"], ["confidence-indicator", "ConfidenceIndicator"], ["data-freshness", "DataFreshness"], ["run-status-banner", "RunStatusBanner"],
  ["outage-state", "OutageState"], ["diff-view", "DiffView"], ["preflight-check", "PreflightCheck"], ["metric-tile", "MetricTile"],
];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
for (const theme of ["dark", "light"]) {
  const T = theme === "dark" ? "Dark" : "Light";
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await ctx.addInitScript((t) => localStorage.setItem("cs-theme", t), theme);
  const page = await ctx.newPage();
  // The sticky site header would cover the top of tall captures.
  await ctx.addInitScript(() => addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = "body > header{display:none!important}"; document.head.append(s); }));
  for (const [slug, name] of TRUST) {
    await page.goto(`${BASE}/components/${slug}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    await page.locator('section[aria-labelledby="examples"]').screenshot({ path: `${OUT}/${name}Code${T}.png` });
  }
  for (const [path, name] of [["/demos/copilot", "CopilotDemo"], ["/demos/trading", "TradingDemo"]]) {
    await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    await page.locator("main").screenshot({ path: `${OUT}/${name}Code${T}.png` });
  }
  await ctx.close();
}
await browser.close();
console.log("code shots in", OUT);

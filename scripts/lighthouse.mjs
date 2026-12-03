// npm run lighthouse: local Lighthouse on the production build (npm run build && npm start first).
// Runs the home page and one component page, mobile and desktop, and writes design/Lighthouse Results.md.
import { writeFileSync, mkdirSync } from "node:fs";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import * as chromeLauncher from "chrome-launcher";

const BASE = process.env.LH_BASE ?? "http://localhost:3100";
const PAGES = ["/", "/components/review-panel", "/demos/copilot", "/demos/trading"];
const CATS = ["performance", "accessibility", "best-practices", "seo"];
const rows = [];
mkdirSync(".lighthouse-tmp", { recursive: true });

for (const path of PAGES) {
  for (const formFactor of ["mobile", "desktop"]) {
    const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new", "--no-first-run"] });
    const flags = { port: chrome.port, output: "json", logLevel: "error", onlyCategories: CATS };
    const r = await lighthouse(BASE + path, flags, formFactor === "desktop" ? desktopConfig : undefined);
    await chrome.kill();
    const lhr = r.lhr;
    const s = Object.fromEntries(CATS.map((c) => [c, Math.round(lhr.categories[c].score * 100)]));
    const a = lhr.audits;
    rows.push({ path, formFactor, ...s, fcp: a["first-contentful-paint"].displayValue, lcp: a["largest-contentful-paint"].displayValue, tbt: a["total-blocking-time"].displayValue, cls: a["cumulative-layout-shift"].displayValue });
    writeFileSync(`.lighthouse-tmp/${path === "/" ? "home" : path.split("/").pop()}-${formFactor}.json`, r.report);
    console.log(path, formFactor, s);
  }
}

const md = `# Lighthouse Results

Local run of Lighthouse ${rows.length ? "13.6.0" : ""} against the production build (\`npm run build && npm start\`, http://localhost:3100) on ${new Date().toISOString().slice(0, 10)}, headless Chrome. Mobile uses Lighthouse's default mobile emulation (simulated throttling); desktop uses its desktop preset. One run per row, so expect a few points of variance in Performance between runs. Command: \`npm run lighthouse\`.

| Page | Form factor | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|---|
${rows.map((r) => `| \`${r.path}\` | ${r.formFactor} | ${r.performance} | ${r.accessibility} | ${r["best-practices"]} | ${r.seo} | ${r.fcp} | ${r.lcp} | ${r.tbt} | ${r.cls} |`).join("\n")}
`;
writeFileSync("design/Lighthouse Results.md", md);

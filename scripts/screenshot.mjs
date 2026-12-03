// node scripts/screenshot.mjs <url> <out.png> [dark|light] [width] [fullPage 1|0]: a page screenshot from the local docs site.
import { chromium } from "@playwright/test";
const [,, url, out, theme = "dark", width = "1440", full = "1"] = process.argv;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: +width, height: 900 } });
await p.addInitScript((t) => { try { localStorage.setItem("cs-theme", t); } catch {} }, theme);
await p.goto(url, { waitUntil: "networkidle" });
await p.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
await p.waitForTimeout(400);
await p.screenshot({ path: out, fullPage: full === "1" });
await b.close();

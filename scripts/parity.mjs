// node scripts/parity.mjs: Figma ↔ code parity sheets.
// Needs a parity build on :3100 (`npm run parity:build && npm start`; production builds leave /parity out) and the Figma exports in design/screenshots/parity/figma/
// (cropped from a Figma export of every Core set in Dark and Light mode). For each component and theme it
// screenshots the code specimens on /parity/<slug>, forcing hover / focus-visible / active through the
// Chrome DevTools Protocol, then lays the Figma PNG and the browser screenshot side by side.
import { chromium } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";

const BASE = "http://localhost:3100";
const OUT = "design/screenshots/parity";
const FIG = `${OUT}/figma`;
const SHEETS = [
  { slug: "button", name: "Button", figma: ["Button", "IconButton"] },
  { slug: "input", name: "Input", figma: ["Input"] },
  { slug: "select", name: "Select", figma: ["Select"], open: ["open"] },
  { slug: "checkbox", name: "CheckboxSwitch", figma: ["Checkbox", "Switch"] },
  { slug: "tabs", name: "Tabs", figma: ["Tab", "Tabs"] },
  { slug: "data-table", name: "DataTable", figma: ["DataTable"] },
  { slug: "dialog", name: "Dialog", figma: ["Dialog"], overlays: ["default", "destructive"] },
  { slug: "side-drawer", name: "SideDrawer", figma: ["SideDrawer"], overlays: ["drawer"], height: 640 },
  { slug: "tooltip", name: "Tooltip", figma: ["Tooltip"], tips: ["top", "bottom"] },
  { slug: "toast", name: "Toast", figma: ["Toast"] },
  { slug: "badge", name: "Badge", figma: ["Badge", "QualifierTag"] },
  { slug: "card", name: "Card", figma: ["Card"] },
];
const only = process.argv[2];
const COLORS = { dark: { bg: "#050505", fg: "#f4f4f4", sub: "#9e9e9e", line: "#262626" }, light: { bg: "#ffffff", fg: "#0a0a0a", sub: "#676767", line: "#ebebeb" } };

async function forceStates(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  const rules = [
    ["[data-force]", null],
    ["[data-force-within] [data-slot=field]", "data-force-within"],
    ["[data-force-input] input", "data-force-input"],
    ["[data-force-trigger] [data-slot=trigger]", "data-force-trigger"],
    ["[data-force-control] [role=checkbox], [data-force-control] [role=switch]", "data-force-control"],
  ];
  for (const [sel, attr] of rules) {
    const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: sel });
    for (const nodeId of nodeIds) {
      const state = await page.evaluate(
        ([s, a, i]) => { const el = document.querySelectorAll(s)[i]; return a ? el.closest(`[${a}]`).getAttribute(a) : el.getAttribute("data-force"); },
        [sel, attr, nodeIds.indexOf(nodeId)],
      );
      const classes = state === "focus-visible" ? ["focus", "focus-visible"] : [state];
      await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: classes });
    }
  }
  return cdp;
}

async function clipShot(page, locator, pad = 24) {
  const b = await locator.boundingBox();
  return page.screenshot({ clip: { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + pad * 2, height: b.height + pad * 2 } });
}

const browser = await chromium.launch();
mkdirSync(OUT, { recursive: true });
for (const theme of ["dark", "light"]) {
  for (const sheet of SHEETS.filter((s) => !only || s.slug === only)) {
    const ctx = await browser.newContext({ viewport: { width: sheet.height ? 1440 : 2000, height: sheet.height ?? 900 }, reducedMotion: "reduce" });
    await ctx.addInitScript((t) => localStorage.setItem("cs-theme", t), theme);
    const page = await ctx.newPage();
    const shots = [];
    if (sheet.overlays) {
      for (const o of sheet.overlays) {
        await page.goto(`${BASE}/parity/${sheet.slug}?open=${o}`, { waitUntil: "networkidle" });
        await page.waitForTimeout(500);
        // Capture the resting state, as in Figma: drop the programmatic focus ring.
        await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
        await page.waitForTimeout(100);
        const el = page.locator('[role="dialog"], [role="alertdialog"]').first();
        shots.push(sheet.slug === "side-drawer" ? await page.screenshot({ clip: { x: 1440 - 480, y: 0, width: 480, height: 640 } }) : await clipShot(page, el));
      }
    } else if (sheet.tips) {
      for (const t of sheet.tips) {
        await page.goto(`${BASE}/parity/${sheet.slug}`, { waitUntil: "networkidle" });
        await page.locator(`[data-tip="${t}"]`).focus();
        await page.waitForTimeout(300);
        shots.push(await clipShot(page, page.locator('[role="tooltip"]').locator("..")));
      }
    } else {
      await page.goto(`${BASE}/parity/${sheet.slug}${sheet.open ? "?open=open" : ""}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(400);
      await forceStates(page);
      await page.waitForTimeout(150);
      for (const el of await page.locator("[data-specimen]").all()) shots.push(await clipShot(page, el, 0));
    }
    await ctx.close();

    const c = COLORS[theme];
    const img = (buf) => `<img style="display:block;width:auto;max-width:none;align-self:flex-start" src="data:image/png;base64,${buf.toString("base64")}">`;
    const figma = sheet.figma.map((f) => img(readFileSync(`${FIG}/${f}Figma${theme === "dark" ? "Dark" : "Light"}.png`))).join("");
    const html = `<!doctype html><html><body style="margin:0;background:${c.bg};color:${c.fg};font:13px/1.4 -apple-system,system-ui,sans-serif">
      <div style="display:flex;gap:32px;padding:24px;align-items:flex-start;width:max-content">
        <div style="display:flex;flex-direction:column;gap:12px"><div style="font-weight:600">Figma · ${sheet.name} · ${theme}</div><div style="display:flex;flex-direction:column;gap:16px">${figma}</div></div>
        <div style="width:1px;align-self:stretch;background:${c.line}"></div>
        <div style="display:flex;flex-direction:column;gap:12px"><div style="font-weight:600">Code · Chromium · ${sheet.name} · ${theme}</div><div style="display:flex;flex-direction:column;gap:16px">${shots.map(img).join("")}</div></div>
      </div><div style="padding:0 24px 20px;color:${c.sub}">Left: Figma export at 1x (Compact). Right: the registry component in Chromium at 1x (Compact); hover, focus-visible and pressed forced with CDP. Generated by scripts/parity.mjs.</div></body></html>`;
    const sp = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await sp.setContent(html, { waitUntil: "load" });
    const file = `${OUT}/${sheet.name}Parity${theme === "dark" ? "Dark" : "Light"}.png`;
    await sp.screenshot({ path: file, fullPage: true });
    await sp.close();
    console.log(file);
  }
}
await browser.close();

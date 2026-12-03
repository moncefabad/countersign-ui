import type { Locator, Page } from "@playwright/test";
import components from "../content/components.json" with { type: "json" };

export async function open(page: Page, path: string, theme: "dark" | "light" = "dark", opts: { reduceMotion?: boolean } = {}) {
  await page.addInitScript(([t, r]) => { try { localStorage.setItem("cs-theme", t as string); if (r) localStorage.setItem("cs-motion", "reduce"); } catch {} }, [theme, !!opts.reduceMotion] as const);
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

export const CORE = components.filter((c) => c.group === "core").map((c) => c.slug);
export const TRUST = components.filter((c) => c.group === "trust").map((c) => c.slug);
export const SLUGS = [...CORE, ...TRUST];
export const CONTENT = ["/getting-started", "/principles", "/vocabulary", "/voice-and-copy", ...["colour", "type", "spacing", "radius", "elevation", "motion"].map((f) => `/foundations/${f}`)];

/** Press Tab until `target` has focus (keyboard-only navigation). */
export async function tabTo(page: Page, target: Locator, max = 80) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`tabTo: never reached ${target}`);
}

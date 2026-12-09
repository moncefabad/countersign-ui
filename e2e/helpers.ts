import type { Locator, Page } from "@playwright/test";
import components from "../content/components.json" with { type: "json" };

export async function open(page: Page, path: string, theme: "dark" | "light" = "dark", opts: { reduceMotion?: boolean } = {}) {
  await throttle(page);
  await page.addInitScript(([t, r]) => { try { localStorage.setItem("cs-theme", t as string); if (r) localStorage.setItem("cs-motion", "reduce"); } catch {} }, [theme, !!opts.reduceMotion] as const);
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

export const CORE = components.filter((c) => c.group === "core").map((c) => c.slug);
export const TRUST = components.filter((c) => c.group === "trust").map((c) => c.slug);
export const SLUGS = [...CORE, ...TRUST];
export const CONTENT = ["/getting-started", "/principles", "/vocabulary", "/voice-and-copy", "/for-ai-agents", "/sign-off", "/group-review", "/standing-permission", "/undo-and-receipt", "/langgraph", "/your-theme", ...["colour", "type", "spacing", "radius", "elevation", "motion"].map((f) => `/foundations/${f}`)];

/** Press Tab until `target` has focus (keyboard-only navigation). */
export async function tabTo(page: Page, target: Locator, max = 80) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`tabTo: never reached ${target}`);
}

/**
 * CPU throttling for load testing: THROTTLE=4 makes the page's CPU 4x slower through the Chrome DevTools
 * Protocol (Emulation.setCPUThrottlingRate). Off by default.
 */
export async function throttle(page: Page) {
  const rate = Number(process.env.THROTTLE ?? 0);
  if (rate > 1) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  }
}

/**
 * Fake the page's timers and pause them, so time only moves with page.clock.runFor(). A plain clock.install()
 * keeps time flowing in real time, which let a streaming row arrive mid-fade while axe was running.
 */
export async function freezeClock(page: Page, opts: { installed?: boolean } = {}) {
  if (!opts.installed) await page.clock.install();
  // pauseAt can only move forward. A 50 ms margin raced under 24-worker load (the round trip took longer and
  // the target was already in the past: 2 of 850 runs, 2026-12-03); 1 s is safe and only moves the paused
  // clock by up to 1 s, which no assertion depends on.
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(new Date(now + 1_000));
}

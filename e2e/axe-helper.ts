import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

export const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Wait until finite animations (fades, the stroke, the audit line) have finished; infinite ones (the live pulse) are ignored. */
export async function settle(page: Page) {
  // Polled from the test side: with the page clock paused (freezeClock), in-page polling would never run.
  // CSS animations run on the real timeline, so they still finish.
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity)))
    .toBe(true);
}

/**
 * Runs axe and fails with the full list of violations. The analysis time is recorded as a test annotation
 * (axe-ms), and the raw violations are attached as JSON, so a failure can't be silent.
 */
export async function expectNoViolations(page: Page, label: string, tags: string[] = [...WCAG, "best-practice"]) {
  await settle(page);
  const t0 = Date.now();
  const r = await new AxeBuilder({ page }).withTags(tags).analyze();
  const ms = Date.now() - t0;
  test.info().annotations.push({ type: "axe-ms", description: `${label}: ${ms}` });
  const lines = r.violations.map((v) => `${label} · ${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  if (lines.length) await test.info().attach(`axe-${label}.json`, { body: JSON.stringify(r.violations, null, 2), contentType: "application/json" });
  expect(lines, `axe violations on ${label}:\n${lines.join("\n")}`).toEqual([]);
}

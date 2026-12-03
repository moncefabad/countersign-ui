import { expect, test } from "@playwright/test";
import { CONTENT, SLUGS } from "./helpers";

// Every page fits a 390 px phone with no horizontal page scroll (wide tables scroll inside their own box).
test.describe("390 px: no horizontal page scroll", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const path of ["/", ...CONTENT, ...SLUGS.map((s) => `/components/${s}`), "/demos/copilot", "/demos/trading"]) {
    test(path, async ({ page }) => {
      await page.goto(path, { waitUntil: "networkidle" });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    });
  }
});

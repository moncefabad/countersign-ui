import { expect, test } from "@playwright/test";
import { CONTENT, SLUGS } from "./helpers";
import { expectNoViolations, WCAG } from "./axe-helper";

// Every page fits a 390 px phone with no horizontal page scroll (wide tables scroll inside their own box).
test.describe("390 px: no horizontal page scroll, and no axe violations at phone width", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const path of ["/", ...CONTENT, ...SLUGS.map((s) => `/components/${s}`), "/demos/copilot", "/demos/trading"]) {
    test(path, async ({ page }) => {
      await page.goto(path, { waitUntil: "networkidle" });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      await expectNoViolations(page, `390 ${path}`);
    });
  }
});

test.describe("390 px: Display menu", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test("theme, density and motion live in one keyboard-operable Display popover", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("radio", { name: "Light" })).toHaveCount(0); // inline settings are hidden below 768
    const trigger = page.getByRole("button", { name: "Display" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("dialog", { name: "Display settings" });
    await expect(menu).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await menu.getByRole("radio", { name: "Light" }).focus();
    await page.keyboard.press("Space");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expectNoViolations(page, "390 display menu open", WCAG);
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
    const height = await page.locator("header").evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeLessThan(120); // the header no longer takes three rows of settings
  });
});

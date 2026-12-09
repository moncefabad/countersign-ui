import { expect, test } from "@playwright/test";
import { CONTENT, SLUGS } from "./helpers";
import { expectNoViolations, WCAG } from "./axe-helper";

// Every page fits a 390 px phone with no horizontal page scroll (wide tables scroll inside their own box).
test.describe("390 px: no horizontal page scroll, and no axe violations at phone width", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const path of ["/", ...CONTENT, ...SLUGS.map((s) => `/components/${s}`), "/demos/copilot", "/demos/trading", "/demos/payment", "/demos/refunds", "/demos/desk", "/demos/permission"]) {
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
    await expect(page.getByRole("radio", { name: "Light" })).toHaveCount(0); // settings live in the menu, not inline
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
    expect(height).toBeLessThan(60); // one row
  });
});

test("390 px: the copilot queue is a two-line list that selects an item and moves focus to its panel", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demos/copilot", { waitUntil: "networkidle" });
  await expect(page.getByRole("grid", { name: "Review queue" })).toHaveCount(0);
  const row = page.getByRole("list", { name: "Review queue" }).getByRole("button", { name: /Cancel · order 4830/ });
  await expect(row).toContainText("$1,180.00");
  await row.click();
  await expect(row).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("heading", { name: "Cancel order #4830 ($1,180.00)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve", exact: true })).toBeFocused();
});

test("header logo: the full logo beside the nav on desktop, the symbol alone on phones, always named Countersign", async ({ page }) => {
  for (const [width, ratio] of [[1440, 1808 / 239], [390, 387 / 228], [360, 387 / 228]]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    const link = page.getByRole("banner").getByRole("link", { name: "Countersign", exact: true });
    const logo = (await link.locator("svg:visible").boundingBox())!;
    expect(logo.width / logo.height).toBeCloseTo(ratio, 1); // never stretched
    const nav = (await page.getByRole("navigation", { name: "Site" }).boundingBox())!;
    expect(nav.x - (logo.x + logo.width)).toBeGreaterThanOrEqual(24);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

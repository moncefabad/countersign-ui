import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { CONTENT, open, SLUGS } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const PAGES = ["/", ...CONTENT, ...SLUGS.map((s) => `/components/${s}`), "/demos/copilot", "/demos/trading"];

for (const theme of ["dark", "light"] as const) {
  test.describe(`axe · ${theme}`, () => {
    for (const path of PAGES) {
      test(`${path} has no violations`, async ({ page }) => {
        // axe on the long component pages takes several seconds; under machine load one run (2026-12-03)
        // ran 3.6x slower and 6 of these tests failed without captured output. Not reproducible in 5 reruns
        // (cold server, 2x concurrent load); the most likely cause is the 30 s default timeout, so allow 60 s.
        test.setTimeout(60_000);
        await open(page, path, theme);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });
    }

    // While a modal overlay is open the rest of the page is hidden on purpose, so page-structure
    // best practices (one main landmark, an h1, content in landmarks) don't apply; WCAG rules do.
    test("open overlays have no violations (dialog, drawer, select, tooltip)", async ({ page }) => {
      const check = async () => {
        const r = await new AxeBuilder({ page }).withTags(TAGS.filter((t) => t !== "best-practice")).analyze();
        expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      };
      await open(page, "/components/dialog", theme);
      await page.getByRole("button", { name: "Delete strategy" }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await page.waitForTimeout(300);
      await check();
      await open(page, "/components/side-drawer", theme);
      await page.getByRole("button", { name: "Explain step 177" }).click();
      await page.waitForTimeout(300);
      await check();
      await open(page, "/components/select", theme);
      await page.getByRole("combobox").first().click();
      await expect(page.getByRole("listbox")).toBeVisible();
      await page.waitForTimeout(200);
      await check();
      await open(page, "/components/tooltip", theme);
      await page.getByRole("button", { name: "What is trade value?" }).focus();
      await expect(page.getByRole("tooltip")).toBeVisible();
      await check();
    });
  });
}

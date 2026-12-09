import { expect, test } from "@playwright/test";
import { CONTENT, open, SLUGS } from "./helpers";
import { expectNoViolations, WCAG } from "./axe-helper";

const PAGES = ["/", ...CONTENT, ...SLUGS.map((s) => `/components/${s}`), "/demos/copilot", "/demos/trading", "/demos/payment", "/demos/refunds", "/demos/desk", "/demos/permission"];

for (const theme of ["dark", "light"] as const) {
  test.describe(`axe · ${theme}`, () => {
    for (const path of PAGES) {
      test(`${path} has no violations`, async ({ page }) => {
        await open(page, path, theme);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expectNoViolations(page, `${theme} ${path}`);
      });
    }

    // While a modal overlay is open the rest of the page is hidden on purpose, so page-structure
    // best practices (one main landmark, an h1, content in landmarks) don't apply; WCAG rules do.
    // One overlay per test: a single test that loaded four pages ran out of its 30 s under load
    // (traces, 2026-12-03: four sequential page loads of 2-8 s each at 4x CPU throttle; axe itself 0.5-1.3 s).
    const OVERLAYS: [string, string, (p: import("@playwright/test").Page) => Promise<void>][] = [
      ["dialog", "/components/dialog", async (p) => { await p.getByRole("button", { name: "Delete strategy" }).click(); await expect(p.getByRole("alertdialog")).toBeVisible(); }],
      ["drawer", "/components/side-drawer", async (p) => { await p.getByRole("button", { name: "Explain step 177" }).click(); await expect(p.getByRole("dialog")).toBeVisible(); }],
      ["select", "/components/select", async (p) => { await p.getByRole("combobox").first().click(); await expect(p.getByRole("listbox")).toBeVisible(); }],
      ["tooltip", "/components/tooltip", async (p) => { await p.getByRole("button", { name: "What is trade value?" }).focus(); await expect(p.getByRole("tooltip")).toBeVisible(); }],
    ];
    for (const [name, path, openIt] of OVERLAYS) {
      test(`open ${name} has no violations`, async ({ page }) => {
        await open(page, path, theme);
        await openIt(page);
        await expectNoViolations(page, `${theme} ${name} open`, WCAG);
      });
    }
  });
}

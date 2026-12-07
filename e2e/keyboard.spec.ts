import { expect, test } from "@playwright/test";
import { open, SLUGS } from "./helpers";

test.describe("keyboard", () => {
  test("home: tab order starts with the skip link, then the logo, the site links, then the theme setting", async ({ page }) => {
    await open(page, "/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: /Countersign/ }).first()).toBeFocused();
    for (const name of ["Docs", "Components", "Demos"]) {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("navigation", { name: "Site" }).getByRole("link", { name })).toBeFocused();
    }
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Display" })).toBeFocused();
  });

  test("theme and density toggles set the attributes and persist", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Display" }).click();
    await page.getByRole("radio", { name: "Light" }).focus();
    await page.keyboard.press("Space");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.locator("label", { hasText: "Comfortable" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-density", "comfortable");
    await page.keyboard.press("Escape");
    const h = await page.getByRole("button", { name: "Copy install command" }).evaluate((el) => getComputedStyle(el).height);
    expect(h).toBe("32px"); // control-height-sm, Comfortable
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("html")).toHaveAttribute("data-density", "comfortable");
  });

  test("button page: tab order follows reading order and focus is visible", async ({ page }) => {
    await open(page, "/components/button");
    const first = page.getByRole("button", { name: "Approve refund" });
    await first.focus();
    const order = ["Edit before running", "Open raw call", "Delete strategy"];
    for (const name of order) {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("button", { name, exact: true }).first()).toBeFocused();
    }
    const outline = await page.evaluate(() => { const s = getComputedStyle(document.activeElement!); return [s.outlineStyle, s.outlineWidth, s.outlineOffset]; });
    expect(outline).toEqual(["solid", "2px", "2px"]);
  });

  test("dialog: Enter opens, focus on Cancel, Tab stays inside, Esc closes and returns focus", async ({ page }) => {
    await open(page, "/components/dialog");
    const trigger = page.getByRole("button", { name: "Approve refund…" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dlg = page.getByRole("dialog", { name: "Approve refund of $240.00?" });
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole("button", { name: "Cancel" })).toBeFocused();
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Tab");
      expect(await dlg.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("destructive dialog: alertdialog, focus on Cancel, Esc closes", async ({ page }) => {
    await open(page, "/components/dialog");
    const trigger = page.getByRole("button", { name: "Delete strategy" });
    await trigger.focus();
    await page.keyboard.press("Space");
    const dlg = page.getByRole("alertdialog");
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("drawer: opens with focus on the title, Esc closes and returns focus", async ({ page }) => {
    await open(page, "/components/side-drawer");
    const trigger = page.getByRole("button", { name: "Explain step 177" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const d = page.getByRole("dialog", { name: "Step 177 · Rejected" });
    await expect(d).toBeVisible();
    await expect(d.getByRole("heading", { name: "Step 177 · Rejected" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(d.getByRole("button", { name: "Close" }).first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(d).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("select: arrows open and move, Enter selects, Esc closes without changing", async ({ page }) => {
    await open(page, "/components/select");
    const trigger = page.getByRole("combobox", { name: "Risk policy" }).first();
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    const list = page.getByRole("listbox");
    await expect(list).toBeVisible();
    await expect(page.getByRole("option", { name: /Default/ })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option", { name: /Loose/ })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(list).toBeHidden();
    await expect(trigger).toHaveText(/Loose/);
    await expect(trigger).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toBeHidden();
    await expect(trigger).toHaveText(/Loose/);
  });

  test("tabs: arrows move and activate, disabled is skipped, Home/End jump; names read the count", async ({ page }) => {
    await open(page, "/components/tabs");
    const rejected = page.getByRole("tab", { name: "Rejected, 2" });
    await expect(rejected).toHaveAttribute("aria-selected", "true");
    await rejected.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Raw messages" })).toBeFocused();
    await expect(page.getByRole("tabpanel")).toHaveText(/Raw agent messages/);
    await page.keyboard.press("Home");
    await expect(page.getByRole("tab", { name: "Timeline, 500" })).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.getByRole("tab", { name: "Raw messages" })).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("tab", { name: "Rejected, 2" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("tabpanel")).toBeFocused();
  });

  test("data table: one tab stop, ↑/↓ move the selection", async ({ page }) => {
    await open(page, "/components/data-table");
    const grid = page.getByRole("grid", { name: "Review queue" });
    const selected = grid.locator('tr[aria-selected="true"]');
    await selected.focus();
    await expect(selected).toContainText("order 4821");
    await page.keyboard.press("ArrowDown");
    await expect(grid.locator('tr[aria-selected="true"]')).toContainText("order 4815");
    await expect(grid.locator('tr[aria-selected="true"]')).toBeFocused();
    expect(await grid.locator('tbody tr[tabindex="0"]').count()).toBe(1);
  });

  test("checkbox and switch toggle with Space", async ({ page }) => {
    await open(page, "/components/checkbox");
    const box = page.getByRole("checkbox", { name: "Notify the customer" }).first();
    await box.focus();
    await page.keyboard.press("Space");
    await expect(box).toHaveAttribute("aria-checked", "true");
    const sw = page.getByRole("switch", { name: "Auto-approve under $100" }).nth(1);
    await sw.focus();
    await page.keyboard.press("Space");
    await expect(sw).toHaveAttribute("aria-checked", "true");
  });

  test("tooltip shows on focus and Esc dismisses", async ({ page }) => {
    await open(page, "/components/tooltip");
    await page.getByRole("button", { name: "What is trade value?" }).focus();
    await expect(page.getByRole("tooltip")).toHaveText(/quantity × price/);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("tooltip")).toBeHidden();
  });

  test("toast: appears without taking focus; F6 moves to the region", async ({ page }) => {
    await open(page, "/components/toast");
    const btn = page.getByRole("button", { name: "Show not-executed" });
    await btn.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem").filter({ hasText: "Approved, not executed" })).toBeVisible();
    await expect(btn).toBeFocused();
    await page.keyboard.press("F6");
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="region"]'))).toBe(true);
  });

  // One page per test (a single test that loaded all 24 pages timed out under 24-worker load, 2026-12-03).
  for (const slug of SLUGS) {
    test(`controls in the examples are at least 24 × 24 px: ${slug}`, async ({ page }) => {
      await open(page, `/components/${slug}`);
      const ex = page.locator("#examples + div");
      const sizes = await ex.locator('button:visible:not([role="checkbox"]):not([role="switch"]), [role="combobox"]:visible').evaluateAll((els) =>
        els.map((e) => { const r = e.getBoundingClientRect(); return { min: Math.min(r.width, r.height), name: e.textContent || e.getAttribute("aria-label") }; }),
      );
      // Checkbox and switch: the target is the whole row (control + label).
      const rows = await ex.locator('[role="checkbox"], [role="switch"]').evaluateAll((els) =>
        els.map((e) => ({ min: e.parentElement!.getBoundingClientRect().height, name: "row of " + e.id })),
      );
      for (const b of [...sizes, ...rows]) expect.soft(b.min, `${slug}: ${b.name}`).toBeGreaterThanOrEqual(24);
    });
  }

  test("reduced motion: spinner and overlays don't animate movement", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "/components/button");
    const anim = await page.locator(".animate-spin").first().evaluate((el) => getComputedStyle(el).animationName);
    expect(anim).toBe("none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.getByRole("button", { name: "Display" }).click();
    await page.locator("label", { hasText: "Reduce" }).click();
    expect(await page.locator(".animate-spin").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});

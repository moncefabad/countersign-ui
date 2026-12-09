import { expect, test, type Page } from "@playwright/test";
import { expectNoViolations } from "./axe-helper";
import { open, tabTo } from "./helpers";

const btn = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const slider = (page: Page, name: string) => page.getByRole("slider", { name });
const guide = (page: Page) => page.locator("[data-guide] [role=status]");
const row = (page: Page, order: number) => page.locator(`[data-refund="refund-${order}"]`);

async function draftUnder50(page: Page) {
  for (const name of ["Largest refund", "Total"]) { await tabTo(page, slider(page, name)); await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft"); }
  await expect(slider(page, "Largest refund")).toHaveAttribute("aria-valuetext", "$50.00");
  await expect(slider(page, "Total")).toHaveAttribute("aria-valuetext", "$500.00");
}

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`Should the agent stop asking? Keyboard only at ${width}: draft, sign, watch, undo, receipt`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, "/demos/permission", "dark", { reduceMotion: true });
    // At the start, loose limits: all 5 refunds from the tracking outage would have been approved.
    await expect(page.locator("[data-permission-preview] h3")).toHaveText(/this would have approved 17 refunds, \$544\.00\. 5 of them were later sent back\./);
    await draftUnder50(page);
    await expect(page.locator("[data-permission-preview] h3")).toHaveText(/16 refunds, \$491\.00\. 4 of them were later sent back\./);
    await expect(page.getByRole("heading", { name: "Late refunds under $50" })).toBeVisible();
    await expect(guide(page)).toContainText("It would still have approved 4 refunds that were later sent back.");
    await expect(page.getByText(/In the last 30 days it would also have approved the 4 refunds that were later sent back\./)).toBeVisible();

    await tabTo(page, btn(page, "Sign permission"));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "New refunds" })).toBeFocused();
    await expect(page.locator("[data-refund]")).toHaveCount(5);
    await expect(guide(page)).toContainText("3 went through without asking you. 2 came back");
    for (const o of [7720, 7721, 7724]) await expect(row(page, o)).toHaveAttribute("data-state", "executed");
    await expect(row(page, 7722)).toContainText("Back to you: It’s $72.40, over the $50.00 limit for one refund.");
    await expect(row(page, 7723)).toContainText("It has no check result, so the permission can’t be used.");
    await expect(row(page, 7720)).toContainText("Approved by the permission, not a person");
    await expect(page.locator("[data-permission-panel]")).toContainText("Used 3 of 60 · $54.00 of $500.00 · ends 10 January");
    await expect(page.locator("[data-permission-panel] [data-countersign-stroke]")).toHaveCount(1); // the owner's, on the permission
    await expect(page.locator("[data-refund] [data-countersign-stroke]")).toHaveCount(0); // none on the refunds

    await tabTo(page, btn(page, "Undo Refund order 7720"));
    await page.keyboard.press("Enter");
    await expect(row(page, 7720).getByRole("group", { name: "Confirm the undo" })).toContainText("Takes $18.00 back from the customer’s card.");
    await expect(btn(page, "Confirm undo: Refund order 7720")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(row(page, 7720)).toContainText("Undone by Sam Reyes · 18:14");
    await expect(row(page, 7720)).toContainText("It stays Executed");
    await expect(row(page, 7720)).toHaveAttribute("data-state", "executed");
    await tabTo(page, btn(page, "Receipt for Refund order 7720"));
    await page.keyboard.press("Enter");
    const receipt = page.locator("[data-receipt]");
    await expect(receipt.getByRole("heading", { name: "Receipt" })).toBeFocused();
    await expect(receipt).toContainText("This is a record, not legal proof.");
    await expect(receipt).toContainText("Approved by the permission Late refunds under $50, version 1, owned by Sam Reyes. No person signed this request");
    await expect(receipt).toContainText("Undone");
    await tabTo(page, btn(page, "Check the fingerprint"));
    await page.keyboard.press("Enter");
    await expect(receipt.getByRole("status")).toContainText("Consistent with itself. Not checked against your records.");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  });
}

test("on a phone, the past comes before Sign, and after signing the new refunds come first", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/demos/permission", "dark", { reduceMotion: true });
  const past = (await page.locator("[data-permission-preview]").boundingBox())!, sign = (await btn(page, "Sign permission").boundingBox())!;
  expect(sign.y).toBeGreaterThan(past.y + past.height);
  await btn(page, "Sign permission").click();
  await expect(page.locator("[data-refund]")).toHaveCount(5);
  const list = (await page.getByRole("heading", { name: "New refunds" }).boundingBox())!, panel = (await page.locator("[data-permission-panel]").boundingBox())!;
  expect(list.y).toBeLessThan(panel.y);
});

test("without reduced motion the refunds arrive one by one, and the permission can be paused for the next one", async ({ page }) => {
  await open(page, "/demos/permission");
  await btn(page, "Sign permission").click();
  await expect(page.locator("[data-refund]")).toHaveCount(1);
  await expect(page.locator("[data-refund]")).toHaveCount(5, { timeout: 8000 });
  await btn(page, "Pause").click();
  await expect(page.locator("[data-permission-panel]")).toHaveAttribute("data-state", "paused");
  await expect(page.locator("[data-permission-panel]")).toContainText("Paused by Sam Reyes");
  await btn(page, "Resume").click();
  await expect(page.locator("[data-permission-panel]")).toHaveAttribute("data-state", "in-force");
});

test("printed, the receipt is the only thing on the page, in black on white", async ({ page }) => {
  await open(page, "/demos/permission", "dark", { reduceMotion: true });
  await btn(page, "Sign permission").click();
  await btn(page, "Receipt for Refund order 7720").click();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-receipt]")).toBeVisible();
  for (const hidden of ["[data-guide]", "[data-permission-panel]", "[data-receipt-actions]"]) await expect(page.locator(hidden)).toBeHidden();
  const colours = await page.locator("[data-receipt]").evaluate((el) => [...new Set([el, ...el.querySelectorAll("*")].map((e) => getComputedStyle(e).color))]);
  expect(colours).toEqual(["rgb(0, 0, 0)"]);
});

for (const theme of ["dark", "light"] as const) {
  test(`no axe violations after signing, with an undo and the receipt open (${theme})`, async ({ page }) => {
    await open(page, "/demos/permission", theme, { reduceMotion: true });
    await btn(page, "Sign permission").click();
    await page.waitForTimeout(600); // a press in a button's first half second is ignored, as a double press would be
    await btn(page, "Undo Refund order 7721").click();
    await page.waitForTimeout(600);
    await btn(page, "Confirm undo: Refund order 7721").click();
    await expect(row(page, 7721)).toContainText("Undone by Sam Reyes");
    await btn(page, "Receipt for Refund order 7721").click();
    await btn(page, "Check the fingerprint").click();
    await expect(page.locator("[data-receipt] [role=status]")).toContainText("Consistent with itself");
    await expectNoViolations(page, `${theme} /demos/permission, end`);
  });
}

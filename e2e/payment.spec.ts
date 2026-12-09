import { expect, test, type Page } from "@playwright/test";
import { expectNoViolations } from "./axe-helper";
import { open } from "./helpers";

const btn = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const panel = (page: Page) => page.locator("[data-sign-off-panel]");
const press = async (page: Page, name: string | RegExp) => { await btn(page, name).focus(); await page.keyboard.press("Enter"); };

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test(`supplier payment, keyboard only at ${width}: the change voids Sam's signature, Dana catches it, the old account is paid`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "/demos/payment");
    await expect(panel(page)).not.toContainText("The request says");
    await press(page, /^Ending 4410/);
    await press(page, "Approve payment");
    await expect(panel(page).getByText("Nothing has run. A second person has to sign it too.")).toBeFocused();
    await expectNoViolations(page, `${width} signed by one`);

    await press(page, "Change the bank account");
    await expect(btn(page, "Show version 2")).toBeVisible();
    await expect(panel(page)).not.toContainText("7731"); // nothing swapped under the reader
    await expect(panel(page)).toContainText("0 of 2 signed");
    await expect(panel(page).getByRole("list", { name: "Signatures" })).toContainText("no longer counts");
    await expectNoViolations(page, `${width} changed while open`);

    await press(page, "Switch to Dana");
    await expect(panel(page)).toContainText("Sam Reyes signed version 1 · no longer counts");
    await press(page, "Not confirmed");
    await expect(btn(page, "Approve payment")).toHaveAttribute("aria-disabled", "true");
    await press(page, "Send back");
    await page.keyboard.type("Who confirmed the new account?");
    await page.keyboard.press("Enter");
    await press(page, "Show version 3");
    await press(page, /^Ending 4410/);
    await press(page, "Approve payment");
    await press(page, "Switch to Sam");
    await expect(panel(page)).toContainText("1 of 2 signed");
    await expect(page.getByRole("main")).not.toContainText("Dana Okafor signed"); // Sam decides alone
    await press(page, /^Ending 4410/);
    await press(page, "Approve payment");
    await expect(panel(page)).toContainText("Paid to the account ending 4410");
    await expect(panel(page).locator("[data-countersign-stroke]")).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expectNoViolations(page, `${width} paid`);
  });
}

test("Send back with no question says what to write, out loud too", async ({ page }) => {
  await open(page, "/demos/payment");
  await btn(page, "Send back").click();
  await panel(page).getByRole("button", { name: "Send back" }).click();
  const field = page.getByRole("textbox");
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(panel(page).getByRole("status").filter({ hasText: "Write what’s wrong, or what should change." })).toHaveCount(1);
  await expectNoViolations(page, "empty question");
  await field.fill("Who asked for this?");
  await expect(field).not.toHaveAttribute("aria-invalid");
});

test("every way to cheat is refused, with the reason", async ({ page }) => {
  await open(page, "/demos/payment");
  for (const [name, reason] of [["Sign twice as Sam", "Sam Reyes has already signed."], ["Sign as the agent", "Only a person can do this."], ["Run the old version", "Version 1 was replaced by version 2."], ["Run it twice", "This already ran. It won't run twice."]]) {
    await btn(page, name).click();
    await expect(page.getByRole("listitem").filter({ has: btn(page, name) })).toContainText(`Refused. ${reason}`);
  }
});

test("1440 × 900: the changed payment fits without scrolling, and picking an answer doesn't move the buttons", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "/demos/payment");
  const top = async () => Math.round((await btn(page, "Approve payment").boundingBox())!.y);
  const before = await top();
  const cheat = Math.round((await page.getByRole("heading", { name: "Try to cheat" }).boundingBox())!.y);
  for (const name of [/^Ending 2096/, /^Ending 4410/, /^I’m not sure/]) { await btn(page, name).click(); expect(await top()).toBe(before); }
  await btn(page, "Approve payment").click();
  await btn(page, "Change the bank account").click();
  await btn(page, "Switch to Dana").click();
  const box = (await panel(page).boundingBox())!;
  expect(Math.round((await page.getByRole("heading", { name: "Try to cheat" }).boundingBox())!.y)).toBe(cheat); // nothing slid up on the way
  expect(box.y + box.height).toBeLessThanOrEqual(900);
});

test("390 px: the actions stay on screen while you read", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/demos/payment");
  for (const name of ["Approve payment", "Reject", "Send back"]) { const b = (await btn(page, name).boundingBox())!; expect(b.y + b.height).toBeLessThanOrEqual(844); expect(b.height).toBeGreaterThanOrEqual(44); }
});

import { expect, test, type Page } from "@playwright/test";
import { expectNoViolations } from "./axe-helper";
import { open } from "./helpers";

const btn = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const panel = (page: Page) => page.locator("[data-group-review-panel]");
const press = async (page: Page, name: string | RegExp) => { await btn(page, name).first().focus(); await page.keyboard.press("Enter"); };
const openNext = /^Open Refund order \d+$/;

/** Makes the browser's random source give fixed numbers, so a test can choose which refunds are picked. */
const picks = (page: Page, n: number) => page.addInitScript((v) => { crypto.getRandomValues = ((a: Uint32Array) => a.fill(v)) as typeof crypto.getRandomValues; }, n);
// The 11 in order: 0 lost, 1 delivered, 2 returned, 3 lost… Always taking the first gives lost, delivered, returned.

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test(`14 refunds, keyboard only at ${width}: a delivered parcel stops the group`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await picks(page, 0);
    await open(page, "/demos/refunds");
    await expect(panel(page)).toContainText("Open 3 picked at random");
    await expect(btn(page, "Approve 11 refunds")).toHaveAttribute("aria-disabled", "true");
    await press(page, openNext);
    await expect(page.locator("[data-evidence]")).toBeFocused();
    await expectNoViolations(page, `${width} opened`);
    await press(page, "Lost");
    await press(page, /^Save answer/);
    await expect(btn(page, openNext).first()).toBeFocused(); // the next one, never Approve
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-evidence]")).toContainText("Delivered 1 Dec");
    await press(page, "Delivered");
    await press(page, /^Save answer/);
    await expect(panel(page)).toContainText("These can’t be approved together any more");
    await expect(btn(page, /^Approve/)).toHaveCount(0);
    await expect(page.locator("[data-guide]")).toContainText("Caught");
    await expectNoViolations(page, `${width} stopped`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await press(page, "Send all back");
    await expect(page.getByRole("textbox")).toHaveValue(/Delivered/);
    await page.keyboard.press("Enter");
    await expect(panel(page)).toContainText("Sam Reyes sent back 11 refunds");
  });
}

test("a sample that misses: the refunds run, and the page says 5 were wrong", async ({ page }) => {
  await page.addInitScript(() => { const order = [0, 1, 1]; let i = 0; crypto.getRandomValues = ((a: Uint32Array) => a.fill(order[i++ % 3])) as typeof crypto.getRandomValues; }); // lost, returned, lost
  await open(page, "/demos/refunds");
  for (const a of ["Lost", "Returned", "Lost"]) { await btn(page, openNext).first().click(); await expect(page.locator("[data-evidence]")).toContainText(a); await btn(page, a).click(); await btn(page, /^Save answer/).click(); await expect(btn(page, /^Saved answer/)).toBeVisible(); }
  await expect(panel(page)).toContainText("Nobody has looked at the other 8.");
  await btn(page, "Approve 11 refunds").click();
  await expect(panel(page)).toContainText("Sam Reyes signed 11 refunds, $412.50 in total, and opened 3");
  await expect(panel(page).locator("[data-countersign-stroke]")).toHaveCount(1);
  await expect(page.locator("[data-guide]")).toContainText("5 were wrong: $201.00");
  await expect(page.locator("[data-guide]")).toContainText("12% of the time");
});

for (const [width, height] of [[1440, 900], [1024, 800], [390, 844], [320, 640]]) {
  test(`${width} px: saving an answer moves nothing, so a double click on it never approves`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => { const order = [0, 1, 1]; let i = 0; crypto.getRandomValues = ((a: Uint32Array) => a.fill(order[i++ % 3])) as typeof crypto.getRandomValues; });
    await open(page, "/demos/refunds");
    for (const a of ["Lost", "Returned", "Lost"]) {
      await btn(page, openNext).first().click();
      await expect(page.locator("[data-evidence]")).toContainText(a);
      await btn(page, a).click();
      const save = btn(page, /^Save answer/), approve = btn(page, "Approve 11 refunds");
      await save.scrollIntoViewIfNeeded();
      const at = (await save.boundingBox())!, gap = (await approve.boundingBox())!.y - at.y;
      for (let i = 0; i < 2; i++) { await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2); await page.waitForTimeout(80); }
      const after = btn(page, /^Saved answer/);
      await expect(after).toBeVisible();
      expect(Math.abs((await approve.boundingBox())!.y - (await after.boundingBox())!.y - gap)).toBeLessThanOrEqual(width < 768 ? 20 : 1);
    }
    await expect(panel(page)).toHaveAttribute("data-state", "open");
  });
}

test("a wrong answer: the panel doesn't vouch for it, and the end says which one it was", async ({ page }) => {
  await picks(page, 0); // lost, delivered, returned
  await open(page, "/demos/refunds");
  for (const [record, a] of [["Lost", "Lost"], ["Delivered 1 Dec", "Lost"], ["Returned", "Returned"]]) { await btn(page, openNext).first().click(); await expect(page.locator("[data-evidence]")).toContainText(record); await btn(page, a).click(); await btn(page, /^Save answer/).click(); await expect(btn(page, /^Saved answer/)).toBeVisible(); }
  await expect(panel(page)).toContainText("You opened 3. Your answers fit the rule.");
  await btn(page, "Approve 11 refunds").click();
  await expect(page.locator("[data-guide]")).toContainText("One of them was order 7702, which you opened.");
});

test("“I can’t tell” for a parcel that had arrived says so", async ({ page }) => {
  await picks(page, 1);
  await open(page, "/demos/refunds");
  await btn(page, openNext).first().click(); await btn(page, "I can’t tell").click(); await btn(page, /^Save answer/).click();
  await expect(page.locator("[data-guide]")).toContainText("That parcel had arrived, and so had 4 of the others");
});

test("the unavailable Approve says why, an extra refund isn't called random, and an empty Send back says what to write", async ({ page }) => {
  await open(page, "/demos/refunds");
  const y = (await btn(page, "Approve 11 refunds").boundingBox())!.y;
  await btn(page, "Approve 11 refunds").click({ force: true }); // aria-disabled: Playwright won't press it unless forced, a person can
  expect((await btn(page, "Approve 11 refunds").boundingBox())!.y).toBe(y); // the message goes below
  await expect(panel(page).getByRole("status").filter({ hasText: "Open and answer the 3 picked refunds first." })).toBeVisible();
  await panel(page).getByText(/^All 11/).click();
  await btn(page, /^Open Refund order \d+ too$/).first().click();
  await expect(panel(page)).toContainText("Open 3 picked at random, and 1 you chose");
  await btn(page, "Send all back").click();
  await btn(page, "Send 11 back").click();
  await expect(page.getByRole("textbox")).toBeFocused();
  await expect(panel(page).getByText("Write what’s wrong, or what should change.").first()).toBeVisible();
  await expectNoViolations(page, "empty reason");
});

test("the chance control works its numbers out", async ({ page }) => {
  await picks(page, 1); // the first pick is a delivered one
  await open(page, "/demos/refunds");
  await btn(page, openNext).first().click(); await btn(page, "Delivered").click(); await btn(page, /^Save answer/).click();
  const chance = page.locator("[data-chance]");
  await expect(chance).toContainText("88%");
  await btn(page, "1 wrong").click();
  await expect(chance).toContainText("27%");
  await btn(page, "Open 5: 45%").click();
  await expect(chance).toContainText("if you open 5 of 11 and 1 is wrong");
  await expectNoViolations(page, "chance");
});

test("both ways to cheat are refused", async ({ page }) => {
  await open(page, "/demos/refunds");
  for (const [name, reason] of [["Skip the sample", "Open and answer the 3 refunds picked at random first."], ["Slip in $48,000", "The payment was set apart. It needs two signatures."]]) {
    await btn(page, name).click();
    await expect(page.getByRole("listitem").filter({ has: btn(page, name) })).toContainText(`Refused. ${reason}`);
  }
});

test.describe("review desk", () => {
  const row = (page: Page, text: string) => page.locator("[data-row]").filter({ hasText: text });

  test("1440 × 900: 17 to review in 4 rows, no key fact in the queue, and the group's decision needs no scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/demos/desk");
    await expect(page.getByRole("heading", { name: "17 to review" })).toBeVisible();
    await expect(page.locator("[data-row]")).toHaveCount(4);
    for (const secret of ["customers-production", "4410"]) await expect(page.getByRole("list", { name: "To review" })).not.toContainText(secret);
    await row(page, "14 refunds").click();
    await btn(page, openNext).first().click();
    const b = (await btn(page, "Approve 11 refunds").boundingBox())!;
    expect(b.y + b.height).toBeLessThanOrEqual(900); // even with one opened
  });

  test("nothing moves by itself, and Next is the only way on", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/demos/desk");
    const y = async () => (await row(page, "14 refunds").boundingBox())!.y, before = await y();
    await btn(page, "Add a new request").click();
    await expect(btn(page, "Show 1 new")).toBeVisible();
    expect(await y()).toBe(before);
    await row(page, "Deploy web 4.18.0").click();
    await btn(page, "Approve").click();
    await expect(page.getByRole("heading", { name: "Deploy web 4.18.0" })).toBeVisible();
    expect(await y()).toBe(before);
    const next = (await btn(page, /^Next:/).boundingBox())!;
    await page.mouse.dblclick(next.x + 10, next.y + 10); // a double click must not decide on the next request
    await expect(btn(page, "Waiting 1")).toBeVisible();
    await expect(btn(page, "Done 0")).toBeVisible();
  });

  test("offline: read, but not approve, and nothing is sent later", async ({ page, context }) => {
    await open(page, "/demos/desk");
    await row(page, "Deploy").click();
    await context.setOffline(true);
    await expect(page.getByText("Nothing is saved up to send later.")).toBeVisible();
    await btn(page, "Approve").click({ force: true });
    await context.setOffline(false);
    await expect(btn(page, "Approve")).not.toHaveAttribute("aria-disabled", "true");
    await expect(page.locator("[data-sign-off-panel]")).toHaveAttribute("data-state", "needs-review");
  });

  test("shortcuts move focus, approve nothing and can be turned off", async ({ page }) => {
    await open(page, "/demos/desk");
    await row(page, "Deploy").click();
    for (const k of "abcdefghijklmnopqrstuvwxyz") await page.keyboard.press(k);
    await expect(btn(page, "To review 17")).toBeVisible();
    await page.keyboard.press("?");
    await page.getByRole("switch", { name: /shortcuts/ }).click();
    await page.keyboard.press("Escape");
    await page.reload({ waitUntil: "networkidle" });
    await page.keyboard.press("?");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("phone: a double tap on a row opens the request, and never approves it", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true }), page = await context.newPage();
    await open(page, "/demos/desk");
    for (const y of [290, 310, 330]) { // where Approve turns up once the request is open
      await row(page, "Deploy").waitFor();
      await page.evaluate((to) => { document.body.style.paddingBottom = "900px"; const e = [...document.querySelectorAll("[data-row]")].find((x) => x.textContent!.includes("Deploy"))!; window.scrollBy(0, e.getBoundingClientRect().top + 30 - to); }, y);
      for (let i = 0; i < 2; i++) { await page.touchscreen.tap(120, y); await page.waitForTimeout(60); }
      await expect(page.locator("[data-sign-off-panel]")).toHaveAttribute("data-state", "needs-review");
      await page.goBack();
    }
    await row(page, "Deploy").click();
    await page.waitForTimeout(600);
    await btn(page, "Approve").click(); // a tap of its own still works
    await expect(btn(page, /^Next:/)).toBeVisible();
    const panel = (await page.locator("[data-sign-off-panel]").boundingBox())!, next = (await btn(page, /^Next:/).boundingBox())!;
    expect(next.y).toBeGreaterThanOrEqual(panel.y + panel.height); // below the result, within thumb reach
    expect(next.width).toBeGreaterThan(300);
    await context.close();
  });

  test("phone: the list, the review, and Back to the same place", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 420 });
    await open(page, "/demos/desk");
    await page.evaluate(() => window.scrollTo(0, 200));
    await row(page, "Deploy").click();
    await expect(row(page, "Deploy")).toBeHidden();
    await expect(page.getByRole("group", { name: "Review", exact: true })).toBeFocused();
    await page.goBack();
    await expect(row(page, "Deploy")).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(200);
  });

  for (const [name, width, height] of [["320 px", 320, 640], ["200% zoom", 720, 450], ["on-screen keyboard", 390, 440]] as const) {
    test(`${name}: no sideways scroll, and the field you type in is on screen`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, "/demos/desk");
      await row(page, "14 refunds").click();
      await page.waitForTimeout(600); // a person's pace: a second press on the same spot within half a second is ignored
      await btn(page, "Send all back").click();
      const f = (await page.getByRole("textbox").boundingBox())!;
      expect(f.y).toBeGreaterThanOrEqual(0);
      expect(f.y + f.height).toBeLessThanOrEqual(height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
});

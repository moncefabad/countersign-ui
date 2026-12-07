import { expect, test, type Page } from "@playwright/test";
import { expectNoViolations } from "./axe-helper";
import { freezeClock, open, tabTo } from "./helpers";
import { nameRe } from "../tests/name";

const axe = (page: Page, label: string) => expectNoViolations(page, label);
/**
 * axe with a frozen page clock: axe schedules its work with setTimeout, so time has to flow while it runs.
 * Resume, render animations in their final state (a row mid-fade is a transient, not the design), audit, freeze again.
 */
async function axeWhileFrozen(page: Page, label: string) {
  await page.clock.resume();
  const still = await page.addStyleTag({ content: "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important}" });
  await axe(page, label);
  await still.evaluate((el) => (el as Element).remove());
  await freezeClock(page, { installed: true });
}
const focused = (page: Page) => page.locator(":focus");
const panel = (page: Page) => page.getByRole("region", { name: /order #/ });

// A repeating dash pattern with round caps can put a dot at the end of the path before the line gets there.
// Measured at 2x: at 1x Chromium doesn't paint it.
test.describe("countersign stroke at 2x", () => {
  test.use({ deviceScaleFactor: 2 });
  for (const theme of ["dark", "light"] as const) {
    test(`countersign stroke: nothing shows at the far end until the line gets there · ${theme}`, async ({ page }) => {
      await open(page, "/demos/copilot", theme);
      await freezeClock(page);
      await page.getByRole("button", { name: "Approve", exact: true }).click();
      await page.clock.runFor(700);
      const path = panel(page).locator('[data-countersign-stroke="draw"] path');
      const box = (await panel(page).locator("[data-countersign-stroke]").boundingBox())!;
      const farEnd = () => page.screenshot({ clip: { x: box.x + 106, y: box.y - 4, width: 16, height: 14 } }); // the path ends at x 114, y 2
      const at = (ms: number) => path.evaluate((el, t) => { const [a] = el.getAnimations(); a.pause(); a.currentTime = t; }, ms);
      await at(0);
      await path.evaluate((el) => { el.style.visibility = "hidden"; });
      const empty = await farEnd();
      await path.evaluate((el) => { el.style.visibility = ""; });
      for (const ms of [0, 20, 40, 60, 80, 100]) {
        await at(ms);
        expect((await farEnd()).equals(empty), `far end empty at ${ms} ms`).toBe(true);
      }
      await at(640);
      expect((await farEnd()).equals(empty), "far end drawn at 640 ms").toBe(false);
    });
  }
});

for (const reduce of [false, true]) {
  const suffix = reduce ? " · reduced motion" : "";

  test.describe(`copilot demo${suffix}`, () => {
    test(`approve with the keyboard: countdown, countersign, audit line, executed${suffix}`, async ({ page }) => {
      if (reduce) await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "/demos/copilot", "dark", { reduceMotion: reduce });
      await freezeClock(page); // the approving step and the 3 s countdown run only when the test moves the clock
      const row = page.getByRole("row", { name: /order 4821/ });
      await tabTo(page, row);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("button", { name: "Approve", exact: true })).toBeFocused();
      await page.keyboard.press("Enter");
      await page.clock.runFor(700);
      const cancel = page.getByRole("button", { name: "Cancel before it runs" });
      await expect(cancel).toBeFocused();
      await expect(panel(page).getByRole("status")).toHaveText("Runs in 3 seconds. You can cancel until it runs.");
      const stroke = panel(page).locator("[data-countersign-stroke] path");
      const anim = await stroke.evaluate((el) => getComputedStyle(el).animationName);
      expect(anim).toBe(reduce ? "cs-fade-in" : "cs-draw");
      await axeWhileFrozen(page, "approved, countdown running");
      await page.clock.runFor(3_100); // past the countdown (some of it may already have run during the audit)
      await expect(page.getByText("Ran at", { exact: false })).toBeFocused();
      await expect(panel(page).getByText("Executed", { exact: true })).toBeVisible();
      const tl = page.getByRole("region", { name: "Decision timeline" });
      await expect(tl.getByRole("button", { name: nameRe("Executed, refunds.issue · order 4821", { prefix: true }) })).toBeVisible();
      await expect(tl.getByRole("button", { name: /^Approved by Sam Reyes\s*,\s*countersigned · \d\d:\d\d:\d\d · order 4821/ })).toBeVisible();
      const line = tl.locator('[data-audit-line="draw"]');
      await expect(line).toHaveCount(1);
      expect(await line.evaluate((el) => getComputedStyle(el).animationName)).toBe(reduce ? "none" : "cs-line-grow");
      await expect(page.getByRole("row", { name: /order 4821/ })).toContainText("Executed");
      await expect(page.getByText("Needed review · refund policy")).toBeVisible();
      await axeWhileFrozen(page, "executed");
    });

    test(`cancel before it runs: nothing runs${suffix}`, async ({ page }) => {
      if (reduce) await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "/demos/copilot", "dark", { reduceMotion: reduce });
      await freezeClock(page); // control time instead of sleeping: the countdown only moves with runFor
      await tabTo(page, page.getByRole("button", { name: "Approve", exact: true }));
      await page.keyboard.press("Enter");
      await page.clock.runFor(700); // the 600 ms approving step
      await expect(page.getByRole("button", { name: "Cancel before it runs" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("button", { name: "Approve", exact: true })).toBeFocused();
      await page.clock.runFor(5000); // well past the 3 s countdown
      await expect(panel(page).getByText("Needs review", { exact: true })).toBeVisible();
      await expect(page.getByText("Ran at", { exact: false })).toHaveCount(0);
    });

    test(`override with a written reason${suffix}`, async ({ page }) => {
      if (reduce) await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "/demos/copilot", "dark", { reduceMotion: reduce });
      await tabTo(page, page.getByRole("row", { name: /order 4821/ }));
      for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowDown");
      await expect(focused(page)).toContainText("order 4790");
      await page.keyboard.press("Enter");
      await expect(page.getByRole("button", { name: "Override…" })).toBeFocused();
      await page.keyboard.press("Enter");
      const reason = page.getByLabel(/Reason \(required\)/);
      await expect(reason).toBeFocused();
      await page.keyboard.press("Tab");
      const confirm = page.getByRole("button", { name: "Override and approve" });
      await expect(confirm).toBeFocused();
      await expect(confirm).toHaveAttribute("aria-disabled", "true");
      await expect(confirm).toHaveAccessibleDescription("Write a reason to enable Override and approve.");
      await axe(page, "override, reason empty");
      await page.keyboard.press("Enter");
      await expect(confirm).toBeVisible();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.type("Verified damage claim with photos.");
      await page.keyboard.press("Tab");
      await expect(confirm).not.toHaveAttribute("aria-disabled");
      await page.keyboard.press("Enter");
      const signer = panel(page).locator('[data-countersign] p[tabindex="-1"]');
      await expect(signer).toBeFocused();
      await expect(signer).toHaveText("Approved by Sam Reyes, overriding Refund policy");
      await expect(panel(page).getByText("Original: Rejected by Refund policy, kept on the record")).toBeVisible();
      await expect(panel(page).getByText("Reason: Verified damage claim with photos.")).toBeVisible();
      await expect(page.getByRole("region", { name: "Decision timeline" }).getByText("Original: Rejected by Refund policy · refund over $500 · $620.00 against $500.00").first()).toBeVisible();
      await axe(page, "overridden");
    });

    test(`edit before running, then reject another with a reason${suffix}`, async ({ page }) => {
      if (reduce) await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "/demos/copilot", "dark", { reduceMotion: reduce });
      await tabTo(page, page.getByRole("button", { name: "Edit before running" }));
      await page.keyboard.press("Enter");
      const drawer = page.getByRole("dialog", { name: /Edit before running/ });
      await expect(drawer).toBeVisible();
      await tabTo(page, drawer.getByLabel("Refund amount"));
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.type("180");
      await tabTo(page, drawer.getByRole("button", { name: "Approve edited version" }));
      await axe(page, "edit drawer");
      await page.keyboard.press("Enter");
      await expect(page.getByRole("button", { name: "Cancel before it runs" })).toBeFocused();
      await expect(panel(page).getByText("Edited before running", { exact: true })).toBeVisible();
      await expect(panel(page).getByRole("table")).toContainText("240.00");
      await expect(panel(page).getByText(/fields changed/)).toBeVisible();
      // Reject the email.send item with a reason: the queue is one tab stop, then arrows.
      await tabTo(page, page.getByRole("row", { name: /order 4821/ }));
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await expect(focused(page)).toContainText("delay notice");
      await page.keyboard.press("Enter");
      await tabTo(page, page.getByRole("button", { name: "Reject", exact: true }));
      await page.keyboard.press("Enter");
      await expect(page.getByLabel("Reason (optional)")).toBeFocused();
      await page.keyboard.type("Wait for the carrier’s new date first.");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await expect(page.getByText(/^Rejected by Sam Reyes/)).toBeFocused();
      await expect(page.getByRole("row", { name: /delay notice/ })).toContainText("Rejected");
    });
  });

  test.describe(`trading demo${suffix}`, () => {
    test(`banner → problems → rejected step → pre-flight fix → live run, keyboard only${suffix}`, async ({ page }) => {
      if (reduce) await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "/demos/trading", "dark", { reduceMotion: reduce });
      await tabTo(page, page.getByRole("button", { name: "View problems" }));
      await page.keyboard.press("Enter");
      await expect(page.getByLabel("Problems: steps 88–96")).toBeFocused();
      const group = page.getByRole("button", { name: /steps 88–96 \(9\)/ });
      await expect(group).toHaveAttribute("tabindex", "0");
      await tabTo(page, group);
      await page.keyboard.press("Enter");
      await expect(group).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Home");
      for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowDown");
      await expect(focused(page)).toHaveAccessibleName(nameRe("Rejected, max trade size", { prefix: true }));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("region", { name: "Rejected by Risk check · Max trade size" })).toBeVisible();
      await axe(page, "problems view");
      await tabTo(page, page.getByRole("button", { name: "Set quantity to 66" }));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("button", { name: "Undo: Set quantity to 66" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("button", { name: "Run with quantity 66" })).toBeFocused();
      // The live run steps every 40 ms; drive it with a paused page clock instead of waiting 20 s of real time,
      // so nothing arrives while axe is running.
      await freezeClock(page);
      await page.keyboard.press("Enter");
      const banner = page.locator("[data-run-state]");
      await expect(banner).toHaveAttribute("data-run-state", "running");
      const glyph = banner.locator('[data-state-glyph="running"]');
      await expect(glyph).toHaveAttribute("data-pulse", "on");
      expect(await glyph.locator(".cs-pulse-ring").evaluate((el) => getComputedStyle(el).animationName)).toBe(reduce ? "none" : "cs-pulse");
      await expect(page.locator("[data-live-pulse]")).toHaveCount(1); // one pulse per run
      await page.clock.runFor(2_000); // 50 steps: the first crossover proposals arrive after step 30
      await expect(page.getByRole("region", { name: "Decisions" }).getByRole("listitem").first()).toBeVisible();
      await axeWhileFrozen(page, "live run");
      await page.clock.runFor(20_000); // the remaining steps of 500
      await expect(banner).toHaveAttribute("data-run-state", /completed/);
      await expect(glyph).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Run 7f2f");
      await tabTo(page, page.getByRole("button", { name: "Back to run 7f2e" }));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("9 steps had no risk review");
    });

    test(`cancel a live run with the keyboard${suffix}`, async ({ page }) => {
      if (reduce) await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "/demos/trading", "dark", { reduceMotion: reduce });
      await tabTo(page, page.getByRole("button", { name: "Run anyway" }));
      await page.keyboard.press("Enter");
      await tabTo(page, page.getByRole("button", { name: "Cancel" }));
      await page.keyboard.press("Enter");
      const banner = page.locator("[data-run-state]");
      await expect(banner).toHaveAttribute("data-run-state", "cancelled");
      await expect(banner).toContainText("Results so far are shown.");
    });
  });
}

test("demos reset to the start", async ({ page }) => {
  await open(page, "/demos/copilot");
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByRole("button", { name: "Cancel before it runs" })).toBeVisible();
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(page.getByRole("button", { name: "Approve", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Three actions need your signature");
});

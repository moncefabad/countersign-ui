import { expect, test } from "@playwright/test";

test("home stage: approve can be cancelled; edit opens the demo and never approves; override needs a reason", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const panel = page.getByRole("tabpanel");
  await panel.getByRole("button", { name: "Approve" }).click();
  await expect(panel.getByRole("button", { name: "Cancel before it runs" })).toBeVisible();
  await expect(panel.getByRole("list", { name: "Decision timeline" })).toContainText("Approved by Sam Reyes");
  await expect(panel.getByText("Needed review · refund policy")).toBeVisible();
  await expect(panel.getByText("Needs review · refund policy")).toHaveCount(0);
  // The timeline keeps its history: the order did need review.
  await expect(panel.getByRole("list", { name: "Decision timeline" }).getByText("Needs review")).toBeVisible();
  await panel.getByRole("button", { name: "Cancel before it runs" }).click();
  await expect(panel.getByText("Needs review · refund policy")).toBeVisible();
  await expect(panel.getByRole("list", { name: "Decision timeline" })).not.toContainText("Approved by Sam Reyes");
  await expect(panel.getByRole("button", { name: "Approve" })).toBeVisible();

  await page.getByRole("tab", { name: "Override" }).click();
  await panel.getByRole("button", { name: "Override…" }).click();
  await expect(panel.getByRole("button", { name: "Override and approve" })).toHaveAttribute("aria-disabled", "true");
  await panel.getByLabel("Reason (required)").fill("Damaged on arrival");
  await panel.getByRole("button", { name: "Override and approve" }).click();
  await expect(panel.getByText("Original: Rejected by Refund policy").first()).toBeVisible();
  await expect(panel.getByRole("list", { name: "Decision timeline" })).toContainText("Damaged on arrival");

  await page.getByRole("tab", { name: "Outage" }).click();
  await expect(panel.getByRole("heading", { name: "Unavailable · no decision" })).toBeVisible();

  await page.getByRole("tab", { name: "Approve" }).click();
  await panel.getByRole("button", { name: "Edit before running" }).click();
  await expect(page).toHaveURL(/\/demos\/copilot$/);
});

// The "Built for trust" review panel card shows two whole buttons. It used to clip the button row at 34 px to hide the
// third, which cut all of them at Comfortable density (40 px buttons).
for (const density of ["compact", "comfortable"] as const) for (const width of [1440, 390]) {
  test(`Built for trust: the review panel card shows two whole buttons (${density}, ${width})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript((d) => { try { localStorage.setItem("cs-density", d); } catch {} }, density);
    await page.goto("/", { waitUntil: "networkidle" });
    const result = await page.evaluate(() => {
      const card = [...document.querySelectorAll("section[aria-labelledby=trust] [inert][aria-hidden=true]")].find((e) => e.textContent!.includes("Send refund of $240"))!;
      const shown = [...card.querySelectorAll("button")].filter((b) => getComputedStyle(b).display !== "none");
      // whole: no ancestor up to and including the card cuts it off
      const cut = (el: Element) => { const r = el.getBoundingClientRect(); for (let a = el.parentElement; a && a !== card.parentElement; a = a.parentElement) { const s = getComputedStyle(a); if (s.overflow !== "visible" || s.overflowY !== "visible") { const ar = a.getBoundingClientRect(); if (r.bottom > ar.bottom + 0.5 || r.top < ar.top - 0.5) return true; } } return false; };
      return { density: document.documentElement.dataset.density ?? "compact", labels: shown.map((b) => b.textContent!.trim()), cut: shown.filter(cut).map((b) => b.textContent!.trim()), heights: shown.map((b) => Math.round(b.getBoundingClientRect().height)) };
    });
    expect(result.density).toBe(density);
    expect(result.labels).toEqual(["Approve", "Edit before running"]);
    expect(result.cut).toEqual([]);
    expect(new Set(result.heights)).toEqual(new Set([density === "comfortable" ? 40 : 34]));
  });
}

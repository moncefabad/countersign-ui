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

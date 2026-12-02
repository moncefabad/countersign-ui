import type { Page } from "@playwright/test";

export async function open(page: Page, path: string, theme: "dark" | "light" = "dark") {
  await page.addInitScript((t) => { try { localStorage.setItem("cs-theme", t); } catch {} }, theme);
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

export const SLUGS = ["button", "input", "select", "checkbox", "tabs", "data-table", "dialog", "side-drawer", "tooltip", "toast", "badge", "card"];

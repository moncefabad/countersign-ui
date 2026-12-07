import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";

// Components set their own fonts. With the page font forced to a serif, no text inside any component example, or
// inside its open dialog, drawer, menu, tooltip or toast, may inherit it.
const SLUGS = (JSON.parse(readFileSync("content/components.json", "utf8")) as { slug: string }[]).map((c) => c.slug);
const EXAMPLES = "section[aria-labelledby=examples]";

async function scan(page: Page, scope: string) {
  return page.evaluate((scope) => {
    const inherited: string[] = [];
    let texts = 0;
    for (const root of document.querySelectorAll(scope)) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const text = walker.currentNode.textContent!.trim();
        if (!text) continue;
        texts++;
        if (getComputedStyle(walker.currentNode.parentElement!).fontFamily.includes("HostSerif")) inherited.push(text.slice(0, 60));
      }
    }
    return { texts, inherited };
  }, scope);
}

for (const slug of SLUGS) {
  test(`${slug} never inherits the host font`, async ({ page }) => {
    await page.goto(`/components/${slug}`);
    await page.addStyleTag({ content: "body { font-family: HostSerif, Times, serif !important; }" });
    const check = async (scope: string) => {
      await expect.poll(async () => (await scan(page, scope)).texts).toBeGreaterThan(0);
      expect((await scan(page, scope)).inherited).toEqual([]);
    };
    // The example frames (the headings and descriptions around them belong to the docs site).
    await check(`${EXAMPLES} h3 ~ div`);
    const first = page.locator(`${EXAMPLES} button`).first();
    if (slug === "dialog" || slug === "side-drawer") { await page.locator(`${EXAMPLES} button[aria-haspopup=dialog]`).first().click(); await check("[role=dialog]"); }
    if (slug === "select") { await page.getByRole("combobox").first().click(); await check("[role=listbox]"); }
    if (slug === "tooltip") { await first.focus(); await check("[data-radix-popper-content-wrapper]"); }
    if (slug === "toast") { await first.click(); await check("li[data-kind]"); }
  });
}

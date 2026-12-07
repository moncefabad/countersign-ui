import { expect, test } from "@playwright/test";

// Link previews (X, LinkedIn, Slack): every page carries its own title, the shared image and a canonical URL.
for (const [path, title] of [["/", "Countersign"], ["/getting-started", "Getting started · Countersign"], ["/components/review-panel", "Review panel · Countersign"]]) {
  test(`link preview tags: ${path}`, async ({ page, request }) => {
    await page.goto(path);
    const meta = (key: string) => page.locator(`meta[property="${key}"], meta[name="${key}"]`).first().getAttribute("content");
    expect(await meta("og:title")).toBe(title);
    expect(await meta("og:description")).toBeTruthy();
    expect(await meta("twitter:card")).toBe("summary_large_image");
    expect(await meta("og:image:alt")).toContain("Countersign");
    const canonical = new URL((await page.locator('link[rel="canonical"]').getAttribute("href"))!);
    expect(canonical.pathname).toBe(path);
    for (const key of ["og:image", "twitter:image"]) {
      const image = new URL((await meta(key))!);
      const res = await request.get(image.pathname + image.search);
      expect(res.headers()["content-type"]).toBe("image/png");
    }
  });
}

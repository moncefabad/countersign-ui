import { test, expect } from "@playwright/test";
import components from "../content/components.json" with { type: "json" };

// The parity tooling route is only part of a PARITY=1 build (see next.config.ts).
test("production build leaves out the /parity tooling route", async ({ request }) => {
  const res = await request.get("/parity/button");
  expect(res.status()).toBe(404);
});

test("agents get DESIGN.md, llms.txt and a Markdown version of each component page", async ({ request }) => {
  const design = await request.get("/DESIGN.md");
  expect(design.status()).toBe(200);
  expect(await design.text()).toMatch(/^---\nversion: alpha\nname: Countersign/);
  const llms = await request.get("/llms.txt");
  expect(llms.status()).toBe(200);
  const llmsText = await llms.text();
  const base = new URL(llms.url()).origin;
  const links = [...llmsText.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  expect(links.length).toBe(components.length + 1); // DESIGN.md and every component (29 in v0.4)
  expect(components.length).toBe(29);
  for (const l of links) expect(l.startsWith(`${base}/`)).toBe(true);
  expect(llmsText).toContain(`Registry: ${base}/r/{name}.json`);
  expect(llmsText).not.toContain("Local registry");
  const md = await request.get("/components/review-panel.md");
  expect(md.status()).toBe(200);
  expect(md.headers()["content-type"]).toContain("text/markdown");
  expect(await md.text()).toContain("npx shadcn@latest add @countersign/review-panel");
});

test("every response carries the security headers", async ({ request }) => {
  for (const path of ["/", "/demos/copilot", "/r/review-panel.json", "/llms.txt", "/DESIGN.md"]) {
    const h = (await request.get(path)).headers();
    expect(h["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(h["x-frame-options"], path).toBe("DENY");
    expect(h["x-content-type-options"], path).toBe("nosniff");
    expect(h["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(h["permissions-policy"], path).toContain("camera=()");
  }
});

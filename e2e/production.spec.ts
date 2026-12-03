import { test, expect } from "@playwright/test";

// The parity tooling route is only part of a PARITY=1 build (see next.config.ts).
test("production build leaves out the /parity tooling route", async ({ request }) => {
  const res = await request.get("/parity/button");
  expect(res.status()).toBe(404);
});

test("agents get DESIGN.md, llms.txt and a Markdown version of each component page", async ({ request }) => {
  const design = await request.get("/DESIGN.md");
  expect(design.status()).toBe(200);
  expect(await design.text()).toMatch(/^---\nversion: alpha\nname: Countersign/);
  expect((await request.get("/llms.txt")).status()).toBe(200);
  const md = await request.get("/components/review-panel.md");
  expect(md.status()).toBe(200);
  expect(md.headers()["content-type"]).toContain("text/markdown");
  expect(await md.text()).toContain("npx shadcn@latest add @countersign/review-panel");
});

import { test, expect } from "@playwright/test";

// The parity tooling route is only part of a PARITY=1 build (see next.config.ts).
test("production build leaves out the /parity tooling route", async ({ request }) => {
  const res = await request.get("/parity/button");
  expect(res.status()).toBe(404);
});

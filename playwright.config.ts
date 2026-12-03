import { defineConfig, devices } from "@playwright/test";

// Failures always leave evidence: the list reporter prints each error, a JSON report is written to
// e2e-report/ (outside test-results/, which every run clears), and failed tests keep a trace and a screenshot.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: process.env.E2E_REPORT ?? "e2e-report/results.json" }]],
  use: { baseURL: "http://localhost:3100", trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
  // `npm run check` sets E2E_FRESH_SERVER=1: the suite must test the build it just made, so a server already on :3100
  // (for example one left from an earlier build, whose pages point at assets the new build replaced) fails the run loudly
  // instead of being reused. Plain `npm run test:e2e` may still reuse a running docs server while you work.
  webServer: { command: "npx next start --port 3100", url: "http://localhost:3100", reuseExistingServer: !process.env.CI && !process.env.E2E_FRESH_SERVER, timeout: 60_000 },
});

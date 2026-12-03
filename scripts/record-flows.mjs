// node scripts/record-flows.mjs: records the copilot approve flow and the override flow from the local docs site
// (production build on :3100) with Playwright's video recorder, keyboard only, then converts them with ffmpeg
// into design/Recording/*.mp4 and *.gif.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";

const BASE = "http://localhost:3100";
const TMP = "test-results/recording";
const OUT = "design/Recording";
mkdirSync(OUT, { recursive: true });

async function record(name, flow) {
  rmSync(TMP, { recursive: true, force: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, recordVideo: { dir: TMP, size: { width: 1440, height: 1000 } } });
  await ctx.addInitScript(() => localStorage.setItem("cs-theme", "dark"));
  const page = await ctx.newPage();
  await page.goto(`${BASE}/demos/copilot`, { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo(0, 230));
  await page.waitForTimeout(1200);
  await flow(page);
  await page.waitForTimeout(1500);
  await ctx.close();
  await browser.close();
  const webm = readdirSync(TMP).find((f) => f.endsWith(".webm"));
  renameSync(`${TMP}/${webm}`, `${OUT}/${name}.webm`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${OUT}/${name}.webm`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-movflags", "+faststart", `${OUT}/${name}.mp4`]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${OUT}/${name}.webm`, "-vf", "fps=12,scale=1080:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4", `${OUT}/${name}.gif`]);
  rmSync(`${OUT}/${name}.webm`);
  console.log(`${OUT}/${name}.mp4`, `${OUT}/${name}.gif`);
}

const tab = async (page, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press("Tab"); await page.waitForTimeout(120); } };
// Start from the control itself (keyboard modality set first, so the focus ring shows) rather than tabbing
// down from the top of the page, which would scroll the recording around.
async function tabTo(page, locator) {
  await page.keyboard.press("Shift");
  await locator.evaluate((el) => el.focus({ preventScroll: true }));
  await page.waitForTimeout(300);
}

await record("CopilotApproveFlow", async (page) => {
  await tabTo(page, page.getByRole("button", { name: "Approve", exact: true }));
  await page.waitForTimeout(800);
  await page.keyboard.press("Enter"); // approving → approved: countersign draws, countdown, focus on Cancel
  await page.waitForTimeout(5200); // countdown runs, then Executed and the audit line draws to the new entry
  await page.waitForTimeout(1200);
});

await record("CopilotOverrideFlow", async (page) => {
  await tabTo(page, page.getByRole("row", { name: /order 4821/ }));
  for (let i = 0; i < 4; i++) { await page.keyboard.press("ArrowDown"); await page.waitForTimeout(250); }
  await page.keyboard.press("Enter");
  await page.waitForTimeout(900);
  await page.keyboard.press("Enter"); // Override…
  await page.waitForTimeout(700);
  await tab(page); // Override and approve: unavailable, explained
  await page.waitForTimeout(1400);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.type("Verified damage claim with photos.", { delay: 45 });
  await page.waitForTimeout(400);
  await tab(page);
  await page.waitForTimeout(700);
  await page.keyboard.press("Enter"); // overridden: marker, original kept, countersign draws, timeline entry
  await page.waitForTimeout(2600);
});

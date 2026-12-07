// node scripts/record-flows.mjs: records the copilot approve flow and the override flow from the local docs site
// (production build on :3100), keyboard only, into design/Recording/*.mp4 (2880 x 2000, 60 fps) and *.gif.
// Rendered frame by frame, not screen-recorded: the page's clock is paused and moved on by 1/60 s per frame, every CSS
// animation and transition is set to that same moment, and a lossless 2x screenshot goes straight to ffmpeg. So the
// video plays at natural speed however long a frame takes to capture.
import { chromium } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";

const BASE = "http://localhost:3100";
const OUT = "design/Recording";
const FPS = 60;
mkdirSync(OUT, { recursive: true });

let wait; // wait(ms): that much video time, captured
async function record(name, flow) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => localStorage.setItem("cs-theme", "dark"));
  const page = await ctx.newPage();
  await page.clock.install();
  await page.goto(`${BASE}/demos/copilot`, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "* { caret-animation: manual }" }); // a steady text caret
  await page.evaluate(() => window.scrollTo(0, 276));
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const mp4 = `${OUT}/${name}.mp4`;
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p",
    "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-tune", "animation", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", mp4], { stdio: ["pipe", "inherit", "inherit"] });
  let frame = 0, clock = 0;
  wait = async (ms) => {
    for (const end = frame + Math.round((ms * FPS) / 1000); frame < end; frame++) {
      const now = Math.round(((frame + 1) * 1000) / FPS);
      await page.clock.runFor(now - clock);
      clock = now;
      await page.evaluate(async (t) => {
        const settle = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
        await settle(); await settle(); // let React commit
        const starts = (window.__starts ??= new WeakMap());
        for (const a of document.getAnimations()) {
          if (!starts.has(a)) { if (a.playState === "finished") continue; starts.set(a, t); a.pause(); }
          else if (a.playState === "finished") continue;
          const at = t - starts.get(a);
          if (at >= a.effect.getComputedTiming().endTime) a.finish(); else a.currentTime = at;
        }
        await settle();
      }, now);
      const png = await page.screenshot({ caret: "initial" });
      if (!ff.stdin.write(png)) await once(ff.stdin, "drain");
    }
  };
  await wait(1200);
  await flow(page);
  await wait(1500);
  ff.stdin.end();
  const [code] = await once(ff, "close");
  if (code) throw new Error(`ffmpeg exited with ${code}`);
  await browser.close();
  const gif = `${OUT}/${name}.gif`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", mp4, "-vf", "fps=12,scale=1080:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4", gif]);
  console.log(mp4, gif, `${frame} frames`);
}

const tab = async (page, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press("Tab"); await wait(120); } };
// Start from the control itself (keyboard modality set first, so the focus ring shows) rather than tabbing
// down from the top of the page, which would scroll the recording around.
async function tabTo(page, locator) {
  await page.keyboard.press("Shift");
  await locator.evaluate((el) => el.focus({ preventScroll: true }));
  await wait(300);
}

await record("CopilotApproveFlow", async (page) => {
  await tabTo(page, page.getByRole("button", { name: "Approve", exact: true }));
  await wait(800);
  await page.keyboard.press("Enter"); // approving → approved: countersign draws, countdown, focus on Cancel
  await wait(5200); // countdown runs, then Executed and the audit line draws to the new entry
  await wait(1200);
});

await record("CopilotOverrideFlow", async (page) => {
  await tabTo(page, page.getByRole("row", { name: /order 4821/ }));
  for (let i = 0; i < 4; i++) { await page.keyboard.press("ArrowDown"); await wait(250); }
  await page.keyboard.press("Enter");
  await wait(900);
  await page.keyboard.press("Enter"); // Override…
  await wait(700);
  await tab(page); // Override and approve: unavailable, explained
  await wait(1400);
  await page.keyboard.press("Shift+Tab");
  for (const key of "Verified damage claim with photos.") { await page.keyboard.type(key); await wait(50); }
  await wait(400);
  await tab(page);
  await wait(700);
  await page.keyboard.press("Enter"); // overridden: marker, original kept, countersign draws, timeline entry
  await wait(2600);
});

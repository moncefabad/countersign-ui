// node scripts/record-flows.mjs: records the copilot approve flow and the override flow from the local docs site
// (production build on :3100), keyboard only, into design/Recording/*.mp4 (2880 x 2000, 60 fps) and *.gif.
// Rendered frame by frame, not screen-recorded: the page's clock is paused and moved on by 1/60 s per frame, every CSS
// animation and transition is set to that same moment, and a lossless 2x screenshot goes straight to ffmpeg. So the
// video plays at natural speed however long a frame takes to capture.
//
// ReviewPanelApprove.gif (README) is the same approve flow cropped to the review panel: 2x, 50 fps, with the rest of
// the page hidden, and a short fade from the last frame back to the first so it loops. ReviewPanelApprove.png is its
// last frame, for people who prefer reduced motion.
//
// Name one or more recordings to make only those: node scripts/record-flows.mjs ReviewPanelApprove
import { chromium } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = "http://localhost:3100";
const OUT = "design/Recording";
const only = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });

let wait; // wait(ms): that much video time, captured
async function record(name, flow, { panelOnly = false } = {}) {
  if (only.length && !only.includes(name)) return;
  const FPS = panelOnly ? 50 : 60; // GIF delays are whole hundredths of a second, so 50 fps is the fastest exact rate
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => localStorage.setItem("cs-theme", "dark"));
  const page = await ctx.newPage();
  await page.clock.install();
  await page.goto(`${BASE}/demos/copilot`, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "* { caret-animation: manual }" }); // a steady text caret
  await page.evaluate(() => window.scrollTo(0, 276));
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const clip = panelOnly ? await isolatePanel(page) : undefined;
  const tmp = panelOnly ? mkdtempSync(path.join(tmpdir(), "record-")) : null;
  const mp4 = `${OUT}/${name}.mp4`, lossless = tmp && path.join(tmp, "panel.mkv");
  const ff = panelOnly ? spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-", "-c:v", "ffv1", "-pix_fmt", "bgr0", lossless], { stdio: ["pipe", "inherit", "inherit"] }) : spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p",
    "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-tune", "animation", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", mp4], { stdio: ["pipe", "inherit", "inherit"] });
  let frame = 0, clock = 0, last;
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
      const png = last = await page.screenshot({ caret: "initial", clip });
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
  if (panelOnly) {
    const fade = 0.3, end = frame / FPS;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", lossless, "-filter_complex",
      `[0]format=gbrp,split[a][b];[b]trim=end_frame=1,loop=loop=${Math.round(fade * FPS)}:size=1,setpts=N/${FPS}/TB,fps=${FPS}[first];[a]fps=${FPS}[all];` +
      `[all][first]xfade=transition=fade:duration=${fade}:offset=${end - fade},split[c][d];[c]palettegen=max_colors=256:stats_mode=full:reserve_transparent=1[p];[d][p]paletteuse=dither=none:diff_mode=rectangle`,
      "-loop", "0", gif]);
    writeFileSync(`${OUT}/${name}.png`, last);
    rmSync(tmp, { recursive: true });
    console.log(gif, `${frame} frames`);
    return;
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", mp4, "-vf", "fps=12,scale=1080:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4", gif]);
  console.log(mp4, gif, `${frame} frames`);
}

// Hides everything but the review panel and returns the crop around it, tall enough for its last state.
async function isolatePanel(page) {
  const box = await page.getByRole("button", { name: "Approve", exact: true }).evaluate((el) => {
    const panel = el.closest(".rounded-md");
    const s = document.createElement("style");
    s.textContent = "body * { visibility: hidden } [data-panel], [data-panel] * { visibility: visible }";
    document.head.append(s);
    panel.setAttribute("data-panel", "");
    const { x, y, width } = panel.getBoundingClientRect();
    return { x, y, width };
  });
  return { x: box.x - 16, y: box.y - 16, width: box.width + 32, height: 646 };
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

await record("ReviewPanelApprove", async (page) => {
  const approve = page.getByRole("button", { name: "Approve", exact: true });
  await approve.hover();
  await wait(500);
  await page.mouse.down();
  await wait(120);
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await wait(5200);
}, { panelOnly: true });

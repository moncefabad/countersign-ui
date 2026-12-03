// node scripts/overflow.mjs <url> [width]: lists elements wider than the viewport (horizontal overflow check).
import { chromium } from "@playwright/test";
const [,, url, width = "390"] = process.argv;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: +width, height: 900 } });
await p.goto(url, { waitUntil: "networkidle" });
const out = await p.evaluate((w) => {
  const res = [];
  for (const el of document.querySelectorAll("body *")) {
    const r = el.getBoundingClientRect();
    if (r.right > w + 1 && r.width > 0) {
      // Report the outermost offender: its parent fits, or the parent clips (and so isn't the cause).
      const pr = el.parentElement.getBoundingClientRect();
      const clipped = (() => { for (let a = el.parentElement; a; a = a.parentElement) if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX)) return true; return false; })();
      if (!clipped && pr.right <= w + 1) res.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 90)} right=${Math.round(r.right)} w=${Math.round(r.width)}`);
    }
  }
  return { doc: document.documentElement.scrollWidth, res: res.slice(0, 15) };
}, +width);
console.log(JSON.stringify(out, null, 1));
await b.close();

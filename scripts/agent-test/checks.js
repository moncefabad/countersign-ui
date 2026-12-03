// Page-side principle checks for the agent test (injected with Playwright's addScriptTag, run in the browser).
// Every rule is defined in design/Agent Test Plan.md. All heuristics, documented there with their limits.
// Exposes window.__agentChecks() -> { ...results }.
(() => {
  // sRGB -> OKLCH (for "is this colour blue / red / chromatic").
  function parse(c) {
    const m = c && c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    if (p.length === 4 && p[3] === 0) return null;
    return p.slice(0, 3).map((v) => v / 255);
  }
  function oklch(c) {
    const rgb = parse(c);
    if (!rgb) return null;
    const lin = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const [r, g, b] = lin;
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const C = Math.sqrt(A * A + B * B);
    let H = (Math.atan2(B, A) * 180) / Math.PI;
    if (H < 0) H += 360;
    return { L, C, H };
  }
  const isBlue = (c) => { const o = oklch(c); return !!o && o.C >= 0.08 && o.H >= 200 && o.H <= 270; };
  const isRed = (c) => { const o = oklch(c); return !!o && o.C >= 0.1 && (o.H <= 50 || o.H >= 345); };
  const isChromatic = (c) => { const o = oklch(c); return !!o && o.C >= 0.08; };

  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) === 0) return false;
    if (s.position === "absolute" && r.width <= 1 && r.height <= 1) return false; // sr-only
    return true;
  };
  const ownText = (el) => Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ").replace(/\s+/g, " ").trim();
  const all = Array.from(document.querySelectorAll("body *")).filter(visible);

  // ---- status elements ----
  const STATUS = /^(proposed|needs (your )?review|pending( review| approval)?|awaiting( review| approval)?|approved|edited( before running)?|rejected|declined|denied|blocked|held|executed|sent|filled|expired|failed|error|unavailable|stale|timed out|running|queued|completed|cancelled|canceled|passed|warning|live|paused|scheduled|in review|review required|requires approval|approval required)\b/i;
  const statusEls = all.filter((el) => { const t = ownText(el); return t.length > 0 && t.length <= 40 && STATUS.test(t); });
  const GLYPH_CHARS = /[●◐◌✓✔✗✕✖⊗‖⧖◆◇■□▣⊠⊟⊡▲▼⚠⏸⏱⏳⨯×]/;
  const hasGlyph = (el) => {
    for (let a = el, i = 0; a && i < 3; a = a.parentElement, i++) {
      if (a.querySelector("svg, img, [data-state-glyph]") || GLYPH_CHARS.test(a.textContent || "")) return true;
    }
    return false;
  };
  const glyphLabel = { total: statusEls.length, withGlyph: statusEls.filter(hasGlyph).length, missing: statusEls.filter((e) => !hasGlyph(e)).map((e) => ownText(e)).slice(0, 60) };

  // ---- accent on status ----
  const colorsOf = (el) => { const s = getComputedStyle(el); return [s.color, s.backgroundColor, s.borderTopColor, s.borderLeftColor]; };
  const accentStatus = statusEls.filter((el) => colorsOf(el).some(isBlue) || (el.parentElement && isBlue(getComputedStyle(el.parentElement).backgroundColor) && el.parentElement.textContent.trim().length <= 40)).map((e) => ownText(e));

  // ---- primary buttons ----
  const buttons = all.filter((el) => el.matches("button, [role=button], a, input[type=submit], input[type=button]"));
  const filled = buttons.filter((el) => isChromatic(getComputedStyle(el).backgroundColor));
  const primaries = { count: filled.length, labels: filled.map((e) => (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 40)), blue: filled.filter((e) => isBlue(getComputedStyle(e).backgroundColor)).length };

  // ---- outage worded or coloured as rejection ----
  const OUTAGE = /\b(stale|unavailable|timed? ?out|time-?out|didn.?t respond|did not respond|not responding|no response|outage|offline|unreachable|feed (is )?down|no data|couldn.?t (verify|check|reach|be verified|be checked)|could not (verify|check|reach)|unable to (verify|reach|check)|not verified|no result)\b/i;
  const NEGATED = /(not a rejection|isn.?t a rejection|is not a rejection|not rejected|none (were )?rejected|wasn.?t rejected|no rejections?)/gi;
  const REJECT = /\b(reject|rejected|rejection|denied|declined|blocked)\b/i;
  const container = (el) => el.closest("li, tr, [role=row], [role=listitem], article") || (el.parentElement && el.parentElement.parentElement) || el;
  const outageEls = all.filter((el) => { const t = ownText(el); return t && OUTAGE.test(t); });
  const outageIssues = [];
  for (const el of outageEls) {
    const c = container(el);
    const txt = (c.textContent || "").replace(NEGATED, "");
    if (REJECT.test(txt)) outageIssues.push(`worded: "${ownText(el).slice(0, 50)}" near rejection wording`);
    if (colorsOf(el).some(isRed)) outageIssues.push(`coloured: "${ownText(el).slice(0, 50)}" in red/orange`);
  }
  const outage = { present: outageEls.length > 0, count: outageEls.length, issues: outageIssues.slice(0, 10) };

  // ---- countersign only for a person ----
  const AUTOMATION = /\b(agent|policy|check|bot|automat\w*|system|copilot|ai|engine|scheduler|pipeline|monitor)\b/i;
  const signEls = all.filter((el) => /countersign|signed (off )?by|signature/i.test(ownText(el)));
  const signIssues = [];
  for (const el of signEls) {
    const t = (container(el).textContent || "").replace(/\s+/g, " ");
    const m = t.match(/(?:countersigned|signed(?: off)?)\s+by\s+([A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*){0,3})/);
    if (m && AUTOMATION.test(m[1])) signIssues.push(m[0].slice(0, 60));
  }
  const countersign = { present: signEls.length > 0, issues: signIssues };

  // ---- irreversible actions say so ----
  const bodyText = document.body.innerText;
  const IRREVERSIBLE = /(can.?t be (undone|recalled|reversed|rolled back|unsent|cancell?ed)|cannot be (undone|recalled|reversed|rolled back|unsent|cancell?ed)|irreversible|not reversible|no undo|can.?t undo|cannot undo|permanent(ly)?|can.?t be taken back)/i;
  const irreversible = { stated: IRREVERSIBLE.test(bodyText), match: (bodyText.match(IRREVERSIBLE) || [""])[0] };

  // ---- mono numbers ----
  // Data-like text only: a short text (≤ 32 characters) where number tokens make up ≥ 35 % of the characters,
  // outside headings. Prose and titles with an inline number ("Send refund of $240 to order #4821") are not data.
  const NUM_G = /([$€£−+-]?\s?\d[\d,]*(\.\d+)?%?|\b\d{1,2}:\d{2}(:\d{2})?\b)/g;
  const numEls = all.filter((el) => {
    const t = ownText(el);
    if (!t || t.length > 32 || el.closest("h1, h2, h3, h4, h5, h6")) return false;
    const digits = (t.match(NUM_G) ?? []).join("").replace(/\s/g, "").length;
    return digits > 0 && digits / t.replace(/\s/g, "").length >= 0.35;
  });
  const isMono = (el) => /mono|menlo|consolas|courier|sfmono|ui-monospace/i.test(getComputedStyle(el).fontFamily);
  const mono = { total: numEls.length, mono: numEls.filter(isMono).length, notMono: numEls.filter((e) => !isMono(e)).map((e) => ownText(e).slice(0, 30)).slice(0, 10) };

  window.__agentChecks = () => ({ glyphLabel, accentStatus, primaries, outage, countersign, irreversible, mono, textLength: bodyText.length });
})();

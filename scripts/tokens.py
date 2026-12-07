"""Countersign token generator and WCAG contrast check.

Primitives are defined in OKLCH, converted to sRGB (gamut-clipped by reducing
chroma), and every semantic pair is measured on the final hex values.
Usage: python3 scripts/tokens.py   -> writes tokens/tokens.json and tokens/contrast.md
"""
import json, math, os, sys

def oklch_to_srgb(L, C, h):
    a = C * math.cos(math.radians(h)); b = C * math.sin(math.radians(h))
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_**3, m_**3, s_**3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    def enc(x):
        return 12.92 * x if x <= 0.0031308 else 1.055 * (x ** (1 / 2.4)) - 0.055
    return [enc(x) for x in (r, g, bb)]

def in_gamut(rgb): return all(-1e-4 <= c <= 1 + 1e-4 for c in rgb)

def to_hex(L, C, h):
    c = C
    while c > 0 and not in_gamut(oklch_to_srgb(L, c, h)):
        c -= 0.002
    rgb = [min(1, max(0, x)) for x in oklch_to_srgb(L, max(c, 0), h)]
    return "#" + "".join(f"{round(x * 255):02X}" for x in rgb)

def lum(hexs):
    v = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    v = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v]
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]

def ratio(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)

# ---------- primitives (OKLCH) ----------
# Pure neutral in every step.
GRAY_H, GRAY_C = 0, 0
gray_L = {0: 1.0, 25: .985, 50: .968, 75: .955, 100: .94, 150: .922, 200: .875, 300: .785, 400: .70, 450: .637, 500: .615, 550: .56,
          600: .515, 700: .42, 750: .325, 800: .27, 850: .262, 875: .24, 900: .225, 925: .204, 950: .168, 975: .146, 1000: .115}
ramp_L = {50: .97, 100: .935, 200: .88, 300: .81, 400: .73, 500: .65, 600: .57, 700: .49, 800: .41, 900: .33, 950: .26}
# chroma envelope: lower at extremes
def env(L, peak):
    return peak * max(0.18, 1 - (abs(L - 0.62) / 0.42) ** 2)

HUES = {  # name: (hue, peak chroma)
    "ion": (237, 0.175),        # vivid cyan-blue: accent only
    "amber": (80, 0.16),        # status.attention
    "green": (158, 0.12),       # status.positive (muted)
    "vermilion": (38, 0.17),    # status.negative (rejected)
    "magenta": (355, 0.17),     # status.fault
    "slate": (285, 0.045),      # status.unavailable
}
prim = {f"gray/{k}": to_hex(L, GRAY_C if 0 < k < 700 else 0, GRAY_H) for k, L in gray_L.items()}
for name, (h, pk) in HUES.items():
    for k, L in ramp_L.items():
        C = env(L, pk)
        if k == 950: C = pk * 0.28
        if (name, k) == ("ion", 950): L, C = .245, .036  # the selection wash: quiet on near-black
        prim[f"{name}/{k}"] = to_hex(L, C, h)

# ---------- semantic (alias -> primitive), per mode ----------
STATUS = {"neutral": "gray", "attention": "amber", "positive": "green",
          "negative": "vermilion", "fault": "magenta", "unavailable": "slate"}
sem = {"Dark": {}, "Light": {}}
D, Lt = sem["Dark"], sem["Light"]
# surfaces. A surface gets a fill or a hairline, not both. Dark: filled cards on near-black, no card edge. Light: white
# cards on white with a fine hairline (border/card), and light-grey nested blocks.
D.update({"surface/base": "gray/1000", "surface/raised": "gray/925", "surface/overlay": "gray/900", "surface/inset": "gray/950", "surface/hover": "gray/875",
          "surface/selected": "gray/850", "surface/track": "gray/875", "surface/track-selected": "gray/750"})
Lt.update({"surface/base": "gray/0", "surface/raised": "gray/0", "surface/overlay": "gray/0", "surface/inset": "gray/50", "surface/hover": "gray/50",
           "surface/selected": "gray/75", "surface/track": "gray/75", "surface/track-selected": "gray/0"})
# borders: subtle is a very faint divider; card is invisible on dark fills and a hairline on white
D.update({"border/subtle": "gray/875", "border/card": "gray/925", "border/default": "gray/750", "border/strong": "gray/550"})
Lt.update({"border/subtle": "gray/100", "border/card": "gray/150", "border/default": "gray/200", "border/strong": "gray/500"})
# text. unselected is the grey of an unselected tab: 3:1 against text/primary, 4.5:1 on its track
D.update({"text/primary": "gray/50", "text/secondary": "gray/300", "text/tertiary": "gray/400", "text/unselected": "gray/450", "text/disabled": "gray/700", "text/inverse": "gray/1000"})
Lt.update({"text/primary": "gray/975", "text/secondary": "gray/700", "text/tertiary": "gray/600", "text/unselected": "gray/600", "text/disabled": "gray/300", "text/inverse": "gray/0"})
# actions: the filled primary is ink (near-white on dark, near-black on light); the secondary is a soft neutral fill
D.update({"action/primary": "gray/50", "action/primary-hover": "gray/0", "action/primary-pressed": "gray/200", "action/on-primary": "gray/1000",
          "action/secondary": "gray/800", "action/secondary-hover": "gray/750", "action/secondary-pressed": "gray/900"})
Lt.update({"action/primary": "gray/925", "action/primary-hover": "gray/750", "action/primary-pressed": "gray/1000", "action/on-primary": "gray/0",
           "action/secondary": "gray/100", "action/secondary-hover": "gray/150", "action/secondary-pressed": "gray/200"})
# accent (ion)
D.update({"accent/default": "ion/400", "accent/hover": "ion/300", "accent/pressed": "ion/500", "accent/subtle": "ion/950",
          "accent/focus-ring": "ion/300", "accent/live": "ion/400", "accent/on-accent": "gray/1000", "accent/text": "ion/300"})
# Ion marks focus, selection, links and live signals; it is never a button fill. Light uses deeper steps for the
# focus ring, live signal and accent text so they reach 3:1 / 4.5:1 on white.
Lt.update({"accent/default": "ion/400", "accent/hover": "ion/300", "accent/pressed": "ion/500", "accent/subtle": "ion/50",
           "accent/focus-ring": "ion/600", "accent/live": "ion/600", "accent/on-accent": "gray/1000", "accent/text": "ion/700"})
# status roles
for role, hue in STATUS.items():
    if role == "neutral":
        D.update({f"status/{role}/fg": "gray/300", f"status/{role}/bg": "gray/800", f"status/{role}/border": "gray/500"})
        Lt.update({f"status/{role}/fg": "gray/700", f"status/{role}/bg": "gray/75", f"status/{role}/border": "gray/500"})
    else:
        D.update({f"status/{role}/fg": f"{hue}/300", f"status/{role}/bg": f"{hue}/950", f"status/{role}/border": f"{hue}/600"})
        Lt.update({f"status/{role}/fg": f"{hue}/700", f"status/{role}/bg": f"{hue}/100", f"status/{role}/border": f"{hue}/600"})

def hx(mode, tok): return prim[sem[mode][tok]]

# ---------- pairs ----------
SURF = ["surface/base", "surface/raised", "surface/overlay", "surface/inset", "surface/hover", "surface/selected"]
checks = []  # (mode, kind, fg, bg, min)
for m in sem:
    for t in ["text/primary", "text/secondary", "text/tertiary", "accent/text"]:
        for s in SURF: checks.append((m, "text", t, s, 4.5))
    for t in ["text/primary", "text/secondary"]:
        checks.append((m, "text", t, "accent/subtle", 4.5))
    for a in ["accent/default", "accent/hover", "accent/pressed"]:
        checks.append((m, "text", "accent/on-accent", a, 4.5))
    for a in ["action/primary", "action/primary-hover", "action/primary-pressed"]:
        checks.append((m, "text", "action/on-primary", a, 4.5))
    for a in ["action/secondary", "action/secondary-hover", "action/secondary-pressed"]:
        checks.append((m, "text", "text/primary", a, 4.5))
    for s in SURF: checks.append((m, "graphic", "action/primary", s, 3.0))
    # tabs and switchers: both label tones read on their own background, and differ by 3:1, so the fill isn't needed
    checks.append((m, "text", "text/unselected", "surface/track", 4.5))
    checks.append((m, "text", "text/primary", "surface/track-selected", 4.5))
    checks.append((m, "state", "text/primary", "text/unselected", 3.0))
    checks.append((m, "text", "text/secondary", "action/secondary", 4.5))
    for role in STATUS:
        for s in SURF: checks.append((m, "text", f"status/{role}/fg", s, 4.5))
        checks.append((m, "text", f"status/{role}/fg", f"status/{role}/bg", 4.5))
        checks.append((m, "text", "text/primary", f"status/{role}/bg", 4.5))
        for s in SURF:
            checks.append((m, "graphic", f"status/{role}/border", s, 3.0))
    # accent/default and action/secondary aren't required boundaries (WCAG 1.4.11): a label always identifies the
    # control. They're reported as decorative below.
    for g in ["border/strong", "accent/focus-ring", "accent/live"]:
        for s in SURF: checks.append((m, "graphic", g, s, 3.0))
    for b in ["border/subtle", "border/default", "accent/default", "action/secondary"]:
        checks.append((m, "decorative", b, "surface/base", 0))
    checks.append((m, "exempt (disabled)", "text/disabled", "surface/base", 0))

rows, fails = [], []
for m, kind, f, b, mn in checks:
    r = ratio(hx(m, f), hx(m, b))
    ok = r >= mn
    rows.append((m, kind, f, b, hx(m, f), hx(m, b), r, mn, ok))
    if not ok: fails.append(rows[-1])

def check_css(path):
    """Re-run every pair above against the values in the generated CSS (npm run tokens:contrast)."""
    import re
    css = open(path).read()
    blocks = {}
    for m in re.finditer(r'(?:^|\n)\s*([^{}\n@][^{}\n]*)\{([^{}]*)\}', css):
        d = blocks.setdefault(m.group(1).strip(), {})
        for k, v in re.findall(r'(--cs-[\w-]+):\s*([^;]+);', m.group(2)): d[k] = v.strip()
    def scope(mode):
        v = dict(blocks[":root"])
        if mode == "Light": v.update(blocks['[data-theme="light"]'])
        return v
    def res(vars_, v, n=0):
        m = re.fullmatch(r'var\((--cs-[\w-]+)\)', v)
        return res(vars_, vars_[m.group(1)], n + 1) if m and n < 10 else v
    css_hex = lambda mode, tok: res(scope(mode), scope(mode)["--cs-" + tok.replace("/", "-")]).upper()
    out, bad, drift = [], [], []
    for m, kind, f, b, mn in checks:
        fh_, bh = css_hex(m, f), css_hex(m, b)
        if fh_ != hx(m, f).upper() or bh != hx(m, b).upper(): drift.append((m, f, b, fh_, bh))
        r = ratio(fh_, bh); out.append((m, kind, f, b, r, mn))
        if r < mn: bad.append(out[-1])
    print(f"Contrast against generated CSS ({os.path.basename(path)}): {len(out)} pairs, {sum(1 for o in out if o[5] > 0)} required, {len(bad)} fail; {len(drift)} values differ from scripts/tokens.py")
    for o in bad: print("FAIL", o[0], o[2], "on", o[3], f"{o[4]:.2f} < {o[5]}")
    for d in drift: print("DRIFT", d)
    for mode in ("Dark", "Light"):
        req = [o for o in out if o[0] == mode and o[5] > 0]
        lt = min((o for o in req if o[1] == "text"), key=lambda o: o[4]); lg = min((o for o in req if o[1] == "graphic"), key=lambda o: o[4])
        print(f"  {mode}: lowest text {lt[2]} on {lt[3]} {lt[4]:.2f}; lowest graphic {lg[2]} on {lg[3]} {lg[4]:.2f}")
    sys.exit(1 if bad or drift else 0)

if __name__ == "__main__" and "--check-css" in sys.argv:
    check_css(sys.argv[sys.argv.index("--check-css") + 1])

if __name__ == "__main__":
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.makedirs(os.path.join(root, "tokens"), exist_ok=True)
    json.dump({"primitives": prim, "semantic": sem}, open(os.path.join(root, "tokens", "tokens.json"), "w"), indent=2)
    with open(os.path.join(root, "tokens", "contrast.md"), "w") as fh:
        fh.write("| Mode | Kind | Foreground | Background | FG | BG | Ratio | Min | Pass |\n|---|---|---|---|---|---|---|---|---|\n")
        for m, kind, f, b, fh_, bh, r, mn, ok in rows:
            fh.write(f"| {m} | {kind} | `{f}` | `{b}` | {fh_} | {bh} | {r:.2f} | {mn if mn else '—'} | {'✓' if ok else '✗'} |\n")
    print(f"{len(rows)} pairs, {len(fails)} fail")
    for r in fails: print("FAIL", r[0], r[2], "on", r[3], f"{r[6]:.2f} < {r[7]}")
    for m in sem:
        req = [r for r in rows if r[0] == m and r[7] > 0]
        lo_t = min((r for r in req if r[1] == "text"), key=lambda r: r[6])
        lo_g = min((r for r in req if r[1] == "graphic"), key=lambda r: r[6])
        print(f"{m}: lowest text {lo_t[2]} on {lo_t[3]} {lo_t[6]:.2f}; lowest graphic {lo_g[2]} on {lo_g[3]} {lo_g[6]:.2f}")

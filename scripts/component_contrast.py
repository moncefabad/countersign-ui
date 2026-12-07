"""Contrast of every component state, both modes.

Reads tokens/component-pairs.json (fg/bg variable pairs extracted from every
component variant in Figma) and tokens/tokens.json (semantic -> primitive hex per
mode). '*' backgrounds are checked against all six surfaces and the worst result
is kept. Text needs 4.5:1, glyphs and icons 3:1. Disabled states are exempt and
listed separately.
Usage: python3 scripts/component_contrast.py  -> tokens/component-contrast.md
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tok = json.load(open(os.path.join(ROOT, "tokens", "tokens.json")))
P, S = tok["primitives"], tok["semantic"]
data = json.load(open(os.path.join(ROOT, "tokens", "component-pairs.json")))

def lum(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    v = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v]
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
def ratio(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True); return (la + 0.05) / (lb + 0.05)
hx = lambda m, t: P[S[m][t]]
SURF = ["surface/base", "surface/raised", "surface/overlay", "surface/inset", "surface/hover", "surface/selected"]

rows, exempt, fails = [], [], []
for key, comps in data["pairs"].items():
    kind, fg, bg, req = key.split("|")
    for m in ("Dark", "Light"):
        bgs = SURF if bg == "*" else [bg]
        worst = min(((ratio(hx(m, fg), hx(m, b)), b) for b in bgs))
        r, wb = worst
        need = 4.5 if kind == "text" else 3.0
        row = (m, kind, fg, bg if bg != "*" else f"* (worst: {wb})", r, need, comps)
        if req == "exempt": exempt.append(row); continue
        rows.append(row)
        if r < need: fails.append(row)

if __name__ == "__main__":
    out = ["| Mode | Kind | Foreground | Background | Ratio | Min | Used in |", "|---|---|---|---|---|---|---|"]
    for m, k, f, b, r, n, c in sorted(rows, key=lambda x: (x[0], x[4])):
        out.append(f"| {m} | {k} | `{f}` | `{b}` | {r:.2f}{' ✗' if r < n else ''} | {n} | {c} |")
    out += ["", "**Exempt (disabled states, WCAG 1.4.3 / 1.4.11 exception):**", "", "| Mode | Kind | Foreground | Background | Ratio | Used in |", "|---|---|---|---|---|---|"]
    for m, k, f, b, r, n, c in sorted(exempt, key=lambda x: (x[0], x[4])):
        out.append(f"| {m} | {k} | `{f}` | `{b}` | {r:.2f} | {c} |")
    open(os.path.join(ROOT, "tokens", "component-contrast.md"), "w").write("\n".join(out) + "\n")
    print(f"{len(data['pairs'])} unique pairs × 2 modes = {len(rows)} required checks, {len(exempt)} exempt, {len(fails)} fail")
    for f in fails: print("FAIL", f[:6])
    for m in ("Dark", "Light"):
        for k in ("text", "graphic"):
            lo = min((r for r in rows if r[0] == m and r[1] == k), key=lambda r: r[4])
            print(f"{m} lowest {k}: {lo[2]} on {lo[3]} = {lo[4]:.2f} ({lo[6].split(',')[0]})")

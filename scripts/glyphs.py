"""Countersign state glyphs as SVG at 12, 16 and 20 px.

Frames: circle = decision, diamond = fault, square = run.
Optical adjustments: stroke weight per size (1.25 / 1.5 / 1.75), at 12 px the delta becomes
solid and the hourglass becomes a solid, flat-capped silhouette (so it can't read as a circled 'i') and the dotted ring uses fewer, longer dots; inner marks scale at
~0.6 of the frame so they stay legible.
Colours are placeholders: #000 = the state's status colour, #03B4FE = accent.live.
Usage: python3 scripts/glyphs.py -> design/glyphs/*.svg and tokens/glyphs.json
"""
import json, os

SIZES = {12: 1.25, 16: 1.5, 20: 1.75}

def f(x): return f"{x:.2f}".rstrip("0").rstrip(".")

def glyph(name, s, w):
    c = s / 2; pad = w / 2 + (0.25 if s == 12 else 0.5); r = c - pad
    k = s / 16  # scale inner marks from the 16 px drawing
    P = lambda x, y: f"{f(x * k)} {f(y * k)}"
    ring = f'<circle cx="{f(c)}" cy="{f(c)}" r="{f(r)}" fill="none" stroke="#000" stroke-width="{f(w)}"/>'
    sq = f'<rect x="{f(pad)}" y="{f(pad)}" width="{f(s - 2 * pad)}" height="{f(s - 2 * pad)}" rx="{f(1.5 * k)}" fill="none" stroke="#000" stroke-width="{f(w)}"/>'
    line = lambda d: f'<path d="{d}" fill="none" stroke="#000" stroke-width="{f(w)}" stroke-linecap="round" stroke-linejoin="round"/>'
    solid = lambda d: f'<path d="{d}" fill="#000" fill-rule="evenodd"/>'
    dia = lambda inset=0: f"M{f(c)} {f(pad + inset)} L{f(s - pad - inset)} {f(c)} L{f(c)} {f(s - pad - inset)} L{f(pad + inset)} {f(c)} Z"
    disc_r = r + w / 2
    disc = f"M{f(c - disc_r)} {f(c)} a{f(disc_r)} {f(disc_r)} 0 1 0 {f(2 * disc_r)} 0 a{f(disc_r)} {f(disc_r)} 0 1 0 {f(-2 * disc_r)} 0 Z"
    sqfill = f"M{f(pad - w / 2)} {f(pad - w / 2)} H{f(s - pad + w / 2)} V{f(s - pad + w / 2)} H{f(pad - w / 2)} Z"
    body = {
        # decisions (circle)
        "proposed": f'<circle cx="{f(c)}" cy="{f(c)}" r="{f(r)}" fill="none" stroke="#000" stroke-width="{f(w)}" stroke-dasharray="{f(1.9 * k if s > 12 else 1.8)} {f(1.7 * k if s > 12 else 1.6)}"/>',
        "needs-review": ring + solid(f"M{f(c)} {f(c - r)} A{f(r)} {f(r)} 0 0 0 {f(c)} {f(c + r)} Z"),
        "approved": ring + line(f"M{P(5.1, 8.3)} L{P(7.2, 10.3)} L{P(11, 6.1)}"),
        "edited": ring + (solid(f"M{P(8, 4.8)} L{P(11.2, 10.6)} L{P(4.8, 10.6)} Z") if s == 12 else line(f"M{P(8, 5.2)} L{P(10.9, 10.4)} L{P(5.1, 10.4)} Z")),
        "rejected": ring + line(f"M{P(5.7, 5.7)} L{P(10.3, 10.3)} M{P(10.3, 5.7)} L{P(5.7, 10.3)}"),
        "held": ring + line(f"M{P(6.5, 5.6)} V{f(10.4 * k)} M{P(9.5, 5.6)} V{f(10.4 * k)}"),
        "executed": solid(disc),
        "executed-buy": solid(disc + f" M{P(8, 4.9)} L{P(11.1, 10.2)} L{P(4.9, 10.2)} Z"),
        "executed-sell": solid(disc + f" M{P(8, 11.1)} L{P(4.9, 5.8)} L{P(11.1, 5.8)} Z"),
        "expired": ring + (solid("M3.5 3.1 H8.5 V4.1 L6.7 6 L8.5 7.9 V8.9 H3.5 V7.9 L5.3 6 L3.5 4.1 Z") if s == 12 else line(f"M{P(5.6, 5.2)} H{f(10.4 * k)} L{P(5.6, 10.8)} H{f(10.4 * k)} Z")),
        "sent-back": ring + line(f"M{P(6.9, 4.9)} L{P(5, 6.8)} L{P(6.9, 8.7)} M{P(5.2, 6.8)} H{f(8.9 * k)} A{f(1.9 * k)} {f(1.9 * k)} 0 0 1 {P(8.9, 10.6)} H{f(7 * k)}"),
        # faults (diamond)
        "unavailable": f'<path d="{dia()}" fill="none" stroke="#000" stroke-width="{f(w)}" stroke-linejoin="round" stroke-dasharray="{f(2.2 * k)} {f(1.6 * k)}"/>',
        "not-executed": solid(dia(-w / 2) + f" M{P(7.2, 4.4)} H{f(8.8 * k)} V{f(9.2 * k)} H{f(7.2 * k)} Z M{P(7.2, 10.4)} H{f(8.8 * k)} V{f(12 * k)} H{f(7.2 * k)} Z"),
        # runs (square)
        "checking": sq + line(f"M{P(5.4, 6.4)} H{f(10.6 * k)} M{P(5.4, 9.6)} H{f(8.8 * k)}"),
        "running": sq + f'<circle cx="{f(c)}" cy="{f(c)}" r="{f(3.4 * k)}" fill="none" stroke="#03B4FE" stroke-opacity="0.45" stroke-width="{f(max(1, w - 0.5))}"/>' + f'<circle cx="{f(c)}" cy="{f(c)}" r="{f(1.7 * k)}" fill="#03B4FE"/>',
        "waiting": sq + solid(f"M{f(pad)} {f(pad)} H{f(c)} V{f(s - pad)} H{f(pad)} Z"),
        "cancelled": sq,
        "completed": solid(sqfill),
        "completed-errors": solid(sqfill + f" M{P(8, 4.4)} L{P(11.6, 8)} L{P(8, 11.6)} L{P(4.4, 8)} Z"),
        "stopped": sq + line(f"M{P(5.7, 5.7)} L{P(10.3, 10.3)} M{P(10.3, 5.7)} L{P(5.7, 10.3)}"),
        "couldnt-start": sq + line(f"M{P(5.2, 8)} H{f(10.8 * k)}"),
    }[name]
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{s}" height="{s}" viewBox="0 0 {s} {s}">{body}</svg>'

GLYPHS = {
    "decision": [("proposed", "Proposed", "neutral"), ("needs-review", "Needs review", "attention"), ("approved", "Approved", "positive"),
                 ("edited", "Edited before running", "positive"), ("rejected", "Rejected", "negative"), ("held", "Held", "neutral"),
                 ("executed", "Executed", "positive"), ("executed-buy", "Bought", "positive"), ("executed-sell", "Sold", "positive"),
                 ("expired", "Expired", "neutral"), ("sent-back", "Sent back", "neutral")],
    "fault": [("unavailable", "Unavailable", "unavailable"), ("not-executed", "Approved, not executed", "fault")],
    "run": [("checking", "Checking", "neutral"), ("running", "Running", "neutral"), ("waiting", "Waiting for review", "attention"),
            ("cancelled", "Cancelled", "neutral"), ("completed", "Completed", "neutral"), ("completed-errors", "Completed with errors", "fault"),
            ("stopped", "Stopped", "fault"), ("couldnt-start", "Couldn't start", "fault")],
}

if __name__ == "__main__":
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(root, "design", "glyphs"); os.makedirs(out, exist_ok=True)
    data = []
    for fam, items in GLYPHS.items():
        for key, label, role in items:
            for s, w in SIZES.items():
                svg = glyph(key, s, w)
                pascal = "".join(p.capitalize() for p in key.split("-"))
                open(os.path.join(out, f"Glyph{pascal}{s}.svg"), "w").write(svg)
                data.append({"family": fam, "key": key, "label": label, "role": role, "size": s, "svg": svg})
    json.dump(data, open(os.path.join(root, "tokens", "glyphs.json"), "w"))
    print(len(data), "svgs;", sum(len(d["svg"]) for d in data), "bytes")

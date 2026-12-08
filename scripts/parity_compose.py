"""Composes the trust and demo parity sheets: Figma 2x on the left, Chromium 2x on the right, Dark and Light.
Run after scripts/parity-trust.mjs: python3 -I scripts/parity_compose.py"""
import os
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, "design", "screenshots", "parity")
COLORS = {"Dark": ((5, 5, 5), (244, 244, 244), (158, 158, 158)), "Light": ((255, 255, 255), (10, 10, 10), (103, 103, 103))}
NAMES = ["DecisionBadge", "DecisionTimeline", "ExplanationCard", "ReviewPanel", "SignOffPanel", "GroupReviewPanel", "ReviewDesk", "ToolCallCard", "ConfidenceIndicator", "DataFreshness", "RunStatusBanner", "OutageState", "DiffView", "PreflightCheck", "MetricTile"]
DEMOS = {"CopilotDemo": "CopilotReviewQueue", "TradingDemo": "TradingRunReview"}

def font(size):
    for f in ["/System/Library/Fonts/SFNS.ttf", "/System/Library/Fonts/Helvetica.ttc", "/Library/Fonts/Arial.ttf"]:
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()

def compose(name, left, right, mode, out, note):
    bg, fg, sub = COLORS[mode]
    a, b = Image.open(left).convert("RGB"), Image.open(right).convert("RGB")
    pad, head, gap = 48, 72, 64
    W = pad + a.width + gap + b.width + pad
    H = head + max(a.height, b.height) + pad + 56
    img = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(img)
    f = font(28)
    d.text((pad, 24), f"Figma · {name} · {mode} · 2x", fill=fg, font=f)
    d.text((pad + a.width + gap, 24), f"Code · Chromium · {name} · {mode} · 2x", fill=fg, font=f)
    img.paste(a, (pad, head))
    img.paste(b, (pad + a.width + gap, head))
    d.line([(pad + a.width + gap // 2, head), (pad + a.width + gap // 2, H - 56)], fill=sub, width=2)
    d.text((pad, H - 44), note, fill=sub, font=font(22))
    img.save(out, optimize=True)
    print(out)

for mode in ["Dark", "Light"]:
    for n in NAMES:
        compose(n, f"{P}/figma-trust/{n}Figma{mode}.png", f"{P}/code-trust/{n}Code{mode}.png", mode, f"{P}/{n}Parity{mode}.png",
                "Left: the Figma component set(s) exported at 2x (Compact). Right: the docs page's Variants and states section in Chromium at 2x (Compact, reduced motion). scripts/parity-trust.mjs + parity_compose.py.")
    for n, fig in DEMOS.items():
        compose(n, f"{ROOT}/design/screenshots/demos/{fig}{mode}.png", f"{P}/code-trust/{n}Code{mode}.png", mode, f"{P}/{n}Parity{mode}.png",
                "Left: the Figma demo frame at 2x (1440). Right: the live demo page in Chromium at 2x (1440, initial state). scripts/parity-trust.mjs + parity_compose.py.")

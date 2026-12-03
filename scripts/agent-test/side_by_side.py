"""Side-by-side images for the agent test: conditions A, B and C of one brief and run, scaled to the same width.
python3 -I scripts/agent-test/side_by_side.py <BriefName> <run> [<conds> | --before-after]  e.g. BulkEmail 1
Writes design/screenshots/agent-test/<BriefName>SideBySide<run>.png"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, "design", "screenshots", "agent-test")
brief, run = sys.argv[1], sys.argv[2]
# --before-after: condition C first run next to the C re-test with the same number (writes <BriefName>BeforeAfter<run>.png)
before_after = len(sys.argv) > 3 and sys.argv[3] == "--before-after"
conds = ["C", "CRetest"] if before_after else (sys.argv[3].split(",") if len(sys.argv) > 3 else ["A", "B", "C"])
W, MAXH, GAP, HEAD = 900, 2600, 32, 64
def font(n):
    for f in ["/System/Library/Fonts/SFNS.ttf", "/System/Library/Fonts/Helvetica.ttc"]:
        if os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default()
LABEL = {"A": "A · brief only", "B": "B · brief + DESIGN.md", "C": "C · brief + skill + registry", "CRetest": "C re-test · after the fixes"}
tiles = []
for c in conds:
    name = f"{brief}Condition{c}{run}.png"
    p = os.path.join(D, name)
    if os.path.exists(p):
        im = Image.open(p).convert("RGB")
        im = im.resize((W, int(im.height * W / im.width)))
        im = im.crop((0, 0, W, min(im.height, MAXH)))
    else:
        im = Image.new("RGB", (W, 400), (40, 40, 40))
        ImageDraw.Draw(im).text((24, 24), "no screenshot (build failed)", fill=(220, 220, 220), font=font(24))
    tiles.append((c, im))
H = HEAD + max(t.height for _, t in tiles) + GAP
out = Image.new("RGB", (len(tiles) * W + (len(tiles) + 1) * GAP, H), (24, 24, 27))
d = ImageDraw.Draw(out)
for i, (c, t) in enumerate(tiles):
    x = GAP + i * (W + GAP)
    d.text((x, 20), f"{brief} · run {run} · {LABEL.get(c, c)}", fill=(240, 240, 240), font=font(26))
    out.paste(t, (x, HEAD))
dst = os.path.join(D, f"{brief}{'BeforeAfter' if before_after else 'SideBySide'}{run}.png")
out.save(dst, optimize=True)
print(dst)

#!/usr/bin/python3
"""Makes the site's pictures from what shots.sh drew: pictures.py <its folder>
img/<page>[-night].webp (both screens, one above the other) and img/console[-night].webp (the drawing of peter:001 with
Starlight on its two screens), and og.jpg for links."""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "")
WORK = os.path.join(sys.argv[1], "out", "")
CONSOLE = os.path.expanduser("~/console-site/claude/site/pictures/hero.webp")
PAGES = ["home", "widgets", "starfolks", "friends", "dance", "badges"]
TOP = [(344, 413), (990, 327), (1092, 681), (453, 817)]          # the lit part of the upper screen in CONSOLE
LOW = [(614, 990), (1057, 877), (1292, 1063), (806, 1211)]       # the lower screen with its black edge


def solve(a, b):
    n = len(b); m = [r[:] + [v] for r, v in zip(a, b)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(m[r][i])); m[i], m[p] = m[p], m[i]
        m[i] = [v / m[i][i] for v in m[i]]
        for r in range(n):
            if r != i: m[r] = [x - m[r][i] * y for x, y in zip(m[r], m[i])]
    return [r[n] for r in m]


def between(src, dst):
    """the eight numbers that take dst's corners to src's (what Pillow's PERSPECTIVE wants)"""
    a, b = [], []
    for (u, v), (x, y) in zip(src, dst):
        a += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; b += [u, v]
    return solve(a, b)


def at(k, x, y):
    w = k[6] * x + k[7] * y + 1
    return ((k[0] * x + k[1] * y + k[2]) / w, (k[3] * x + k[4] * y + k[5]) / w)


def onto(base, screen, quad):
    big = [(x * 2, y * 2) for x, y in quad]
    k = between([(0, 0), (screen.width, 0), (screen.width, screen.height), (0, screen.height)], big)
    size = (base.width * 2, base.height * 2)
    art = screen.convert("RGB").transform(size, Image.PERSPECTIVE, k, Image.BICUBIC)
    mask = Image.new("L", size, 0); ImageDraw.Draw(mask).polygon(big, fill=255)
    base.paste(art.resize(base.size, Image.LANCZOS), (0, 0), mask.resize(base.size, Image.LANCZOS))


def console(night):
    n = "-night" if night else ""
    base = Image.open(CONSOLE).convert("RGBA"); alpha = base.getchannel("A")
    top = Image.open(WORK + "home%s-top.png" % n).convert("RGB")
    wide = Image.new("RGB", (1366, 768))                     # (peter:001's is a wide one: the edges are drawn on)
    wide.paste(top.crop((0, 0, 1, 768)).resize((172, 768)), (0, 0)); wide.paste(top.crop((1023, 0, 1024, 768)).resize((172, 768)), (1194, 0)); wide.paste(top, (171, 0))
    onto(base, wide, TOP)
    onto(base, Image.new("RGB", (64, 48), "#07040f"), LOW)
    back = between(LOW, [(0, 0), (1, 0), (1, 1), (0, 1)])
    onto(base, Image.open(WORK + "home%s-bottom.png" % n), [at(back, *p) for p in ((.055, .06), (.945, .06), (.945, .94), (.055, .94))])
    base.putalpha(alpha)
    return base.crop((130, 240, 1600, 1480))


for name in PAGES:
    for n in ("", "-night"):
        both = Image.new("RGB", (640, 964), "#000")
        for i, s in enumerate(("top", "bottom")):
            both.paste(Image.open(WORK + name + n + "-" + s + ".png").convert("RGB").resize((640, 480), Image.LANCZOS), (0, i * 484))
        both.save(SITE + "img/" + name + n + ".webp", quality=86, method=6)
for n in ("", "-night"):
    c = console(bool(n)); c.resize((1100, round(c.height * 1100 / c.width)), Image.LANCZOS).save(SITE + "img/console" + n + ".webp", quality=88, method=6)

# for links: the console, the name, and what it is not
og = Image.new("RGB", (1200, 630), "#0b0818"); glow = Image.new("RGB", og.size, "#0b0818"); d = ImageDraw.Draw(glow)
d.ellipse((560, -60, 1300, 640), fill="#4b2aa8"); d.ellipse((-200, 380, 420, 860), fill="#33206e")
og.paste(glow.filter(ImageFilter.GaussianBlur(120)), (0, 0))
c = console(True); c.thumbnail((700, 600), Image.LANCZOS); og.paste(c, (520, 30), c)
F = os.path.expanduser("~/aurora-os/BananaLinux/system/rootfs/usr/share/banana/themes/aurora/fonts/"); d = ImageDraw.Draw(og)
d.text((60, 210), "Starlight", font=ImageFont.truetype(F + "Unbounded-ExtraBold.ttf", 78), fill="#fff")
d.text((64, 322), "Not a frontend.", font=ImageFont.truetype(F + "Manrope-ExtraBold.ttf", 44), fill="#ffd86b")
d.text((64, 380), "The whole system.", font=ImageFont.truetype(F + "Manrope-ExtraBold.ttf", 44), fill="#d8d0f2")
og.save(SITE + "og.jpg", quality=88)

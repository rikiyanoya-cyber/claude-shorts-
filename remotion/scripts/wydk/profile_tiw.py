# YouTube / social profile picture (800x800, read as a circle) for The Life Atlas, matching banner_tiw.py:
# deep teal space with nebula and stars, the satellite earth tinted teal with a black ink outline, and the
# series' amber roulette marker landing on it. Drawn at 2x and scaled down for clean edges.
# usage: python3 profile_tiw.py <kit dir> out.png
import sys, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
KIT, OUT = sys.argv[1:3]; sys.path.insert(0, KIT)
from tiw_style import INK, TEAL, TEAL_D, CREAM, AMBER, grain
S = 1600; yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); t = yy / S
bg = np.zeros((S, S, 3), np.float32)
for i, c in enumerate(TEAL_D): bg[..., i] = c * (1 - t) + (8 + (TEAL[i] - 8) * .5) * t
def cloud(scale, s):
    n = np.random.default_rng(s).random((S // scale + 2, S // scale + 2)).astype(np.float32)
    return np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((S, S), Image.BICUBIC), np.float32) / 255
neb = np.clip((cloud(320, 3) * .6 + cloud(150, 4) * .3 + cloud(60, 5) * .1 - .42) * 2.2, 0, 1)
warm = np.clip(1 - np.hypot(xx - S * .85, yy - S * .15) / (S * .8), 0, 1); cool = np.clip(1 - np.hypot(xx - S * .1, yy - S * .9) / (S * .8), 0, 1)
bg += neb[..., None] * (warm[..., None] * np.array(AMBER) * .45 + cool[..., None] * np.array((60, 120, 110)) * .5)
img = Image.fromarray(bg.clip(0, 255).astype(np.uint8)).convert("RGBA").filter(ImageFilter.GaussianBlur(3))
rng = np.random.default_rng(7); d = ImageDraw.Draw(img)
for k in range(260):
    x, y = rng.uniform(0, S), rng.uniform(0, S); r = rng.choice([1.5, 2, 3, 4])
    d.ellipse([x - r, y - r, x + r, y + r], fill=(CREAM if rng.random() > .2 else AMBER) + (int(rng.uniform(90, 230)),))
for x, y, s in [(250, 330, 26), (1340, 300, 30), (1280, 1300, 22), (330, 1250, 20), (1450, 820, 18)]:
    d.line([(x - s, y), (x + s, y)], fill=CREAM + (230,), width=6); d.line([(x, y - s), (x, y + s)], fill=CREAM + (230,), width=6)
# earth: centred, a little below the middle so the marker has room on top
tex = np.asarray(Image.open(os.path.join(KIT, "earth_day_4096.jpg")).convert("RGB")).astype(np.float32) * .82 + np.array((20, 40, 36)) * .18
TH, TW = tex.shape[:2]; R = 660; CX, CY = S / 2, S / 2 + 40; l0, p0 = math.radians(20), math.radians(18)
x = (xx - CX) / R; y = -(yy - CY) / R; rho = np.sqrt(x * x + y * y); inside = rho <= 1
c = np.arcsin(np.clip(rho, 0, 1)); sc, cc = np.sin(c), np.cos(c)
with np.errstate(invalid="ignore", divide="ignore"):
    lat = np.arcsin(np.clip(cc * math.sin(p0) + np.where(rho > 0, y * sc * math.cos(p0) / np.maximum(rho, 1e-9), 0), -1, 1))
    lon = l0 + np.arctan2(x * sc, rho * math.cos(p0) * cc - y * math.sin(p0) * sc)
u = ((np.degrees(lon) + 180) % 360) / 360 * (TW - 1); v = (90 - np.degrees(lat)) / 180 * (TH - 1)
u0 = np.floor(u).astype(int).clip(0, TW - 1); v0 = np.floor(v).astype(int).clip(0, TH - 1); fu = (u - u0)[..., None]; fv = (v - v0)[..., None]
u1 = (u0 + 1) % TW; v1 = (v0 + 1).clip(0, TH - 1)
e = (tex[v0, u0] * (1 - fu) + tex[v0, u1] * fu) * (1 - fv) + (tex[v1, u0] * (1 - fu) + tex[v1, u1] * fu) * fv
e = e * 1.12 * (.55 + .45 * np.sqrt(np.clip(1 - rho * rho, 0, 1)))[..., None]
glow = Image.new("RGBA", (S, S), (0, 0, 0, 0)); ImageDraw.Draw(glow).ellipse([CX - R - 60, CY - R - 60, CX + R + 60, CY + R + 60], fill=(120, 190, 170, 130))
img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(50)))
img.paste(Image.fromarray(e.clip(0, 255).astype(np.uint8)).convert("RGBA"), (0, 0), Image.fromarray((inside * 255).astype(np.uint8)))
d = ImageDraw.Draw(img); d.ellipse([CX - R, CY - R, CX + R, CY + R], outline=INK + (255,), width=22)
# roulette marker (the series' opening), bold enough to read at 48 px
mr = 175; my = CY - 30
d.ellipse([CX - mr - 8, my - mr - 8, CX + mr + 8, my + mr + 8], outline=INK + (255,), width=40)
d.ellipse([CX - mr, my - mr, CX + mr, my + mr], outline=AMBER + (255,), width=24)
d.polygon([(CX - 70, my - mr - 190), (CX + 70, my - mr - 190), (CX, my - mr - 30)], fill=AMBER + (255,), outline=INK + (255,), width=14)
img.alpha_composite(grain((S, S), 10, 3))
img.resize((800, 800), Image.LANCZOS).convert("RGB").save(OUT)

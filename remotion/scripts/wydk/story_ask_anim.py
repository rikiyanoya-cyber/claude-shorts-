# The World You Don't Know: animated Instagram story base for the question sticker (2026-11-29).
# Twinkling stars on the series' space backdrop, the "TELL US ABOUT YOUR COUNTRY" card at the top, an empty band for the sticker,
# and the satellite earth slowly turning at the bottom. Silent; 15 s at 30 fps.
# usage: python3 story_ask_anim.py <kit dir> out.mp4 [seconds]
import sys, os, math, json, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
KIT, OUT = sys.argv[1:3]; SEC = float(sys.argv[3]) if len(sys.argv) > 3 else 15.0
sys.path.insert(0, KIT)
from tiw_style import *
FPS = 30; N = int(SEC * FPS)
# ---- backdrop without stars (same recipe as globe_space_spin.py)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
t_ = yy / H; bg = np.zeros((H, W, 3), np.float32)
for i, c in enumerate(TEAL_D): bg[..., i] = c * (1 - t_) + (8 + (TEAL[i] - 8) * 0.5) * t_
def cloud(scale, s):
    n = np.random.default_rng(s).random((H // scale + 2, W // scale + 2)).astype(np.float32)
    return np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
neb = np.clip((cloud(240, 7) * .6 + cloud(110, 8) * .3 + cloud(50, 9) * .1 - .45) * 2.2, 0, 1)
warm = np.clip(1 - np.hypot(xx - W * .85, yy - H * .15) / (W * .9), 0, 1); cool = np.clip(1 - np.hypot(xx - W * .1, yy - H * .85) / (W * .9), 0, 1)
bg += neb[..., None] * (warm[..., None] * np.array(AMBER) * .35 + cool[..., None] * np.array((60, 120, 110)) * .45)
BASE = Image.fromarray(bg.clip(0, 255).astype(np.uint8)).convert("RGBA").filter(ImageFilter.GaussianBlur(2))
rng = np.random.default_rng(7)
DOTS = [(rng.uniform(0, W), rng.uniform(0, H), rng.choice([1, 1, 1.5, 2, 2.5]), CREAM if rng.random() > .2 else AMBER,
         rng.uniform(90, 230), rng.uniform(0, 2 * math.pi), rng.choice([1, 2, 3])) for _ in range(420)]
CROSS = [(rng.uniform(0, W), rng.uniform(0, 1250), rng.uniform(12, 26), rng.uniform(0, 2 * math.pi), rng.choice([1, 2, 3])) for _ in range(22)]
GRAIN = grain((W, H), 14, 7)
# ---- earth
TEX = np.asarray(Image.open(os.path.join(KIT, "earth_day_4096.jpg")).convert("RGB")).astype(np.float32); TH, TW = TEX.shape[:2]
TEX = TEX * .82 + np.array((20, 40, 36)) * .18
R, CX, CY, LAT0 = 760, W / 2, 2060, 25.0     # only the top of the disc shows (y > 1300): Europe and the north
Y0 = int(CY - R) - 40
gy, gx = np.mgrid[Y0:H, 0:W].astype(np.float32)
x = (gx - CX) / R; y = -(gy - CY) / R; rho = np.sqrt(x * x + y * y); inside = rho <= 1
c = np.arcsin(np.clip(rho, 0, 1)); sc, cc = np.sin(c), np.cos(c); p0 = math.radians(LAT0)
with np.errstate(invalid="ignore", divide="ignore"):
    LAT = np.degrees(np.arcsin(np.clip(cc * math.sin(p0) + np.where(rho > 0, y * sc * math.cos(p0) / np.maximum(rho, 1e-9), 0), -1, 1)))
    DLON = np.degrees(np.arctan2(x * sc, rho * math.cos(p0) * cc - y * math.sin(p0) * sc))
SHADE = (.5 + .5 * np.sqrt(np.clip(1 - rho * rho, 0, 1)))[..., None]
V = (90 - LAT) / 180 * (TH - 1); v0 = np.floor(V).astype(int).clip(0, TH - 1); fv = (V - v0)[..., None]; v1 = (v0 + 1).clip(0, TH - 1)
MASK = Image.fromarray((inside * 255).astype(np.uint8))
GLOW = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(GLOW).ellipse([CX - R - 24, CY - R - 24, CX + R + 24, CY + R + 24], fill=(120, 190, 170, 110))
GLOW = GLOW.filter(ImageFilter.GaussianBlur(28))
BORD = []
for f in json.load(open(os.path.join(KIT, "ne_50m_admin_0_countries.geojson")))["features"]:
    g = f["geometry"]
    for poly in (g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]): BORD.append(np.radians(np.array(poly[0], np.float64)))
def earth(lon0):
    U = ((lon0 + DLON + 180) % 360) / 360 * (TW - 1); u0 = np.floor(U).astype(int).clip(0, TW - 1); fu = (U - u0)[..., None]; u1 = (u0 + 1) % TW
    tx = (TEX[v0, u0] * (1 - fu) + TEX[v0, u1] * fu) * (1 - fv) + (TEX[v1, u0] * (1 - fu) + TEX[v1, u1] * fu) * fv
    e = Image.fromarray((tx * SHADE).clip(0, 255).astype(np.uint8)).convert("RGBA")
    lay = Image.new("RGBA", e.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay); l0 = math.radians(lon0); sp, cp = math.sin(p0), math.cos(p0)
    for ring in BORD:
        lo, la = ring[:, 0], ring[:, 1]
        if (sp * np.sin(la) + cp * np.cos(la) * np.cos(lo - l0)).min() < 0: continue
        px = CX + R * np.cos(la) * np.sin(lo - l0); py = CY - R * (cp * np.sin(la) - sp * np.cos(la) * np.cos(lo - l0)) - Y0
        if py.max() < 0: continue
        pts = list(zip(px.tolist(), py.tolist())); d.line(pts + [pts[0]], fill=CREAM + (55,), width=1)
    e.alpha_composite(lay); return e
# ---- card (static)
CARD = Image.new("RGBA", (W, H), (0, 0, 0, 0))
card(CARD, (110, 330, 970, 760), seed=21)
outlined(CARD, (540, 440), "TELL US ABOUT", F_BIG(100), fill=CREAM)
outlined(CARD, (540, 575), "YOUR COUNTRY", F_BIG(116), fill=AMBER)
outlined(CARD, (540, 695), "The funny, the weird, the wonderful", F_HAND(58), fill=INK, sw=0, shadow=False)
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                       "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
for i in range(N):
    t = i / FPS; ph = 2 * math.pi * t / SEC        # every twinkle repeats a whole number of times, so the clip loops cleanly
    fr = BASE.copy(); d = ImageDraw.Draw(fr)
    for (sx, sy, r, col, a, p, k) in DOTS:   # strong twinkle: each dot fades almost out and back
        w = (.5 + .5 * math.sin(k * ph + p)) ** 2; al = 40 + (255 - 40) * w; rr = r * (.8 + .5 * w)
        d.ellipse([sx - rr, sy - rr, sx + rr, sy + rr], fill=col + (int(al),))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dg = ImageDraw.Draw(glow)
    for (sx, sy, s, p, k) in CROSS:   # cross sparkles grow, glow and shrink
        w = (.5 + .5 * math.sin(k * ph + p)) ** 3; s2 = s * (.4 + 1.4 * w); a2 = int(60 + 195 * w)
        dg.ellipse([sx - s2 * .9, sy - s2 * .9, sx + s2 * .9, sy + s2 * .9], fill=CREAM + (int(90 * w),))
        d.line([(sx - s2, sy), (sx + s2, sy)], fill=CREAM + (a2,), width=3); d.line([(sx, sy - s2), (sx, sy + s2)], fill=CREAM + (a2,), width=3)
    fr.alpha_composite(glow.filter(ImageFilter.GaussianBlur(10)))
    fr.alpha_composite(GLOW)
    fr.paste(earth(10 + 24 * t / SEC), (0, Y0), MASK)   # 24 degrees in 15 s: slow and smooth
    d = ImageDraw.Draw(fr); d.ellipse([CX - R, CY - R, CX + R, CY + R], outline=INK + (255,), width=8)
    fr.alpha_composite(GRAIN); fr.alpha_composite(CARD)
    ff.stdin.write(fr.convert("RGB").tobytes())
ff.stdin.close(); ff.wait(); print("done", N)

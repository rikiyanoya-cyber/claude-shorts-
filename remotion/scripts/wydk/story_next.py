# The World You Don't Know: animated Instagram story "thank you for the requests / next is Türkiye" (2026-11-30).
# Same look as story_ask_anim.py: twinkling stars, the satellite earth slowly turning at the bottom (Türkiye in red, like the roulette),
# and a card at the top. Silent; 15 s at 30 fps.
# usage: python3 story_next.py <kit dir> out.mp4 [seconds]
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
R, CX, CY, LAT0 = 760, W / 2, 1800, 12.0     # only the top of the disc shows (y > 1300): Europe and the north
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
BORD = []; TUR = []
for f in json.load(open(os.path.join(KIT, "ne_50m_admin_0_countries.geojson")))["features"]:
    g = f["geometry"]
    for poly in (g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]):
        r = np.radians(np.array(poly[0], np.float64)); BORD.append(r)
        if f["properties"].get("ADM0_A3") == "TUR": TUR.append(r)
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
    for ring in TUR:   # Türkiye in the roulette red
        lo, la = ring[:, 0], ring[:, 1]
        px = CX + R * np.cos(la) * np.sin(lo - l0); py = CY - R * (cp * np.sin(la) - sp * np.cos(la) * np.cos(lo - l0)) - Y0
        pts = list(zip(px.tolist(), py.tolist())); d.polygon(pts, fill=(214, 72, 52, 190), outline=INK + (255,), width=4)
    e.alpha_composite(lay); return e
# ---- card (static)
CARD = Image.new("RGBA", (W, H), (0, 0, 0, 0))
card(CARD, (90, 330, 990, 1210), seed=21)
outlined(CARD, (540, 440), "THANK YOU", F_BIG(116), fill=CREAM)
outlined(CARD, (540, 545), "for all your requests!", F_HAND(70), fill=INK, sw=0, shadow=False)
ImageDraw.Draw(CARD).line([(250, 615), (830, 615)], fill=INK + (120,), width=4)
outlined(CARD, (540, 685), "After Brazil, next up:", F_HAND(64), fill=INK, sw=0, shadow=False)
outlined(CARD, (540, 815), "TÜRKİYE", F_BIG(150), fill=AMBER, sw=10)
ImageDraw.Draw(CARD).line([(250, 915), (830, 915)], fill=INK + (120,), width=4)
outlined(CARD, (540, 985), "Then we'll answer", F_HAND(64), fill=INK, sw=0, shadow=False)
outlined(CARD, (540, 1065), "your requests, one by one.", F_HAND(64), fill=INK, sw=0, shadow=False)
outlined(CARD, (540, 1145), "Keep them coming!", F_BIG(58), fill=AMBER, sw=6, shadow=False)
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
    fr.paste(earth(22 + 20 * t / SEC), (0, Y0), MASK)   # 24 degrees in 15 s: slow and smooth
    d = ImageDraw.Draw(fr); d.ellipse([CX - R, CY - R, CX + R, CY + R], outline=INK + (255,), width=8)
    fr.alpha_composite(GRAIN); fr.alpha_composite(CARD)
    ff.stdin.write(fr.convert("RGB").tobytes())
ff.stdin.close(); ff.wait(); print("done", N)

# The World You Don't Know — "If you were born in Türkiye" (Istanbul, 2026-12-01). Brazil renderer with the new safe-area layout:
# nothing above y=260 (Instagram clock / buttons), top cards start at y=330, a wide "AGE n" badge sits on the card's top-left corner.
# Opening (globe frames from globe_space_spin.py) -> illustration backgrounds with cards, stamps and the age badge -> end screen.
# usage: python3 turkey.py <work dir> <kit dir> out.mp4 [t0 t1]   (work dir: img2x/, globe/, tr_subs.txt)
import sys, os, math, subprocess, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
WD, KIT, OUTF = sys.argv[1:4]
T0 = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0
T1 = float(sys.argv[5]) if len(sys.argv) > 5 else None
sys.path.insert(0, KIT)
from tiw_style import *   # W, H, colors, F_BIG, F_HAND, card, outlined, strike, check, top_shade, age_badge, grain
FPS = 30; END = 115.2
ease = lambda s: 1 - (1 - min(1, max(0, s))) ** 3
eio = lambda s: (lambda x: 3 * x * x - 2 * x * x * x)(min(1, max(0, s)))
def back(s):
    s = min(1, max(0, s)); k = 1.7; return 1 + (k + 1) * (s - 1) ** 3 + k * (s - 1) ** 2


# ₽ is missing from the kit fonts: draw it with DejaVu Sans Bold, everything else with the kit font
from PIL import ImageFont
RUB_F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SPECIAL = "₽→"
def rtext(d, xy, txt, font, anchor="mm", **kw):
    if not any(c in txt for c in SPECIAL): d.text(xy, txt, font=font, anchor=anchor, **kw); return
    rf = ImageFont.truetype(RUB_F, int(font.size * .82)); parts = []; cur = ""
    for ch in txt:
        if ch in SPECIAL:
            if cur: parts.append((cur, font)); cur = ""
            parts.append((ch, rf))
        else: cur += ch
    if cur: parts.append((cur, font))
    widths = [d.textlength(s, font=f) for s, f in parts]; x = xy[0] - (sum(widths) / 2 if anchor[0] == "m" else 0)
    for (s, f), w in zip(parts, widths): d.text((x, xy[1]), s, font=f, anchor="l" + anchor[1], **kw); x += w
def outlined(layer, xy, text, font, fill=CREAM, stroke=INK, sw=8, anchor="mm", shadow=True):
    d = ImageDraw.Draw(layer)
    if shadow: rtext(d, (xy[0] + 6, xy[1] + 8), text, font, anchor, fill=INK + (170,), stroke_width=sw, stroke_fill=INK + (170,))
    rtext(d, xy, text, font, anchor, fill=fill + (255,), stroke_width=sw, stroke_fill=stroke + (255,))


FPS = 30
PAD_AT, PAD = 2.92, 1.5   # 1.5 s of silence was added to the narration before "...Türkiye!" so the wheel can spin
def SH(t): return t + (PAD if t > PAD_AT else 0)   # narration (ASR) time -> video time
END = float(os.environ.get("TR_END", "127.4"))
GLOBE_END, GLOBE_N = 5.6, 168
LOOP_T = SH(122.05)   # closing card over the opening globe; the last frame lands on globe frame 0 so the video loops
_SH = [   # (picture = cut number, narration time it starts on, z0, z1, focus0, focus1): one motivated move per shot
    ("01", 4.08, 1.00, 1.12, (.5, .60), (.48, .64)),    # push toward the newborn
    ("02", 7.24, 1.12, 1.00, (.5, .50), (.5, .50)),     # pull back from the Bosphorus to the empty crib
    ("03", 8.72, 1.00, 1.12, (.5, .60), (.5, .62)),     # into the parents' faces
    ("04", 11.04, 1.14, 1.00, (.40, .55), (.55, .50)),  # drift across the two shores
    ("05", 14.71, 1.00, 1.12, (.5, .60), (.5, .66)),    # into the jam
    ("06", 17.39, 1.08, 1.00, (.5, .60), (.5, .57)),    # pull back: the room keeps filling
    ("07", 20.35, 1.00, 1.10, (.45, .55), (.5, .60)),   # the pointing ring
    ("08", 23.07, 1.10, 1.00, (.45, .62), (.5, .60)),   # parents out of the door
    ("09", 25.59, 1.00, 1.12, (.40, .60), (.42, .62)),  # Grandma and the toddler
    ("10", 27.35, 1.40, 1.58, (.56, .60), (.56, .62)),   # along the row of tea glasses
    ("11", 29.08, 1.40, 1.58, (.60, .60), (.62, .62)),  # the plate and the full belly
    ("12", 31.08, 1.12, 1.00, (.35, .80), (.5, .65)),   # from the crying boy out to the street
    ("13", 34.08, 1.00, 1.10, (.30, .70), (.30, .72)),  # Grandma charges out with the bottle
    ("14", 37.00, 1.00, 1.14, (.40, .70), (.45, .75)),  # the splash on the knee
    ("15", 39.36, 1.08, 1.00, (.5, .58), (.5, .56)),    # cologne for everyone
    ("16", 41.80, 1.00, 1.12, (.5, .62), (.5, .66)),    # into the sweating face
    ("17", 44.96, 1.12, 1.00, (.5, .60), (.5, .55)),    # the stadium of desks
    ("18", 47.56, 1.00, 1.12, (.45, .60), (.55, .60)),  # across to the complaining cloud
    ("19", 50.56, 1.10, 1.00, (.5, .60), (.5, .58)),    # first desk
    ("20", 53.40, 1.00, 1.06, (.55, .43), (.58, .45)),   # the banknotes (faces kept under the card)
    ("21", 56.40, 1.00, 1.04, (.45, .43), (.5, .44)),   # the same notes into the landlord's hand (faces under the card)
    ("22", 60.68, 1.06, 1.00, (.5, .42), (.5, .43)),    # the balance and the empty wallet
    ("23", 63.12, 1.00, 1.14, (.6, .65), (.75, .68)),   # to the man in the child's bed
    ("24", 65.96, 1.00, 1.04, (.5, .43), (.5, .45)),    # the lit windows (top row under the card)
    ("25", 68.85, 1.30, 1.48, (.64, .60), (.66, .62)),   # "did you eat?"
    ("26", 71.65, 1.35, 1.60, (.55, .62), (.55, .64)),    # the tray arrives
    ("27", 73.41, 1.00, 1.06, (.5, .43), (.5, .45)),    # the couple (faces kept low, clear of the caption)
    ("28", 75.49, 1.12, 1.00, (.5, .60), (.5, .55)),    # the whole hall
    ("29", 77.29, 1.00, 1.04, (.5, .43), (.5, .44)),    # the waving crowd (faces under the card)
    ("30", 78.77, 1.00, 1.10, (.40, .60), (.5, .55)),   # from the photo to the frozen groom
    ("31", 81.21, 1.00, 1.10, (.40, .60), (.40, .62)),  # on the ferry
    ("32", 84.01, 1.00, 1.06, (.45, .40), (.45, .43)),  # the theft
    ("33", 87.37, 1.00, 1.08, (.55, .42), (.65, .44)),  # to the seagull with the watch
    ("34", 89.81, 1.00, 1.10, (.5, .55), (.5, .62)),   # stepping over the cat
    ("35", 93.17, 1.00, 1.10, (.45, .55), (.45, .62)),    # the cats own the street
    ("36", 97.60, 1.00, 1.08, (.5, .60), (.45, .62)),  # the staff at work
    ("37", 99.36, 1.00, 1.12, (.6, .60), (.65, .62)),   # the first grandchild
    ("38", 103.08, 1.08, 1.00, (.5, .60), (.5, .57)),   # the room fills again
    ("39", 105.36, 1.00, 1.10, (.5, .55), (.6, .60)),   # and now you point too
    ("40", 108.32, 1.00, 1.10, (.40, .60), (.40, .62)), # you wave them off
    ("41", 111.44, 1.40, 1.58, (.56, .60), (.56, .62)),  # the same row of tea glasses
    ("42", 113.17, 1.40, 1.58, (.56, .60), (.60, .62)), # the same plate
    ("44", 114.81, 1.00, 1.14, (.6, .62), (.80, .70)),  # the plate you didn't ask for (owner: no separate tea-glass shot)
    ("45", 117.81, 1.10, 1.00, (.5, .50), (.5, .50)),   # the city at dusk
    ("46", 120.21, 1.10, 1.00, (.5, .66), (.5, .60)),   # on the ferry with the grandchildren
    ("END", 999.0, 1, 1, (.5, .5), (.5, .5)),
]
ZMAX = {n: max(z0, z1) for n, a, z0, z1, f0, f1 in _SH}
SHOTS = [(n, max(GLOBE_END, SH(a)), z0, z1, f0, f1) for n, a, z0, z1, f0, f1 in _SH]
WIPE = .32   # Lemo-Opuscar ink-pull cut: the next picture is pulled over the last one with a ragged ink front
IMG = {}

def load(n):
    if n in IMG: return IMG[n]
    im = Image.open(f"{WD}/img2x/{n}.jpg").convert("RGB")
    s = max(W * 1.16 / im.width, H * 1.16 / im.height) * max(1, min(ZMAX.get(n, 1), 2.4))   # close-ups load bigger (capped by the 4x source)
    im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    IMG[n] = im; return im
def bg_frame(n, u, z0, z1, f0, f1):
    im = load(n); e = eio(u); z = z0 + (z1 - z0) * e
    fx, fy = f0[0] + (f1[0] - f0[0]) * e, f0[1] + (f1[1] - f0[1]) * e
    sc = max(1, min(ZMAX.get(n, 1), 2.4)); cw, ch = min(W * sc / z, im.width), min(H * sc / z, im.height)
    cx = min(max(cw / 2, fx * im.width), im.width - cw / 2); cy = min(max(ch / 2, fy * im.height), im.height - ch / 2)
    return im.resize((W, H), Image.BILINEAR, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)).convert("RGBA")
_YY = np.arange(H, dtype=np.float32)[:, None]; _XX = np.arange(W, dtype=np.float32)[None, :]
def ink_pull(old, new, p, k):
    """the new picture pulled over the old one by a squeegee: a ragged, slightly tilted front with a dark ink rim"""
    sgn = 1 if k % 2 else -1
    jag = 18 * np.sin(_YY / 23 + k) + 9 * np.sin(_YY / 7.3 + 2 * k) + 5 * np.sin(_YY / 2.9 + 3 * k)
    front = -160 + p * (W + 320) + sgn * (_YY - H / 2) * .08 + jag
    xx = _XX if k % 2 else W - _XX
    m = np.clip((front - xx) / 3, 0, 1); rim = np.clip(1 - np.abs(front - 6 - xx) / 7, 0, 1) * .55
    a = np.asarray(old.convert("RGB"), np.float32); b = np.asarray(new.convert("RGB"), np.float32)
    o = a * (1 - m[..., None]) + b * m[..., None]; o = o * (1 - rim[..., None]) + np.array(INK, np.float32) * rim[..., None]
    return Image.fromarray(o.clip(0, 255).astype(np.uint8)).convert("RGBA")

# ---------- overlay layers (built once, animated by alpha + a small pop)
L = {}
def layer(key, build):
    if key not in L:
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); build(lay); L[key] = (lay, lay.getbbox())
    return L[key]
def put(fr, key, build, k, dur=None, pop=True):
    if k < 0 or (dur is not None and k > dur): return
    lay, bb = layer(key, build)
    if bb is None: return
    a = min(1, k / .12) * (min(1, (dur - k) / .15) if dur is not None else 1)
    s = back(k / .3) if pop else 1
    crop = lay.crop(bb)
    if abs(s - 1) > .005: crop = crop.resize((max(1, int(crop.width * s)), max(1, int(crop.height * s))), Image.BILINEAR)
    if a < 1: crop.putalpha(crop.getchannel("A").point(lambda v: int(v * a)))
    cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
    fr.alpha_composite(crop, (int(cx - crop.width / 2), int(cy - crop.height / 2)))
def shade(l): top_shade(l)
Y0 = 330   # safe area: the top 260 px sit under Instagram's clock and buttons
def card2(l, title, big, seed, color=AMBER, big_size=120):
    card(l, (110, Y0, 970, Y0 + 290), seed=seed); outlined(l, (540, Y0 + 98), title, F_HAND(62), fill=INK, sw=0, shadow=False)   # title clears the AGE badge
    outlined(l, (540, Y0 + 200), big, F_BIG(big_size), fill=color)
def card3(l, top, big, bottom, seed, color=AMBER, big_size=130):
    card(l, (110, Y0, 970, Y0 + 350), seed=seed); outlined(l, (540, Y0 + 72), top, F_HAND(62), fill=INK, sw=0, shadow=False)
    outlined(l, (540, Y0 + 180), big, F_BIG(big_size), fill=color); outlined(l, (540, Y0 + 285), bottom, F_HAND(60), fill=INK, sw=0, shadow=False)
def money(l, title, big, usd, seed, big_size):   # local figure + the dollar value underneath (owner: viewers can't read lira)
    card(l, (110, Y0, 970, Y0 + 390), seed=seed); outlined(l, (540, Y0 + 98), title, F_HAND(62), fill=INK, sw=0, shadow=False)
    outlined(l, (540, Y0 + 195), big, F_BIG(big_size), fill=AMBER); outlined(l, (540, Y0 + 310), usd, F_BIG(88), fill=CREAM, sw=8)
def c_150(l): card3(l, "OUT OF EVERY", "1 IN 150", "babies on Earth", 11, big_size=140)
def c_traffic(l): card2(l, "WORST TRAFFIC ON EARTH", "118 HOURS / YEAR", 2, BRICK, big_size=104)
def c_40(l): card2(l, "DAY ONE", "40 RELATIVES", 3, AMBER, big_size=124)
def c_exam(l): card2(l, "UNIVERSITY EXAM APPLICANTS", "2,425,560", 4, AMBER, big_size=130)
def c_wage(l): money(l, "MINIMUM WAGE", "28,075 TL / MONTH", "≈ $553 / MONTH", 5, 100)   # 50.77 TL = 1 USD (TCMB, 2026-11-30)
def c_rent(l): money(l, "RENT, SMALL FLAT IN ISTANBUL", "≈ 28,000 TL / MONTH", "≈ $552 / MONTH", 6, 92)
def c_7in10(l):   # the title sits right of the AGE badge
    card(l, (110, Y0, 970, Y0 + 360), seed=7); outlined(l, (590, Y0 + 96), "UNMARRIED, YOUR AGE", F_HAND(60), fill=INK, sw=0, shadow=False)
    outlined(l, (540, Y0 + 200), "7 IN 10", F_BIG(140), fill=AMBER); outlined(l, (540, Y0 + 300), "still live with their parents", F_HAND(60), fill=INK, sw=0, shadow=False)
def c_500(l): card2(l, "YOUR WEDDING", "500 GUESTS", 8, AMBER, big_size=130)
def c_11(l): card2(l, "YOU KNOW", "11", 9, BRICK, big_size=160)
def c_staff(l): card2(l, "YOUR JOB TITLE", "STAFF", 12, SAGE, big_size=150)
def c_end(l):
    card(l, (110, 560, 970, 1060), seed=21); outlined(l, (540, 680), "WHICH COUNTRY", F_BIG(100), fill=CREAM); outlined(l, (540, 810), "NEXT?", F_BIG(150), fill=AMBER)
    outlined(l, (540, 960), "Tell us in the comments", F_HAND(70), fill=INK, sw=0, shadow=False)


# ---------- AGE badge: wide "AGE n", centred on the top card's top-left corner (x=210, y=330), about 300 x 124
AGES = [(SH(t), n) for t, n in [(17.39, 0), (23.07, 3), (31.08, 7), (41.8, 18), (50.56, 22), (63.12, 28), (73.41, 30), (81.21, 40), (89.81, 50), (99.36, 65), (108.32, 70)]]
BADGE = {}
def badge_layer(n):
    if n not in BADGE:
        l = Image.new("RGBA", (340, 164), (0, 0, 0, 0)); card(l, (20, 20, 320, 144), fill=AMBER, seed=5)
        outlined(l, (112, 84), "AGE", F_BIG(58), fill=INK, sw=0, shadow=False)
        outlined(l, (238, 86), str(n), F_BIG(100), fill=CREAM, sw=7, shadow=False); BADGE[n] = l
    return BADGE[n]
def draw_age(fr, t):
    if not (AGES[0][0] <= t < LOOP_T): return
    j = max(i for i, (a, _) in enumerate(AGES) if a <= t); a, tgt = AGES[j]; prev = AGES[j - 1][1] if j else tgt
    k = t - a; n = round(prev + (tgt - prev) * ease(k / .6))
    l = badge_layer(n); s = max(.1, back(k / .35)) if k < .6 else 1
    if abs(s - 1) > .005: l = l.resize((int(l.width * s), int(l.height * s)), Image.BILINEAR)
    fr.alpha_composite(l, (int(210 - l.width / 2), int(330 - l.height / 2)))

OV = [("shade1", shade, 5.6, LOOP_T, False)] + [(k, fn, SH(a), SH(b) if b else LOOP_T, pop) for k, fn, a, b, pop in [
    ("150", c_150, 4.18, 8.6, True), ("wage", c_wage, 53.4, 56.35, True), ("rent", c_rent, 56.4, 60.6, True),
    ("staff", c_staff, 97.6, 99.3, True)]] + [("end", c_end, LOOP_T, END - .35, True)]

# ---------- code-made animated graphics (owner 2026-12-01: "more parts made in code"): count-ups, icon grids, tallies, map tags.
# Each one = a card base built once + per-frame drawing on a copy, shown with the same fade/pop as the static cards.
def cnt(k, n, d=1.0): return int(round(n * ease(min(1, max(0, k) / d))))
def base_card(h, seed):
    def b(l): card(l, (110, Y0, 970, Y0 + h), seed=seed)
    return b
def title(d, txt, y=Y0 + 70, x=540, size=60): d.text((x, y), txt, font=F_HAND(size), anchor="mm", fill=INK + (255,))
def big(l, txt, y, color=AMBER, size=124): outlined(l, (540, y), txt, F_BIG(size), fill=color)
def head(d, cx, cy, r, fill, outline=INK):   # the series' round-headed person, as an icon
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill + (255,), outline=outline + (255,), width=4)
    d.rounded_rectangle([cx - r * .9, cy + r * 1.05, cx + r * .9, cy + r * 2.4], int(r * .6), fill=fill + (255,), outline=outline + (255,), width=4)
def tulip(d, cx, cy, s, full=1.0):   # a Turkish tea glass on its saucer
    w = 26 * s; h = 56 * s
    pts = [(cx - w, cy - h), (cx - w * .55, cy - h * .45), (cx - w * .8, cy), (cx + w * .8, cy), (cx + w * .55, cy - h * .45), (cx + w, cy - h)]
    d.polygon(pts, fill=(250, 246, 236, 255), outline=INK + (255,))
    top = cy - h * full * .82
    tea = [(x, max(y, top)) for x, y in pts]; d.polygon(tea, fill=(150, 46, 30, 255))
    d.line(pts + [pts[0]], fill=INK + (255,), width=4); d.ellipse([cx - w * 1.5, cy - 6 * s, cx + w * 1.5, cy + 8 * s], fill=CREAM + (255,), outline=INK + (255,), width=4)
def cat(d, cx, cy, r, fill):   # a cat head: circle + two ear triangles + eyes
    d.polygon([(cx - r * .95, cy - r * .2), (cx - r * .75, cy - r * 1.35), (cx - r * .2, cy - r * .85)], fill=fill + (255,), outline=INK + (255,))
    d.polygon([(cx + r * .95, cy - r * .2), (cx + r * .75, cy - r * 1.35), (cx + r * .2, cy - r * .85)], fill=fill + (255,), outline=INK + (255,))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill + (255,), outline=INK + (255,), width=4)
    for ex in (-.38, .38): d.ellipse([cx + ex * r - 6, cy - 8, cx + ex * r + 6, cy + 6], fill=INK + (255,))
CATC = [(222, 140, 60), (40, 40, 44), (245, 242, 235), (150, 150, 150)]
def g_traffic(l, d, k):
    title(d, "STUCK IN TRAFFIC, PER DRIVER", Y0 + 90); big(l, f"{cnt(k, 118, 1.2)} HOURS / YEAR", Y0 + 200, BRICK, 104)
def g_40(l, d, k):
    title(d, "DAY ONE", Y0 + 90); big(l, f"{cnt(k, 40, 1.4)} RELATIVES", Y0 + 200, AMBER, 124)
def g_exam(l, d, k):
    title(d, "UNIVERSITY EXAM APPLICANTS", Y0 + 90); big(l, f"{cnt(k, 2425560, 1.6):,}", Y0 + 200, AMBER, 130)
def g_tea(l, d, k):
    n = min(9, 1 + int(max(0, k) / .17)); title(d, "GLASSES OF TEA TODAY", Y0 + 90, 560, 56)
    for i in range(n): tulip(d, 190 + i * 87, Y0 + 255, 1.0)
    outlined(l, (915, Y0 + 92), str(n), F_BIG(84), fill=AMBER)
def g_balance(l, d, k):   # wage and rent as two bars that grow to the same length, then "LEFT: 0 TL" slams down
    title(d, "PERFECTLY BALANCED", Y0 + 70, 590); g = ease(min(1, k / .8)); L_ = 560
    for j, (lab, col) in enumerate((("WAGE", SAGE), ("RENT", BRICK))):
        y = Y0 + 125 + j * 70; d.text((160, y + 24), lab, font=F_BIG(46), anchor="lm", fill=INK + (255,))
        d.rounded_rectangle([330, y, 330 + L_, y + 48], 14, outline=INK + (255,), width=4)
        if g > .02: d.rounded_rectangle([330, y, 330 + L_ * g, y + 48], 14, fill=col + (255,), outline=INK + (255,), width=4)
    if k > 1.0:
        s = back((k - 1.0) / .3); f = F_BIG(int(96 * max(.2, s)))
        outlined(l, (540, Y0 + 330), "LEFT: 0 TL", f, fill=AMBER)
def g_7in10(l, d, k):
    title(d, "UNMARRIED, YOUR AGE", Y0 + 70, 590); big(l, "7 IN 10", Y0 + 165, AMBER, 120)
    for i in range(10):
        on = i < 7 and k > .3 + i * .16
        head(d, 165 + i * 83, Y0 + 255, 24, AMBER if on else (200, 196, 182))
    d.text((540, Y0 + 368), "still live with their parents", font=F_HAND(54), anchor="mm", fill=INK + (255,))
def g_guests(l, d, k, know=False):
    if not know: title(d, "YOUR WEDDING", Y0 + 70, 590); big(l, f"{cnt(k, 500, 1.2)} GUESTS", Y0 + 160, AMBER, 112)
    else: title(d, "OUT OF 500, YOU KNOW", Y0 + 70, 590); big(l, "11", Y0 + 160, BRICK, 120)
    shown = 500 if know else cnt(k, 500, 1.2)
    for i in range(shown):
        r_, c_ = divmod(i, 50); x = 152 + c_ * 15.7; y = Y0 + 238 + r_ * 15.5
        hit = know and i in KNOW11; rr = 10 if hit else 5
        col = (AMBER if hit else (205, 200, 186)) if know else TEAL
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col + (255,), outline=(INK + (255,)) if hit else None, width=3)
import random as _r
_rr = _r.Random(7); KNOW11 = set(_rr.sample(range(500), 11))
def g_know(l, d, k): g_guests(l, d, k, True)
def g_simit(l, d, k):   # the tally of simits lost to seagulls this year, rolling up to 365
    title(d, "SIMITS LOST TO SEAGULLS", Y0 + 90); big(l, f"{cnt(k, 365, 2.6)}", Y0 + 200, BRICK, 140)
    d.text((540, Y0 + 300), "this year", font=F_HAND(56), anchor="mm", fill=INK + (255,))
def g_cats(l, d, k):
    n = 1 if k < .45 else min(4, 1 + int((k - .45) / .28) + 1)
    title(d, "CATS IN YOUR BUILDING", Y0 + 70, 560, 56); outlined(l, (915, Y0 + 72), str(n), F_BIG(84), fill=AMBER)
    for i in range(n): cat(d, 250 + i * 190, Y0 + 205, 58, CATC[i])
    if k > 1.9: d.text((540, Y0 + 318), "who owns whom? the cats own you.", font=F_HAND(52), anchor="mm", fill=INK + (255,))
def g_tags(l, d, k):   # Europe / Asia on the two shores of the Bosphorus
    for x, y, txt, col, dx in ((250, 1180, "EUROPE", SAGE, 0), (830, 1330, "ASIA", AMBER, .25)):
        if k < dx: continue
        card(l, (x - 150, y - 55, x + 150, y + 55), fill=col, seed=int(x)); outlined(l, (x, y + 4), txt, F_BIG(68), fill=CREAM, sw=6)
DYN = [(key, base, fn, SH(a), SH(b)) for key, base, fn, a, b in [
    ("tags", None, g_tags, 11.6, 14.6), ("traffic", base_card(290, 2), g_traffic, 15.11, 17.3), ("40", base_card(290, 3), g_40, 18.27, 20.3),
    ("tea1", base_card(320, 21), g_tea, 27.35, 29.0), ("exam", base_card(290, 4), g_exam, 44.96, 47.5), ("bal", base_card(400, 22), g_balance, 60.68, 63.05),
    ("7in10", base_card(410, 7), g_7in10, 66.2, 68.8), ("500", base_card(420, 8), g_guests, 75.49, 77.25), ("11", base_card(420, 9), g_know, 77.29, 78.72),
    ("simit", base_card(350, 23), g_simit, 84.01, 87.3), ("cats", base_card(370, 24), g_cats, 93.17, 97.55), ("tea2", base_card(320, 21), g_tea, 111.44, 113.12)]]
def put_dyn(fr, key, base, fn, k, dur):
    if base is not None: lay0, bb = layer("dyn_" + key, base)
    else: lay0, bb = Image.new("RGBA", (W, H), (0, 0, 0, 0)), (0, 0, W, H)
    l = lay0.copy(); fn(l, ImageDraw.Draw(l), k); bb = l.getbbox() if base is None else bb
    if bb is None: return 0
    a = min(1, k / .12) * min(1, (dur - k) / .15); s = back(k / .3)
    crop = l.crop(bb)
    if abs(s - 1) > .005: crop = crop.resize((max(1, int(crop.width * s)), max(1, int(crop.height * s))), Image.BILINEAR)
    if a < 1: crop.putalpha(crop.getchannel("A").point(lambda v: int(v * a)))
    cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
    fr.alpha_composite(crop, (int(cx - crop.width / 2), int(cy - crop.height / 2)))
    return bb[3] if base is not None else 0
_T = [0.0, 1.68, 3.08, 4.08, 7.24, 8.72, 11.04, 12.75, 14.71, 17.39, 18.27, 20.35, 23.07, 24.1, 25.59, 27.35, 29.08, 31.08, 32.2, 34.08, 35.68,
      37.0, 39.36, 41.8, 44.96, 47.56, 50.56, 53.4, 56.4, 58.92, 60.68, 63.12, 65.96, 68.85, 70.61, 71.65, 73.41, 75.49, 77.29, 78.77, 81.21,
      84.01, 85.93, 87.37, 89.81, 93.17, 94.37, 95.85, 97.6, 99.36, 103.08, 105.36, 108.32, 111.44, 113.17, 114.81, 116.13, 117.81, 120.21,
      122.05, 123.77]
_L = [ln.rstrip("\n").split("|") for ln in open(f"{WD}/tr_subs.txt", encoding="utf-8") if ln.strip()]   # English|Turkish, one caption per line
assert len(_L) == len(_T), (len(_L), len(_T))
PH = [(t, en) for t, (en, tr) in zip(_T, _L)]; PT = [tr for en, tr in _L]
CAPS = [(txt, SH(a) + .1, (SH(PH[i + 1][0]) + .05 if i + 1 < len(PH) else END)) for i, (a, txt) in enumerate(PH)]
CAP_L = {}
def caption(fr, t, y0):
    for i, (txt, a, b) in enumerate(CAPS):
        if a <= t < b:
            if i not in CAP_L:
                l = Image.new("RGBA", (W, 330), (0, 0, 0, 0)); d = ImageDraw.Draw(l); sz = 78 if len(txt) < 30 else 68
                while d.textlength(txt, font=F_HAND(sz)) > 980 and sz > 44: sz -= 2   # long lines shrink instead of running off the screen
                f = F_HAND(sz)
                rtext(d, (W / 2 + 4, 136), txt, f, "mm", fill=INK + (200,), stroke_width=9, stroke_fill=INK + (200,))
                rtext(d, (W / 2, 130), txt, f, "mm", fill=CREAM + (255,), stroke_width=8, stroke_fill=INK + (255,))
                pt = PT[i]; ps = 58   # Turkish for Turkish viewers, under the English, smaller and in amber
                while d.textlength(pt, font=F_HAND(ps)) > 980 and ps > 38: ps -= 2
                rtext(d, (W / 2 + 3, 214), pt, F_HAND(ps), "mm", fill=INK + (200,), stroke_width=8, stroke_fill=INK + (200,))
                rtext(d, (W / 2, 210), pt, F_HAND(ps), "mm", fill=AMBER + (255,), stroke_width=7, stroke_fill=INK + (255,)); CAP_L[i] = l
            fr.alpha_composite(CAP_L[i], (0, int(y0))); return

G0 = None
def globe(i):
    return Image.open(f"{WD}/globe/f{min(i, GLOBE_N - 1):04d}.jpg").convert("RGBA")
n0 = int(T0 * FPS); n1 = int((T1 or END) * FPS)
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                       "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", OUTF], stdin=subprocess.PIPE)
for i in range(n0, n1):
    t = i / FPS
    if t < GLOBE_END: fr = globe(i)
    elif t >= LOOP_T:   # closing: cross-fade from the last picture to the opening globe, easing back to frame 0 by the last frame
        if G0 is None: G0 = globe(0)
        u = (t - LOOP_T) / (END - 1 / FPS - LOOP_T); z = 1 + .1 * (1 - eio(u))
        g = G0.resize((W, H), Image.BILINEAR, box=(W / 2 - W / z / 2, H / 2 - H / z / 2, W / 2 + W / z / 2, H / 2 + H / z / 2))
        a = min(1, (t - LOOP_T) / .5)
        if a < 1: fr = bg_frame("46", 1, 1.0, 1.0, (.5, .58), (.5, .58)); fr = Image.blend(fr, g, a)
        else: fr = g
    else:
        k = max(j for j, s in enumerate(SHOTS) if s[1] <= t); n, a, z0, z1, f0, f1 = SHOTS[k]; b = SHOTS[k + 1][1]
        fr = bg_frame(n, (t - a) / (b - a), z0, z1, f0, f1)
        if k > 0 and t - a < WIPE:
            pn, pa, pz0, pz1, pf0, pf1 = SHOTS[k - 1]
            fr = ink_pull(bg_frame(pn, 1, pz0, pz1, pf0, pf1), fr, ease((t - a) / WIPE), k)
        elif k == 0 and t - a < WIPE:   # out of the globe: the first picture is pulled over the last globe frame
            fr = ink_pull(globe(GLOBE_N - 1), fr, ease((t - a) / WIPE), 1)
    low = 440
    for key, bld, a, b, pop in OV:
        if a <= t < b:
            put(fr, key, bld, t - a, b - a, pop)
            if not key.startswith("shade") and key != "end": low = max(low, L[key][1][3] if L[key][1] else 0)
    for key, base, fn, a, b in DYN:
        if a <= t < b: low = max(low, put_dyn(fr, key, base, fn, t - a, b - a))
    if t < LOOP_T: caption(fr, t, low - 85)   # caption right under the card: the faces start lower
    elif t < END - .35: caption(fr, t, 1100)
    draw_age(fr, t)
    ff.stdin.write(fr.convert("RGB").tobytes())
ff.stdin.close(); ff.wait(); print("done", n1 - n0)

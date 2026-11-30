# The World You Don't Know — "If you were born in Brazil" (Rio de Janeiro, 2026-11-30). Hungary renderer with the new safe-area layout:
# nothing above y=260 (Instagram clock / buttons), top cards start at y=330, a wide "AGE n" badge sits on the card's top-left corner.
# Opening (globe frames from globe_space_spin.py) -> illustration backgrounds with cards, stamps and the age badge -> end screen.
# usage: python3 brazil.py <work dir> <kit dir> out.mp4 [t0 t1]   (work dir: img2x/, globe/)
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
PAD_AT, PAD = 2.88, 1.5   # 1.5 s of silence was added to the narration before "...Brazil!" so the wheel can spin
def SH(t): return t + (PAD if t > PAD_AT else 0)   # narration (ASR) time -> video time
END = float(os.environ.get("BR_END", "37.8"))      # the first 30 s after the globe (preview); the full film sets BR_END
GLOBE_END, GLOBE_N = 5.6, 168
LOOP_T = 999
# Lemo-Opuscar camera grammar: every shot has a motivated move (start zoom, end zoom, start focus, end focus), not a stock in/out.
_SH = [   # (picture, narration time it starts on, z0, z1, focus0, focus1)
    ("01", 4.08, 1.00, 1.16, (.45, .62), (.42, .66)),   # push toward the newborn
    ("02", 7.12, 1.14, 1.00, (.6, .55), (.5, .5)),      # pull back from the bay to the empty crib
    ("03", 8.64, 1.00, 1.18, (.5, .62), (.5, .64)),     # push into the parents' faces
    ("04", 11.16, 1.16, 1.02, (.3, .5), (.55, .45)),    # drift across the city to the Sugarloaf
    ("05", 13.26, 1.00, 1.30, (.6, .62), (.62, .64)),   # push to the brush on the belly
    ("06", 16.30, 1.00, 1.10, (.5, .40), (.56, .42)),   # slide along the row of stars to the empty one (card sits low here: the face is up top)
    ("07", 18.62, 1.10, 1.00, (.4, .5), (.5, .5)),      # pull back from Dad's hands to the room
    ("08", 20.78, 1.15, 2.30, (.5, .55), (.47, .63)),      # the baby is small: a long push into the crib
    ("09", 23.02, 1.12, 1.00, (.4, .6), (.45, .58)),    # the family walks in
    ("10", 25.12, 1.00, 1.08, (.6, .43), (.64, .45)),   # push to the counted coins, faces kept under the card
    ("11", 28.76, 1.00, 1.20, (.45, .5), (.48, .55)),   # push to the onesie
    ("12", 31.96, 1.10, 1.14, (.35, .58), (.8, .6)),    # pan from Mom to the baby in the onesie
    ("13", 33.12, 1.18, 1.00, (.48, .56), (.5, .52)),   # pull back from the boy into the street
    ("END", 99.0, 1, 1, (.5, .5), (.5, .5)),
]
SHOTS = [(n, max(GLOBE_END, SH(a)), z0, z1, f0, f1) for n, a, z0, z1, f0, f1 in _SH]
WIPE = .32   # Lemo-Opuscar ink-pull cut: the next picture is pulled over the last one with a ragged ink front
IMG = {}
def load(n):
    if n in IMG: return IMG[n]
    im = Image.open(f"{WD}/img2x/{n}.jpg").convert("RGB")
    s = max(W * 1.16 / im.width, H * 1.16 / im.height); im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    IMG[n] = im; return im
def bg_frame(n, u, z0, z1, f0, f1):
    im = load(n); e = eio(u); z = z0 + (z1 - z0) * e
    fx, fy = f0[0] + (f1[0] - f0[0]) * e, f0[1] + (f1[1] - f0[1]) * e
    cw, ch = min(W / z, im.width), min(H / z, im.height)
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
def money(l, title, big, usd, seed, big_size):   # ruble figure + the dollar value underneath (owner: viewers can't read rubles); 82 RUB = 1 USD, late Nov 2026
    card(l, (110, Y0, 970, Y0 + 390), seed=seed); outlined(l, (540, Y0 + 98), title, F_HAND(62), fill=INK, sw=0, shadow=False)
    outlined(l, (540, Y0 + 195), big, F_BIG(big_size), fill=AMBER); outlined(l, (540, Y0 + 310), usd, F_BIG(88), fill=CREAM, sw=8)
def c_55(l): card3(l, "OUT OF EVERY", "1 IN 55", "babies on Earth", 11, big_size=140)
def c_hexa(l):   # printed low: in this close-up Mom's face fills the top of the frame
    card(l, (110, 1300, 970, 1530), seed=13); outlined(l, (540, 1360), "WRITTEN ON MOM'S BELLY", F_HAND(62), fill=INK, sw=0, shadow=False)
    outlined(l, (540, 1458), "BORN A 6-TIME CHAMPION", F_BIG(78), fill=AMBER)
def c_5(l): card2(l, "BRAZIL HAS", "5 WORLD CUPS", 2, SAGE, big_size=116)
def c_6(l): card2(l, "YOUR JOB", "BRING THE 6TH", 3, AMBER, big_size=124)
def c_2000(l): money(l, "HALF THE FAMILIES LIVE ON", "< 2,000 R$ / MONTH", "≈ $360 / MONTH", 4, 92)   # 5.54 R$ = 1 USD (BCB PTAX, 2026-11-27)
def c_end(l):
    card(l, (110, 560, 970, 1060), seed=21); outlined(l, (540, 680), "WHICH COUNTRY", F_BIG(100), fill=CREAM); outlined(l, (540, 810), "NEXT?", F_BIG(150), fill=AMBER)
    outlined(l, (540, 960), "Tell us in the comments", F_HAND(70), fill=INK, sw=0, shadow=False)


# ---------- AGE badge: wide "AGE n", centred on the top card's top-left corner (x=210, y=330), about 300 x 124
AGES = [(SH(23.02), 0), (SH(33.12), 7)]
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

OV = [("shade1", shade, 5.6, LOOP_T, False)] + [(k, fn, SH(a), SH(b), True) for k, fn, a, b in [
    ("55", c_55, 4.18, 8.6), ("hexa", c_hexa, 16.3, 18.55), ("5", c_5, 19.46, 20.7), ("6", c_6, 21.78, 22.95), ("2000", c_2000, 25.88, 28.7)]]
PH = [(0.0, "Where will you be born today?"), (1.68, "Let's spin the wheel."), (3.12, "...Brazil!"),
 (4.08, "Out of every 55 babies born on Earth,"), (7.12, "one is born here."), (8.64, "Today, that one is you."),
 (11.16, "Welcome to Rio de Janeiro."), (13.26, "Before you're even born,"), (14.78, "Mom writes on her belly:"),
 (16.3, "\"Born a six-time champion.\""), (18.62, "Brazil has five World Cups."), (20.78, "You're expected to bring the sixth."),
 (23.02, "Day one."), (23.8, "Half the families here live on"), (25.52, "less than 2,000 reais a month."), (27.72, "Yours too."),
 (28.76, "Dad still buys a Flamengo onesie"), (30.72, "before the diapers."), (31.96, "Priorities."),
 (33.12, "Age seven."), (34.2, "Your first ball is a bundle of socks."), (36.6, "Your goalposts are two flip-flops.")]
CAPS = [(txt, SH(a) + .1, (SH(PH[i + 1][0]) + .05 if i + 1 < len(PH) else SH(38.5))) for i, (a, txt) in enumerate(PH)]
CAP_L = {}
def caption(fr, t, y0):
    for i, (txt, a, b) in enumerate(CAPS):
        if a <= t < b:
            if i not in CAP_L:
                l = Image.new("RGBA", (W, 260), (0, 0, 0, 0)); d = ImageDraw.Draw(l); sz = 78 if len(txt) < 30 else 68
                while d.textlength(txt, font=F_HAND(sz)) > 980 and sz > 44: sz -= 2   # long lines shrink instead of running off the screen
                f = F_HAND(sz)
                rtext(d, (W / 2 + 4, 136), txt, f, "mm", fill=INK + (200,), stroke_width=9, stroke_fill=INK + (200,))
                rtext(d, (W / 2, 130), txt, f, "mm", fill=CREAM + (255,), stroke_width=8, stroke_fill=INK + (255,)); CAP_L[i] = l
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
        if a < 1: fr = bg_frame("13", 1, 1, 1, (.5, .5), (.5, .5)); fr = Image.blend(fr, g, a)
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
            if not key.startswith("shade") and key not in ("end", "hexa"): low = max(low, L[key][1][3] if L[key][1] else 0)
    if t < LOOP_T: caption(fr, t, low - 85)   # caption right under the card: the faces start lower
    elif t < END - .35: caption(fr, t, 1100)
    draw_age(fr, t)
    ff.stdin.write(fr.convert("RGB").tobytes())
ff.stdin.close(); ff.wait(); print("done", n1 - n0)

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
END = float(os.environ.get("BR_END", "130.2"))     # full film; BR_END=37.8 renders the 30 s preview
GLOBE_END, GLOBE_N = 5.6, 168
LOOP_T = SH(124.93)   # closing card over the opening globe; the last frame lands on globe frame 0 so the video loops
# Lemo-Opuscar camera grammar: every shot has a motivated move (start zoom, end zoom, start focus, end focus), not a stock in/out.
_SH = [   # (picture = cut number, narration time it starts on, z0, z1, focus0, focus1)
    ("01", 4.08, 1.00, 1.16, (.45, .62), (.42, .66)),   # push toward the newborn
    ("02", 7.12, 1.14, 1.00, (.6, .55), (.5, .5)),      # pull back from the bay to the empty crib
    ("03", 8.64, 1.00, 1.18, (.5, .62), (.5, .64)),     # push into the parents' faces
    ("04", 11.16, 1.16, 1.02, (.3, .5), (.55, .45)),    # drift across the city to the Sugarloaf
    ("05", 13.26, 1.00, 1.30, (.6, .62), (.62, .64)),   # push to the brush on the belly
    ("06", 16.30, 1.00, 1.10, (.5, .40), (.56, .42)),   # slide along the row of stars to the empty one
    ("07", 18.62, 1.10, 1.00, (.4, .5), (.5, .5)),      # pull back from Dad's hands to the room
    ("08", 20.78, 1.15, 2.30, (.5, .55), (.47, .63)),   # the baby is small: a long push into the crib
    ("09", 23.02, 1.12, 1.00, (.4, .6), (.45, .58)),    # the family walks in
    ("10", 25.12, 1.00, 1.08, (.6, .43), (.64, .45)),   # push to the counted coins, faces kept under the card
    ("11", 28.76, 1.00, 1.20, (.45, .5), (.48, .55)),   # push to the onesie
    ("12", 31.96, 1.10, 1.14, (.35, .58), (.8, .6)),    # pan from Mom to the baby in the onesie
    ("13", 33.12, 1.18, 1.00, (.48, .56), (.5, .52)),   # pull back from the boy into the street
    ("14", 36.60, 1.00, 1.22, (.5, .66), (.48, .76)),   # down to the ball between the flip-flops
    ("15", 38.75, 1.15, 1.00, (.5, .7), (.5, .62)),     # the goal: pull back to the cheering street
    ("16", 39.75, 1.00, 1.15, (.4, .72), (.56, .78)),   # to the fallen flip-flop
    ("17", 41.87, 1.00, 1.14, (.5, .62), (.52, .62)),   # VS: the two shirts
    ("18", 44.87, 1.12, 1.00, (.4, .64), (.5, .6)),     # Sunday lunch, back to back
    ("19", 47.67, 1.00, 1.15, (.5, .64), (.5, .66)),    # dinner, made up
    ("20", 49.95, 1.00, 1.18, (.5, .62), (.5, .68)),    # the run to the gate
    ("21", 52.70, 1.10, 1.00, (.6, .5), (.45, .55)),    # the gate swings shut
    ("22", 55.50, 1.00, 1.14, (.4, .6), (.6, .6)),      # the crew films the late ones
    ("23", 59.30, 1.00, 1.06, (.6, .25), (.65, .28)),    # push to the face behind the bars
    ("24", 61.34, 1.12, 1.00, (.55, .55), (.5, .55)),   # first job
    ("25", 64.25, 1.00, 1.06, (.72, .25), (.75, .28)),   # 8:00: the phone
    ("26", 67.45, 1.00, 1.12, (.45, .55), (.55, .5)),   # the money flies out of the window
    ("27", 71.61, 1.00, 1.06, (.35, .25), (.36, .28)),  # the empty wallet
    ("28", 75.61, 1.00, 1.06, (.5, .25), (.5, .28)),     # personal best
    ("29", 78.38, 1.00, 1.06, (.5, .25), (.5, .28)),     # packed train
    ("30", 81.26, 1.10, 1.00, (.7, .66), (.6, .62)),    # asleep in his clothes
    ("31", 83.66, 1.16, 1.00, (.3, .6), (.4, .58)),     # living on the train
    ("32", 85.26, 1.00, 1.06, (.4, .25), (.45, .28)),   # 7-1: the fallen ice cream
    ("33", 88.82, 1.00, 1.06, (.55, .25), (.5, .28)),    # to the spilled coffee
    ("34", 90.20, 1.12, 1.00, (.45, .6), (.5, .58)),    # Thursday football
    ("35", 94.12, 1.00, 1.06, (.5, .25), (.5, .28)),     # down to the knees
    ("36", 96.32, 1.00, 1.06, (.75, .25), (.6, .28)),   # the pension slip
    ("37", 100.68, 1.00, 1.14, (.5, .55), (.5, .58)),   # the farewell cake
    ("38", 102.32, 1.00, 1.12, (.5, .52), (.55, .55)),  # iced mate on the beach
    ("39", 105.30, 1.00, 1.06, (.7, .25), (.5, .28)),    # yelling at the TV
    ("40", 107.66, 1.00, 1.18, (.5, .62), (.45, .68)),  # the first grandchild
    ("41", 111.14, 1.00, 1.20, (.45, .5), (.48, .55)),  # the same shop, the same onesie (cut 11 callback)
    ("42", 114.90, 1.10, 1.00, (.4, .75), (.45, .7)),   # the sock ball
    ("43", 116.58, 1.00, 1.12, (.6, .62), (.65, .64)),  # the table in two colours
    ("44", 118.58, 1.12, 1.00, (.5, .6), (.5, .55)),    # the whole hill watching
    ("45", 120.65, 1.00, 1.10, (.45, .45), (.5, .42)),  # Rio is still beautiful
    ("46", 123.05, 1.10, 1.00, (.5, .62), (.5, .58)),   # on the sand with the grandchild
    ("END", 999.0, 1, 1, (.5, .5), (.5, .5)),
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
FLA_R, FLA_K = (196, 32, 40), (24, 22, 24)
FLU_M, FLU_G, FLU_W = (122, 30, 52), (24, 104, 66), (240, 236, 226)
def vs_card(l, small=False):   # Flamengo vs Fluminense: two striped panels, the names on a cream band below, a VS seal stamped between them
    from PIL import Image as _I
    h = 190 if not small else 150; y0 = Y0
    card(l, (100, y0 - 10, 980, y0 + h + 96), seed=31)
    left = _I.new("RGBA", (420, h)); dl = ImageDraw.Draw(left)
    for k in range(0, h, 38): dl.rectangle([0, k, 420, k + 19], fill=FLA_R + (255,)); dl.rectangle([0, k + 19, 420, k + 38], fill=FLA_K + (255,))
    right = _I.new("RGBA", (420, h)); dr = ImageDraw.Draw(right)
    for k, c in enumerate([FLU_M, FLU_W, FLU_G, FLU_W] * 30): dr.rectangle([k * 26, 0, k * 26 + 26, h], fill=c + (255,))
    mask = _I.new("L", (420, h), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, 419, h - 1], 20, fill=255)
    l.paste(left, (110, y0), mask); l.paste(right, (550, y0), mask)
    outlined(l, (320, y0 + h + 46), "FLAMENGO", F_BIG(58), fill=FLA_R, sw=0, shadow=False)
    outlined(l, (760, y0 + h + 46), "FLUMINENSE", F_BIG(58), fill=FLU_M, sw=0, shadow=False)
def c_vs(l): vs_card(l)
def c_vs2(l): vs_card(l, True)
def vs_seal(cy):
    def b(l):
        r = 74; card(l, (540 - r, cy - r, 540 + r, cy + r), fill=AMBER, seed=9)
        ImageDraw.Draw(l).ellipse([540 - r - 6, cy - r - 6, 540 + r + 6, cy + r + 6], outline=INK + (255,), width=10)
        outlined(l, (540, cy + 6), "VS", F_BIG(96), fill=CREAM, sw=8)
    return b
def c_gate(l): card2(l, "THE GATES CLOSE", "1:00 PM SHARP", 13, BRICK, big_size=118)
def c_late(l): card2(l, "TV FILMS EVERYONE AT", "1:01 PM", 14, AMBER, big_size=140)
def c_t800(l): card2(l, "8:00", "SALARY IN", 15, SAGE, big_size=120)
def c_t803(l): card2(l, "8:03 · 8:09", "PIX · POWER · RENT", 16, AMBER, big_size=86)
def c_t816(l): card2(l, "8:16", "CREDIT CARD", 17, AMBER, big_size=120)
def c_t819(l): card2(l, "8:19", "BROKE", 18, BRICK, big_size=150)
def c_19(l): card2(l, "A PERSONAL BEST", "19 MINUTES", 19, AMBER, big_size=130)
def c_2h(l): card2(l, "YOUR COMMUTE", "2 HOURS / DAY", 20, BRICK, big_size=112)
def c_71(l):   # title kept clear of the AGE badge on the card's corner
    card(l, (110, Y0, 970, Y0 + 370), seed=22); outlined(l, (560, Y0 + 98), "A REALLY BAD DAY =", F_HAND(62), fill=INK, sw=0, shadow=False)
    outlined(l, (540, Y0 + 205), "\"A 7–1\"", F_BIG(130), fill=AMBER); outlined(l, (540, Y0 + 312), "Brazil's worst World Cup loss (2014)", F_HAND(54), fill=INK, sw=0, shadow=False)
def c_knees(l): card2(l, "THURSDAY NIGHT", "FOOTBALL", 23, SAGE, big_size=140)
def c_pen(l): money(l, "YOUR PENSION", "≈ 1,900 R$ / MONTH", "≈ $340 / MONTH", 24, 92)
def c_prio(l): card2(l, "BEFORE THE DIAPERS", "PRIORITIES.", 25, AMBER, big_size=130)
def c_end(l):
    card(l, (110, 560, 970, 1060), seed=21); outlined(l, (540, 680), "WHICH COUNTRY", F_BIG(100), fill=CREAM); outlined(l, (540, 810), "NEXT?", F_BIG(150), fill=AMBER)
    outlined(l, (540, 960), "Tell us in the comments", F_HAND(70), fill=INK, sw=0, shadow=False)


# ---------- AGE badge: wide "AGE n", centred on the top card's top-left corner (x=210, y=330), about 300 x 124
AGES = [(SH(23.02), 0), (SH(33.12), 7), (SH(41.87), 10), (SH(49.95), 18), (SH(61.34), 22), (SH(90.2), 30), (SH(96.32), 65), (SH(107.66), 70)]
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
    ("55", c_55, 4.18, 8.6, True), ("hexa", c_hexa, 16.3, 18.55, True), ("5", c_5, 19.46, 20.7, True), ("6", c_6, 21.78, 22.95, True),
    ("2000", c_2000, 25.88, 28.7, True),
    ("vs", c_vs, 43.59, 47.6, True), ("vsseal", vs_seal(Y0 + 95), 43.95, 47.6, True),
    ("gate", c_gate, 52.94, 55.4, True), ("late", c_late, 58.34, 61.3, True),
    ("t800", c_t800, 65.05, 66.95, True), ("t803", c_t803, 66.97, 71.55, True), ("t816", c_t816, 71.97, 73.55, True), ("t819", c_t819, 73.57, 75.55, True),
    ("19", c_19, 75.61, 78.3, True), ("2h", c_2h, 78.62, 81.2, True), ("71", c_71, 87.94, 90.15, True), ("knees", c_knees, 91.32, 94.1, True),
    ("pen", c_pen, 98.8, 100.6, True), ("prio", c_prio, 113.94, 114.85, True),
    ("vs2", c_vs2, 116.82, 118.5, True), ("vsseal2", vs_seal(Y0 + 75), 117.1, 118.5, True)]] + [("end", c_end, LOOP_T, END - .35, True)]
PH = [(0.0, "Where will you be born today?"), (1.68, "Let's spin the wheel."), (3.12, "...Brazil!"),
 (4.08, "Out of every 55 babies born on Earth,"), (7.12, "one is born here."), (8.64, "Today, that one is you."),
 (11.16, "Welcome to Rio de Janeiro."), (13.26, "Before you're even born,"), (14.78, "Mom writes on her belly:"),
 (16.3, "\"Born a six-time champion.\""), (18.62, "Brazil has five World Cups."), (20.78, "You're expected to bring the sixth."),
 (23.02, "Day one."), (23.8, "Half the families here live on"), (25.52, "less than 2,000 reais a month."), (27.72, "Yours too."),
 (28.76, "Dad still buys a Flamengo onesie"), (30.72, "before the diapers."), (31.96, "Priorities."),
 (33.12, "Age seven."), (34.2, "Your first ball is a bundle of socks."), (36.6, "Your goalposts are two flip-flops."),
 (38.75, "You score."), (39.75, "The flip-flops disagree."), (41.87, "Age ten."), (42.83, "Your cousin turns Fluminense."),
 (44.87, "Every Sunday lunch, you two stop speaking."), (47.67, "Every Sunday dinner, you make up."),
 (49.95, "Age eighteen. The national exam."), (52.7, "The gates close at 1 p.m. sharp."), (55.5, "Every year, TV crews film"),
 (57.42, "the people who arrive at 1:01."), (59.3, "This year, you're the star."), (61.34, "Age twenty-two. Your first job."),
 (64.25, "Payday."), (65.05, "8:00: salary in."), (66.97, "8:03: Pix to Mom."), (68.89, "8:09: power, water, rent."),
 (71.61, "8:16: credit card."), (73.57, "8:19: broke."), (75.61, "Nineteen minutes."), (77.1, "A personal best."),
 (78.38, "You commute two hours a day. Standing."), (81.26, "You don't live at home."), (82.54, "You sleep there."),
 (83.66, "You live on the train."), (85.26, "When a day goes really wrong,"), (87.02, "you call it \"a 7-1.\""), (88.82, "You'll say it a lot."),
 (90.2, "Age thirty."), (91.32, "Thursday night is still football with friends."), (94.12, "Your knees retire before you do."),
 (96.32, "Age sixty-five."), (97.88, "Your pension: about 1,900 reais."), (100.68, "You retire on Friday."),
 (102.32, "On Monday, you're selling iced mate on the beach."), (105.3, "On Sunday, you're yelling at the TV."),
 (107.66, "Age seventy."), (109.14, "Your first grandchild is born."), (111.14, "You buy the Flamengo onesie"), (112.74, "before the diapers."),
 (113.94, "Priorities."), (114.9, "A ball made of socks."), (116.58, "A table split in two colors."), (118.58, "Ninety minutes, every Sunday."),
 (120.65, "Rio is still beautiful."), (123.05, "That was your life in Brazil."),
 (124.93, "Which country should we do next?"), (126.61, "Tell us in the comments.")]
PT = ["Onde você vai nascer hoje?", "Vamos girar a roleta.", "...Brasil!",
 "De cada 55 bebês que nascem no mundo,", "um nasce aqui.", "Hoje, esse um é você.",
 "Bem-vindo ao Rio de Janeiro.", "Antes mesmo de você nascer,", "sua mãe escreve na barriga:",
 "\"Já nasce hexacampeão.\"", "O Brasil tem cinco Copas.", "A sexta é com você.",
 "Primeiro dia.", "Metade das famílias daqui vive com", "menos de 2 mil reais por mês.", "A sua também.",
 "Mesmo assim, seu pai compra um body do Flamengo", "antes das fraldas.", "Prioridades.",
 "Sete anos.", "Sua primeira bola é uma bola de meia.", "As traves são dois chinelos.",
 "Você faz o gol.", "Os chinelos discordam.", "Dez anos.", "Seu primo vira Fluminense.",
 "Todo almoço de domingo, vocês param de se falar.", "Todo jantar de domingo, fazem as pazes.",
 "Dezoito anos. O ENEM.", "Os portões fecham às 13h em ponto.", "Todo ano, a TV filma",
 "quem chega às 13h01.", "Este ano, a estrela é você.", "Vinte e dois anos. Primeiro emprego.",
 "Dia de pagamento.", "8h00: caiu o salário.", "8h03: Pix pra mãe.", "8h09: luz, água, aluguel.",
 "8h16: fatura do cartão.", "8h19: acabou o salário.", "Dezenove minutos.", "Recorde pessoal.",
 "Duas horas por dia no trem. Em pé.", "Você não mora em casa.", "Você só dorme lá.",
 "Você mora no trem.", "Quando o dia dá muito errado,", "você chama de \"um 7 a 1\".", "Você vai falar muito isso.",
 "Trinta anos.", "Quinta à noite ainda tem pelada com os amigos.", "Seus joelhos se aposentam antes de você.",
 "Sessenta e cinco anos.", "Sua aposentadoria: uns 1.900 reais.", "Você se aposenta na sexta.",
 "Na segunda, já tá vendendo mate na praia.", "No domingo, tá gritando com a TV.",
 "Setenta anos.", "Nasce seu primeiro neto.", "Você compra o body do Flamengo",
 "antes das fraldas.", "Prioridades.", "Uma bola de meia.", "Uma mesa dividida em duas cores.",
 "Noventa minutos, todo domingo.", "O Rio continua lindo.", "Essa foi a sua vida no Brasil.",
 "Qual país vem a seguir?", "Conta pra gente nos comentários."]
assert len(PT) == len(PH), (len(PT), len(PH))
CAPS = [(txt, SH(a) + .1, (SH(PH[i + 1][0]) + .05 if i + 1 < len(PH) else SH(128.0))) for i, (a, txt) in enumerate(PH)]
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
                pt = PT[i]; ps = 58   # Portuguese for Brazilian viewers, under the English, smaller and in amber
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
            if not key.startswith("shade") and key not in ("end", "hexa") and not key.startswith("vsseal"): low = max(low, L[key][1][3] if L[key][1] else 0)
    if t < LOOP_T: caption(fr, t, low - 85)   # caption right under the card: the faces start lower
    elif t < END - .35: caption(fr, t, 1100)
    draw_age(fr, t)
    ff.stdin.write(fr.convert("RGB").tobytes())
ff.stdin.close(); ff.wait(); print("done", n1 - n0)

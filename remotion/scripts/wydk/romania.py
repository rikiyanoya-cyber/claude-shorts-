# The World You Don't Know — "If you were born in Romania" (2026-11-29). Hungary renderer with the new safe-area layout:
# nothing above y=260 (Instagram clock / buttons), top cards start at y=330, a wide "AGE n" badge sits on the card's top-left corner.
# Opening (globe frames from globe_space_spin.py) -> illustration backgrounds with cards, stamps and the age badge -> end screen.
# usage: python3 romania.py <work dir> <kit dir> out.mp4 [t0 t1]   (work dir: img2x/, globe/)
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
PAD_AT, PAD = 2.74, 1.5   # 1.5 s of silence was added to the narration before "...Romania!" so the wheel can spin
def SH(t): return t + (PAD if t > PAD_AT else 0)   # narration (ASR) time -> video time
END = 168.1
GLOBE_END, GLOBE_N = 5.7, 171
LOOP_T = SH(162.35)   # closing card over the opening globe; the last frame lands on globe frame 0 so the video loops
_SH = [   # (picture, narration time it starts on, move, focus) — picture numbers are marketing's file numbers
    ("05", 4.2, "in", (.5, .55)), ("03", 9.04, "in", (.5, .55)), ("02", 11.32, "out", (.5, .5)), ("10", 12.7, "in", (.6, .45)),
    ("07", 17.06, "in", (.5, .55)), ("04", 21.78, "in", (.5, .5)), ("08", 23.7, "out", (.5, .5)), ("01", 27.04, "in", (.5, .6)),
    ("09", 30.96, "in", (.5, .6)), ("06", 35.52, "in", (.5, .45)), ("14", 40.3, "in", (.5, .55)), ("16", 41.98, "in", (.5, .45)),
    ("17", 47.26, "in", (.5, .45)), ("11", 49.78, "in", (.5, .6)), ("19", 52.82, "in", (.5, .65)), ("12", 54.02, "in", (.5, .6)),
    ("15", 55.1, "in", (.5, .6)), ("18", 56.7, "in", (.5, .6)), ("13", 60.38, "in", (.5, .55)), ("22", 62.98, "in", (.5, .45)),
    ("20", 65.74, "out", (.5, .6)), ("30", 68.7, "in", (.5, .55)), ("23", 75.18, "in", (.4, .45)), ("26", 78.42, "in", (.5, .6)),
    ("21", 82.5, "in", (.5, .6)), ("24", 85.82, "in", (.5, .6)), ("28", 87.02, "in", (.5, .6)), ("25", 90.34, "in", (.5, .55)),
    ("29", 95.85, "in", (.5, .45)), ("27", 99.85, "in", (.5, .38)), ("34", 101.25, "in", (.5, .6)), ("35", 104.65, "in", (.5, .45)),
    ("32", 106.53, "in", (.5, .6)), ("40", 111.6, "in", (.5, .6)), ("39", 114.6, "in", (.5, .6)), ("37", 116.16, "in", (.5, .6)),
    ("33", 118.96, "in", (.5, .55)), ("38", 124.55, "in", (.5, .6)), ("31", 128.83, "in", (.5, .55)), ("36", 130.47, "in", (.5, .6)),
    ("43", 134.47, "in", (.5, .4)), ("42", 139.0, "in", (.5, .55)), ("48", 140.4, "in", (.55, .6)), ("46", 144.01, "in", (.5, .6)),
    ("44", 148.13, "in", (.5, .45)), ("41", 154.95, "in", (.5, .55)), ("49", 156.43, "in", (.5, .55)), ("45", 158.11, "in", (.6, .6)),
    ("47", 160.07, "out", (.5, .5)), ("LOOP", 162.35, "", (.5, .5)),
]
SHOTS = [(n, SH(a) + .05, mv, f) for n, a, mv, f in _SH]
SHOTS[0] = (SHOTS[0][0], GLOBE_END) + SHOTS[0][2:]   # the first picture takes over exactly when the globe ends

IMG = {}
def load(n):
    if n in IMG: return IMG[n]
    im = Image.open(f"{WD}/img2x/{n}.jpg").convert("RGB")
    s = max(W * 1.16 / im.width, H * 1.16 / im.height); im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    IMG[n] = im; return im
def bg_frame(n, u, mv, f):
    im = load(n); e = eio(u)
    z = {"in": 1.0 + .12 * e, "out": 1.12 - .12 * e, "candle": 1.0 + .45 * e}.get(mv, 1.08)   # scene 32: the cake is small, push in on the candle
    cw, ch = min(W / z, im.width), min(H / z, im.height)
    fx, fy = f
    if mv == "candle": fx, fy = .5 + (fx - .5) * e, .5 + (fy - .5) * e   # face and the candle both stay in frame
    cx = min(max(cw / 2, fx * im.width), im.width - cw / 2); cy = min(max(ch / 2, fy * im.height), im.height - ch / 2)
    return im.resize((W, H), Image.BILINEAR, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)).convert("RGBA")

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
def big2(l, title, line1, line2, seed, color=AMBER, size=92):
    card(l, (110, Y0, 970, Y0 + 370), seed=seed); outlined(l, (540, Y0 + 98), title, F_HAND(62), fill=INK, sw=0, shadow=False)
    outlined(l, (540, Y0 + 195), line1, F_BIG(size), fill=color); outlined(l, (540, Y0 + 300), line2, F_BIG(size), fill=color)
def c_900(l): card3(l, "OUT OF ABOUT", "1 IN 900", "babies on Earth", 11, big_size=140)
def c_cs(l): card2(l, "BORN BY C-SECTION", "ALMOST HALF", 13, big_size=120)
def c_cs2(l): card2(l, "C-SECTIONS IN THE EU", "2ND HIGHEST", 2, SAGE, big_size=120)
def c_94(l): card2(l, "OWN THEIR HOME", "94 / 100", 4, big_size=150)
def c_40(l): card2(l, "TOO FEW ROOMS", "40 / 100", 6, BRICK, big_size=150)
def c_leave(l): card2(l, "MOM AT HOME", "2 YEARS AT 85%", 8, SAGE, big_size=110)
def c_enemy(l): card2(l, "GRANDMA'S ENEMY", "THE DRAFT", 9, BRICK, big_size=140)
def c_free(l): card2(l, "SCHOOL", "FREE", 10, SAGE, big_size=150)
def c_tutor(l): card2(l, "HALF OF PARENTS", "PAY TUTORS", 12, BRICK, big_size=130)
def c_pass(l): card2(l, "EXAM PASS RATE", "67% → 44%", 14, BRICK, big_size=130)
def c_spine(l): card2(l, "YOUR FOLDER NEEDS", "A METAL SPINE", 15, BRICK, big_size=116)
def c_tmrw(l): card2(l, "THE CLERK:", "COME BACK TOMORROW", 16, AMBER, big_size=78)
def c_married(l): big2(l, "EVERY FAMILY DINNER:", "WHEN ARE YOU", "GETTING MARRIED?", 17)
def c_10y(l): card2(l, "\"JUST TWO YEARS\"", "10 YEARS AGO", 18, AMBER, big_size=120)
def c_dor(l): card2(l, "A WORD ENGLISH DOESN'T HAVE", "DOR", 19, AMBER, big_size=170)
def c_4am(l): card2(l, "COUNTING THE ENVELOPES", "4 A.M.", 20, AMBER, big_size=150)
def c_conn(l): card2(l, "WITH CONNECTIONS", "1 WEEK", 22, SAGE, big_size=150)
def c_priv(l): card2(l, "WITHOUT", "GO PRIVATE", 23, BRICK, big_size=140)
def c_pay(l): money(l, "AVERAGE PAYCHECK", "5,500 LEI / MONTH", "≈ $1,130 / MONTH", 24, 96)   # 4.8743 lei = 1 USD (BNR, 2026-11-27)
def c_4y(l): card2(l, "AN APARTMENT COSTS", "≈ 4 YEARS OF PAY", 25, AMBER, big_size=110)
def c_pen(l): money(l, "YOUR PENSION", "2,800 LEI / MONTH", "≈ $570 / MONTH", 26, 96)
def c_end(l):
    card(l, (110, 560, 970, 1060), seed=21); outlined(l, (540, 680), "WHICH COUNTRY", F_BIG(100), fill=CREAM); outlined(l, (540, 810), "NEXT?", F_BIG(150), fill=AMBER)
    outlined(l, (540, 960), "Tell us in the comments", F_HAND(70), fill=INK, sw=0, shadow=False)


# ---------- AGE badge: wide "AGE n", centred on the top card's top-left corner (x=210, y=330), about 300 x 124
AGES = [(SH(9.04), 0), (SH(49.78), 6), (SH(60.38), 14), (SH(65.74), 18), (SH(95.85), 26), (SH(124.55), 40), (SH(139.85), 65)]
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

OV = [("shade1", shade, 5.7, LOOP_T, False)] + [(k, fn, SH(a), SH(b) if b else LOOP_T, True) for k, fn, a, b in [
    ("900", c_900, 4.3, 9.0), ("cs", c_cs, 13.5, 17.0), ("cs2", c_cs2, 17.06, 21.7), ("94", c_94, 25.2, 27.0), ("40", c_40, 27.36, 30.9),
    ("leave", c_leave, 37.28, 40.25), ("enemy", c_enemy, 43.98, 49.7), ("free", c_free, 62.0, 62.95), ("tutor", c_tutor, 62.98, 65.7),
    ("pass", c_pass, 72.38, 78.4), ("spine", c_spine, 84.38, 85.8), ("tmrw", c_tmrw, 85.82, 87.0), ("married", c_married, 99.85, 101.2),
    ("10y", c_10y, 104.65, 106.5), ("dor", c_dor, 108.57, 111.5), ("4am", c_4am, 119.2, 124.5), ("conn", c_conn, 127.03, 128.8),
    ("priv", c_priv, 128.83, 130.4), ("pay", c_pay, 132.07, 134.4), ("4y", c_4y, 136.43, 139.8), ("pen", c_pen, 141.93, 144.0),
    ("94b", c_94, 160.07, None)]] + [("end", c_end, LOOP_T, END - .35, True)]
PH = [(0.0, "Where will you be born today?"), (1.56, "Let's spin the wheel."), (2.96, "...Romania!"),
 (4.2, "Out of about 900 babies"), (6.28, "born in the world,"), (7.44, "one is born here."), (9.04, "Today, that one is you."),
 (11.32, "Welcome to Iași."), (12.7, "You arrive by C-section."), (14.54, "So do almost half of all babies here,"), (17.06, "second-highest in the EU."),
 (18.86, "You're in the majority"), (20.22, "before you can breathe."), (21.78, "Your family owns its apartment."), (23.7, "So does almost everyone:"),
 (25.2, "94 out of 100."), (27.04, "But 40 out of 100"), (28.56, "are crammed into too few rooms."), (30.96, "First in Europe at owning a home."),
 (33.08, "First in Europe at not fitting in it."), (35.52, "Mom stays home with you for up to two years,"), (38.0, "on 85% of her pay."),
 (40.3, "Grandma moves in to help."), (41.98, "Grandma has one enemy:"), (43.98, "the draft."), (45.06, "An open window?"), (46.34, "Dangerous."),
 (47.26, "A fan in July?"), (48.78, "A weapon."), (49.78, "At six, you spend summers"), (51.54, "in Grandma's village."),
 (52.82, "You feed the chickens."), (54.02, "You pick the corn."), (55.1, "You eat mămăligă."), (56.7, "You say, \"I'm full.\""),
 (58.38, "Grandma hears, \"More.\""), (60.38, "At 14, school is free."), (62.98, "Half of all parents still pay for tutors."),
 (65.74, "At 18, your final exam is filmed."), (68.7, "The year they put cameras in the exam halls,"), (71.1, "the pass rate fell from 67% to 44%."),
 (75.18, "The camera was the most honest teacher"), (77.42, "in the country."), (78.42, "Then, your first government office."),
 (80.74, "Your papers: perfect."), (82.5, "Your folder: wrong."), (84.1, "It needs a metal spine."), (85.82, "\"Come back tomorrow.\""),
 (87.02, "At Easter, you walk home at midnight"), (89.22, "with a lit candle,"), (90.34, "one hand around the flame."),
 (92.22, "Suddenly, Grandma's war on the wind"), (94.7, "makes sense."), (95.85, "At 26, every family dinner"), (98.01, "comes with the same side dish:"),
 (99.85, "\"When are you getting married?\""), (101.25, "Your brother leaves to work in Spain."), (103.45, "\"Just two years.\""),
 (104.65, "That was ten years ago."), (106.53, "Romanians have a word for this: dor."), (109.2, "English needs a whole sentence."),
 (111.6, "You marry."), (112.44, "Your best friends are the godparents."), (114.6, "They also pay the priest."),
 (116.16, "The wedding's real guests are the envelopes."), (118.96, "At 4 a.m., the bride, still in her dress,"), (121.92, "counts them."),
 (122.72, "The groom works the calculator."), (124.55, "At 40, you book a doctor."), (126.79, "With connections: one week."),
 (128.83, "Without: go private."), (130.47, "The average paycheck is about 5,500 lei a month."), (134.47, "An apartment like your parents' costs"),
 (136.43, "about four years of both your paychecks."), (139.03, "Without eating."), (139.85, "At 65, your pension is about 2,800 lei."),
 (144.01, "Politicians tell you to tighten your belt."), (146.49, "Their belts are loosening."), (148.13, "At family dinners,"),
 (149.37, "half the family is on a tablet."), (151.17, "You raise a glass anyway:"), (152.89, "\"May it never be worse than this.\""),
 (154.95, "A shut window."), (156.43, "A candle carried home."), (158.11, "A brother on a screen."), (160.07, "That was your life in Romania."),
 (162.35, "Which country should we do next?"), (164.03, "Tell us in the comments.")]
CAPS = [(txt, SH(a) + .1, (SH(PH[i + 1][0]) + .05 if i + 1 < len(PH) else SH(165.6))) for i, (a, txt) in enumerate(PH)]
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
        if a < 1: fr = bg_frame("47", 1, "out", (.5, .5)); fr = Image.blend(fr, g, a)
        else: fr = g
    else:
        k = max(j for j, s in enumerate(SHOTS) if s[1] <= t); n, a, mv, f = SHOTS[k]; b = SHOTS[k + 1][1]
        fr = bg_frame(n, (t - a) / (b - a), mv, f)
        if t - a < .1: fr.alpha_composite(Image.new("RGBA", (W, H), (255, 245, 220, int(70 * (1 - (t - a) / .1)))))
    low = 440
    for key, bld, a, b, pop in OV:
        if a <= t < b:
            put(fr, key, bld, t - a, b - a, pop)
            if not key.startswith("shade") and key != "end": low = max(low, L[key][1][3] if L[key][1] else 0)
    if t < LOOP_T: caption(fr, t, low - 85)   # caption right under the card: the faces start lower
    elif t < END - .35: caption(fr, t, 1100)
    draw_age(fr, t)
    ff.stdin.write(fr.convert("RGB").tobytes())
ff.stdin.close(); ff.wait(); print("done", n1 - n0)

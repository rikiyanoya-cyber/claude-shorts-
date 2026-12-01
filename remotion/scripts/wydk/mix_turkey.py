# Türkiye audio, built the Lemo-Opuscar way (DIRECTOR.md §6: sound is half the film): narration + sound effects + ambience, no BGM.
#   1. ambience per scene (hospital room tone, city air, apartment, street, wedding crowd, ferry deck), J-cut in a little before the picture
#   2. foley for every visible action (door, tea glasses, plate, cologne splash, pencil, banknotes, seagull, cat bowls), from core/audio/sfx.py
# plus the series' roulette sounds, card pops and the age chime.
# usage: python3 mix_turkey.py <work dir> <norway sfx dir> <lemo library> out.wav
import sys, json, subprocess, numpy as np, soundfile as sf
W, SFX, LIB, OUT = sys.argv[1:5]; sys.path.insert(0, LIB + "/core/audio")
import sfx as S
SR = 48000; END = float(__import__("os").environ.get("TR_END", "127.4")); N = int(END * SR)
SH = lambda t: t + (1.5 if t > 2.92 else 0)
ld = lambda p: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
rms = lambda x: np.sqrt((x[np.abs(x).max(1) > 1e-4] ** 2).mean())
nar = ld(f'{W}/in/narration_padded.wav'); nar = np.pad(nar, ((0, max(0, N - len(nar))), (0, 0)))[:N]; vr = rms(nar)
fx = np.zeros((N, 2), np.float32); amb = np.zeros((N, 2), np.float32)
def put(buf, x, t, db, pan=0.0):
    x = np.asarray(x, np.float32)
    if x.ndim == 2: x = x.mean(1)
    S.add(buf, x / max(1e-6, np.sqrt((x ** 2).mean())) * vr * 10 ** (db / 20), t, 1.0, pan)
def gull(d=.45):   # a seagull's cry: a falling squawk with a rough edge
    tt = S.t_(d); f = 1900 - 900 * tt / d + 60 * np.sin(2 * np.pi * 31 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(ph) + .45 * np.sin(2 * ph) + .25 * np.sin(3 * ph)
    return x * np.minimum(1, tt / .03) * np.exp(-tt * 3.5) * (1 + .4 * np.sign(np.sin(2 * np.pi * 47 * tt)))
def horn(d=.35, f0=410):   # a car horn: two detuned tones, softened
    tt = S.t_(d); x = np.sign(np.sin(2 * np.pi * f0 * tt)) + np.sign(np.sin(2 * np.pi * f0 * 1.26 * tt))
    return S.lp(x, 1800) * np.minimum(1, tt / .02) * np.minimum(1, (d - tt) / .04)
def ferry_horn(d=1.8):   # owner picked this one from the Lemo-built samples (2026-12-01): a low ship's horn at the start of the ferry scene
    tt = S.t_(d); x = np.sin(2 * np.pi * 140 * tt) + .6 * np.sin(2 * np.pi * 280 * tt) + .3 * np.sin(2 * np.pi * 420 * tt)
    return S.lp(x, 900) * np.minimum(1, tt / .15) * np.minimum(1, (d - tt) / .4) + S.rumble(d) * .1
def murmur(d):   # a room full of people talking
    return S.bp(S.noise(d), 300, 1400) * (1 + .5 * np.sin(2 * np.pi * 2.3 * S.t_(d)) * np.sin(2 * np.pi * .7 * S.t_(d)))
# --- the series' roulette, card pops, age chime
E = json.load(open(f'{W}/globe/events.json'))
tick, ding, pop, up = ld(f'{SFX}/u_tick.mp3'), ld(f'{SFX}/u_ding.mp3'), ld(f'{SFX}/u_pop.mp3'), ld(f'{SFX}/ageup.wav')
for t in E['ticks']: put(fx, tick, t, -14)
put(fx, ding, E['stop1'], -6)
for t in (4.18, 11.6, 11.85, 15.11, 18.27, 27.35, 44.96, 53.4, 56.4, 60.68, 66.2, 84.01, 93.17, 97.6, 111.44, 122.05): put(fx, pop, SH(t), -12)
# code-made graphics: a soft tick for each counted step (tea glasses, heads lighting up, cats) and a stamp for "LEFT: 0 TL"
for a0 in (27.35, 111.44):
    for j in range(1, 9): put(fx, S.click(2.6), SH(a0) + j * .17, -30, .2)
for j in range(7): put(fx, S.click(2.2), SH(66.2) + .3 + j * .16, -30, 0)
for j in range(3): put(fx, pop, SH(93.17) + .45 + j * .28, -18, -.2 + j * .2)
put(fx, S.thump(f=70), SH(60.68) + 1.0, -14); put(fx, ding, SH(60.68) + 1.05, -20)
for t in (17.39, 23.07, 31.08, 41.8, 50.56, 63.12, 73.41, 81.21, 89.81, 99.36, 108.32): put(fx, up, SH(t), -13)
# --- ambience beds (start 0.3 s before the picture: J-cut)
def bed(kind, d):
    if kind == 'room': return S.lp(S.brown(d), 300) * .6
    if kind == 'city': return S.lp(S.brown(d), 900) + S.bp(S.noise(d), 2000, 5000) * .05
    if kind == 'street': return S.lp(S.brown(d), 700) * .8 + S.bp(S.noise(d), 1500, 4000) * .04
    if kind == 'crowd': return murmur(d) + S.lp(S.brown(d), 400) * .5
    if kind == 'sea': return S.lp(S.brown(d), 600) * (1 + .7 * np.sin(2 * np.pi * .18 * S.t_(d)) ** 2) + S.lp(S.brown(d), 120) * .6   # water + the ferry engine
    return S.lp(S.brown(d), 500)
BEDS = [(4.08, 11.04, 'room', -31), (11.04, 14.71, 'city', -27), (14.71, 17.39, 'street', -24), (17.39, 23.07, 'crowd', -27), (23.07, 31.08, 'room', -32),
        (31.08, 39.36, 'street', -27), (39.36, 44.96, 'room', -32), (44.96, 47.56, 'crowd', -33), (47.56, 73.41, 'room', -32),
        (81.21, 89.81, 'sea', -24), (89.81, 99.36, 'street', -27), (99.36, 103.08, 'room', -32), (103.08, 108.32, 'crowd', -28), (108.32, 117.81, 'room', -32),
        (117.81, 120.21, 'city', -27), (120.21, 122.05, 'sea', -25)]
for a, b, k, db in BEDS:
    A, B_ = SH(a) - .3, min(END, SH(b) + .2); d = B_ - A
    if d <= 0: continue
    x = bed(k, d); e = np.minimum(1, S.t_(d) / .3) * np.minimum(1, (d - S.t_(d)) / .3); put(amb, x * e, A, db)
# --- foley: one sound per visible action
F = [
    (4.6, S.creak(), -26, -.2), (9.0, S.thump(f=110), -30, 0),
    (11.6, gull(), -30, -.4), (12.9, gull(.35), -33, .5),
    (15.2, horn(), -26, -.3), (15.9, horn(.25, 380), -28, .4), (16.6, horn(.5, 440), -25, .1),
    (17.45, S.creak(), -24, .4), (17.7, S.step(), -26, .2), (18.0, S.step(), -26, 0),
    (23.2, S.step(), -27, .2), (24.3, S.creak(), -24, .4), (24.9, S.thump(f=90), -24, .4),
    (27.6, S.whoosh(.5), -30, .2), (28.0, S.click(2.0), -25, 0), (28.4, S.click(2.2), -26, .1), (28.8, S.click(1.9), -25, .2),
    (29.4, S.thump(f=170), -24, 0),
    (31.6, S.thump(f=140), -20, -.2),
    (34.3, S.creak(), -24, -.4), (34.7, S.step(), -24, -.3), (35.0, S.step(), -24, -.2), (35.3, S.step(), -24, -.1),
    (37.4, S.whoosh(.2), -24, 0), (37.7, S.click(1.5), -28, 0),
    (39.6, S.whoosh(.2), -26, .2), (40.4, S.whoosh(.2), -27, .3), (41.1, S.creak(), -26, .4),
    (42.4, S.clack(1.3), -30, 0), (43.2, S.clack(1.4), -31, 0),
    (48.1, S.whoosh(.25), -27, .3),
    (51.0, S.thump(f=120), -28, 0), (53.7, S.click(1.4), -24, .2), (54.0, S.click(1.6), -25, .2), (57.6, S.click(1.4), -24, -.1),
    (61.0, S.clack(.9), -22, 0), (62.3, S.click(.8), -26, 0),
    (63.4, S.creak(), -24, .3),
    (72.0, S.thump(f=120), -20, 0), (72.3, S.clack(1.2), -28, .1),
    (81.4, ferry_horn(), -20, -.2), (82.6, gull(), -28, .4), (83.3, gull(.3), -32, -.3),
    (84.3, S.whoosh(.3), -22, .3), (84.6, gull(.5), -22, .4),
    (87.6, S.click(2.4), -30, .3), (88.1, S.click(2.4), -30, .3), (88.6, S.click(2.4), -30, .3), (89.1, S.click(2.4), -30, .3),
    (90.3, S.step(), -25, -.2), (90.8, S.step(), -25, -.1),
    (98.0, S.click(1.1), -28, -.2), (98.2, S.click(1.3), -28, -.2), (98.4, S.click(1.0), -28, -.2), (98.6, S.click(1.2), -28, -.2),
    (103.3, S.creak(), -26, .4),
    (108.6, S.creak(), -26, .4), (109.2, S.thump(f=90), -27, .4),
    (111.7, S.whoosh(.5), -30, .2), (112.1, S.click(2.0), -25, 0), (112.5, S.click(2.2), -26, .1),
    (113.5, S.thump(f=170), -24, 0),
    (115.6, S.thump(f=160), -25, .2),
    (118.2, gull(.4), -33, -.3), (120.6, gull(.4), -32, .4),
]
for t, x, db, pan in F: put(fx, x, SH(t), db, pan)
for k, t in enumerate((4.08, 7.24, 8.72, 11.04, 14.71, 17.39, 20.35, 23.07, 25.59, 27.35, 29.08, 31.08, 34.08, 37.0, 39.36, 41.8, 44.96, 47.56, 50.56, 53.4,
                       56.4, 60.68, 63.12, 65.96, 68.85, 71.65, 73.41, 75.49, 77.29, 78.77, 81.21, 84.01, 87.37, 89.81, 93.17, 97.6, 99.36, 103.08,
                       105.36, 108.32, 111.44, 113.17, 114.81, 117.81, 120.21)):   # the ink pull at each cut
    put(fx, S.whoosh(.3), max(0, SH(t) - .02) if k else 5.6, -32, .3 if k % 2 else -.3)
# 2026-12-01 owner: no sound effects at the wedding (marry / 500 guests / you know 11 / the rest know): narration only there
_t = np.arange(N) / SR; _w = (_t > SH(73.41) - .05) & (_t < SH(81.21) - .1)
fx[_w] = 0; amb[_w] = 0
mix = nar + fx + amb
sf.write(OUT, mix / max(1, np.abs(mix).max() / .95), SR); print('ok', round(N / SR, 2))

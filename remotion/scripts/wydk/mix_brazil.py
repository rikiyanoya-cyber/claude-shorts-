# Brazil audio, built the Lemo-Opuscar way (DIRECTOR.md §6: sound is half the film): three layers.
#   1. ambience per scene (hospital room tone, city air, apartment, street), J-cut in a little before the picture
#   2. foley for every visible action (crib, brush, paper stars, door, coins, shop bell, cardboard box, sock ball), from core/audio/sfx.py
#   3. the channel BGM, low and fixed, ducked under the voice, with two near-silences before the turns
# plus the series' roulette sounds, card pops and the age chime.
# usage: python3 mix_brazil.py <work dir> <norway sfx dir> <lemo library> out.wav
import sys, json, subprocess, numpy as np, soundfile as sf
W, SFX, LIB, OUT = sys.argv[1:5]; sys.path.insert(0, LIB + "/core/audio")
import sfx as S
SR = 48000; END = float(__import__("os").environ.get("BR_END", "130.2")); N = int(END * SR)
SH = lambda t: t + (1.5 if t > 2.88 else 0)
ld = lambda p: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
rms = lambda x: np.sqrt((x[np.abs(x).max(1) > 1e-4] ** 2).mean())
nar = ld(f'{W}/in/narration_padded.wav'); nar = np.pad(nar, ((0, max(0, N - len(nar))), (0, 0)))[:N]; vr = rms(nar)
fx = np.zeros((N, 2), np.float32); amb = np.zeros((N, 2), np.float32)
def put(buf, x, t, db, pan=0.0):
    x = np.asarray(x, np.float32)
    if x.ndim == 2: x = x.mean(1)
    S.add(buf, x / max(1e-6, np.sqrt((x ** 2).mean())) * vr * 10 ** (db / 20), t, 1.0, pan)
# --- the series' roulette, card pops, age chime
E = json.load(open(f'{W}/globe/events.json'))
tick, ding, pop, up = ld(f'{SFX}/u_tick.mp3'), ld(f'{SFX}/u_ding.mp3'), ld(f'{SFX}/u_pop.mp3'), ld(f'{SFX}/ageup.wav')
for t in E['ticks']: put(fx, tick, t, -14)
put(fx, ding, E['stop1'], -6)
for t in (4.18, 16.3, 19.46, 21.78, 25.88, 52.94, 58.34, 65.05, 66.97, 71.97, 73.57, 75.61, 78.62, 87.94, 91.32, 98.8, 113.94, 116.82, 124.93): put(fx, pop, SH(t), -12)
for t in (23.02, 33.12, 41.87, 49.95, 61.34, 90.2, 96.32, 107.66): put(fx, up, SH(t), -13)
for t in (43.95, 117.1): put(fx, S.thump(f=60), SH(t), -8); put(fx, S.crash(.6), SH(t) + .02, -20)   # the VS seal slams down
# --- ambience beds (start 0.3 s before the picture: J-cut)
def bed(kind, d):
    if kind == 'room': return S.lp(S.brown(d), 300) * .6
    if kind == 'city': return S.lp(S.brown(d), 900) + S.bp(S.noise(d), 2000, 5000) * .05
    if kind == 'street': return S.lp(S.brown(d), 700) * .8 + S.bp(S.noise(d), 1500, 4000) * .04
    return S.lp(S.brown(d), 500)
def birds(d, n=6):
    out = np.zeros(int(d * SR))
    for k in range(n):
        tt = S.t_(.12); f = 3200 + 900 * np.sin(2 * np.pi * 14 * tt) + S._rng.random() * 600
        ch = np.sin(2 * np.pi * np.cumsum(f) / SR) * S.env_exp(.12, .03); s = int(S._rng.random() * (d - .2) * SR); out[s:s + len(ch)] += ch
    return out
BEDS = [(4.08, 8.64, 'room', -30), (8.64, 11.16, 'room', -32), (11.16, 13.26, 'city', -27), (13.26, 33.12, 'room', -32), (33.12, 41.87, 'street', -27),
        (41.87, 49.95, 'room', -32), (49.95, 61.34, 'street', -28), (61.34, 64.25, 'room', -30), (64.25, 78.38, 'room', -32), (78.38, 81.26, 'train', -24),
        (81.26, 83.66, 'room', -32), (83.66, 85.26, 'train', -25), (85.26, 88.82, 'rain', -24), (88.82, 90.2, 'room', -32), (90.2, 96.32, 'street', -28),
        (96.32, 102.32, 'room', -32), (102.32, 105.3, 'sea', -24), (105.3, 114.9, 'room', -32), (114.9, 116.58, 'street', -28), (116.58, 118.58, 'room', -32),
        (118.58, 123.05, 'city', -27), (123.05, 124.93, 'sea', -24)]
_bed = bed
def bed(kind, d):
    if kind == 'train': return S.lp(S.brown(d), 250) * (1 + .3 * np.sin(2 * np.pi * 1.6 * S.t_(d)))
    if kind == 'rain': return S.hp(S.noise(d), 2500) * .5 + S.lp(S.brown(d), 300) * .4
    if kind == 'sea': return S.lp(S.brown(d), 600) * (1 + .7 * np.sin(2 * np.pi * .18 * S.t_(d)) ** 2)
    return _bed(kind, d)
for a, b, k, db in BEDS:
    A, B_ = SH(a) - .3, min(END, SH(b) + .2); d = B_ - A
    if d <= 0: continue
    x = bed(k, d); e = np.minimum(1, S.t_(d) / .3) * np.minimum(1, (d - S.t_(d)) / .3); put(amb, x * e, A, db)
put(amb, birds(2.5), SH(7.2), -34, .3); put(amb, birds(2.2, 5), SH(11.3), -32, -.3); put(amb, birds(4, 7), SH(33.2), -33, .4)
# --- foley: one sound per visible action
F = [
    (4.6, S.creak(), -26, -.2), (8.9, S.thump(f=110), -30, 0),
    (13.6, S.whoosh(.18), -30, .2), (14.2, S.whoosh(.16), -31, .25), (14.9, S.whoosh(.2), -30, .2),
    (18.8, S.whoosh(.25), -28, -.3), (19.3, S.click(.6), -26, -.3), (21.2, S.creak(), -24, 0),
    (23.1, S.creak(), -22, -.4), (23.4, S.step(), -26, -.2), (23.75, S.step(), -26, 0), (24.0, S.thump(f=90), -24, .2),
    (25.4, S.click(1.4), -24, .3), (25.75, S.click(1.6), -25, .35), (26.2, S.click(1.3), -24, .3), (26.9, S.click(1.7), -25, .3),
    (28.9, S.ding(), -26, 0), (32.3, S.thump(f=140), -24, -.3), (34.5, S.thump(f=180), -24, .2), (35.6, S.thump(f=170), -25, .1),
    (37.0, S.clack(.7), -26, -.2), (38.9, S.thump(f=160), -20, 0), (40.0, S.clack(.6), -22, .3),
    (45.2, S.clack(1.1), -30, -.2), (48.0, S.clack(1.3), -30, .2),
    (52.75, S.creak(), -18, .3), (54.5, S.clack(.5), -14, .3), (59.4, S.clack(.6), -22, 0),
    (62.0, S.click(2.0), -24, .3), (65.1, S.ding(), -24, 0), (67.6, S.whoosh(.4), -24, .3), (68.8, S.whoosh(.4), -25, .4), (70.2, S.whoosh(.4), -25, .3),
    (74.0, S.whoosh(.6), -30, 0), (76.0, S.click(1.2), -24, 0),
    (81.5, S.thump(f=80), -22, 0), (85.6, S.thump(f=120), -24, -.2),
    (89.0, S.clack(1.0), -22, .2), (92.0, S.thump(f=170), -22, .1), (94.4, S.thump(f=90), -24, 0),
    (101.0, S.ding(), -24, 0), (102.6, S.clack(1.8), -26, .3), (103.2, S.clack(1.9), -26, .3), (105.5, S.thump(f=100), -20, 0),
    (108.0, S.creak(), -28, 0), (111.3, S.ding(), -26, 0), (115.1, S.thump(f=170), -26, .1), (117.0, S.clack(1.1), -28, 0),
]
for t, x, db, pan in F: put(fx, x, SH(t), db, pan)
for k, (t) in enumerate((4.08, 7.12, 8.64, 11.16, 13.26, 16.3, 18.62, 20.78, 23.02, 25.12, 28.76, 31.96, 33.12, 36.6, 38.75, 39.75, 41.87, 44.87, 47.67, 49.95, 52.7, 55.5, 59.3, 61.34, 64.25, 67.45, 71.61, 75.61, 78.38, 81.26, 83.66, 85.26, 88.82, 90.2, 94.12, 96.32, 100.68, 102.32, 105.3, 107.66, 111.14, 114.9, 116.58, 118.58, 120.65, 123.05)):   # the ink pull at each cut
    put(fx, S.whoosh(.3), max(0, SH(t) - .02) if k else 5.6, -32, .3 if k % 2 else -.3)
# --- BGM: in after the "1 in 55" card, ducked under the voice; two near-silences before the turns
bg = ld('/home/user/channel_assets/WYDK_BGM_Picture_Book_Atlas.mp3')
lv = np.array([rms(bg[i:i + SR]) for i in range(0, len(bg) - SR, SR)]); bg = bg[:(np.where(lv > np.median(lv) * .5)[0][-1] + 1) * SR]
loop = bg.copy(); Y = 3 * SR
while len(loop) < N: r_ = np.linspace(0, 1, Y)[:, None]; loop = np.concatenate([loop[:-Y], loop[-Y:] * (1 - r_) + bg[:Y] * r_, bg[Y:]])
t = np.arange(N) / SR; i0 = int(SH(8.64) * SR)
g = np.zeros(N); g[i0:] = 10 ** (-23 / 20) * vr / rms(bg); g *= np.clip((t - SH(8.64)) / 1.5, 0, 1)
env = np.convolve(np.abs(nar).mean(1), np.ones(int(.12 * SR)) / int(.12 * SR), 'same'); duck = 1 - .35 * np.clip(env / (np.percentile(env, 90) + 1e-9), 0, 1)
for a, b in ((15.8, 16.3), (31.5, 31.96), (73.1, 73.57), (113.5, 113.94), (120.2, 120.65)):   # near-silences before the turns: champion, Priorities, broke, Priorities, Rio
    A, B_ = SH(a), SH(b); m = (t >= A - .15) & (t < B_ + .25)
    w = np.clip(np.minimum((t - (A - .15)) / .15, ((B_ + .25) - t) / .25), 0, 1); duck = np.where(m, duck * (1 - .85 * w), duck)
mus = np.zeros((N, 2), np.float32); mus[i0:] = loop[:N - i0]
g *= np.clip((END - t) / 1.0, 0, 1)
# 2026-11-30 owner: no sound effects in this episode (he adds popular local sounds himself): narration + channel BGM only
mix = nar + mus * (g * duck)[:, None]
sf.write(OUT, mix / max(1, np.abs(mix).max() / .95), SR); print('ok', round(N / SR, 2))

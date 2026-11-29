# Romania audio: narration + the series roulette sounds (two spins) + info-event SFX + the channel BGM after the map.
# usage: python3 mix_romania.py <work dir> <norway sfx dir> out.wav      (then loudness to -14 LUFS / -1.5 dBTP)
import sys, json, subprocess, numpy as np, soundfile as sf
W, SFX, OUT = sys.argv[1:4]; SR = 48000; END = 168.1; N = int(END * SR)
ld = lambda p: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
rms = lambda x: np.sqrt((x[np.abs(x).max(1) > 1e-4] ** 2).mean())
nar = ld(f'{W}/in/narration_padded.wav')   # narration with 1.5 s added before "...Romania!"; nar = np.pad(nar, ((0, max(0, N - len(nar))), (0, 0)))[:N]; vr = rms(nar)
fx = np.zeros((N, 2), np.float32)
SFX_GAIN = 6   # 2026-11-26 owner: effects need not be that quiet; every effect +6 dB
def put(x, t, db):
    db += SFX_GAIN
    i = int(t * SR); j = min(N, i + len(x)); fx[i:j] += x[:j - i] * (10 ** (db / 20) * vr / rms(x))
E = json.load(open(f'{W}/globe/events.json'))
tick, ding = ld(f'{SFX}/u_tick.mp3'), ld(f'{SFX}/u_ding.mp3')
for t in E['ticks']: put(tick, t, -20)
put(ding, E['stop1'], -12)
pop, coins, up = ld(f'{SFX}/u_pop.mp3'), ld(f'{SFX}/u_coins.mp3'), ld(f'{SFX}/ageup.wav')
# information events only (a number, a card); times are video times (narration + the 1.5 s pad)
SH = lambda t: t + (1.5 if t > 2.74 else 0)
for t in (5.8, 13.5, 17.06, 25.2, 27.36, 43.98, 62.0, 62.98, 72.38, 84.38, 99.85, 104.65, 108.57, 119.2, 127.03, 128.83, 136.43): put(pop, SH(t), -18)
for t in (37.28, 132.07, 141.93): put(coins, SH(t), -17)                                     # pay / paycheck / pension
for t in (49.78, 60.38, 65.74, 95.85, 124.55, 139.85): put(up, SH(t), -19)                     # every age step
put(pop, SH(162.35), -18)                                                                         # closing card
# channel BGM: starts after the opening map + '1 in 900' card (10.6 s), low and fixed
bg = ld('/home/user/channel_assets/WYDK_BGM_Picture_Book_Atlas.mp3'); Y = 3 * SR
lv = np.array([rms(bg[i:i + SR]) for i in range(0, len(bg) - SR, SR)]); bg = bg[:(np.where(lv > np.median(lv) * .5)[0][-1] + 1) * SR]
loop = bg.copy()
while len(loop) < N: r_ = np.linspace(0, 1, Y)[:, None]; loop = np.concatenate([loop[:-Y], loop[-Y:] * (1 - r_) + bg[:Y] * r_, bg[Y:]])
t = np.arange(N) / SR; i0 = int(10.6 * SR); g = np.zeros(N); g[i0:] = 10 ** (-23 / 20) * vr / rms(bg)
g *= np.clip((t - 10.6) / 1.5, 0, 1) * np.clip((END - t) / 2.0, 0, 1)
mus = np.zeros((N, 2), np.float32); mus[i0:] = loop[:N - i0]
mix = nar + fx + mus * g[:, None]
sf.write(OUT, mix / max(1, np.abs(mix).max() / .95), SR); print('ok')

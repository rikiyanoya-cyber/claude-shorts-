# "Your life in Brisbane" reel sound: narration (voice/narr_v1.mp3) + the series' SFX pool, only cues that mean something. No BGM yet.
import subprocess, wave, json, numpy as np
SR = 48000
TL = json.load(open('/home/user/claude-shorts-/remotion/src/wydk/brisbane_timeline.json'))
END = TL['end'] + .9; N = int(END * SR)
def ld(p, tempo=1.0):
    af = ['-af', f'atempo={tempo}'] if tempo != 1.0 else []
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,*af,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
rms = lambda x: float(np.sqrt((x[np.abs(x).max(1) > 1e-4] ** 2).mean())) if np.any(np.abs(x) > 1e-4) else 1e-6
nar = np.pad(ld('voice/narr_v1.mp3'), ((0, N), (0, 0)))[:N]; vr = rms(nar)
L = '/home/user/wydk/long30/sfx/'; E = '/home/user/claude-shorts-/assets/sfx/elevenlabs/'
# the globe spins 0.1-1.3 s (clicks squeezed to fit, slowing as it stops), clacks to a stop, then dives through the clouds at 2.6 s
CUES = [(0.1, L + 'roulette.mp3', 0, 1.25, -18, 1.85), (1.35, L + 'roulette_end.mp3', 0, 1.2, -18, 1.0),
        (2.6, L + 'whoosh.mp3', 0, 1.3, -13, 1.0)]
for a, n in TL['ages']:
    CUES += [(a, L + 'counter.mp3', 0, .55, -24, 1.0), (a + .6, L + 'pop.mp3', 0, .6, -19, 1.0)]
CUES += [(TL['title'][0], L + 'pop.mp3', 0, .6, -19, 1.0)]
for c in TL['cards']:
    CUES += [(c['a'], L + 'pop.mp3', 0, .5, -24, 1.0)]
    if c['kind'] == 'num' and c['fr'] != c['to']: CUES += [(c['a'] + .15, L + 'counter.mp3', 0, c.get('d', .9), -22, 1.0)]
# owner clips play muted; a few sounds for the clear on-screen actions (clip time / playback rate)
CUES += [(27.35, E + 'whoosh_fast.mp3', 0, .6, -24, 1.0),          # B06 the ibis snatches the sandwich
         (55.45, E + 'bucket_knock_splash.mp3', .45, 1.3, -20, 1.0), # B14 the splash soaks him
         (64.05, E + 'whoosh_fast.mp3', 0, .8, -24, 1.0),          # B16 the father-in-law spins him
         (68.75, E + 'keys_door_unlock.mp3', .8, .7, -20, 1.0),    # B17 the new house key jingles
         (95.35, E + 'bucket_knock_splash.mp3', .45, 1.3, -20, 1.0)] # B24 cannonballs into the pool
out = np.zeros((N, 2), np.float32)
for t, f, ss, d, db, tp in CUES:
    x = ld(f, tp)[int(ss * SR):int((ss + d) * SR)]; n = len(x)
    e = np.minimum(1, (n - np.arange(n)) / SR / .08)
    x = x * e[:, None] / rms(x) * vr * 10 ** (db / 20); a = int(t * SR); b = min(N, a + n); out[a:b] += x[:b - a]
tt = np.arange(N) / SR
mix = (nar + out) * np.minimum(1, (END - tt) / .4)[:, None]
m = (mix / max(1, np.abs(mix).max() / .9) * 32767).astype('<i2')
with wave.open('mix_brisbane.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(m.tobytes())
print('ok', round(END, 2), len(CUES))

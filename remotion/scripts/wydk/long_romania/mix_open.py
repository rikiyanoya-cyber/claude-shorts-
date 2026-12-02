# Opening sound, owner rule 2026-12-02: no code-made sound effects. Only ElevenLabs files the owner generated.
# Each cue names a file in sfx/; a missing file is skipped (listed at the end). Levels follow scripts/ia/RULES_ja.md:
# impacts about 10 dB under the voice, whooshes 18-24 dB under, ambience about -28 dB. No BGM (the owner makes it).
import os, subprocess, wave, numpy as np
SR = 48000; END = 32.9; N = int(END * SR)
def ld(p):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
rms = lambda x: float(np.sqrt((x[np.abs(x).max(1) > 1e-4] ** 2).mean())) if np.any(np.abs(x) > 1e-4) else 1e-6
nar = np.pad(ld('in/narration.wav'), ((0, N), (0, 0)))[:N]; vr = rms(nar)
out = np.zeros((N, 2), np.float32); missing = []
def cue(name, t, db, dur=None, fade_in=0.0, fade_out=0.05, start=0.0):
    p = f'sfx/{name}.mp3'
    if not os.path.exists(p): missing.append(name); return
    x = ld(p)[int(start * SR):]
    if dur: x = x[:int(dur * SR)]
    n = len(x); e = np.ones(n, np.float32)
    if fade_in: e *= np.minimum(1, np.arange(n) / SR / fade_in)
    if fade_out: e *= np.minimum(1, (n - np.arange(n)) / SR / fade_out)
    x = x * e[:, None] / rms(x) * vr * 10 ** (db / 20)
    a = int(t * SR); b = min(N, a + n); out[a:b] += x[:b - a]
# hook (0-13.4): quiet room under the question, a card pop, the count-up landing on coins
cue('quiet_room', 0.0, -30, dur=13.6, fade_in=.6, fade_out=.8)
cue('pop', 5.75, -18)
cue('counter', 9.3, -22, dur=1.9)
cue('coins', 11.1, -22, dur=1.6, fade_out=.8)
cue('pop', 9.3, -20)
# globe (13.4-17.35): whip in, roulette slows and stops, zoom to Romania
cue('whoosh', 13.35, -22)
cue('roulette', 13.45, -18, dur=2.0)
cue('zoom_in', 15.0, -20)
cue('pop', 15.9, -20)
# 3D board + map (17.35-26.2): glow as Romania rises, count-up, pops for the cards
cue('whoosh', 17.25, -24)
cue('glow', 17.8, -24)
cue('pop', 18.2, -20); cue('counter', 18.5, -24, dur=1.7)
cue('whoosh', 21.3, -26)
cue('pop', 22.5, -22)
# the border (26.2-32.9): the village at dawn under it, the barrier lifts on "the doors opened"
cue('snow_village', 26.0, -28, dur=6.9, fade_in=.4, fade_out=.8)
cue('barrier', 29.3, -16)
mix = nar + out
mix *= np.minimum(1, (END - np.arange(N) / SR) / .6)[:, None]
m = (mix / max(1, np.abs(mix).max() / .9) * 32767).astype('<i2')
with wave.open('mix_open.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(m.tobytes())
print('missing:', sorted(set(missing)))

# "Your life in Cairo" reel sound: narration + the owner's own sound effects only (ElevenLabs library + the
# long-form's picks). No code-made sounds, no BGM (the owner makes it). Levels relative to the narration loudness.
import os, json, subprocess, wave, numpy as np
SR = 48000; END = 115.56; N = int(END * SR)
LIB = '/home/user/claude-shorts-/assets/sfx/elevenlabs'; OWN = '/home/user/wydk/long30/sfx'
def ld(p):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
rms = lambda x: float(np.sqrt((x[np.abs(x).max(1) > 1e-4] ** 2).mean())) if np.any(np.abs(x) > 1e-4) else 1e-6
nar = np.pad(ld('narration.mp3'), ((0, N), (0, 0)))[:N]; vr = rms(nar)
out = np.zeros((N, 2), np.float32); C = {}
def src(name):
    for d in (OWN, LIB):
        p = f'{d}/{name}.mp3'
        if os.path.exists(p): return p
    raise SystemExit('missing ' + name)
def cue(name, t, db, dur=None, fin=0.0, fout=.06, ss=0.0, loop=False):
    p = src(name)
    if p not in C: C[p] = ld(p)
    x = C[p][int(ss * SR):]
    if dur and loop and len(x) < dur * SR: x = np.concatenate([x] * (int(dur * SR / len(x)) + 2))
    if dur: x = x[:int(dur * SR)]
    n = len(x); e = np.ones(n, np.float32)
    if fin: e *= np.minimum(1, np.arange(n) / SR / fin)
    if fout: e *= np.minimum(1, (n - np.arange(n)) / SR / fout)
    x = x * e[:, None] / rms(x) * vr * 10 ** (db / 20); a = int(t * SR); b = min(N, a + n)
    if b > a: out[a:b] += x[:b - a]
def bed(name, a, b, db): cue(name, a - .3, db, dur=b - a + .5, fin=.4, fout=.5, loop=True)
# ---- beds (J-cut)
bed('car_idle_night', 6.4, 10.6, -30)              # the city
bed('quiet_room', 13.6, 24.5, -33)                 # the silent house
bed('whisper_classroom', 19.9, 24.5, -30)          # the living-room class
bed('car_idle_night', 42.0, 57.2, -28)             # microbus
bed('quiet_room', 57.2, 64.0, -32)                 # government office
bed('cafe_ambience_busy', 99.7, 112.3, -32)        # the street at night
k = 6.46 / 6.7
cue('roulette', .15, -18, dur=1.85, fout=.2); cue('pop', 2.9, -20); cue('whoosh', 2.3, -24)
cue('counter', 3.4 * k, -22, dur=1.5, fout=.15); cue('notification_ping', 5.6 * k, -22); cue('whoosh', 6.3, -22)
cue('school_chime_bell', 10.7, -26, dur=2.0, fout=.5)
cue('wrong_buzzer', 15.85, -24)                    # no TV
cue('drum_hit_comedic', 19.95, -18)                # eighteen kids
cue('drum_hit_comedic', 29.75, -16)                # then you failed
cue('cash_register_a', 33.0, -22)
cue('pop', 35.7, -18); cue('badge_table_thud', 36.8, -18)   # 7,000 = 7,000
cue('car_brake_horn', 42.1, -24, dur=1.6, fout=.4)
cue('banknotes', 46.5, -24, dur=1.5, fout=.3)
cue('cash_counting_machine', 50.8, -26, dur=2.5, fout=.4)
cue('clock_tick', 59.7, -24, dur=1.6, fout=.3); cue('pop', 59.75, -20)
cue('roller_shutter_slam', 61.9, -20, dur=1.0, fout=.3)   # "come back tomorrow"
cue('cash_register_b', 69.8, -24)
cue('pop', 71.3, -18)
cue('glass_tap', 77.6, -22); cue('glass_tap', 84.3, -24)
cue('helicopter_distant', 95.0, -32, dur=1.6, fout=.5)    # the plane leaves (distant engine)
cue('phone_vibrate_text', 105.0, -22)
cue('glass_tap', 109.6, -24)
cue('pop', 112.35, -18)
for t in (10.6, 31.04, 64.08, 85.72, 97.3): cue('whoosh', t - .05, -26); cue('pop', t + .1, -24)
# ---- owner BGM "Streets Of Cairo" (2:00): ducked under the voice, louder in pauses, in after the wheel stops
bg = ld('bgm.mp3'); bg = np.pad(bg, ((0, max(0, N - len(bg))), (0, 0)))[:N] / rms(bg) * vr
mono = np.abs(nar.mean(1)); hop = 480
env = np.array([mono[i:i + hop].max() for i in range(0, N, hop)])
sp = np.clip(np.convolve((env > vr * .08).astype(np.float32), np.ones(50) / 50, 'same') * 1.6, 0, 1)
g = np.repeat(10 ** ((-13 - 7 * sp) / 20), hop)[:N]
tt = np.arange(N) / SR
g *= np.clip((tt - 1.8) / 1.5, .25, 1) * np.minimum(1, (END - tt) / 1.5)
out += bg * g[:, None]
mix = nar + out
mix *= np.minimum(1, (END - np.arange(N) / SR) / .8)[:, None]
m = (mix / max(1, np.abs(mix).max() / .9) * 32767).astype('<i2')
with wave.open('mix_egypt.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(m.tobytes())
print('ok')

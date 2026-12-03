# "Your life in Switzerland" reel sound: narration + the owner's own sound effects only (ElevenLabs library + the
# long-form's picks). No code-made sounds, no BGM (the owner makes it). Levels relative to the narration loudness.
import os, json, subprocess, wave, numpy as np
SR = 48000; END = 143.07; N = int(END * SR)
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
bed('quiet_room', 11.8, 18.8, -30)                 # the stairwell
bed('quiet_room', 18.8, 25.0, -32)
bed('cafe_ambience_busy', 28.3, 33.3, -30)
bed('crickets_night', 33.3, 43.9, -36)             # dead-quiet Sunday
bed('whisper_classroom', 43.9, 48.4, -30)
bed('harbor_fog_waves', 48.4, 54.4, -30)           # lakeside
bed('car_idle_night', 54.4, 66.2, -32)
bed('quiet_room', 69.1, 82.3, -32)                 # basement laundry
bed('quiet_room', 85.2, 92.3, -33)
bed('cafe_ambience_busy', 109.4, 117.5, -31)
bed('quiet_room', 118.8, 127.2, -33); bed('quiet_room', 127.3, 139.8, -33)
# ---- the opening wheel (globe frames played at 8.6/6.71 speed)
k = 6.71 / 8.6
cue('roulette', .15, -18, dur=1.85, fout=.2); cue('pop', 2.7, -20); cue('whoosh', 2.3, -24)
cue('counter', 3.4 * k, -22, dur=1.7, fout=.15); cue('notification_ping', 6.7 * k, -22); cue('whoosh', 6.55, -22)
# ---- story
cue('door_lock_click', 11.9, -22)                  # the door cracks open
cue('paper_glass', 16.6, -24, dur=1.0, fout=.3)    # the note
cue('pop', 21.4, -20); cue('paper_glass', 19.2, -24, dur=1.0, fout=.3)   # slid under the door
cue('drum_hit_comedic', 23.9, -18)                 # no signature
cue('pop', 25.1, -20)
cue('glass_rattle_shelf', 35.7, -24, dur=1.4, fout=.3)   # bottles in the bag
cue('wrong_buzzer', 38.9, -22)                     # "It's Sunday."
cue('glass_tap', 41.0, -18)
cue('school_chime_bell', 44.0, -26, dur=2.2, fout=.5)
cue('car_brake_horn', 57.0, -20, dur=2.0, fout=.4) # Aargau
cue('pop', 58.95, -18); cue('drum_hit_comedic', 62.5, -18)
cue('keys_door_unlock', 66.4, -22)
cue('badge_table_thud', 71.7, -22)                 # the slot
cue('footsteps_drag', 74.9, -28, dur=1.8, fout=.4) # sneaking in
cue('drum_hit_comedic', 76.85, -18); cue('pop', 76.85, -20)
cue('door_lock_click', 80.45, -22)
cue('cinematic_impact', 85.3, -24, dur=1.2, fout=.4)
cue('wrong_buzzer', 89.7, -22)                     # daycare?
cue('newspaper_fall', 92.5, -22)                   # the envelope
cue('pop', 96.7, -20)
cue('bar_grow', 108.2, -22); cue('bar_grow', 108.45, -22); cue('drum_hit_comedic', 108.9, -20)   # and said no
cue('cinematic_impact', 113.6, -24, dur=1.0, fout=.4)
cue('pop', 117.6, -20)
cue('metal_door_bang_alley', 119.0, -24, dur=1.2, fout=.4)    # the vault door
cue('glass_tap', 123.0, -18)                       # a glass of wine
cue('window_slide_open', 127.4, -28, dur=1.0, fout=.3)
cue('faucet_air', 131.3, -26, dur=1.5, fout=.4)    # the washing machine starts
cue('paper_glass', 136.7, -24, dur=1.0, fout=.3)
cue('pop', 139.85, -18)
for t in (18.8, 33.28, 43.92, 54.41, 66.25, 82.31, 92.3, 109.36, 118.77, 127.27): cue('whoosh', t - .05, -26); cue('pop', t + .1, -24)
mix = nar + out
mix *= np.minimum(1, (END - np.arange(N) / SR) / .8)[:, None]
m = (mix / max(1, np.abs(mix).max() / .9) * 32767).astype('<i2')
with wave.open('mix_swiss.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(m.tobytes())
print('ok')

# "Your life in Tokyo" reel sound: narration + the owner's own sound effects only (ElevenLabs library + the
# long-form's picks). No code-made sounds, no BGM (the owner makes it). Levels relative to the narration loudness.
import os, json, subprocess, wave, numpy as np
SR = 48000; END = 119.57; N = int(END * SR)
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
# ---- beds (J-cut, a little before the picture)
bed('train', 10.1, 12.9, -26)                       # the packed morning train
bed('quiet_room', 12.9, 25.2, -32)                  # hospital room
bed('whisper_classroom', 31.8, 38.6, -30)           # classroom
bed('rain_heavy_night', 45.2, 52.4, -25)            # rain outside the shop
bed('cafe_ambience_busy', 54.6, 63.9, -31)          # the shop and its line
bed('train', 72.4, 78.8, -26); bed('train', 111.6, 114.3, -27)
bed('quiet_room', 78.8, 92.3, -32); bed('quiet_room', 92.3, 106.4, -33)
bed('car_interior_driving', 106.4, 111.6, -30)      # the city bus
# ---- the opening wheel and the zoom
cue('roulette', .15, -18, dur=2.5, fout=.2)        # spin 1 stops on Japan (2.6 s)
cue('pop', 1.9, -20); cue('whoosh', 3.1, -24)
cue('counter', 3.45, -22, dur=1.45, fout=.15)      # the regions roulette lands on Kanto (4.85 s)
cue('notification_ping', 5.15, -22); cue('whoosh', 5.4, -22)   # Tokyo pin, zoom in
cue('counter', 7.96, -24, dur=1.1, fout=.2)          # 14,000,000 rolls up
# ---- story moments
cue('banknotes', 16.6, -22, dur=1.2, fout=.3); cue('counter', 16.8, -26, dur=1.1, fout=.2)
cue('bar_grow', 19.75, -22); cue('counter', 19.75, -26, dur=1.1, fout=.2)
cue('bar_grow', 21.15, -22); cue('counter', 21.1, -26, dur=1.1, fout=.2)
cue('badge_table_thud', 22.35, -16)                 # YOUR FAMILY PAYS stamp
cue('newspaper_fall', 23.45, -20)                   # the long bill spills out
cue('school_chime_bell', 25.4, -24, dur=2.6, fout=.6)
cue('students_run_hallway', 35.15, -24, dur=3.3, fout=.5)
cue('badge_table_thud', 39.9, -24)                  # the wallet hits the pavement
cue('notification_ping', 43.75, -22)                # money still inside
cue('drum_hit_comedic', 50.12, -16)                 # gone forever
cue('pop', 51.15, -22); cue('whoosh_fast', 52.45, -22)
cue('cash_register_b', 55.9, -24)
for t in (58.48, 59.6, 60.75): cue('pop', t, -18)   # one pop per icon card
cue('badge_table_thud', 62.55, -20)                 # the city-hall stamp
cue('pigeon_coo_flap', 64.3, -28, dur=3.0, fout=.6)
cue('whoosh_fast', 72.5, -20)                       # the train shoots off
cue('keys_door_unlock', 79.0, -22)
cue('cinematic_impact', 81.95, -20, dur=1.6, fout=.5)   # the bins rise like a boss
cue('turn_signal_click', 84.9, -18)                 # 1. cap
cue('paper_glass', 86.05, -22, dur=.9, fout=.2)     # 2. label
cue('faucet_air', 87.06, -22, dur=.7, fout=.2)      # 3. rinse
cue('drum_hit_comedic', 87.8, -16)                  # 4. crush
cue('crows_dawn', 88.7, -26, dur=3.4, fout=.6)      # the bag left with the crows
cue('screen_tap_refresh', 98.8, -22); cue('notification_ping', 99.6, -26)
cue('badge_table_thud', 102.55, -18)                # the name seal
cue('radio_squelch', 104.85, -24, dur=1.4, fout=.3) # the fax
cue('turn_signal_click', 107.0, -20)                # the pass on the reader
cue('cash_register_a', 108.8, -22)
cue('pop', 116.15, -18)
for t in (12.9, 25.2, 38.6, 54.6, 63.9, 78.8, 92.3, 98.6, 106.4): cue('whoosh', t - .05, -26)   # chapter cuts
for t in (12.95, 25.25, 38.65, 54.65, 63.95, 78.85, 92.35, 98.65, 106.45): cue('pop', t + .1, -24)  # AGE badge
mix = nar + out
mix *= np.minimum(1, (END - np.arange(N) / SR) / .8)[:, None]
m = (mix / max(1, np.abs(mix).max() / .9) * 32767).astype('<i2')
with wave.open('mix_tokyo.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(m.tobytes())
print('ok')

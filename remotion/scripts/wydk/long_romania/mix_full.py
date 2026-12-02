# Full-episode sound for "Stay or Leave?" (Romania long-form). Owner rules: no code-made sound effects (only the
# ElevenLabs files the owner generated), no BGM (the owner makes it). Levels per scripts/ia/RULES_ja.md:
# ambience about -28 dB under the voice, impacts about -10 dB, whooshes -18..-24 dB, a silence before Round 4.
# Ambience beds follow the scenes of the shot plan (by narration line); spot effects sit on the story moments.
import os, json, subprocess, wave, numpy as np
SR = 48000
T = json.load(open('/home/user/claude-shorts-/remotion/src/wydk/rolong_timeline.json')); L = T['lines']; END = T['end']; N = int(END * SR)
at = lambda i, off=0.0: L[i][0] + off
def ld(p):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
rms = lambda x: float(np.sqrt((x[np.abs(x).max(1) > 1e-4] ** 2).mean())) if np.any(np.abs(x) > 1e-4) else 1e-6
nar = np.pad(ld('/home/user/wydk/romania_long/narration_film.wav'), ((0, N), (0, 0)))[:N]; vr = rms(nar)
out = np.zeros((N, 2), np.float32); missing = set(); CACHE = {}
def cue(name, t, db, dur=None, fade_in=.0, fade_out=.06, loop=False):
    p = f'sfx/{name}.mp3'
    if not os.path.exists(p): missing.add(name); return
    if p not in CACHE: CACHE[p] = ld(p)
    x = CACHE[p]
    if dur and loop and len(x) < dur * SR:   # loop a bed with a short crossfade
        reps = int(dur * SR / len(x)) + 2; x = np.concatenate([x] * reps)
    if dur: x = x[:int(dur * SR)]
    n = len(x); e = np.ones(n, np.float32)
    if fade_in: e *= np.minimum(1, np.arange(n) / SR / fade_in)
    if fade_out: e *= np.minimum(1, (n - np.arange(n)) / SR / fade_out)
    x = x * e[:, None] / rms(x) * vr * 10 ** (db / 20)
    a = int(t * SR); b = min(N, a + n)
    if b > a: out[a:b] += x[:b - a]
def bed(name, a_line, b_line, db=-28, off_a=-.4, off_b=.3):
    a = at(a_line, off_a); b = at(b_line, off_b) if b_line < len(L) else END; cue(name, a, db, dur=b - a, fade_in=.6, fade_out=.8, loop=True)
# ---- ambience beds (J-cut: they start a little before the picture)
bed('quiet_room', 0, 2, -32)
bed('snow_village', 4, 6, -32)                 # the border at dawn
bed('snow_village', 15, 18, -28)               # Christmas Eve on the village street (and the summer memory)
bed('construction', 18, 19, -28)               # the Spanish building site
bed('train', 19, 20, -28)
bed('snow_village', 20, 21, -30)
bed('kitchen', 21, 28, -30)                    # the table, round 1
bed('kitchen', 32, 33, -32)
bed('quiet_room', 33, 34, -34)                 # hospital corridor
bed('quiet_room', 36, 37, -34)                 # Ioana's flat
bed('snow_village', 37, 39, -32)               # the big empty house
bed('quiet_room', 40, 46, -34)                 # round 4: quiet rooms at night
bed('kitchen', 47, 51, -30)
bed('construction', 52, 53, -30)               # Bucharest building site
bed('kitchen', 55, 56, -32)
bed('airport', 56, 57, -28)
bed('kitchen', 61, 63, -32)
bed('kitchen', 65, 66, -32)
bed('kitchen', 67, 69, -30)
# ---- spot effects on story moments
cue('coins', at(1, 2.2), -24, dur=1.6, fade_out=.8)                 # 4.6 million lands
cue('bus', at(9, .2), -20)                                          # the bus leaves the village
cue('coins', at(11, 1.0), -26, dur=1.8, fade_out=.8)                # money flows back
cue('car_door', at(15, 1.0), -18)                                   # Andrei steps out of the car
cue('coins', at(48, .6), -24, dur=2.0, fade_out=.8)                 # remittances on the map
cue('doorbell', at(51, .3), -16)                                    # the doorbell
cue('glasses', at(68, .4), -16)                                     # Merry Christmas toast
cue('roulette_end', at(72, 0) - .1, -20, dur=4.6, fade_out=.4)      # the closing wheel stops on Hungary
cue('whoosh', at(72, 0) + 4.9, -22)                                 # the fly-in to Hungary
cue('whoosh', 13.35, -22); cue('roulette', 13.45, -18, dur=2.4, fade_out=.3); cue('whoosh', 15.0, -22)
for i in (21, 26, 34, 47, 55, 62, 65): cue('whoosh', at(i, -1.3), -24)   # round titles
for i, off in ((25, 4.5), (33, 9.5), (54, 2.0), (61, 4.0)): cue('pop', at(i, off), -18)  # points on the scoreboard
# three different sounds (owner 2026-12-02): numbers rolling up = 'counter', bars growing = 'bar_grow', icons lighting = 'icon_on' (one per icon)
G = json.load(open('gtimes.json'))
COUNT = {'births': [(.5, 1.2), (1.5, 1.4)], 'minwage': [(1.0, .9)], 'payslip': [(.4, 1.2)], 'recap': [(1.3, 1.2)]}
BARS = {'pay2008': [.35, .7], 'twist': [.5, 1.1], 'pay66': [.35, .7], 'minwage': [.4, 1.2], 'ratio': [.4, 1.3], 'doctors': [.35, .7],
        'crowded': [.35], 'mortgage': [.35, .7], 'kids': [.35, .7], 'mapRemit': [1.8, 2.1]}
ICONS = {'grads': (5, G['grads'][1]), 'nine': (9, G['nine'][1]), 'homes': (93, G['homes'][1])}   # (icons that light, shot length)
for g, hits in COUNT.items():
    for off, d in hits: cue('counter', G[g][0] + off, -24, dur=d, fade_out=.25)
for g, offs in BARS.items():
    for off in offs: cue('bar_grow', G[g][0] + off, -22)
def ez(u): return 3 * u * u * (1 - u) * .0 + u * u * (3 - 2 * u)   # close to the on-screen ease
for g, (hi, d) in ICONS.items():
    span = min(2.2, d * .45); step = 1 if hi <= 12 else 6            # the 93 houses: one tick for every 6 houses
    for j in range(0, hi, step):
        u = next((x / 200 for x in range(201) if hi * ez(x / 200) >= j + 1), 1.0)
        cue('icon_on', G[g][0] + .6 + u * span, -26 if hi > 12 else -22)
cue('whoosh', G['payslip'][0] + 1.85, -18)          # the BEFORE TAX stamp
for g in ('map2002', 'map2007', 'map2014', 'mapDoctors', 'mapMoney', 'mapSpain', 'mapGermany', 'mapRemit', 'mapNepal', 'mapInflow', 'mapReturn'):
    cue('whoosh', G[g][0] - .05, -26)                # maps slide in
# story foley from the owner's ElevenLabs library (claude-shorts-/assets/sfx/elevenlabs)
cue('envelope', G['gate2'][0] + .1, -22)            # Grandma opens the envelope
cue('cash', G['minwage'][0] + 2.2, -20)             # €825 lands
cue('banknotes', G['payslip'][0] + .2, -24, dur=1.2, fade_out=.3)
cue('banknotes', G['table_phone'][0] + .3, -26, dur=1.0, fade_out=.3)   # "my money built something"
cue('phone', G['gma1'][0] + .3, -24)                # the video call with the parents
cue('phone', G['gma3'][0] + .3, -26)                # hearts on WhatsApp
for k_ in ('street2', 'spain2', 'table_boxes', 'table_atm', 'shop2'):  # a few of the big cartoon reactions get a soft hit
    cue('impact', G[k_][0] + .05, -22, dur=1.2, fade_out=.4)
cue('rev_cymbal', at(39, -3.9), -24, dur=2.9)       # swells into the silence before Round 4
for k_ in ('scoreIntro', 'nopoint', 'scoreFinal'): cue('pop', G[k_][0] + .15, -20)
# round 4: everything stops for the title (silence), then the quiet room comes back
r4a, r4b = int(at(39, -1.0) * SR), int(at(39, .2) * SR); out[r4a:r4b] *= 0
mix = nar + out
mix *= np.minimum(1, (END - np.arange(N) / SR) / .8)[:, None]
m = (mix / max(1, np.abs(mix).max() / .9) * 32767).astype('<i2')
# cold open (reviewer 2026-12-02): the Andrei/Ioana car moment plays first, then a whoosh into the episode from the top
ta, tb = L[15][0] - .12, L[17][0] - .12; A_, B_ = int(ta * SR), int(tb * SR)
tease = mix[A_:B_].copy(); tease *= np.minimum(1, (len(tease) - np.arange(len(tease))) / SR / .25)[:, None]
mix = np.concatenate([tease, mix]); out2 = np.zeros_like(mix); CUE_T = len(tease) / SR
wh = CACHE.get('sfx/whoosh.mp3')
if wh is not None:
    x = wh / rms(wh) * vr * 10 ** (-20 / 20); a = int((CUE_T - .25) * SR); mix[a:a + len(x)] += x[:len(mix) - a]
m = (mix / max(1, np.abs(mix).max() / .9) * 32767).astype('<i2')
with wave.open('mix_full.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(m.tobytes())
print('missing (not yet generated):', sorted(missing))

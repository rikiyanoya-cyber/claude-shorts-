# Sound of the samurai long-form: the owner's 11 narration files on the timeline + a few owner-made ElevenLabs effects that belong
# to what is seen (doors, coins, paper, stamps, counters). No BGM (the owner makes it). Out: -14 LUFS, true peak <= -1.5 dB.
import subprocess, json, re, numpy as np, wave
SR = 48000; V = '/home/user/wydk/longform/samurai/voice/'; T = json.load(open('/home/user/claude-shorts-/remotion/src/wydk/samurai_tl.json')); N = int(T['end'] * SR)
def ld(p, af=None): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, *(['-af', af] if af else []), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
rms = lambda x: float(np.sqrt((x[np.abs(x).max(1) > 1e-3] ** 2).mean()))
nar = np.zeros((N, 2), np.float32)
for i, c in enumerate(T['ch'], 1): x = ld(V + f'n{i:02d}.mp3'); a = int(c * SR); nar[a:a + len(x)] += x[:N - a]
vr = rms(nar); E = '/home/user/claude-shorts-/assets/sfx/elevenlabs/'; L = '/home/user/wydk/long30/sfx/'; C = []
def cue(t, f, db, d=None, ss=0, fo=.12): C.append((t, f, db, d, ss, fo))
sh = {}; [sh.setdefault((s['n'], s['id']), s['a']) for s in T['shots']]; w = lambda r, i, sc: sh[(r, sc)] + T['w'][str(r)][str(i)]
for c in T['ch'][1:]: cue(c - .85, E + 'shed_door_slide.mp3', -13, 1.25)
cue(sh[(2, 'flash')] + .15, E + 'whoosh_fast.mp3', -10, .9); cue([s for s in T['shots'] if s['m'] == 'bw'][0]['a'] + .28, E + 'badge_table_thud.mp3', -9, .8); cue(sh[(10, 'title')] + 1.72, L + 'impact.mp3', -11, 1.8, 0, .6)
cue(sh[(17, 'lords')] + 1.2, L + 'pop.mp3', -16); cue(sh[(17, 'lords')] + 3.0, L + 'counter.mp3', -20, 2.0, 0, .3)
for i in range(4): cue(sh[(50, 'bill')] + 1.4 + .42 * i, L + 'icon_on.mp3', -18)
cue(sh[(50, 'bill')] + .2, L + 'whoosh.mp3', -20); cue(w(50, 6, 'bill'), L + 'cash.mp3', -14)
for i in range(3): cue(sh[(51, 'ryo')] + .6 + .22 * i, L + 'coins.mp3', -17, .4)
cue(sh[(57, 'eldest')] + 1.95, L + 'counter.mp3', -21, 1.3, 0, .3); cue(sh[(72, 'debt')] + .3, L + 'coins.mp3', -18, .8, 0, .3); cue(sh[(72, 'debt')] + 1.6, L + 'coins.mp3', -16, 1.9, .8, .5)
cue(sh[(74, 'sale')] + .1, L + 'whoosh.mp3', -20); cue(sh[(74, 'sale')] + .95, L + 'whoosh.mp3', -20); cue(w(74, 3, 'sale'), L + 'counter.mp3', -20, .8, 0, .2)
for a in (2.95, 3.75): cue(sh[(74, 'sale')] + a, L + 'pop.mp3', -15)
cue(w(85, 14, 'diary') - .7, L + 'counter.mp3', -19, 1.7, 0, .2); cue(sh[(85, 'diary')], E + 'photo_slide_table.mp3', -18, 1); cue(w(85, 24, 'diary'), E + 'badge_table_thud.mp3', -12, .8)
cue(sh[(89, 'rice')] + 1.72, L + 'whoosh.mp3', -18); cue(sh[(92, 'ledger')], E + 'photo_slide_table.mp3', -18, 1); cue(sh[(92, 'ledger')] + .1, L + 'counter.mp3', -21, .9, 0, .2)
d1 = sh[(101, 'docs1')]; a7 = w(101, 7, 'docs1') - .1
for t in (d1, a7, sh[(102, 'docs2')], sh[(103, 'docs3')]): cue(max(0, t), E + 'photo_slide_table.mp3', -16, .9)
for t in (w(101, 6, 'docs1') - .08, w(101, 11, 'docs1'), sh[(102, 'docs2')] + .77, sh[(103, 'docs3')] + .34, sh[(92, 'ledger')] + 3.02): cue(t, E + 'badge_table_thud.mp3', -10, .8)
for t, d in ((.65, .8), (2.9, 1.2)): cue(sh[(107, 'coins')] + t, L + 'coins.mp3', -17, d, 0, .25)
cue(sh[(30, '030a')], E + 'crickets_night.mp3', -27, 5.6, 0, 1.2); cue(sh[(94, '094b')], E + 'rain_heavy_night.mp3', -26, 4.2, 0, 1.0)
fx = np.zeros((N, 2), np.float32)
for t, f, db, d, ss, fo in C:
    x = ld(f)[int(ss * SR):]; on = np.argmax(np.abs(x).max(1) > .04 * np.abs(x).max()); x = x[max(0, on - 240):]; x = x[:int(d * SR)] if d else x; n = len(x); e = np.minimum(1, (n - np.arange(n)) / SR / fo) * np.minimum(1, np.arange(n) / 200)
    x = x * e[:, None] / rms(x) * vr * 10 ** (db / 20); a = int(t * SR); b = min(N, a + n); fx[a:b] += x[:b - a]
mix = nar + fx; wave_ = '/home/user/wydk/longform/samurai/out/'; import os; os.makedirs(wave_, exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'pcm_f32le', wave_ + 'raw.wav'], input=mix.astype('<f4').tobytes(), check=True)
def meas(p, af=''): s = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', (af + ',' if af else '') + 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary')[-1]; return float(re.search(r'I:\s+(-?[\d.]+)', s)[1]), float(re.search(r'Peak:\s+(-?[\d.]+)', s)[1])
comp = 'highpass=f=60,acompressor=threshold=-26dB:ratio=3:attack=4:release=120:knee=6'; g = -14 - meas(wave_ + 'raw.wav', comp)[0]
for _ in range(4):
    af = f'{comp},volume={g:.2f}dB,aresample=192000,alimiter=limit=0.80:attack=2:release=60:level=0,aresample=48000'; i, p = meas(wave_ + 'raw.wav', af); print('gain', round(g, 2), 'LUFS', i, 'TP', p)
    if abs(i + 14) < .15: break
    g += -14 - i
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wave_ + 'raw.wav', '-af', af, '-ar', '48000', '-c:a', 'pcm_s16le', wave_ + 'mix.wav'], check=True); print(len(C), 'cues', meas(wave_ + 'mix.wav'))

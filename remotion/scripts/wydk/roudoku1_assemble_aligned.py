# Re-assembly driven by ElevenLabs forced alignment: every voice file is aligned to exactly the sentences it holds,
# chapter gaps are inserted where the alignment says a chapter title starts, and captions use the aligned timings.
import json, subprocess, re, os, numpy as np, wave
SR = 48000
S = json.load(open('order.json')); F = {k: f for k, f, c in S}
T = {}
for l in open('texts.txt', encoding='utf-8'):
    if '|' in l: k, *s = l.rstrip('\n').split('|'); T[k] = s
# files and the (block, sentence) lists they hold, in script order
G = []
for k, f, ch in S:
    if k == '51b': continue
    if k == '50-51a': sents = [('50', s) for s in T['50-51a'][:5]] + [('51', s) for s in T['50-51a'][5:]] + [('51', s) for s in T['51b']]
    elif k == '52': sents = [('52', s) for s in T['52'][2:]]
    elif k in ('26-27', '41-42'): sents = [(b, s) for b in k.split('-') for s in T[b]]
    elif k == '11-12': sents = [('11', s) for s in T[k]]
    else: sents = [(k, s) for s in T[k]]
    G.append((k, f, ch, sents))
# the PR intro sits in the file listed as 51b
i51 = [i for i, g in enumerate(G) if g[0] == '52'][0]
G.insert(i51, ('52a', F['51b'], 1, [('52', s) for s in T['52'][:2]]))
G[i51 + 1] = ('52b', G[i51 + 1][1], 0, G[i51 + 1][3])
def load(p):
    x = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).copy()
    lu = float(re.search(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr.split('Summary')[-1]).group(1))
    x = x * 10 ** ((-20 - lu) / 20); idx = np.where(np.abs(x) > 10 ** (-45 / 20))[0]
    return x[max(0, idx[0] - int(.05 * SR)):min(len(x), idx[-1] + int(.15 * SR))]
def align(x, txt, key):
    out = f'fa2/{key}.json'
    if not os.path.exists(out):
        p = f'fa2/{key}.wav'
        with wave.open(p, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
        r = subprocess.run(['curl','-sS','--max-time','300','-o',out,'-w','%{http_code}','https://api.elevenlabs.io/v1/forced-alignment','-F',f'file=@{p}','--form-string',f'text={txt}'],capture_output=True,text=True)
        assert r.stdout == '200', (key, r.stdout)
    return json.load(open(out))
os.makedirs('fa2', exist_ok=True)
clips = []; caps = []; chaps = []; blockstart = {}; t = 1.0; first = True
for key, f, ch, sents in G:
    x = load(f); txt = ''.join(s for b, s in sents); d = align(x, txt, key); C = d['characters']
    # sentence spans in this file
    spans = []; pos = 0
    for b, s in sents:
        n = len(s); seg = C[pos:pos + n]; pos += n
        P = set('「」『』…、。？！　 ')   # quote marks and ellipses take the preceding pause's time; time the caption by its first spoken character
        sp = [c for c in seg if c['text'] not in P] or seg
        spans.append((b, s, sp[0]['start'], max(c['end'] for c in sp)))
    t += 0 if first else (2.5 if ch else .6); first = False
    # chapter titles inside a merged file get a 2 s gap before them
    cuts = [sp[2] - .35 for j, sp in enumerate(spans) if j > 0 and sp[1].startswith('第')]
    pieces = []; a = 0
    for c in cuts: pieces.append((a, c)); a = c
    pieces.append((a, len(x) / SR))
    shift = []
    for j, (pa, pb) in enumerate(pieces):
        if j: t += 2.0
        clips.append((t, x[int(pa * SR):int(pb * SR)])); shift.append((pa, pb, t - pa)); t += pb - pa
    def at(s):
        for pa, pb, sh in shift:
            if pa - 1e-6 <= s <= pb + 1e-6: return s + sh
        return s + shift[-1][2]
    for b, s, sa, sb in spans:
        rec = {'a': round(at(sa), 2), 'b': round(at(sb), 2), 't': s, 'blk': b}
        (chaps if s.startswith('第') else caps).append(rec)
        blockstart.setdefault(b, at(sa))
    print(key, round(d.get('loss', -1), 2), flush=True)
END = t + 2.0; N = int(END * SR); y = np.zeros(N, np.float32)
for a, x in clips: i = int(a * SR); y[i:i + len(x)] += x
m = (np.stack([y, y], 1) / max(1, np.abs(y).max() / .9) * 32767).astype('<i2')
with wave.open('narration.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(m.tobytes())
# captions end where the next one starts if the gap is short (keeps lines on screen while reading)
for i in range(len(caps) - 1):
    if caps[i + 1]['a'] - caps[i]['b'] < .8: caps[i]['b'] = caps[i + 1]['a'] - .05
json.dump({'end': round(END, 2), 'caps': caps, 'chapters': chaps, 'blockstart': blockstart}, open('aligned.json', 'w'), ensure_ascii=False, indent=0)
print('END', round(END, 1), len(caps))

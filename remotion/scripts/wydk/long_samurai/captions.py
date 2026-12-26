# English captions: one line each (max 50 letters), cut at punctuation or before small joining words, timed to the spoken words.
# Adds "caps" to samurai_tl.json and writes the same lines as an .srt
import json, re
D = '/home/user/claude-shorts-/remotion/src/wydk/samurai_tl.json'; T = json.load(open('/home/user/wydk/longform/samurai/tl.json')); t = json.load(open(D)); MAX = 50
SOFT = {'and', 'but', 'or', 'because', 'that', 'which', 'who', 'when', 'while', 'if', 'so', 'then', 'for', 'to', 'in', 'on', 'at', 'with', 'from', 'by', 'of', 'into', 'until', 'before', 'after', 'as', 'than'}
STICK = {'a', 'an', 'the', 'your', 'his', 'her', 'their', 'its', 'my', 'no', 'of', 'to', 'in', 'on', 'at', 'for', 'with', 'by', 'from', 'and', 'or', 'but', 'is', 'was', 'were', 'are', 'you', 'they', 'he', 'she', 'it', 'one', 'two', 'three', 'five', 'about', 'every', 'this', 'that'}
END = lambda w: bool(re.search(r'[.!?]$', w))
low = lambda w: re.sub(r"[^a-z']", '', w.lower()); C = []
def cost(W, i, j):   # words i..j-1 on one line
    s = ' '.join(w[0] for w in W[i:j]); d = W[j - 1][2] - W[i][1]
    if len(s) > MAX: return 1e6
    c = ((40 - len(s)) / 16) ** 2 if len(s) < 40 else 0
    if d < .9: c += 6 * (.9 - d) + 1
    if j < len(W):
        e = W[j - 1][0]; c += 0 if re.search(r'[.!?]["”]?$', e) else .5 if re.search(r'[,:;—–]["”]?$', e) else 2.2 if low(W[j][0]) in SOFT and low(W[min(j + 1, len(W) - 1)][0]) != 'is' else 5
        if low(e) in STICK and not re.search(r'[,.:;!?]$', e): c += 6
    if any(re.search(r'[.!?]["”]?$', w[0]) for w in W[i:j - 1]): c += 1.2 if (i == 0 or END(W[i - 1][0])) and END(W[j - 1][0]) else 4
    return c + 1.0
for r in T['rows']:
    W = r['w']; n = len(W); B = [0] + [1e9] * n; P = [0] * (n + 1)
    for j in range(1, n + 1):
        for i in range(max(0, j - 16), j):
            c = B[i] + cost(W, i, j)
            if c < B[j]: B[j], P[j] = c, i
    j = n; L = []
    while j: L.append((P[j], j)); j = P[j]
    for i, j in L[::-1]: C.append(dict(a=round(W[i][1] - .06, 3), b=W[j - 1][2] + .45, t=' '.join(w[0] for w in W[i:j])))
for x, y in zip(C, C[1:]): x['b'] = y['a'] if y['a'] - x['b'] < .35 else x['b']
for x in C: x['b'] = round(x['b'], 3)
C[0]['a'] = max(0, C[0]['a']); t['caps'] = C; json.dump(t, open(D, 'w'), ensure_ascii=False)
f = lambda s: f'{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{int(s % 60):02d},{int(round(s % 1 * 1000)) % 1000:03d}'
open('/home/user/wydk/longform/samurai/out/captions_en.srt', 'w').write('\n'.join(f"{k}\n{f(c['a'])} --> {f(c['b'])}\n{c['t']}\n" for k, c in enumerate(C, 1)))
if __name__ == '__main__': print(len(C), 'max', max(len(c['t']) for c in C), 'shortest', min(round(c['b'] - c['a'], 2) for c in C)); print('\n'.join(f"{c['a']:.1f} {c['b'] - c['a']:.1f} {c['t']}" for c in C))

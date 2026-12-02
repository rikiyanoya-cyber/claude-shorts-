# Long-form (multi-voice) assembly WITHOUT a speech recogniser: each voice was generated as one file holding all its
# lines in script order, separated by pauses. For every file we find the silent gaps and pick the n-1 cut gaps that make
# the line lengths best match the text lengths (dynamic programming), then lay all lines out in script order.
# usage: python3 long_align_silence.py <work dir>   (needs lines.txt "SPK|text" and in/N1,N2,A,I,VM,VF .mp3)
# writes narration_all.wav (48 kHz stereo, every voice at the same loudness) and timeline.json
import sys, re, json, subprocess, wave, numpy as np
WD = sys.argv[1]; SR = 48000
L = [l.rstrip("\n").split("|", 1) for l in open(f"{WD}/lines.txt", encoding="utf-8") if l.strip()]
def load(p):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                                     capture_output=True, check=True).stdout, np.float32).copy()
    lu = float(re.search(r"I:\s+(-?[\d.]+) LUFS", subprocess.run(["ffmpeg", "-hide_banner", "-i", p, "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True).stderr.split("Summary")[-1]).group(1))
    return x * 10 ** ((-23 - lu) / 20)          # every voice to -23 LUFS
def gaps(x, thr_db=-42, min_len=.16):
    hop = 240; e = np.sqrt(np.convolve(x * x, np.ones(hop) / hop, "same"))[::hop]; q = e < 10 ** (thr_db / 20)
    out = []; s = None
    for i, v in enumerate(q):
        if v and s is None: s = i
        if (not v or i == len(q) - 1) and s is not None:
            if (i - s) * hop / SR >= min_len: out.append((s * hop / SR, i * hop / SR))
            s = None
    return out
def weight(txt):   # rough spoken length: letters + extra for pauses at punctuation
    return len(re.sub(r"[^A-Za-z0-9]", "", txt)) + 6 * len(re.findall(r"[.?!:]", txt)) + 9 * txt.count("...")
# line lengths (s) measured with speech recognition on 2026-12-01 for this exact recording; used as the target when present
PRIOR = {0:7.46,1:4.06,2:3.46,3:8.45,4:6.21,5:9.03,6:9.03,7:4.51,8:9.81,9:3.09,10:7.82,11:6.28,12:12.38,13:7.21,14:5.76,15:6.96,17:6.86,18:8.53,19:3.72,20:6.79,
 23:6.92,24:6.76,25:8.50,30:2.60,31:7.29,32:5.89,33:13.37,35:7.41,36:6.20,38:5.00,39:3.10,40:5.21,41:11.69,42:5.38,43:13.72,44:5.66,46:1.43,48:9.41,51:3.47,
 52:9.25,53:9.10,54:4.53,55:2.95,56:9.55,61:6.18,62:9.46,64:6.37,65:4.15,66:12.54,69:8.58,70:3.95,71:3.71,72:5.82,21:2.86,26:1.18,29:1.81,47:1.67,49:2.12,68:1.21,
 16:3.20,22:3.70,27:1.49,28:2.02,34:2.07,50:1.61,67:2.19,37:4.69,57:8.94,59:3.92,45:7.44,58:5.33,60:4.54,63:7.01}
def split(x, texts, ids=None):
    G = [g for g in gaps(x) if g[0] > .2 and g[1] < len(x) / SR - .2]
    n = len(texts); w = np.array([weight(t) for t in texts], float); dur = len(x) / SR
    rate = dur / w.sum()
    if ids and all(i in PRIOR for i in ids): w = np.array([PRIOR[i] for i in ids]); rate = dur / w.sum()
    # dp over candidate gaps (in time order): choose n-1 of them
    cand = [(a + b) / 2 for a, b in G]; glen = [b - a for a, b in G]
    INF = 1e18; m = len(cand)
    best = [[INF] * (m + 1) for _ in range(n)]; prv = [[-1] * (m + 1) for _ in range(n)]
    pos = [0.0] + cand
    def cost(seg, k, gl): return ((seg - w[k] * rate) / (w[k] * rate)) ** 2 - .15 * min(gl, 1.0)
    for j in range(1, m + 1): best[0][j] = cost(pos[j], 0, glen[j - 1])
    for k in range(1, n - 1):
        for j in range(k + 1, m + 1):
            for i in range(k, j):
                c = best[k - 1][i] + cost(pos[j] - pos[i], k, glen[j - 1])
                if c < best[k][j]: best[k][j], prv[k][j] = c, i
    if n == 1: cuts = []
    else:
        endc = [(best[n - 2][j] + cost(dur - pos[j], n - 1, 1.0), j) for j in range(n - 1, m + 1)]
        _, j = min(endc); cuts = []; k = n - 2
        while k >= 0: cuts.append(pos[j]); j = prv[k][j]; k -= 1
        cuts = cuts[::-1]
    edges = [0.0] + cuts + [dur]; segs = []
    for a, b in zip(edges, edges[1:]):
        s = x[int(a * SR):int(b * SR)]; nz = np.where(np.abs(s) > 10 ** (-45 / 20))[0]
        segs.append(s[max(0, nz[0] - 240):nz[-1] + 2400] if len(nz) else s)
    return segs
FILES = {"N": ["N1", "N2"], "A": ["A"], "I": ["I"], "VM": ["VM"], "VF": ["VF"]}
segs = {}
for spk, files in FILES.items():
    idx = [i for i, (k, _) in enumerate(L) if k == spk]
    groups = [idx] if spk != "N" else (lambda c: [idx[:c], idx[c:]])(next(j for j, i in enumerate(idx) if L[i][1].startswith("So does almost everyone")))
    for fn, grp in zip(files, groups):
        for li, s in zip(grp, split(load(f"{WD}/in/{fn}.mp3"), [L[i][1] for i in grp], grp)):
            segs[li] = s; print(f"{fn} {li:2d} {len(s)/SR:5.2f}s  {L[li][1][:55]}")
out = []; tl = []; t = 1.0
for i, (k, txt) in enumerate(L):
    if i: t += .45 if L[i - 1][0] == k else .35
    s = segs[i]; tl.append({"i": i, "spk": k, "t0": round(t, 3), "t1": round(t + len(s) / SR, 3), "text": txt}); out.append((t, s)); t += len(s) / SR
N = int((t + 1.0) * SR); mix = np.zeros(N, np.float32)
for t0, s in out: a = int(t0 * SR); mix[a:a + len(s)] += s
m = (np.repeat(mix[:, None], 2, 1) / max(1, np.abs(mix).max() / .95) * 32767).astype("<i2")
with wave.open(f"{WD}/narration_all.wav", "wb") as wv: wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes(m.tobytes())
json.dump(tl, open(f"{WD}/timeline.json", "w"), ensure_ascii=False, indent=1); print("total", round(N / SR, 2))

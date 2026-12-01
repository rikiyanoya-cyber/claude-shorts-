# Long-form (multi-voice) assembly: each voice was generated as one file holding all its lines in script order.
# 1) align each voice file to its expected lines (ASR words + difflib), 2) cut each line at the quiet before it,
# 3) lay all lines in script order with a gap, 4) write the assembled narration + a timing json.
# usage: python3 long_align.py <work dir>   (needs lines.txt "SPK|text", in/<file>.mp3 and in/<file>.json)
import sys, re, json, difflib, subprocess, numpy as np, soundfile as sf
WD = sys.argv[1]; SR = 48000
FILES = {"N": ["N1", "N2"], "A": ["A"], "I": ["I"], "VM": ["VM"], "VF": ["VF"]}
L = [l.rstrip("\n").split("|", 1) for l in open(f"{WD}/lines.txt") if l.strip()]
tok = lambda s: re.sub(r"[^a-z ]", " ", s.lower().replace("'", "")).split()
def norm_asr(w): return re.sub(r"[^a-z]", "", w.lower())
ld = lambda p: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).copy()
segs = {}   # line index -> (audio array)
for spk, files in FILES.items():
    idx = [i for i, (k, _) in enumerate(L) if k == spk]
    # split the speaker's lines across its files in order: N1 holds the first lines up to "So does almost everyone"
    if spk == "N":
        cut = next(j for j, i in enumerate(idx) if L[i][1].startswith("So does almost everyone"))
        groups = [idx[:cut], idx[cut:]]
    else: groups = [idx]
    for fn, grp in zip(files, groups):
        x = ld(f"{WD}/in/{fn}.mp3")
        lu = float(re.search(r"I:\s+(-?[\d.]+) LUFS", subprocess.run(["ffmpeg", "-hide_banner", "-i", f"{WD}/in/{fn}.mp3", "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr.split("Summary")[-1]).group(1))
        x = x * 10 ** ((-23 - lu) / 20)   # every voice to the same loudness (the men's quote voice came in 6 dB quieter)
        W = json.load(open(f"{WD}/in/{fn}.json"))
        aw = [norm_asr(w) for t, w in W]; at = [t for t, w in W]
        # expected token stream with line boundaries; ASR splits words ("TO DAY"), so compare on joined letters per char
        exp = []; owner = []
        for li in grp:
            for tk in tok(L[li][1]): exp.append(tk); owner.append(li)
        ea = "".join(exp); aa = "".join(aw)
        epos = np.cumsum([0] + [len(t) for t in exp])   # char start of each expected token
        apos = np.cumsum([0] + [len(t) for t in aw])
        sm = difflib.SequenceMatcher(None, ea, aa, autojunk=False)
        cmap = {}
        for a, b, n in sm.get_matching_blocks():
            for k in range(n): cmap[a + k] = b + k
        starts = []
        for li in grp:
            j = owner.index(li); c = epos[j]
            cc = next((cmap[c + d] for d in range(0, 40) if c + d in cmap), None)
            wi = int(np.searchsorted(apos, cc, side="right") - 1) if cc is not None else None
            starts.append(at[wi] if wi is not None else None)
        # cut points: the middle of the silent gap (>= .18 s below -42 dB) closest to each aligned line start
        env = np.convolve(np.abs(x), np.ones(960) / 960, "same"); q = env < 10 ** (-42 / 20)
        gaps = []; k0 = None
        for k_ in range(0, len(q), 240):
            if q[k_] and k0 is None: k0 = k_
            elif not q[k_] and k0 is not None:
                if k_ - k0 >= .18 * SR: gaps.append((k0, k_))
                k0 = None
        cuts = [0]
        for s_ in starts[1:]:
            c = int(s_ * SR); g = min(gaps, key=lambda g: abs((g[0] + g[1]) / 2 - c)) if gaps else (c, c)
            cuts.append((g[0] + g[1]) // 2)
        cuts.append(len(x))
        for k, li in enumerate(grp):
            seg = x[cuts[k]:cuts[k + 1]]
            nz = np.where(np.abs(seg) > 10 ** (-45 / 20))[0]   # trim silence at both ends
            seg = seg[max(0, nz[0] - 240):nz[-1] + 2400] if len(nz) else seg
            segs[li] = seg
            print(f"{fn} line {li:2d} {len(seg)/SR:5.2f}s  {L[li][1][:50]}")
GAP = {"same": .45, "turn": .35, "beat": .9}
out = []; tl = []; t = 1.0
for i, (k, txt) in enumerate(L):
    if i: t += GAP["same"] if L[i - 1][0] == k else GAP["turn"]
    s = segs[i]; tl.append({"i": i, "spk": k, "t0": round(t, 3), "t1": round(t + len(s) / SR, 3), "text": txt})
    out.append((t, s)); t += len(s) / SR
N = int((t + 1.0) * SR); mix = np.zeros(N, np.float32)
for t0, s in out: a = int(t0 * SR); mix[a:a + len(s)] += s
sf.write(f"{WD}/narration_all.wav", mix, SR); json.dump(tl, open(f"{WD}/timeline.json", "w"), ensure_ascii=False, indent=1)
print("total", round(N / SR, 2))

# adds the frame counts and label positions of the Blender scenes to samurai_tl.json (run after plan.py)
import json, re, os
D = '/home/user/claude-shorts-/remotion/src/wydk/samurai_tl.json'; R = '/home/user/wydk/longform/samurai/r3d/'; t = json.load(open(D)); src = open(os.path.dirname(os.path.abspath(__file__)) + '/scenes.py').read()
F = {}
for s in ('title', 'flash', 'bill', 'ryo', 'debt', 'coins', 'swords', 'brush', 'lords', 'line', 'eldest', 'walk', 'rice', 'dim', 'sale'):
    b = src[src.index('def %s():' % s):]; F[s] = int(re.search(r'anim\(\w\); return (\d+)', b)[1])
t['frames'] = F; t['pos'] = {s: json.load(open(R + s + '.json')) for s in F if os.path.exists(R + s + '.json')}; json.dump(t, open(D, 'w'), ensure_ascii=False); print(F, sum(F.values()), list(t['pos']))

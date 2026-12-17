# Brisbane reel timeline: English captions (English is the official language, so no second line), shots, ages, cards.
import json, re
w = [x for x in json.load(open('voice/align_v1.json'))['words'] if x['text'].strip()]
caps = []; cur = []; st = None
for x in w:
    if st is None: st = x['start']
    cur.append(x['text'])
    if re.search(r'[.?!:]"?$', x['text']) or x['text'].endswith('...'):
        caps.append({'a': round(st, 2), 'b': round(x['end'], 2), 'en': ' '.join(cur), 'de': ''}); cur = []; st = None
for i, c in enumerate(caps[:-1]): c['b'] = round(min(caps[i + 1]['a'] - .02, c['b'] + .6), 2)
END = round(w[-1]['end'] + 1.6, 2); caps[-1]['b'] = END
SH = json.load(open('shots.json'))
S = {x[0]: x[1] for x in SH}; S['B00'] = 0
A = [('B01', 0), ('B03', 6), ('B07', 11), ('B10', 17), ('B13', 26), ('B15', 32), ('B17', 38), ('B20', 45), ('B23', 52), ('B25', 74)]
AGES = [[S[k], n] for k, n in A]
CARDS = [
 dict(a=16.1, b=17.65, kind='c2', title='SUMMER SUNRISE', l1='4:46 AM', c='AMBER', s=130, y=540),
 dict(a=37.0, b=40.2, kind='num', title='MUD ARMY · 2011 FLOOD', fr=0, to=55000, dec=0, pre='', suf='+', c='AMBER', s=130, d=1.2, y=540),
 dict(a=45.6, b=48.8, kind='c2', title='JACARANDA SEASON', l1='OCT – NOV', c='AMBER', s=120),
 dict(a=57.4, b=59.9, kind='c2', title='STREETS BEACH ENTRY', l1='$0', c='SAGE', s=150, y=610),
 dict(a=61.8, b=63.55, kind='c2', title='STATE OF ORIGIN', l1='QLD vs NSW', c='BRICK', s=110),
]
D = {r[0]: r[6] for r in SH}
TRIM = {'B06': [0, 4.6], 'B22': [0, 4.6]}
VIDS = {k: {'src': f'brisbane/vid/{k}_h.mp4', 'trim': TRIM.get(k, [0, 5.04]), 'dur': D[k]} for k in
        ['B01', 'B02', 'B04', 'B06', 'B08', 'B10', 'B14', 'B16', 'B17', 'B20', 'B22', 'B24', 'B26']}
json.dump({'end': END, 'ages': AGES, 'age_end': S['B27'], 'endcard': 108.9, 'title': [3.4, 5.45],
           'cards': CARDS, 'caps': caps, 'shots': [{'a': a, 'k': k} for k, a in sorted(S.items(), key=lambda x: x[1])], 'vids': VIDS},
          open('/home/user/claude-shorts-/remotion/src/wydk/brisbane_timeline.json', 'w'), ensure_ascii=False, indent=1)
print(len(caps), len(S), END)

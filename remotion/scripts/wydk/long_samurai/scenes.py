# The showpiece scenes of "Your Life as a Samurai". usage: python scenes.py <scene> [first last step] ; frames go to r3d/<scene>/0001.jpg
from armour import *
import json, time
from bpy_extras.object_utils import world_to_camera_view as w2c
R = '/home/user/wydk/longform/samurai/r3d/'; PUB = '/home/user/claude-shorts-/remotion/public/samurailong/'
TICK = []
def anim(fn): TICK.append(fn)
def rnd(i, s=1): x = math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - math.floor(x)
_F = {}
def text(s, size, m, depth=.02, bevel=.008, parent=None):
    from fontTools.ttLib import TTFont
    ch = s[0]
    if ch not in _F:
        for u, r in json.load(open('/home/user/claude-shorts-/remotion/src/wydk/samurai_faces.json')):
            f = TTFont(PUB + u)
            if ord(ch) in f.getBestCmap(): f.flavor = None; p = '/tmp/claude-0/-home-user/33d40f56-660f-5b1a-8541-898868a56613/scratchpad/ys%d.ttf' % ord(ch); f.save(p); _F[ch] = bpy.data.fonts.load(p); break
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = _F[ch]; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = depth; c.bevel_depth = bevel
    return link(bpy.data.objects.new('t', c), m, parent)
def koban(parent=None, sil=False):
    e = empty('kb', parent)
    def f(u, v):
        a = 2 * pi * u; q = v * 2 if v < .5 else (1 - v) * 2; sg = 1 if v < .5 else -1; r = min(1, q / .86) * .965 + .035 * math.sin(max(0, q - .86) / .14 * pi / 2); z = sg * .055 * math.cos(max(0, q - .86) / .14 * pi / 2); x = .98 * r * math.sin(a) * (1 + .03 * math.cos(2 * a)); y = 1.62 * r * math.cos(a)
        if sg > 0 and r < .93: z -= .016 * (.5 + .5 * math.sin(y * 21)) * min(1, (.93 - r) / .06)
        return (x, y, z)
    grid('koban', f, 96, 40, mat('koban', (.98, .64, .17), .24, 1, fn=lambda nt, b: bump(nt, b, 5, .12)), True, e); return e
def coin(parent=None, face=True):
    e = empty('cn', parent); S = mat('silver', (.86, .87, .88), .24, 1, fn=lambda nt, b: bump(nt, b, 7, .06))
    cyl('c', 1, .17, S, n=128, bevel=.02, parent=e)
    if face:
        k = flat('ring', [[(q * math.cos(a), q * math.sin(a)) for a in [2 * pi * i / 96 for i in range(96)]] for q in (.96, .87)], S, .02, .01, e); k.location.z = .09
        k = flat('sun', [[((.62 if i % 2 else .3) * math.cos(pi * i / 24), (.62 if i % 2 else .3) * math.sin(pi * i / 24)) for i in range(48)]], S, .02, .012, e); k.location.z = .09; cyl('bs', .2, .06, S, (0, 0, .1), 40, .02, e)
    n = 120; V = [((1 + .012 * (i % 2)) * math.cos(2 * pi * i / n), (1 + .012 * (i % 2)) * math.sin(2 * pi * i / n), z) for z in (-.07, .07) for i in range(n)]; mesh('mill', V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], S, False, e); return e
def shogi(m, ch=None, tm=None, parent=None, s=1):
    e = empty('sg', parent); p = [(-.5 * s, 0), (.5 * s, 0), (.4 * s, .86 * s), (0, 1.12 * s), (-.4 * s, .86 * s)]; o = flat('sg', [p], m, .13 * s, .025, e); o.rotation_euler = (pi / 2 - .09, 0, 0)
    if ch: t = text(ch, .62 * s, tm or black(), .006, .002, e); t.location = (0, -.185 * s, .44 * s); t.rotation_euler = (pi / 2 - .09, 0, 0)
    return e
def stand(w=4.4, parent=None, tiers=2):
    e = empty('st', parent); B = black(); box('b', w + 1.6, 1.9, .28, B, (0, 0, .14), .08, e); box('b2', w + 1.9, 2.1, .1, gold(), (0, 0, .05), .02, e)
    for s in (-1, 1):
        x = s * w / 2
        o = [(-.5, 0), (.5, 0), (.42, .5), (.2, .8), (.2, 1.2), (.34, 1.3), (.34, 1.62), (.2, 1.66), (.2, 1.42), (-.1, 1.42), (-.1, 1.9), (.04, 2.3), (.04, 2.45), (.34, 2.52), (.34, 2.86), (.2, 2.9), (.2, 2.68), (-.18, 2.68), (-.18, 2.95), (-.36, 2.95), (-.36, 1.2), (-.42, .5)]
        k = flat('post', [[(-a, b) for a, b in o]], B, .1, .035, e); k.matrix_basis = Matrix.Translation((x, 0, .25)) @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    return e, (1.68, 2.94)
def daisho(parent=None):
    e = empty('ds', parent); st, z = stand(4.0, e)
    a, _ = sword(7.0, up=-1, parts=('tsuba', 'tsuka', 'saya')); b, _ = sword(4.7, grip=1.8, up=-1, parts=('tsuba', 'tsuka', 'saya'))
    for o, x, zz in ((a, -2.5, z[1] + .36), (b, -1.75, z[0] + .34)): o.parent = e; o.rotation_euler = (pi, 0, 0); o.location = (x, -.02, zz)
    return e
def lights(k=1, tgt=(0, 0, 2), back=1):
    x, y, z = tgt; return [area((x - 7, y - 9, z + 7), tgt, 6, 1500 * k), area((x + 9, y - 6, z + 5), tgt, 3, 600 * k, (1, .8, .55)), area((x, y - 13, z + 1), tgt, 6, 300 * k), area((x - 4, y + 2, z + 14), (x - 3, y + 9, z + 3), 10, 2600 * back, (1, .84, .58)), area((x + 14, y, z + 10), (x + 11, y + 9, z + 3), 8, 1700 * back, (1, .84, .58))]
def drop(o, t0, h=6, d=.35, z=0):   # falls and settles with one small bounce
    def f(t):
        u = (t - t0) / d; o.scale = (1, 1, 1) if u > 0 else (.001,) * 3; q = max(0, min(1, u)); y = h * (1 - q * q); v = (t - t0 - d) / .16
        if 0 < v < 1: y = .28 * 4 * v * (1 - v)
        o.location.z = z + (y if u > 0 else 0)
    anim(f)
LAB = {}
def lab(name, p): LAB[name] = p
# ------------------------------------------------------------------ scenes: each returns the number of frames
def flash():
    stage(9); r, P = sword(7.0, parts=('blade',)); r.location = (-4.4, 0, 2.2); r.rotation_euler = (.5, -.13, 0)
    area((0, 3, 13), (0, 9, 6), 9, 170, (1, .82, .55)); a = area((0, -2.6, 5.2), (0, 0, 2.4), 1.0, 4200, (1, 1, 1), 5); area((0, -7, 6), (0, 0, 2.4), 9, 420, (.8, .88, 1)); area((0, -6, -.6), (0, 0, 2.4), 9, 330, (.75, .85, 1), 3)
    c, t = cam((-1.5, -5, 2.6), (0, 0, 2.4), 70, 5, 2.4)
    def f(s): u = E((s - .3) / .8); a.location.x = -6.5 + 14 * u; c.location.x = -1.8 + 2.2 * s; t.location.x = -.6 + 1.7 * s; t.location.z = 2.45 + .1 * s
    anim(f); return 46
def title():
    stage(9, 26); r, P = armour(); lights(1.5, (0, 0, 13), 1.6); c, t = cam((-3, -13, 13.6), (0, 0, 13.9), 60, 12.6, 3); 
    def f(s): u = E(s / 4); c.location = (-3.6 + 2.2 * u, -16.3 + 1.3 * u, 13.2); t.location = (3.0, 0, 14.75 - .1 * u)
    anim(f); return 90
GL = lambda: mat('gmap', (1, .62, .17), .42, .45, .3)
def jpmap():
    d = json.load(open(PUB + 'japan.json')); q = lambda c: ((c[0] - 137.2) * 1.62 * .82, (c[1] - 36.4) * 1.62 * 1.0); polys = []
    for f in d['features']:
        if f['properties']['name'] == 'Okinawa': continue
        g = f['geometry']; ps = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
        for p in ps:
            L = [q(c) for c in p[0]]; ar = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(L, L[1:] + L[:1]))) / 2
            if ar > .02 and p[0][0][1] > 30.9: polys.append((f['properties']['name'], L[:-1] if L[0] == L[-1] else L))
    def leafy(nt, b): n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.2; n.inputs['Detail'].default_value = 9; r = ramp(nt, n.outputs[0], [(.3, (.035, .1, .062)), (.62, (.08, .19, .115))]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    G1 = mat('land', rough=.45, coat=.5, fn=leafy); G2 = mat('ezo', (.05, .05, .045), .6)
    for nm, L in polys:
        o = flat('l', [L], G2 if nm.startswith('Hokk') else G1, .13, .02); o.location.z = .16; 
        tube('e', [(*p, .31) for p in L[::1]], .022, GL() if not nm.startswith('Hokk') else iron(), None, True)
    f = mesh('sea', [(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [(0, 1, 2, 3)], mat('sea', (.004, .007, .009), .1, 0, .6, fn=lambda nt, b: bump(nt, b, .8, .12, dist=.2)), False)
    return q, [p for p in polys if not p[0].startswith('Hokk')]
def inside(p, L):
    c = False; x, y = p
    for (a, b), (d, e) in zip(L, L[1:] + L[:1]):
        if (b > y) != (e > y) and x < (d - a) * (y - b) / (e - b) + a: c = not c
    return c
def maplights():
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.13, .115, .09, 1)
    for l in (area((-9, -9, 14), (0, 0, 0), 7, 2600), area((10, 5, 9), (0, 0, 0), 4, 1000, (1, .8, .55))): l.visible_glossy = False
    area((2, 16, 3), (0, 0, 0), 40, 260, (1, .72, .4), .8); area((-3, -14, 12), (0, 0, 0), 12, 260, (1, .9, .75), .5)
def lords():
    q, polys = jpmap(); maplights(); pts = []; random.seed(4); big = [p for p in polys if (max(a for a, b in p[1]) - min(a for a, b in p[1])) > .5]; k = 0
    while len(pts) < 260 and k < 90000:
        k += 1; L = big[k % len(big)][1]; xs = [a for a, b in L]; ys = [b for a, b in L]; p = (random.uniform(min(xs), max(xs)), random.uniform(min(ys), max(ys)))
        if all(math.hypot(p[0] - o[0], p[1] - o[1]) > .155 for o in pts) and inside(p, L): pts.append(p)
    print('LORDS', len(pts)); edo = q((139.75, 35.68)); pts = [p for p in pts if math.hypot(p[0] - edo[0], p[1] - edo[1]) > .5]
    G = goldpale(); ob = []; me = cyl('pin', .03, .5, G, n=12, bevel=0).data; bl = grid('ball', lambda u, v: (.105 * math.sin(pi * v) * math.cos(2 * pi * u), .105 * math.sin(pi * v) * math.sin(2 * pi * u), .3 + .105 * math.cos(pi * v)), 16, 10, red(), True).data
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name in ('pin', 'ball')]
    pts.sort(key=lambda p: math.hypot(p[0] - edo[0], p[1] - edo[1]))
    for i, p in enumerate(pts):
        e = empty('p'); e.location = (*p, .3); link(bpy.data.objects.new('a', me), None, e); link(bpy.data.objects.new('b', bl), None, e); ob.append(e)
    s = empty('sho'); s.location = (*edo, .3); cyl('sb', .34, .12, black(), (0, 0, .06), parent=s); cyl('sb2', .3, .1, GL(), (0, 0, .16), parent=s); cyl('sp', .06, 1.3, GL(), (0, 0, .8), parent=s, n=24)
    o = flat('cr', [[(.62 * math.cos(t), .62 * math.sin(t)) for t in [(-215 + 250 * i / 40) * pi / 180 for i in range(41)]] + [(.5 * math.cos(t), .5 * math.sin(t) + .2) for t in [(20 - 220 * i / 40) * pi / 180 for i in range(41)]]], GL(), .05, .03, s); o.location = (0, 0, 1.75); o.rotation_euler = (pi / 2, 0, 0)
    sl = area((edo[0], edo[1] - 1, 7), (*edo, 0), .5, 0, (1, .85, .5)); sl.visible_glossy = False; c, t = cam((0, -12, 9), (0, 0, 0), 48)
    lab('shogun', (edo[0], edo[1], 2.6))
    def f(k):
        u = EO((k - .95) / .4); s.scale = (max(.001, u),) * 3; s.location.z = .3 + 3 * (1 - u); sl.data.energy = 260 * u
        for i, e in enumerate(ob): w = EO((k - 3.0 - 1.9 * i / len(ob)) / .22); e.scale = (1, 1, max(.001, w)); e.location.z = .3 if w > 0 else -2; e.scale = (max(.001, w),) * 3
        z = E((k - .2) / 2.6); y = E(k / 6.6); c.location = (edo[0] * (1 - z) - 4.6 * z - .8 * y, -8 * (1 - z) - 19.6 * z, 5.5 * (1 - z) + 19.6 * z); t.location = (edo[0] * (1 - z) - 4.3 * z, edo[1] * (1 - z) - 1.7 * z, .9 * (1 - z))
    L0 = c.data.lens
    def f2(k): f(k); z = E((k - .2) / 2.6); c.data.lens = L0 * (1 - .17 * z); t.location.y += .3 * z
    anim(f2); return 176
def walk():
    q, polys = jpmap(); maplights(); way = [q(c) for c in [(133.6, 34.75), (135.0, 34.85), (135.75, 35.0), (136.9, 35.2), (138.4, 35.05), (139.1, 35.3), (139.75, 35.68)]]; Ls = [math.dist(a, b) for a, b in zip(way, way[1:])]; T = sum(Ls)
    def at(u):
        d = max(0, min(1, u)) * T
        for a, b, l in zip(way, way[1:], Ls):
            if d <= l: return (a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l)
            d -= l
        return way[-1]
    cd = tube('cord', [(*at(i / 60), .36) for i in range(61)], .045, silkr()); men = [shogi(palewood() if i != 5 else silkg(), parent=None, s=.42) for i in range(10)]
    e = empty('edo'); e.location = (*way[-1], .3); cyl('g', .33, .14, GL(), (0, 0, .07), parent=e); cyl('g2', .24, .5, black(), (0, 0, .3), parent=e); cyl('g3', .3, .1, GL(), (0, 0, .58), parent=e); lab('edo', (*way[-1], 1.1)); lab('home', (*way[0], .6))
    c, t = cam((0, -8, 6), (.5, -1, 0), 55)
    def f(k):
        cd.data.bevel_factor_end = max(.001, min(1, k / 2.4))
        for i, m in enumerate(men):
            u = k / 2.5 - i * .062; p = at(u); m.location = (p[0], p[1], .33 + .16 * abs(math.sin((k * 3.2 + i * .5) * pi)) * (0 < u < 1)); m.scale = ((1 if 0 < u < .985 else .001),) * 3; m.rotation_euler = (0, .16 * math.sin((k * 3.2 + i * .5) * pi), .3)
        w = E(k / 2.8); mx = way[0][0] * (1 - w) + way[-1][0] * w; c.location = (mx * .55 - .8, -7.8, 4.3); t.location = (mx * .6 - .05, -1.0, .1)
    anim(f); return 82
def line():
    stage(13); lights(1.4, (0, 2, 1), 1.5); PW = palewood(); up, lo = [], []
    for i in range(10): p = shogi(gold(), '上', black(), s=1.15); p.location = (-5.4 + i * 1.2, 4.2, .02); up.append(p)
    for j in range(3):
        for i in range(10): p = shogi(PW, '下', black(), s=1.15); p.location = (-5.4 + i * 1.2 + (.3 if j % 2 else 0), 1.2 - j * 1.75, .02); lo.append(p)
    b = box('line', 40, .22, .1, red(), (0, 2.75, .05), .03); b2 = box('line2', 40, .34, .05, gold(), (0, 2.75, .03), .01); c, t = cam((0, -13, 7.5), (0, .8, .5), 50)
    lab('up', (-6.6, 4.2, .6)); lab('lo', (-6.6, -.6, .6))
    def f(k):
        for i, p in enumerate(up): u = EO((k - .15 - i * .03) / .3); p.location.z = .02 + 5 * (1 - u); p.scale = (max(.001, float(u > 0)),) * 3
        for i, p in enumerate(lo): u = EO((k - 1.45 - i * .035) / .3); p.location.z = .02 + 5 * (1 - u); p.scale = (max(.001, float(u > 0)),) * 3
        b.scale.x = b2.scale.x = max(.001, E((k - .5) / .7)); w = E(k / 4); c.location = (-2.4 + 2.2 * w, -13.2 + .8 * w, 11.2 - .7 * w)
    anim(f); return 100
def swords():
    stage(9); d = daisho(); lights(1.25, (0, 0, 2.4), 1.4); c, t = cam((-4, -9, 3), (0, 0, 2.3), 50, 9.4, 3.2)
    def f(k): u = E(k / 2.4); c.location = (-5.2 + 4.9 * u, -7.4 - 7.4 * u, 2.9 + .5 * u); t.location = (-1.9 + 1.85 * u, 0, 2.5 - .15 * u)
    anim(f); return 64
def dim():
    stage(9); d = daisho(); L = lights(1.25, (0, 0, 2.4), 1.4); P = [l.data.energy for l in L]; c, t = cam((0, -12.5, 3), (0, 0, 2.3), 50); one = area((-1, -3, 9), (0, 0, 2), 1.2, 0, (.75, .85, 1))
    def f(k):
        u = E((k - .25) / 1.0)
        for l, p in zip(L, P): l.data.energy = p * (1 - .985 * u)
        one.data.energy = 260 * u; c.location = (-.3, -13.2 - .4 * k, 3.1); t.location.x = -.3
    anim(f); return 60
def bill():
    stage(9); r, P = sword(4.8, grip=1.8); r.rotation_euler = (0, 0, 0); r.location = (-1.6, 0, 3.0); lights(1.5, (0, 0, 2.2), 1.2); area((0, -5, .2), (0, 0, 2.8), 7, 260, (.85, .92, 1), 2)
    # carved groove and letters near the guard (real bill: carving and Sanskrit letters cost more than the blade)
    for s in (-1,): tube('gr', [(1.5 + i * .1, -.066 , .0 + .0085 * ((1.5 + i * .1) - 2.16) ** 2 * 1.46 - .06) for i in range(17)], .022, mat('carve', (.05, .05, .055), .5, .8), P['blade'])
    c, t = cam((0, -13, 3), (0, 0, 2.4), 48); A = lambda x, z: (x, 0, z); lab('blade', A(2.45, 3.25)); lab('carve', A(.6, 2.85)); lab('letters', A(-.5, 2.85)); lab('saya', A(1.6, 1.35)); lab('grip', A(-3.9, 3.0))
    def f(k):
        u = E((k - .3) / 1.0); v = E((k - .55) / 1.0); P['saya'].location = (-.6 + 5.2 * u * (1 - v) + .9 * v, -.0 - .6 * u, -1.45 * v); P['tsuka'].location = (-1.55 * u, 0, 0); P['tsuba'].location = (-.78 * u, 0, 0); P['habaki'].location = (-.3 * u, 0, 0); P['saya'].location.x = (5.4 * E((k - .15) / .55)) * (1 - v) + .1 * v
        P['tsuba'].rotation_euler = (0, 0, 0); w = E(k / 5.4); c.location = (-2.3 + 1.7 * w, -15.6, 3.1); t.location = (-.9, 0, 2.5)
    anim(f); return 60
def stamps(e):   # what is struck into a koban: a fan with the paulownia crest above and below, two small vertical seals between
    m = mat('koban2', (1, .62, .2), .3, 1); arc = lambda r, n=24: [(r * math.sin(a), r * math.cos(a)) for a in [-.75 + 1.5 * i / n for i in range(n + 1)]]
    for sg in (1, -1):
        h = empty('fan', e); h.location = (0, .82 * sg, .066); h.rotation_euler = (0, 0, 0 if sg > 0 else pi)
        L = arc(.52) + arc(.2)[::-1]; M_ = [((x) * .84, (y - .37) * .8 + .37) for x, y in L]; flat('fr', [L, M_], m, .012, .006, h)
        for x, y, r in ((0, .40, .062), (-.13, .36, .05), (.13, .36, .05), (0, .30, .04)): cyl('dot', r, .02, m, (x, y, .006), 20, .006, h)
    for t_, y in (('光', .17), ('次', -.15)): o = text(t_, .3, m, .01, .004, e); o.location = (0, y, .068)
def straw():
    def fn(nt, b):
        n = nt.nodes.new('ShaderNodeTexNoise'); g = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (16, .7, 16); nt.links.new(g.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector']); n.inputs['Detail'].default_value = 5
        r = ramp(nt, n.outputs[0], [(.3, (.30, .17, .045)), (.5, (.66, .45, .15)), (.7, (.86, .66, .28))]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    return mat('straw', (.6, .4, .13), .85, fn=fn)
def tawara(parent=None):   # a rice bale: long straw stalks, closed by round straw lids, tied with five thick ropes
    e = empty('bale', parent); st = straw(); rp = mat('rope', (.42, .25, .08), .9); R0 = .8
    pr = lambda v: R0 * (1 - .10 * abs(2 * v - 1) ** 5) * (1 + .05 * math.cos((v * 6 - .5) * 2 * pi) * 1)
    grid('bl', lambda u, v: ((pr(v) * (1 + .022 * abs(math.sin(48 * pi * u + 2.2 * math.sin(3 * v))))) * math.cos(2 * pi * u), -1.6 + 3.2 * v, (pr(v) * (1 + .022 * abs(math.sin(48 * pi * u + 2.2 * math.sin(3 * v))))) * math.sin(2 * pi * u)), 480, 60, st, True, e)
    for s in (-1, 1):
        grid('lid', lambda u, v: (R0 * .93 * v * math.cos(2 * pi * u), s * (1.6 + .13 * math.cos(v * pi / 2) + .02 * abs(math.sin(20 * pi * u)) * v), R0 * .93 * v * math.sin(2 * pi * u)), 320, 12, st, True, e)
        for k in range(3): r = .24 + .22 * k; tube('lr', [(r * math.cos(a), s * (1.63 + .13 * math.cos(r / .75 * pi / 2)), r * math.sin(a)) for a in [2 * pi * i / 24 for i in range(24)]], .025, rp, e, True)
        for i in range(70): a = 2 * pi * rnd(i, 3); r = R0 * .9; q = .1 + .16 * rnd(i, 4); tube('tf', [(r * math.cos(a), s * 1.55, r * math.sin(a)), ((r + .05) * math.cos(a), s * (1.6 + q), (r + .05) * math.sin(a))], .011, st, e)
    for i in range(5):
        y = -1.33 + .665 * i
        for d in (-.05, .05): tube('rp', [((R0 * 1.0 + .03) * math.cos(a), y + d, (R0 * 1.0 + .03) * math.sin(a)) for a in [2 * pi * j / 28 for j in range(28)]], .06, rp, e, True)
    return e
def ryo():
    stage(9); lights(1.4, (0, 0, .6), 1.2); box('tray', 9.8, 4.6, .22, black(), (0, 0, .15), .1)
    for s in (-1, 1): box('rx', .2, 4.6, .5, red(), (s * 4.9, 0, .28), .08); box('ry', 10, .2, .5, red(), (0, s * 2.3, .28), .08)
    ks = [koban() for _ in range(3)]
    for i, k_ in enumerate(ks): stamps(k_); k_.location = (-3.6 + i * 2.1, -.1, 0); k_.rotation_euler = (0, 0, (.06, -.05, .08)[i]); drop(k_, .35 + i * .22, 5, .28, .33)
    c, t = cam((0, -8.6, 6.4), (0, 0, .2), 50); lab('k', (-.7, 0, .4))
    def f(k): u = E(k / 3); c.location = (-1.0 + 1.6 * u, -12.2 + .5 * u, 8.6 - .3 * u); t.location = (.3, .2, .2)
    anim(f); ba = tawara(); ba.location = (3.05, .25, 0); ba.rotation_euler = (0, 0, 1.12)
    def g(k): u = EO((k - 1.65) / .3); ba.location.z = 1.02 + 6 * (1 - u); ba.scale = (.84 if u > 0 else .001,) * 3
    anim(g); return 70
def debt():
    stage(9); lights(1.4, (0, 0, 2.5), 1.3); A = []; B_ = []
    for n, (x, m) in enumerate(((-3.4, 24), (2.6, 48))):
        box('tr', 4.0, 4.3, .2, black(), (x, 0, .1), .08); box('tr2', 4.2, 4.5, .1, gold() if n == 0 else red(), (x, 0, .05), .02)
        for i in range(m): k = koban(); k.location = (x + (rnd(i, n) - .5) * .16, (rnd(i, n + 3) - .5) * .16, 0); k.rotation_euler = (0, 0, (rnd(i, n + 7) - .5) * .28 + .5); (A if n == 0 else B_).append((k, .27 + i * .118))
    c, t = cam((0, -15, 4.6), (0, 0, 2.7), 46); lab('inc', (-3.4, 0, 3.6)); lab('owe', (2.6, 0, 6.5))
    def f(k):
        for i, (o, z) in enumerate(A): u = (k - .15 - i * .025) / .22; o.scale = (1 if u > 0 else .001,) * 3; o.location.z = z + 5 * (1 - min(1, max(0, u)) ** 2)
        for i, (o, z) in enumerate(B_): u = (k - 1.55 - i * .032) / .22; o.scale = (1 if u > 0 else .001,) * 3; o.location.z = z + 5 * (1 - min(1, max(0, u)) ** 2)
        w = E(k / 4.2); c.location = (-3.0 + 3.0 * w, -13.8 - 4.0 * w, 3.9 + .9 * w); t.location = (-1.6 + 1.3 * w, 0, 1.9 + .75 * w)
    anim(f); return 112
def eldest():
    stage(9, 22); lights(1.5, (0, 0, 4), 1.4); N = [5.29, 5.48, 5.29, 5.08, 4.77]; pl = []
    for i in range(5):
        x = -6.2 + i * 3.1; 
        for s in (-1, 1): box('po', .16, .22, 7.4, black(), (x + s * 1.06, 0, 3.75), .04)
        box('hd', 2.6, .34, .26, black(), (x, 0, 7.5), .06); box('hd2', 2.7, .4, .07, gold(), (x, 0, 7.67), .02); box('ft', 2.6, 1.1, .22, black(), (x, 0, .11), .06)
        for j in range(10):
            e = empty('pl'); e.location = (x, 0, .62 + j * .68); on = j < N[i]; fr = (N[i] - j) if N[i] - j < 1 else 1
            box('w', 1.86, .14, .52, mat('dark', (.012, .009, .009), .6), (0, .02, 0), .03, e)
            if on: box('g', 1.86 * fr, .05, .52, mat('gl', (1, .66, .2), .55, .35, .4), (-(1 - fr) * .93, .1, 0), .01, e)
            pl.append((e, i, j, on))
        lab('d%d' % i, (x, 0, 7.9))
    c, t = cam((0, -20, 4.6), (0, 0, 4.2), 45)
    def f(k):
        for e, i, j, on in pl: u = EO((k - 1.9 - i * .12 - j * .07) / .4) if on else 0; e.rotation_euler = (pi * u, 0, 0) ; 
        w = E(k / 5); c.location = (-3.2 + 3.6 * w, -23 + .4 * w, 4.8)
    anim(f); return 110
def tag(parent, z):
    e = empty('tag', parent); p = paper(); o = flat('tp', [[(-.5, -1.9), (.5, -1.9), (.5, -.3), (.22, 0), (-.22, 0), (-.5, -.3)]], p, .02, .008, e); o.rotation_euler = (pi / 2, 0, 0)
    t = text('売', .85, mat('ink', (.5, .02, .015), .6), .008, .003, e); t.location = (0, -.04, -1.0); t.rotation_euler = (pi / 2, 0, 0); tube('ts', [(0, 0, -.1), (-.1, .02, .4), (.05, .05, .9)], .03, silkr(), e); return e
def sale():
    stage(9, 26); r, P = armour(); r.location = (-3.4, 0, 0); lights(1.7, (-1, 0, 8), 1.6); OFF = {'chest': (0, 0, -8), 'shin': (0, -14, 0), 'skirt': (0, -16, 0), 'do': (0, 0, 16), 'sleeve_l': (-16, 0, 0), 'sleeve_r': (16, 0, 0), 'sode_l': (-16, -4, 4), 'sode_r': (16, -4, 4), 'mask': (0, -18, 3), 'helmet': (0, 0, 16)}
    base = {k: P[k].location.copy() for k in P}; order = ['chest', 'shin', 'skirt', 'do', 'sleeve_l', 'sleeve_r', 'sode_l', 'sode_r', 'mask', 'helmet']
    d = daisho(); d.scale = (1.15,) * 3; d.location = (6.6, -2, 3.1); d.rotation_euler = (0, 0, -.12); box('dt', 9, 3.4, 3.0, black(), (6.6, -2, 1.5), .1, rot=(0, 0, -.12)); box('dt2', 9.1, 3.5, .12, gold(), (6.6, -2, 3.02), .02, rot=(0, 0, -.12))
    t1 = tag(None, 0); t1.location = (4.9, -3.6, 6.1); t2 = tag(None, 0); t2.location = (-1.9, -2.7, 10.4); t2.scale = (1.5,) * 3; t1.scale = (1.15,) * 3; c, t = cam((0, -27, 9), (0, 0, 8), 45)
    def f(k):
        for i, n in enumerate(order): u = EO((k - .05 - i * .17) / .42); P[n].location = base[n] + Vector(OFF[n]) * (1 - u); P[n].scale = (1 if u > 0 else .001,) * 3
        for q, a, s in ((t1, 2.95, 1.15), (t2, 3.75, 1.5)): u = k - a; q.scale = (s * max(.001, 1.0 if u > 0 else 0),) * 3; q.rotation_euler = (0, .75 * math.exp(-max(0, u) * 4) * math.cos(max(0, u) * 13), 0)
        w = E(k / 4.6); c.location = (-5.0 + 5.0 * w, -31.5 - 1.0 * w, 10.4); t.location = (-1.0 + 2.2 * w, 0, 9.75 - .1 * w)
    anim(f); return 126
def rice():   # a wooden measuring box heaped with brown rice; the bran flies off in a wave and the rice turns white
    stage(9); lights(1.4, (0, 0, 2.0), 1.2); W = 3.0
    wd = mat('masu', rough=.5, coat=.1, fn=lambda nt, b: woodfn(nt, b, (.50, .30, .12), (.76, .53, .27)))
    for s in (-1, 1): box('mx', .28, 2 * W + .28, 2.6, wd, (s * W, 0, 1.3), .05); box('my', 2 * W - .28, .28, 2.6, wd, (0, s * W, 1.3), .05)
    H = lambda x, y: 2.25 + 1.25 * max(0, math.cos(min(1, math.hypot(x, y) / 3.6) * pi / 2)) ** 1.3
    def two(nt, b):
        o = nt.nodes.new('ShaderNodeObjectInfo'); r = ramp(nt, o.outputs['Random'], [(0, (.80, .74, .66)), (1, (1, 1, 1))]); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
        nt.links.new(o.outputs['Color'], mx.inputs[6]); nt.links.new(r.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    m = mat('grain', rough=.38, coat=.15, fn=two); L_, R_ = .30, .125
    def g(u, v):   # one grain: tapered at both ends, slightly flat, with the small notch of the germ
        c = -math.cos(pi * v); r = R_ * math.sin(pi * v) ** .85 * (1 - .10 * c); q = 2 * pi * u; d = math.exp(-((c + .82) ** 2) / .03) * max(0, math.sin(q)) ** 2; return (L_ * c, r * .82 * math.cos(q), r * math.sin(q) * (1 - .55 * d))
    gr = grid('g0', g, 18, 14, m, True); gr.location.z = -9; me = gr.data; G = []
    BC, WC = (.50, .285, .10), (.93, .91, .85); bed = grid('bed', lambda u, v: ((u - .5) * 5.7, (v - .5) * 5.7, H((u - .5) * 5.7, (v - .5) * 5.7) - .16), 40, 40, m)
    for i in range(2600):
        x, y = (rnd(i, 1) - .5) * 5.6, (rnd(i, 2) - .5) * 5.6; o = bpy.data.objects.new('g', me); bpy.context.collection.objects.link(o); o.location = (x, y, H(x, y) - .05 + .10 * rnd(i, 3)); o.rotation_euler = ((rnd(i, 4) - .5) * .9, (rnd(i, 5) - .5) * .8, 2 * pi * rnd(i, 6)); G.append((o, x + .5 * (rnd(i, 7) - .5)))
    for i in range(46):   # a few spilled on the floor
        o = bpy.data.objects.new('g', me); bpy.context.collection.objects.link(o); q = 2 * pi * rnd(i, 8); d = 3.7 + 2.6 * rnd(i, 9); o.location = (d * math.cos(q) * 1.3, d * math.sin(q), .12); o.rotation_euler = (0, 0, 6 * rnd(i, 10)); G.append((o, o.location.x))
    BR = mat('bran', (.42, .22, .07), .6); fl = []
    for i in range(170):
        s = .05 + .09 * rnd(i, 15); o = grid('f', lambda a, b: (s * (a - .5) * 2, s * (b - .5) * (1.2 + rnd(i, 16)), .3 * s * math.sin(a * 5 + b * 3)), 5, 4, BR, solid=.008); fl.append((o, (rnd(i, 11) - .5) * 5.2, (rnd(i, 12) - .5) * 5.2, i))
    when = lambda x: 1.75 + .75 * (x + 3) / 6; c, t = cam((0, -11.5, 7.6), (0, 0, 2.4), 48, 11.6, 5.6)
    def f(k):
        for o, x in G: w = max(0, min(1, (k - when(x)) / .14)); o.color = tuple(BC[j] + (WC[j] - BC[j]) * w for j in range(3)) + (1,)
        w = max(0, min(1, (k - 1.8) / .8)); bed.color = tuple((BC[j] + (WC[j] - BC[j]) * w) * .8 for j in range(3)) + (1,)
        for o, x, y, i in fl:
            u = k - when(x) - .05 * rnd(i, 17); o.scale = (1 if u > 0 else .001,) * 3; z = H(x, y) + (3.0 + 2.6 * rnd(i, 13)) * u - 4.6 * u * u; px, py = x * (1 + .25 * u) + (1.2 + 1.5 * rnd(i, 14)) * u, y + 2.2 * (rnd(i, 18) - .6) * u
            o.location = (px, py, z if abs(px) < 3 and abs(py) < 3 and z > H(px, py) or z > .05 and max(abs(px), abs(py)) > 3.2 else -5); o.rotation_euler = (u * 7 * rnd(i, 19), u * 8 * rnd(i, 20), 6 * rnd(i, 21))
        u = k / 3.8; c.location = (-2.6 + 2.4 * u, -11.8 + .5 * u, 8.0 - .5 * u); t.location = (0, 0, 2.05)
    anim(f); return 112
def coins():
    stage(9); lights(1.2, (0, 0, 1.6), 1.2); 
    for n, (x, m, a) in enumerate(((-3.6, 2, .5), (2.9, 7, 2.75))):
        box('tr', 4.4, 3.6, .2, black(), (x + .3, 0, .1), .08); box('tr2', 4.6, 3.8, .1, gold() if n == 0 else red(), (x + .3, 0, .05), .02)
        for i in range(m): k = coin(None, i == m - 1); k.scale = (1.15,) * 3; k.location = (x + (rnd(i, n) - .5) * .12 - .3, (rnd(i, n + 3) - .5) * .12, 0); k.rotation_euler.z = (rnd(i, n + 9) - .5) * .5; z = .32 + i * .2; (lambda k=k, z=z, i=i, a=a: drop(k, a + i * .11, 5, .24, z))()
        k = coin(); k.scale = (1.15,) * 3; k.location = (x + 1.45, -.75, 0); k.rotation_euler = (0, .0, .3); drop(k, a + m * .11 + .08, 5, .24, .31)
    c, t = cam((0, -11.5, 4.6), (-.2, 0, 1.0), 46); lab('you', (-3.4, 0, 2.1)); lab('pol', (3.1, 0, 3.0))
    def f(k): w = E(k / 4.2); c.location = (-1.6 + 2 * w, -14.6, 6.0 - .3 * w); t.location = (-.2, 0, 1.25)
    anim(f); return 122
def brush():
    stage(9); e = empty('d'); st, z = stand(4.0, e); lights(1.25, (0, 0, 2.2), 1.4); H = mat('hair', (.05, .035, .025), .7, fn=lambda nt, b: bump(nt, b, 40, .6, dist=.02)); HB = mat('hairb', (.004, .004, .006), .25, 0, 1)
    for zz, L, s in ((z[1] + .3, 7.4, 1), (z[0] + .26, 5.0, .78)):
        r = empty('br', e); r.location = (-L * .5 + .2, -.02, zz); grid('sh', lambda u, v: (L * v, .2 * s * math.cos(2 * pi * u), .2 * s * math.sin(2 * pi * u)), 40, 4, mat('bamboo', (.62, .36, .12), .32, 0, .6, fn=lambda nt, b: woodfn(nt, b, (.5, .27, .08), (.72, .46, .18))), True, r)
        for x in (.06, L - .2): grid('fe', lambda u, v: (x - .12 + .34 * v, .225 * s * math.cos(2 * pi * u), .225 * s * math.sin(2 * pi * u)), 40, 1, gold(), True, r)
        tp = lambda u, v: (-.1 - 1.5 * s * v, .3 * s * (math.sin(pi * (.32 + .68 * v)) ** .8) * math.cos(2 * pi * u), .3 * s * (math.sin(pi * (.32 + .68 * v)) ** .8) * math.sin(2 * pi * u)); grid('hr', lambda u, v: tp(u, v * .55), 48, 14, H, True, r); grid('hb', lambda u, v: tp(u, .55 + .45 * v), 48, 14, HB, True, r); tube('lp', [(L + .05, 0, 0), (L + .3, 0, -.05), (L + .55, -.05, -.45), (L + .4, -.05, -.9), (L + .25, 0, -.4), (L + .1, 0, -.05)], .03, silkr(), r)
    c, t = cam((-4, -9, 3), (0, 0, 2.3), 50, 9.6, 3.2)
    def f(k): u = E(k / 2.4); c.location = (-5.6 + 4.9 * u, -7.8 - 7.6 * u, 2.9 + .5 * u); t.location = (-2.6 + 2.3 * u, 0, 2.5 - .15 * u)
    anim(f); return 66
def desk():   # still, seen straight from above: lacquered desk with inkstone, brush and seal, middle left free for papers
    mesh('dk', [(-20, -12, 0), (20, -12, 0), (20, 12, 0), (-20, 12, 0)], [(0, 1, 2, 3)], mat('dw', rough=.28, coat=.6, fn=lambda nt, b: woodfn(nt, b, (.03, .012, .006), (.11, .045, .018))), False)
    box('ink', 1.5, 2.5, .4, mat('stone', (.02, .021, .024), .5), (8.1, 2.6, .2), .12); box('inkw', 1.2, 1.5, .1, mat('wet', (.001, .001, .002), .05, 0, 1), (8.1, 2.3, .38), .05)
    grid('sh', lambda u, v: (.13 * math.cos(2 * pi * u), 3.6 * v, .13 * math.sin(2 * pi * u)), 30, 3, wood(), True).location = (8.3, -3.2, .16); grid('hr', lambda u, v: (.18 * math.sin(pi * (.3 + .7 * v)) * math.cos(2 * pi * u), -.9 * v, .18 * math.sin(pi * (.3 + .7 * v)) * math.sin(2 * pi * u)), 30, 10, black(), True).location = (8.3, -3.2, .16)
    box('seal', .7, .7, 1.2, red(), (-8.3, 3.4, .6), .06); cyl('pad', .75, .3, gold(), (-8.4, 1.8, .15)); cyl('pad2', .6, .1, mat('vm', (.5, .03, .015), .6), (-8.4, 1.8, .29))
    for i, (x, y) in enumerate(((-8.5, -2.6), (-7.9, -3.5))): k = koban(); k.children[0].data.materials[0] = GL(); k.scale = (.55,) * 3; k.location = (x, y, .05 + .05 * i); k.rotation_euler.z = .5 + i
    
    for l in (area((-9, 6, 12), (0, 0, 0), 5, 3600), area((8, -7, 12), (0, 0, 0), 5, 1700, (1, .8, .55))): l.visible_glossy = False
    c, t = cam((0, -.001, 22), (0, 0, 0), 40); return 1

def door():   # one gold sliding door, seen flat (960x1080 half of the screen)
    stage(6, 22); w = 9.6; h = 10.8
    m = bpy.data.materials['leaf']; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith(('panel', 'edge', 'floor'))]
    o = mesh('panel', [(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [(0, 1, 2, 3)], m, False); uv = o.data.uv_layers.new(); [setattr(uv.data[k], 'uv', q) for k, q in enumerate([(0, 0), (w, 0), (w, h), (0, h)])]
    for x in (-w / 2 + .2, w / 2 - .2): box('fr', .4, .25, h, black(), (x, -.05, h / 2), .06)
    for z in (.2, h - .2): box('fr', w, .25, .4, black(), (0, -.06, z), .06)
    k = cyl('hk', .55, .14, black(), (3.4, -.03, 5.2), 64, .04); k.rotation_euler = (pi / 2, 0, 0); k = cyl('hk2', .42, .15, gold(), (3.4, -.05, 5.2), 64, .03); k.rotation_euler = (pi / 2, 0, 0)
    area((-5, -9, 13), (0, 0, 5), 7, 2300, (1, .88, .66)); area((6, -8, 3), (0, 0, 5), 6, 500, (1, .8, .5)); c, t = cam((0, -30, h / 2), (0, 0, h / 2), 50); c.data.type = 'ORTHO'; c.data.ortho_scale = 10.8; return 1

if __name__ == '__main__':
    a = sys.argv; name = a[1]; reset(); W_, H_ = (1920, 1080) if name == 'desk' else (960, 1080) if name == 'door' else (1280, 720); sc = setup(W_, H_, 48 if name in ('desk', 'door') else 12 if name in ('title', 'flash') else 8); world((.03, .032, .036)); sc.view_settings.exposure = .35; n = globals()[name]()
    sc.frame_start = 1; sc.frame_end = n; i0, i1, st = (int(a[2]), int(a[3]), int(a[4])) if len(a) > 4 else (1, n, 1); d = R + name + '/'; os.makedirs(d, exist_ok=True); lb = {}; t0 = time.time(); c = 0
    if a[-1] == 'pos':   # label positions only, no pictures
        for i in range(1, n + 1):
            for f in TICK: f((i - 1) / 30)
            bpy.context.view_layer.update(); lb[i] = {k: [round(w2c(sc, sc.camera, Vector(p)).x, 4), round(1 - w2c(sc, sc.camera, Vector(p)).y, 4)] for k, p in LAB.items()}
        json.dump(lb, open(R + name + '.json', 'w')); print('POS', name); sys.exit()
    if a[-1] == 'x2': sc.render.resolution_percentage = 50
    for i in range(i0, min(n, i1) + 1, st):
        for f in TICK: f((i - 1) / 30)
        bpy.context.view_layer.update()
        lb[i] = {k: [round(w2c(sc, sc.camera, Vector(p)).x, 4), round(1 - w2c(sc, sc.camera, Vector(p)).y, 4)] for k, p in LAB.items()}
        fp = d + '%04d.jpg' % i
        if os.path.exists(fp) and st == 1: continue
        sc.render.filepath = fp + '.tmp.jpg'; bpy.ops.render.render(write_still=True); os.replace(fp + '.tmp.jpg', fp); c += 1
    if LAB and st == 1: json.dump(lb, open(R + name + '.json', 'w'))
    print('DONE', name, n, 'sec/frame', round((time.time() - t0) / max(1, c), 2))

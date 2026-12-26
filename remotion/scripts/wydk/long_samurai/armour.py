# A full samurai armour on its chest, built row by row (helmet with ribbed bowl and neck guard, half mask, cuirass,
# shoulder guards, skirt panels, sleeves, shin guards). Every piece hangs on its own empty so it can fly in.
from s3d import *
def lacemat(lac, silk, name):
    def fn(nt, b):   # 'av' 0 (bottom, lacquer) .. 1 (top, silk cords); 'au' runs along the row
        av = nt.nodes.new('ShaderNodeAttribute'); av.attribute_name = 'av'; r = ramp(nt, av.outputs['Fac'], [(.40, lac), (.43, silk)]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
        q = ramp(nt, av.outputs['Fac'], [(.40, (.14,) * 3), (.43, (.65,) * 3)]); nt.links.new(q.outputs[0], b.inputs['Roughness'])
        c = ramp(nt, av.outputs['Fac'], [(.40, (1,) * 3), (.43, (0,) * 3)]); nt.links.new(c.outputs[0], b.inputs['Coat Weight'])
    return mat(name, fn=fn, coat=1)
def row(path, h, lean, m, n, parent, th=.05, cords=2, trim=True):
    """path(u)->(x,y), outward normal by finite difference; one row of small plates, top half covered by silk cords"""
    def f(u, v):
        x, y = path(u); x1, y1 = path(min(1, u + .001)); x0, y0 = path(max(0, u - .001)); tx, ty = x1 - x0, y1 - y0; L = math.hypot(tx, ty); nx, ny = ty / L, -tx / L
        q = u * n * (cords if v > .41 else 1); r = .035 * abs(math.sin(pi * q)) ** .6 + (.025 if v > .41 else 0) + lean * (1 - v)
        return (x + nx * r, y + ny * r, h * v - h)
    V = []; F = []; U = []; W = []; vs = [0, .02, .2, .39, .402, .418, .43, .6, .8, .97, 1]; nu = n * cords * 6
    for v in vs:
        for i in range(nu + 1): V.append(f(i / nu, v)); U.append(i / nu); W.append(v)
    for j in range(len(vs) - 1):
        for i in range(nu): a = j * (nu + 1) + i; F.append((a, a + 1, a + nu + 2, a + nu + 1))
    o = mesh('row', V, F, m, True, parent, {'au': U, 'av': W}); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = th; s.offset = -1; return o
def armour(lac=(.33, .012, .008), silk=(.012, .11, .062)):
    root = empty('armour'); P = {k: empty(k, root) for k in ('chest', 'shin', 'skirt', 'do', 'sleeve_l', 'sleeve_r', 'sode_l', 'sode_r', 'mask', 'helmet')}
    M = lacemat((.012, .01, .01), silk, 'lace'); MR = lacemat(lac, silk, 'lacer'); G = gold(); B = black(); R = red()
    # armour chest
    c = P['chest']; box('hitsu', 5.4, 4.4, 4.2, B, (0, .3, 2.1), .12, c); box('lid', 5.7, 4.7, .55, B, (0, .3, 4.4), .12, c)
    for x in (-2.72, 2.72):
        for z in (.2, 4.05):
            for y in (-1.95,): box('fit', .12, .5, .42, G, (x, y, z), .03, c)
    for x in (-2.5, 2.5):
        for z in (.25, 3.95): box('fit', .55, .1, .42, G, (x, -1.93, z), .03, c)
    crest = lambda s: [[(s * 1.0 * math.cos(a), s * 1.0 * math.sin(a)) for a in [2 * pi * i / 64 for i in range(64)]], [(s * .84 * math.cos(a), s * .84 * math.sin(a)) for a in [2 * pi * i / 64 for i in range(64)]]]
    # crescent crest (echoes the hero's single strand)
    def cres(s): 
        a = [(s * .62 * math.cos(t), s * .62 * math.sin(t)) for t in [(-215 + 250 * i / 40) * pi / 180 for i in range(41)]]; d = [(s * .5 * math.cos(t), s * (.5 * math.sin(t) + .2)) for t in [(20 - 220 * i / 40) * pi / 180 for i in range(41)]]; return a + d
    k = flat('mon', crest(.85), G, .02, .012, c); k.location = (0, -1.92, 2.2); k.rotation_euler = (pi / 2, 0, 0); k = flat('mon2', [cres(.95)], G, .02, .012, c); k.location = (0, -1.93, 2.15); k.rotation_euler = (pi / 2, 0, 0)
    # shin guards standing in front of the chest
    for s in (-1, 1):
        q = grid('sune', lambda u, v: (s * 1.05 + (.46 + .1 * math.sin(v * pi * .8)) * math.cos(pi + pi * u), -2.35 - (.5 + .1 * math.sin(v * pi)) * math.sin(pi * u) + .1 , .12 + 3.0 * v), 40, 20, R, parent=P['shin'], solid=.05)
        for i in range(5): a = pi * (i + .5) / 5; tube('sp', [(s * 1.05 + (.5 + .1 * math.sin(v * pi * .8)) * math.cos(pi + a), -2.25 - (.54 + .1 * math.sin(v * pi)) * math.sin(a), .16 + 2.9 * v) for v in (0, .25, .5, .75, 1)], .028, G, P['shin'])
        for z in (.8, 2.4): tube('co', [(s * 1.05 + .6 * math.cos(pi + pi * u), -2.25 - .64 * math.sin(pi * u), z) for u in [i / 12 for i in range(13)]], .045, silkw(), P['shin'])
        box('foot', 1.1, 1.5, .12, B, (s * 1.05, -2.5, .06), .03, P['shin'])
    Z = 5.35   # top of the chest lid
    # skirt panels
    for i, a in enumerate((-2, -1, 0, 1, 2)):
        e = empty('ks', P['skirt']); w = 1.62
        for j in range(4):
            y = -1.72 - .16 * j - (.25 if abs(a) < 1 else 0); an = a * .52
            def pth(u, j=j, an=an, a=a): t = an + (u - .5) * (.47 - .015 * j); rr = 1.95 + .27 * j; c = 1 + .03 * (a % 2); return (rr * c * math.sin(t), .1 - rr * c * .8 * math.cos(t))
            o = row(pth, .78, .08, MR if j == 3 else M, 9, e); o.location.z = Z + 1.95 - .6 * j
        for w in (-.3, 0, .3): t = a * .52 + w * .6; tube('yurugi', [(1.8 * math.sin(t), .1 - 1.4 * math.cos(t), Z + 2.25), (1.95 * math.sin(t), .1 - 1.56 * math.cos(t), Z + 1.75)], .045, silkr(), e)
    # cuirass: elliptic body, wider at the shoulders
    def torso(ax, ay): return lambda u: (ax * math.sin((u - .5) * 2 * pi * .86), .1 - ay * math.cos((u - .5) * 2 * pi * .86))
    for j in range(6):
        g = 1.7 + .15 * j - .02 * j * j * .5; o = row(torso(g, g * .72), .74, .03, MR if j == 0 else M, 40, P['do']); o.location.z = Z + 2.7 + .56 * j
    grid('muna', lambda u, v: ((2.0 - .5 * v) * math.sin((u - .5) * 2.1), .1 - (1.6 - .16 * v) * math.cos((u - .5) * 2.1), Z + 5.45 + (.62 + .22 * abs(2 * u - 1) ** 2) * v), 60, 10, R, parent=P['do'], solid=.07)
    tube('rim', [((1.5) * math.sin((u - .5) * 2.1), .06 - 1.47 * math.cos((u - .5) * 2.1), Z + 6.07 + .22 * abs(2 * u - 1) ** 2) for u in [i / 16 for i in range(17)]], .05, G, P['do'])
    k = flat('mon3', crest(.36), G, .015, .01, P['do']); k.location = (0, -1.42, Z + 5.75); k.rotation_euler = (pi / 2 - .1, 0, 0)
    for s in (-1, 1): tube('wata', [(s * 1.0, -1.2, Z + 6.1), (s * 1.12, -.9, Z + 6.75), (s * 1.15, -.1, Z + 6.95), (s * 1.12, .8, Z + 6.6)], .24, B, P['do']); tube('ag', [(s * 1.0, -1.52, Z + 5.1), (s * .98, -1.5, Z + 6.3)], .05, silkr(), P['do'])
    tube('belt', [(1.78 * math.sin(t), .1 - 1.3 * math.cos(t), Z + 2.85) for t in [2 * pi * i / 24 for i in range(24)]], .11, silkw(), P['do'], True)
    grid('under', lambda u, v: (1.5 * math.sin(2 * pi * u) * (1 - .55 * v ** 3), .1 - 1.05 * math.cos(2 * pi * u) * (1 - .5 * v ** 3), Z + .1 + 7.3 * v), 40, 24, mat('cloth', (.012, .016, .022), .9), True, P['do'])
    # sleeves + shoulder guards
    for s, sl, so in ((-1, 'sleeve_l', 'sode_l'), (1, 'sleeve_r', 'sode_r')):
        A = [Vector((s * 1.75, 0, Z + 6.15)), Vector((s * 2.55, -.1, Z + 4.9)), Vector((s * 2.75, -.55, Z + 3.4)), Vector((s * 2.3, -1.5, Z + 2.35))]
        def bz(t): return (1 - t) ** 3 * A[0] + 3 * (1 - t) ** 2 * t * A[1] + 3 * (1 - t) * t * t * A[2] + t ** 3 * A[3]
        def arm(u, v, off=0):
            p = bz(v); d = (bz(min(1, v + .01)) - bz(max(0, v - .01))).normalized(); a = d.cross(Vector((0, 1, 0))).normalized(); b = d.cross(a); r = .62 - .2 * v + off; return p + a * r * math.cos(2 * pi * u) + b * r * math.sin(2 * pi * u)
        grid('arm', lambda u, v: arm(u, v), 32, 24, mat('cloth2', (.02, .05, .075), .9, sheen=.5, fn=lambda nt, b: bump(nt, b, 9, .5, 'ShaderNodeTexVoronoi', .02)), True, P[sl])
        for q in range(8):
            for w in range(6): p = arm(w / 6 + (q % 2) / 12, .42 + q * .072, .02); 
            tube('chain', [arm(w / 12, .36 + q * .08, .03) for w in range(12)], .022, iron(), P[sl], True)
        for w in range(7): tube('spl', [arm(w / 7, v, .05) for v in (.55, .65, .75, .85, .95)], .05, R, P[sl])
        grid('hand', lambda u, v: bz(1) + (arm(u, 1, 0) - bz(1)) * (1.12 * math.cos(v * pi / 2) ** .5) * 1.0 + Vector((-s * .10, -.42, -.42)) * math.sin(v * pi / 2), 32, 12, R, True, P[sl])
        tube('hr', [arm(w / 12, 1, .05) for w in range(12)], .04, G, P[sl], True)
        for j in range(6):
            def ps(u, s=s): t = (u - .5) * .95; r = 2.5; return (r * math.sin(t), r - r * math.cos(t) - .0)
            o = row(ps, .74, .05, MR if j == 5 else M, 14, P[so]); o.location = (0, -.02 * j, -.56 * j) 
        grid('kan', lambda u, v: ((2.5 + .06 * v) * math.sin((u - .5) * .97), 2.5 - (2.5 + .06 * v) * math.cos((u - .5) * .97) - .06, -.06 + .36 * v), 30, 4, R, parent=P[so], solid=.07)
        tube('kr', [(2.55 * math.sin(t), 2.5 - 2.55 * math.cos(t) - .1, .32) for t in [(-.485 + .97 * i / 10) for i in range(11)]], .05, G, P[so])
        for q in (-.7, .7): tube('sk', [(q, .02, .3), (q * .6, .5, .75), (q * .3 - s * .5, 1.1, .7)], .05, silkr(), P[so])
        P[so].location = (s * 3.0, -.75, Z + 6.2); P[so].rotation_euler = (.04, -s * .06, s * .62)
    # head post, mask, helmet
    H = Z + 8.55; hd = P['mask']
    grid('head', lambda u, v: (.92 * math.sin(pi * v) * math.sin(2 * pi * u), .05 - .98 * math.sin(pi * v) * math.cos(2 * pi * u), H - .15 - 1.12 * math.cos(pi * v) * -1 * -1), 40, 24, mat('void', (.004, .004, .005), .9), True, hd)
    def face(u, v):   # half mask: from under the eyes to the chin
        t = (u - .5) * 2.5; z = -.12 - 1.12 * v; r = 1.02 * (1 - .32 * v ** 2.2); y = -math.cos(t) * r * 1.08; x = math.sin(t) * r * .98
        y -= .10 * math.exp(-((v - .86) / .13) ** 2) * math.exp(-(t / .42) ** 2)            # chin
        y -= .09 * math.exp(-((v - .16) / .12) ** 2) * math.exp(-((abs(t) - .62) / .26) ** 2)  # cheekbones
        y -= .30 * math.exp(-((v - .16) / .16) ** 2) * math.exp(-(t / .17) ** 2)              # ridge
        y += .10 * math.exp(-((v - .53) / .05) ** 2) * math.exp(-(t / .46) ** 4)              # mouth opening
        y -= .05 * math.exp(-((v - .43) / .04) ** 2) * math.exp(-(t / .5) ** 4) + .05 * math.exp(-((v - .63) / .04) ** 2) * math.exp(-(t / .42) ** 4)
        return (x, .02 + y, H + z)
    grid('men', face, 120, 90, R, parent=hd, solid=.05)
    for s in (-1, 1):
        for q in range(9): t = s * (.07 + .055 * q); p = face(.5 + t / 2.5, .4); tube('mo', [(p[0], p[1] - .02, p[2] - .0), (p[0] * 1.12 + s * .04, p[1] - .12, p[2] - .06), (p[0] * 1.25 + s * .12, p[1] - .1, p[2] - .2 - .02 * q)], .02, silkw(), hd)
        tube('hc', [(s * .8, -.5, H - .5), (s * .78, -.86, H - 1.0), (s * .30, -1.14, H - 1.36), (0, -1.18, H - 1.45)], .06, silkr(), hd)
    tube('hc2', [(0, -1.2, H - 1.42), (.18, -1.27, H - 1.7), (.1, -1.32, H - 2.1)], .055, silkr(), hd); tube('hc3', [(0, -1.2, H - 1.42), (-.18, -1.27, H - 1.7), (-.12, -1.32, H - 2.05)], .055, silkr(), hd)
    for j in range(3): o = row(lambda u, j=j: ((1.0 + .12 * j) * math.sin((u - .5) * 2.6), .02 - (.95 + .14 * j) * math.cos((u - .5) * 2.6)), .5, .05, MR if j == 2 else M, 16, hd); o.location.z = H - 1.1 - .36 * j
    he = P['helmet']; n = 32
    def bowl(u, v):
        a = 2 * pi * u; q = v * pi / 2; ridge = 1 + .022 * (1 - abs(math.sin(n * a / 2))) ** 3 * math.cos(q) ** .3; r = 1.26 * math.cos(q) ** .82 * ridge; return (r * math.sin(a), .1 - r * 1.12 * math.cos(a), H + .12 + 1.2 * math.sin(q) ** .95)
    grid('hachi', bowl, n * 10, 40, B, True, he); 
    for i in range(0, n, 2): tube('suji', [Vector(bowl(i / n, v)) * 1.0 + Vector((0, 0, .004)) for v in (0, .15, .3, .45, .6, .75, .88)], .014, G, he)
    tube('koshi', [bowl(i / 32, .0) for i in range(32)], .075, G, he, True); grid('tehen', lambda u, v: ((.26 - .12 * v) * math.sin(2 * pi * u), .1 - (.26 - .12 * v) * math.cos(2 * pi * u), H + 1.27 + .16 * math.sin(v * pi)), 40, 8, G, True, he)
    grid('mabi', lambda u, v: ((1.24 + .32 * v) * math.sin((u - .5) * 2.1), .1 - (1.38 + .62 * v * math.cos((u - .5) * 1.9)) * math.cos((u - .5) * 2.1), H + .14 - .17 * v), 60, 10, R, parent=he, solid=.05)
    tube('mabr', [((1.56) * math.sin((u - .5) * 2.1), .1 - (1.38 + .62 * math.cos((u - .5) * 1.9)) * math.cos((u - .5) * 2.1), H - .03) for u in [i / 20 for i in range(21)]], .035, G, he)
    for j in range(5):   # neck guard
        def sk(u, j=j): t = (u - .5) * 2 * pi * .70 + pi; r = 1.34 + .23 * j; return (-r * 1.02 * math.sin(t) * -1, .1 - r * 1.08 * math.cos(t))
        o = row(lambda u, sk=sk: sk(u), .52, .2, MR if j == 4 else M, 30, he); o.location.z = H + .12 - .32 * j
    for s in (-1, 1):   # turned-back wings
        k = grid('fuki', lambda u, v: (s * (1.24 + .55 * v + .1 * math.sin(pi * u)), -.62 - .42 * v * (1 - .3 * u) - .12 * math.sin(v * pi), H + .12 - .62 * u - .05 * v), 14, 14, R, parent=he, solid=.06)
        k = flat('mf', crest(.2), G, .012, .01, he); k.location = (s * 1.62, -1.12, H - .14); k.rotation_euler = (pi / 2, 0, s * .55)
    k = flat('mae', [cres(2.05)], G, .05, .06, he); k.location = (0, -1.62, H + 1.6); k.rotation_euler = (pi / 2 - .12, 0, 0)
    box('daku', .3, .14, .7, G, (0, -1.47, H + .42), .04, he, (-.2, 0, 0))
    return root, P

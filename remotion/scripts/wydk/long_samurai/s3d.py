# Shared Blender (Cycles CPU) kit for the showpiece scenes of "Your Life as a Samurai": gold-leaf screen, black lacquer
# floor, katana and wakizashi built from their real parts, a full armour built row by row. Units: 1 = 10 cm.
import bpy, math, random, os, sys
from mathutils import Vector, Matrix
pi = math.pi
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global MATS; MATS = {}
MATS = {}
def mat(name, col=(.5, .5, .5), rough=.4, metal=0, coat=0, spec=.5, fn=None, sheen=0, emit=0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .04; b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Specular IOR Level'].default_value = spec
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    if fn: fn(m.node_tree, b)
    MATS[name] = m; return m
def bump(nt, b, scale, strength, kind='ShaderNodeTexNoise', dist=.02, detail=4):
    c = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new(kind); n.inputs['Scale'].default_value = scale
    if 'Detail' in n.inputs: n.inputs['Detail'].default_value = detail
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
    nt.links.new(c.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal']); return n
def ramp(nt, src, stops):
    r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1)
    nt.links.new(src, r.inputs[0]); return r
gold = lambda: mat('gold', (.95, .62, .2), .22, 1, fn=lambda nt, b: bump(nt, b, 9, .08))
goldpale = lambda: mat('goldp', (1, .74, .36), .28, 1)
iron = lambda: mat('iron', (.035, .034, .036), .42, .85, fn=lambda nt, b: bump(nt, b, 30, .25))
black = lambda: mat('black', (.006, .006, .007), .16, 0, 1)
red = lambda: mat('red', (.33, .012, .008), .2, 0, 1)
silkg = lambda: mat('silkg', (.014, .125, .07), .6, 0, sheen=.5)
silkr = lambda: mat('silkr', (.42, .022, .014), .6, 0, sheen=.6)
silkw = lambda: mat('silkw', (.75, .68, .52), .7, 0, sheen=.4)
def woodfn(nt, b, a=(.16, .062, .02), c=(.36, .16, .055)):
    co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.35, 5, 5)
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 7; n.inputs['Distortion'].default_value = .8
    nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector'])
    r = ramp(nt, n.outputs[0], [(.35, a), (.65, c)]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
wood = lambda: mat('wood', rough=.35, coat=.35, fn=woodfn)
palewood = lambda: mat('palewood', rough=.5, coat=.15, fn=lambda nt, b: woodfn(nt, b, (.55, .33, .14), (.78, .55, .28)))
paper = lambda: mat('paper', (.86, .79, .62), .85)

def link(o, m=None, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    return o
def mesh(name, V, F, m=None, smooth=True, parent=None, attrs=None, bevel=0):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.validate(); me.update()
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    for k, vals in (attrs or {}).items(): a = me.attributes.new(k, 'FLOAT', 'POINT'); a.data.foreach_set('value', vals)
    o = link(bpy.data.objects.new(name, me), m, parent)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    return o
def grid(name, f, nu, nv, m, close_u=False, parent=None, attrs=False, smooth=True, solid=0):
    V = []; F = []; U = []; W = []
    for j in range(nv + 1):
        for i in range(nu + (0 if close_u else 1)):
            u, v = i / nu, j / nv; V.append(f(u, v)); U.append(u); W.append(v)
    s = nu if close_u else nu + 1
    for j in range(nv):
        for i in range(nu): a = j * s + i; b = j * s + (i + 1) % s; F.append((a, b, b + s, a + s))
    o = mesh(name, V, F, m, smooth, parent, {'au': U, 'av': W} if attrs else None)
    if solid: q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = solid
    return o
def box(name, sx, sy, sz, m, loc=(0, 0, 0), bevel=.03, parent=None, rot=None):
    x, y, z = sx / 2, sy / 2, sz / 2; V = [(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)]
    o = mesh(name, V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, False, parent, bevel=bevel); o.location = loc
    if rot: o.rotation_euler = rot
    return o
def cyl(name, r, h, m, loc=(0, 0, 0), n=64, bevel=.03, parent=None, sx=1, sy=1):
    V = [(r * sx * math.cos(2 * pi * i / n), r * sy * math.sin(2 * pi * i / n), z) for z in (-h / 2, h / 2) for i in range(n)]
    F = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    o = mesh(name, V, F, m, False, parent, bevel=bevel); o.location = loc; return o
def flat(name, loops, m, depth=.05, bevel=.02, parent=None):   # filled outline (first loop) with holes, in XY
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = depth; c.bevel_depth = bevel; c.bevel_resolution = 3
    for L in loops: s = c.splines.new('POLY'); s.points.add(len(L) - 1); s.use_cyclic_u = True; [setattr(p, 'co', (*q, 0, 1)) for p, q in zip(s.points, L)]
    return link(bpy.data.objects.new(name, c), m, parent)
def tube(name, pts, r, m, parent=None, cyclic=False):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 4; s.use_cyclic_u = cyclic
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    return link(bpy.data.objects.new(name, c), m, parent)
def empty(name='e', parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(o); o.parent = parent; return o

# ---------------------------------------------------------------- stage: gold-leaf folding screen + black lacquer floor
def stage(dist=14, h=22, gold_strength=1.0):
    def leaf(nt, b):
        co = nt.nodes.new('ShaderNodeTexCoord'); br = nt.nodes.new('ShaderNodeTexBrick'); br.offset = 0; br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = 1.9; br.inputs['Row Height'].default_value = 1.9
        br.inputs['Mortar Size'].default_value = .025; br.inputs['Color1'].default_value = (.55, .33, .09, 1); br.inputs['Color2'].default_value = (.8, .52, .17, 1); br.inputs['Mortar'].default_value = (.95, .7, .3, 1); br.inputs['Bias'].default_value = 0
        nt.links.new(co.outputs['UV'], br.inputs['Vector']); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.1; n.inputs['Detail'].default_value = 8; nt.links.new(co.outputs['UV'], n.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .7; r = ramp(nt, n.outputs[0], [(.3, (.35, .3, .25)), (.65, (1, 1, 1))])
        nt.links.new(br.outputs[0], mx.inputs[6]); nt.links.new(r.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        r2 = ramp(nt, n.outputs[0], [(.3, (.55, .55, .55)), (.7, (.3, .3, .3))]); nt.links.new(r2.outputs[0], b.inputs['Roughness'])
    m = mat('leaf', metal=1, fn=leaf); w = 7.6
    for i in range(-5, 5):
        z = .85 if i % 2 else 0; x0, x1 = i * w, (i + 1) * w; y0, y1 = (dist - .0 - z * 1, dist - (1 - z / .85) * .85 * 1 if z else dist - .85)
        o = mesh('panel', [(x0, y0, 0), (x1, y1, 0), (x1, y1, h), (x0, y0, h)], [(0, 1, 2, 3)], m, False); uv = o.data.uv_layers.new(); [setattr(uv.data[k], 'uv', q) for k, q in enumerate([(x0, 0), (x1, 0), (x1, h), (x0, h)])]
        box('edge', .16, .16, h, black(), (x1, y1 - .06, h / 2))
    f = mesh('floor', [(-80, -60, 0), (80, -60, 0), (80, dist + 3, 0), (-80, dist + 3, 0)], [(0, 1, 2, 3)], mat('floor', (.004, .0045, .005), .13, 0, .6, fn=lambda nt, b: bump(nt, b, .5, .02, dist=.05)), False); return f
def area(loc, tgt, size, power, col=(1, .93, .82), sy=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = col
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    o = link(bpy.data.objects.new('a', l)); o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def world(col=(.02, .022, .026), s=1):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*col, 1); w.node_tree.nodes['Background'].inputs[1].default_value = s
def cam(loc, tgt, lens=50, f=None, fstop=4):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = link(bpy.data.objects.new('c', c)); bpy.context.scene.camera = o; t = empty('tgt'); t.location = tgt; o.location = loc
    k = o.constraints.new('TRACK_TO'); k.target = t; k.track_axis = 'TRACK_NEGATIVE_Z'; k.up_axis = 'UP_Y'
    if f is not None: c.dof.use_dof = True; c.dof.focus_distance = f; c.dof.aperture_fstop = fstop
    return o, t
def setup(w=1600, h=900, samples=24):
    sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .05
    c.max_bounces = 5; c.glossy_bounces = 4; c.diffuse_bounces = 2; c.transmission_bounces = 2; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 3
    r.resolution_x = w; r.resolution_y = h; r.use_persistent_data = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 95; sc.render.fps = 30; r.use_motion_blur = False
    return sc
E = lambda u: (lambda q: q * q * (3 - 2 * q))(max(0, min(1, u)))
EO = lambda u: 1 - (1 - max(0, min(1, u))) ** 3

# ---------------------------------------------------------------- sword. X = length (blade toward +X), Z up, edge toward -Z
def sword(L=7.0, wrap=silkg, saya_col=None, grip=2.5, up=1, parts=('blade', 'habaki', 'tsuba', 'tsuka', 'saya')):
    """returns root and dict of part empties; curve: gentle sori"""
    root = empty('sword'); P = {k: empty(k, root) for k in parts}; S = .017 * L
    zc = lambda x: S * 4 * (x / L) * (x / L - 1) * -1 * -1 if 0 <= x <= L else S * 4 * (x / L) * (x / L - 1)
    zc = lambda x: .0085 * (x - L * .45) ** 2 * (7 / L) - .0085 * (L * .45) ** 2 * (7 / L)   # both ends rise a little
    if 'blade' in P:
        n = 240; tip = .42; V = []; F = []; U = []; W = []
        for i in range(n + 1):
            x = -.0 + L * i / n; w = .325 - .085 * x / L; t = .07 - .018 * x / L; q = 0
            if x > L - tip: q = (x - (L - tip)) / tip
            top = w * .5; bot = -w * .5; bot = bot + (top - bot) * (q ** 1.9) * .985; sh = bot + (top - bot) * .62; th = t * (1 - q ** 3) + .002
            for (y, z, v) in ((0, bot, 0), (-th * .55, bot + (sh - bot) * .5, .31), (-th, sh, .62), (-th * .62, top - .012, .97), (0, top, 1), (th * .62, top - .012, .97), (th, sh, .62), (th * .55, bot + (sh - bot) * .5, .31)):
                V.append((x, y, z + zc(x))); U.append(x); W.append(v)
        for i in range(n):
            for j in range(8): a = i * 8 + j; b = i * 8 + (j + 1) % 8; F.append((a, b, b + 8, a + 8))
        def steel(nt, b):
            au = nt.nodes.new('ShaderNodeAttribute'); au.attribute_name = 'au'; av = nt.nodes.new('ShaderNodeAttribute'); av.attribute_name = 'av'
            cb = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(au.outputs['Fac'], cb.inputs[0]); n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 3.2; n1.inputs['Detail'].default_value = 3; nt.links.new(cb.outputs[0], n1.inputs['Vector'])
            ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = -.42; ad.inputs[2].default_value = .2; nt.links.new(n1.outputs[0], ad.inputs[0])
            sm = nt.nodes.new('ShaderNodeMath'); nt.links.new(av.outputs['Fac'], sm.inputs[0]); nt.links.new(ad.outputs[0], sm.inputs[1])
            co = ramp(nt, sm.outputs[0], [(.13, (.93, .95, .97)), (.2, (1, 1, 1)), (.235, (.33, .36, .4)), (1, (.4, .43, .47))]); nt.links.new(co.outputs[0], b.inputs['Base Color'])
            ro = ramp(nt, sm.outputs[0], [(.13, (.34,) * 3), (.2, (.42,) * 3), (.25, (.16,) * 3), (1, (.1,) * 3)]); nt.links.new(ro.outputs[0], b.inputs['Roughness'])
        me = mesh('blade', V, F, mat('steel', metal=1, fn=steel), False, P['blade'], {'au': U, 'av': W})
        # tang (nakago), hidden unless taken apart
        grid('tang', lambda u, v: ((-grip * .82 * u), .055 * math.cos(2 * pi * v) * (1 - .3 * u), .12 * math.sin(2 * pi * v) * (1 - .35 * u) + zc(-grip * .82 * u)), 24, 20, mat('tang', (.09, .05, .03), .6, .8), parent=P['blade'])
    ell = lambda x0, x1, ry, rz, m, p, nm, ny=1: grid(nm, lambda u, v: (x0 + (x1 - x0) * v, ry * math.cos(2 * pi * u), rz * math.sin(2 * pi * u) + zc(x0 + (x1 - x0) * v)), 48, max(1, ny), m, True, p)
    def cap(x, ry, rz, m, p, s=1): flat_ = [(x + s * .05 * math.cos(a * pi / 12), 0, 0) for a in range(6)]; return grid('cap', lambda u, v: (x + s * .06 * math.sin(v * pi / 2), ry * math.cos(v * pi / 2) * math.cos(2 * pi * u), rz * math.cos(v * pi / 2) * math.sin(2 * pi * u) + zc(x)), 48, 6, m, True, p)
    if 'habaki' in P: ell(.0, .3, .098, .185, gold(), P['habaki'], 'habaki'); cap(.3, .1, .19, gold(), P['habaki'])
    if 'tsuba' in P:
        out = [(.405 * math.cos(a) * (1 + .035 * math.cos(4 * a)), .43 * math.sin(a) * (1 + .035 * math.cos(4 * a))) for a in [2 * pi * i / 96 for i in range(96)]]
        holes = [[(.05 * math.cos(a), .15 * math.sin(a)) for a in [2 * pi * i / 24 for i in range(24)]]]
        for k in range(8):
            a0 = (k + .5) * pi / 4; holes.append([((.205 + .1 * v) * math.cos(a0 + s * (.24 if v else .14)), (.225 + .1 * v) * math.sin(a0 + s * (.24 if v else .14))) for v, s in ((0, -1), (1, -1), (1, 0), (1, 1), (0, 1))])
        o = flat('tsuba', [out] + holes, iron(), .018, .012, P['tsuba']); o.matrix_basis = Matrix.Translation((-.03, 0, zc(0))) @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        r_ = tube('rim', [(-.03, x * 1.0, y * 1.0 + zc(0)) for x, y in out[::3]], .028, gold(), P['tsuba'], True)
    if 'tsuka' in P:
        x0, x1 = -.07, -grip; wid = lambda u: 1 - .1 * math.sin(pi * u)
        def ray(nt, b): n = bump(nt, b, 26, .9, 'ShaderNodeTexVoronoi', .012)
        grid('same', lambda u, v: (x0 + (x1 - x0) * v, .125 * wid(v) * math.cos(2 * pi * u), .185 * wid(v) * math.sin(2 * pi * u) + zc(x0 + (x1 - x0) * v)), 48, 40, mat('same', (.86, .82, .7), .45, fn=ray), True, P['tsuka'])
        turns = grip * 2.9; w = .088
        for sgn in (1, -1):
            for ph in (0, .5):
                def rib(u, v, sgn=sgn, ph=ph):
                    s = x0 - .1 + (x1 - x0 + .2) * u; a = sgn * 2 * pi * (turns * .5 * u + ph) + pi / 2; q = (v - .5) * 2; cr = .022 * (1 - q ** 4) + .012 * (.5 + .5 * sgn * math.cos(2 * a)); s += q * w * .72
                    return (max(x1, min(x0, s)), (.127 * wid(u) + cr) * math.cos(a), (.187 * wid(u) + cr) * math.sin(a) + zc(s))
                grid('ito', rib, int(90 * grip), 6, wrap(), parent=P['tsuka'])
        ell(x0, x0 - .13, .15, .215, gold(), P['tsuka'], 'fuchi'); ell(x1 + .1, x1, .148, .212, gold(), P['tsuka'], 'kashira'); cap(x1, .148, .212, gold(), P['tsuka'], -1); 
        for s in (1, -1):
            m_ = grid('menuki', lambda u, v: (-grip * (.36 if s > 0 else .62) + .2 * math.cos(2 * pi * u) * (1 - v), s * (.142 + .035 * math.sin(v * pi / 2)), .055 * math.sin(2 * pi * u) * (1 - v) * (1 + .4 * math.cos(6 * pi * u)) + zc(-1)), 40, 6, gold(), True, P['tsuka'])
    if 'saya' in P:
        m = saya_col or black(); e = L + .16; k = lambda x: 1 - .16 * x / L
        grid('saya', lambda u, v: (.0 + (e - .0) * v, .145 * k(e * v) * math.cos(2 * pi * u), .232 * k(e * v) * math.sin(2 * pi * u) + zc(e * v)), 48, 80, m, True, P['saya'])
        ell(.0, .13, .152, .24, mat('horn', (.02, .014, .01), .2, 0, .5), P['saya'], 'koi'); ell(e - .28, e, .152 * k(e), .24 * k(e), gold(), P['saya'], 'kojiri', 4); cap(e, .152 * k(e), .24 * k(e), gold(), P['saya'])
        g = tube('kuri', [(1.02, -.12, zc(1)), (1.02, -.22, zc(1)), (1.18, -.24, zc(1)), (1.34, -.22, zc(1)), (1.34, -.12, zc(1))], .055, m, P['saya'])
        z1 = zc(1.1)
        for q in range(5): tube('sageo', [(.98 + q * .085 + .03 * math.cos(a), .178 * math.cos(a), .262 * math.sin(a) + z1) for a in [2 * pi * i / 14 for i in range(14)]], .036, wrap(), P['saya'], True)
        zz = lambda q: z1 + q * up; dn = -.262 * (up < 0) * 0
        tube('sageo2', [(1.2, -.2, zz(0)), (1.24, -.3, zz(-.1)), (1.5, -.25, zz(-.3)), (1.95, -.22, zz(-.42)), (2.3, -.24, zz(-.28)), (2.05, -.28, zz(-.16)), (1.7, -.26, zz(-.3)), (1.75, -.25, zz(-.6)), (1.8, -.24, zz(-.95))], .036, wrap(), P['saya'])
    return root, P

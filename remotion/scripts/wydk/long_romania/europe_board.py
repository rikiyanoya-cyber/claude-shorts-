# Europe board for the long-form Romania episode (Blender, Cycles CPU), horizontal 16:9.
# Built on brass_map.py: same extrude-and-rise idea, recoloured to the series' storybook palette
# (dark teal board, cream countries, amber Romania rising, a soft glow), slow aerial glide toward Romania.
# usage: python -I europe_board.py OUT_DIR START END [RES_PERCENT] [SAMPLES] [FRAMES]
import sys, json, math
import bpy, bmesh

out_dir, f0, f1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
res_pct = int(sys.argv[4]) if len(sys.argv) > 4 else 50
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 24
FR = int(sys.argv[6]) if len(sys.argv) > 6 else 120
HERE = __file__.rsplit('/', 1)[0]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 1, FR
sc.render.fps = 30

def srgb(h):  # hex -> linear rgb
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
def mat(name, hexc, rough=0.6, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(hexc), 1); b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb(hexc), 1); b.inputs['Emission Strength'].default_value = emit
    return m
BOARD = mat('board', '#22413B', 0.75)
LAND = mat('land', '#EFE4C8', 0.65)
EDGE = mat('edge', '#131B1A', 0.8)
AMBER = mat('amber', '#E8A94A', 0.45)
GLOW = mat('glow', '#F2C27A', 0.4, emit=2.5)

bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, 0)); bpy.context.object.data.materials.append(BOARD)
nt = BOARD.node_tree   # faint engraved grid, as on the brass board
tex = nt.nodes.new('ShaderNodeTexBrick'); tex.inputs['Scale'].default_value = 40
bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.08
nt.links.new(tex.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], nt.nodes['Principled BSDF'].inputs['Normal'])

R = json.load(open(HERE + '/../data/europe_rings.json'))
LON0, LAT0, S = 25.0, 46.0, 0.62
def proj(lon, lat): return ((lon - LON0) * S * math.cos(math.radians(LAT0)), (lat - LAT0) * S * 1.18)
def slab(name, rings, h, m, clip=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    for r in rings:
        pts = [(lo, la) for lo, la in r[:-1] if (clip is None or (-12 < lo < 45 and 34 < la < 62))]
        if len(pts) < 4: continue
        try:
            f = bm.faces.new([bm.verts.new((*proj(lo, la), 0)) for lo, la in pts])
        except ValueError: continue
        ex = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, h))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.data.materials.append(m)
    bv = o.modifiers.new('b', 'BEVEL'); bv.width = 0.02; bv.segments = 2
    return o
for cid, rings in R.items():
    if cid in ('642', '643'): continue   # Russia's huge outline does not clip cleanly at this scale; the board ends at Ukraine/Belarus
    slab('c' + cid, rings, 0.05 + 0.02 * (int(cid) % 3) / 2, LAND)   # tiny height steps draw the borders as shadow lines
rou = slab('romania', R['642'], 0.45, AMBER)
rou.scale = (1, 1, 0.01); rou.keyframe_insert('scale', frame=int(FR * 0.12))
rou.scale = (1, 1, 1); rou.keyframe_insert('scale', frame=int(FR * 0.45))
bx, by = proj(25.0, 45.9)
AMBER.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (*srgb('#E8A94A'), 1)
em = AMBER.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']   # Romania starts to glow as it rises
em.default_value = 0.0; em.keyframe_insert('default_value', frame=int(FR * 0.3))
em.default_value = 0.6; em.keyframe_insert('default_value', frame=int(FR * 0.6))
bpy.ops.object.light_add(type='AREA', location=(-6, -8, 12)); k = bpy.context.object
k.data.energy = 5200; k.data.size = 8; k.data.color = (1.0, 0.86, 0.66); k.rotation_euler = (math.radians(35), 0, math.radians(-30))
bpy.ops.object.light_add(type='AREA', location=(8, 6, 6)); rim = bpy.context.object
rim.data.energy = 1200; rim.data.size = 6; rim.data.color = (0.6, 0.8, 0.85); rim.rotation_euler = (math.radians(65), 0, math.radians(130))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (*srgb('#0E1C1E'), 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6

cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
cd.lens = 32; cd.dof.use_dof = True; cd.dof.aperture_fstop = 4.0
tg = bpy.data.objects.new('t', None); sc.collection.objects.link(tg)
tg.location = (-3.0, 3.0, 0.0); tg.keyframe_insert('location', frame=1)
tg.location = (bx, by, 0.3); tg.keyframe_insert('location', frame=FR)
tr = cam.constraints.new('TRACK_TO'); tr.target = tg; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
cd.dof.focus_object = tg
cam.location = (-3.0, -16.0, 17.0); cam.keyframe_insert('location', frame=1)      # high over Europe
cam.location = (bx + 2.2, by - 8.5, 5.2); cam.keyframe_insert('location', frame=FR)  # glide down toward Romania

r = sc.render
r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, res_pct
r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 92
for fr in range(f0, f1 + 1):
    sc.frame_set(fr); r.filepath = f'{out_dir}/f{fr:04d}.jpg'; bpy.ops.render.render(write_still=True)

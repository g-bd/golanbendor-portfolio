"""Cycles stills of the project scenes, from public/scenes.json. Cards, social images and the no-WebGL fallback use them.
   python projects.py <scenes.json> <out.png> <google|counts|beersheva|docs> <dark|light> [samples] [scale%]"""
import bpy, json, math, random, sys
from mathutils import Vector
src, out, kind, theme = sys.argv[1:5]
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 160; scale = int(sys.argv[6]) if len(sys.argv) > 6 else 100
D = json.load(open(src)); dark = theme == 'dark'; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def lin(h): return tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)
C = {k: lin(v) for k, v in (dict(ground='#080d11', dim='#2a5361', mid='#1c8ba3', cyan='#23b4cf', hot='#ff2a58', white='#eef4f2', paper='#7d98a2') if dark else dict(ground='#e3eaed', dim='#b4c7cf', mid='#6fa6b8', cyan='#1583a1', hot='#c8123f', white='#12303f', paper='#fbfdfd')).items()}
def mat(name, color, emit=0, rough=.45, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color; p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = coat
    p.inputs['Emission Color'].default_value = color; p.inputs['Emission Strength'].default_value = emit if dark else 0
    return m
M = {'dim': mat('dim', C['dim'], .16), 'mid': mat('mid', C['mid'], .28), 'cyan': mat('cyan', C['cyan'], .55), 'hot': mat('hot', C['hot'], .75), 'white': mat('white', C['white'], .9), 'paper': mat('paper', C['paper'], 0, .8), 'ground': mat('ground', C['ground'], 0, .32 if dark else .9)}
class Boxes:
    def __init__(s): s.v, s.f, s.m = [], [], []
    def add(s, cx, cy, z, lx, ly, h, rot, key):
        c, n = math.cos(rot), math.sin(rot); i = len(s.v)
        for q in (z, z + h):
            for x, y in ((-lx, -ly), (lx, -ly), (lx, ly), (-lx, ly)): s.v.append((cx + (x * c - y * n) / 2, cy + (x * n + y * c) / 2, q))
        s.f += [(i+4, i+5, i+6, i+7), (i, i+1, i+5, i+4), (i+1, i+2, i+6, i+5), (i+2, i+3, i+7, i+6), (i+3, i, i+4, i+7), (i+3, i+2, i+1, i)]; s.m += [list(M).index(key)] * 6
    def wall(s, a, b, h, w, key): s.add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, math.hypot(b[0] - a[0], b[1] - a[1]) + w * .7, w, h, math.atan2(b[1] - a[1], b[0] - a[0]), key)
    def build(s, bevel=.04):
        m = bpy.data.meshes.new('b'); m.from_pydata(s.v, [], s.f); [m.materials.append(x) for x in M.values()]; m.polygons.foreach_set('material_index', s.m); m.update()
        o = bpy.data.objects.new('b', m); S.collection.objects.link(o); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
def ball(x, y, z, r, key):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=32, ring_count=16); o = bpy.context.object; o.data.materials.append(M[key]); bpy.ops.object.shade_smooth()
B = Boxes(); cam, aim, lens = (-46, -190, 138), (4, -6, 0), 50
if kind == 'google':
    a = D['google']
    for i in range(0, len(a), 5):
        x1, y1, x2, y2, v = a[i:i + 5]; p, q = (x1 / 10, -y1 / 10), (x2 / 10, -y2 / 10); mid = (p[0] + q[0]) / 2 + (p[1] + q[1]) * .12
        if v == 0: B.wall(p, q, 5, .6, 'hot')
        elif mid < 12: B.wall(p, q, 1.5, .5, 'cyan')
        else: B.wall(p, q, .25, .4, 'dim')
    cam, aim, lens = (-84, -176, 150), (2, -4, 0), 50
elif kind == 'counts':
    a = D['counts']; prev = False
    for i in range(0, len(a), 5):
        x1, y1, x2, y2, v = a[i:i + 5]; p, q = (x1 / 10, -y1 / 10), (x2 / 10, -y2 / 10); on = v >= 100; c = (v % 100) / 99
        h = .3 + 17 * max(0, (c - .35) / .65) ** 2.4
        B.wall(p, q, h, .5 + .35 * c, 'cyan' if on else 'mid' if c > .72 else 'dim')
        if on and not prev: B.add((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h, .24, .24, 5, 0, 'white'); ball((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h + 5.4, .8, 'white')
        prev = on
    cam, aim, lens = (-110, -196, 158), (0, -4, 0), 50
elif kind == 'beersheva':
    fam = {}
    for t in D['tables']: fam.setdefault(t[0], []).append(t)
    for r, (k, ts) in enumerate(fam.items()):
        for n, t in enumerate(ts):
            ox, oy = (n - (len(ts) - 1) / 2) * 33, (3 - r) * 24
            lift = max(0, 15 - r * 3.4)
            B.add(ox, oy, 0, 29, 19.5, .8, 0, 'dim')
            for i in range(6):
                for j in range(4):
                    bad = random.random() < .05; x, y = ox + (i - 2.5) * 4.5, oy + (j - 1.5) * 4.3
                    B.add(x, y, 1.1 + lift + (3.2 if bad else 0), 3.9, 3.7, 1.1, 0, 'hot' if bad else 'paper' if j == 3 else 'cyan')
    cam, aim, lens = (-92, -176, 152), (0, -2, 4), 47
else:
    golden = math.pi * (3 - math.sqrt(5))
    for i, n in enumerate(D['docs']):
        R = 13.2 * math.sqrt(i + .3); a = i * golden; x, y = R * math.cos(a), R * math.sin(a) * .92; turn = random.uniform(-.25, .25)
        for k in range(n): B.add(x + random.gauss(0, .13), y + random.gauss(0, .13), k * .088, 9.2, 12.6, .064, turn + random.gauss(0, .012), 'cyan' if random.random() < .012 else 'paper')
    cam, aim, lens = (-74, -210, 132), (0, 2, 12), 50
B.build(.05 if kind != 'docs' else .01)
bpy.ops.mesh.primitive_plane_add(size=4000); bpy.context.object.data.materials.append(M['ground'])
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']
b.inputs[0].default_value = (.020, .038, .050, 1) if dark else (.86, .91, .93, 1); b.inputs[1].default_value = .8 if dark else .72
def area(loc, size, power, color):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = power; l.color = color; x = bpy.data.objects.new('a', l); x.location = loc
    x.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(x)
if dark: area((-170, 120, 150), 70, 330000, (.55, .86, 1)); area((170, -40, 70), 40, 40000, (1, .5, .5))
else: area((-210, 110, 140), 50, 1050000, (1, .97, .92))
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); S.collection.objects.link(co); S.camera = co; co.location = cam; c.lens = lens; c.clip_end = 5000
co.rotation_euler = (Vector(aim) - co.location).to_track_quat('-Z', 'Y').to_euler(); c.dof.use_dof = True; c.dof.focus_distance = (Vector(aim) - co.location).length * .94; c.dof.aperture_fstop = .06
r = S.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = 1600, 900; r.resolution_percentage = scale; r.filepath = out; r.image_settings.file_format = 'PNG'
S.view_settings.view_transform = 'Filmic' if dark else 'AgX'; S.view_settings.look = 'High Contrast' if dark else 'AgX - Punchy'; S.view_settings.exposure = .7 if dark else .95
bpy.ops.preferences.addon_enable(module='cycles'); pr = bpy.context.preferences.addons['cycles'].preferences
for k in ('OPTIX', 'CUDA'):
    try:
        pr.compute_device_type = k; pr.get_devices()
        for d in pr.devices: d.use = d.type == k
        S.cycles.device = 'GPU'; break
    except Exception as e: print(k, e)
S.cycles.samples = samples; S.cycles.use_denoising = True
bpy.ops.render.render(write_still=True)

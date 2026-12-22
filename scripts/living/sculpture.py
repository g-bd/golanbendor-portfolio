"""Data sculpture: Jerusalem's 07:45 peak as a physical model. Every wall is one road; its
height is the simulated car entries in that quarter hour (both directions summed).
   python sculpture.py <replay.json> <out.png> <dark|light> <wide|tall> [samples] [scale%]
Pass day:<frames> as <out.png>'s sibling via a 7th argument to render the full 24 hours
as numbered frames (out must then end in a frame prefix).
Needs Blender's module: pip install bpy==4.2.0 (Python 3.11)."""
import bpy, json, math, sys
from mathutils import Vector
src, out, theme, shape = sys.argv[1:5]
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 200
scale = int(sys.argv[6]) if len(sys.argv) > 6 else 100
frames = int(sys.argv[7].split(':')[1]) if len(sys.argv) > 7 else 0
data = json.load(open(src)); BIN = 31
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene

roads = {}
for l in data['links']:
    a, b = tuple(l['a']), tuple(l['b'])
    k = (a, b) if a < b else (b, a)
    roads.setdefault(k, [0] * 96)
    roads[k] = [x + y for x, y in zip(roads[k], l['bins'])]
peak = max(r[BIN] for r in roads.values())
def geometry(t):
    """Walls for quarter-hour position t (fractional values blend neighbouring bins)."""
    i0 = int(t) % 96; f = t - int(t); f = f * f * (3 - 2 * f)
    verts, faces, levels = [], [], []
    for (a, b), r in roads.items():
        v = min(1.15, (r[i0] * (1 - f) + r[(i0 + 1) % 96] * f) / peak)
        h = .22 + 17 * v ** 1.05; w = .24 + .42 * v ** .5
        A, B = Vector((a[0] - 80, 115 - a[1])), Vector((b[0] - 80, 115 - b[1]))
        d = B - A
        if d.length < 1e-3: continue
        d.normalize(); s = Vector((-d.y, d.x)) * w / 2; A -= d * w * .4; B += d * w * .4
        i = len(verts)
        for z in (0, h):
            for p in (A + s, B + s, B - s, A - s): verts.append((p.x, p.y, z))
        faces += [(i+4, i+5, i+6, i+7), (i, i+1, i+5, i+4), (i+1, i+2, i+6, i+5), (i+2, i+3, i+7, i+6), (i+3, i, i+4, i+7)]
        levels += [min(1, v) ** .5] * 5
    return verts, faces, levels
def fill(m, t):
    verts, faces, levels = geometry(t)
    m.clear_geometry(); m.from_pydata(verts, [], faces)
    m.attributes.new('level', 'FLOAT', 'FACE').data.foreach_set('value', levels); m.update()
m = bpy.data.meshes.new('roads'); fill(m, BIN)
o = bpy.data.objects.new('roads', m); S.collection.objects.link(o)
bev = o.modifiers.new('b', 'BEVEL'); bev.width = .05; bev.segments = 2

def mat(name):
    x = bpy.data.materials.new(name); x.use_nodes = True
    return x, x.node_tree.nodes, x.node_tree.links, x.node_tree.nodes['Principled BSDF']
rm, N, L, P = mat('road')
attr = N.new('ShaderNodeAttribute'); attr.attribute_name = 'level'
ramp = N.new('ShaderNodeValToRGB'); L.new(attr.outputs['Fac'], ramp.inputs[0])
def stops(*s):
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = s[0]; e[1].position, e[1].color = s[-1]
    for p, c in s[1:-1]: x = e.new(p); x.color = c
if theme == 'dark':
    stops((0, (.012, .03, .04, 1)), (.38, (.008, .15, .21, 1)), (.62, (.03, .50, .62, 1)), (.80, (1, .26, .10, 1)), (1, (1, .012, .07, 1)))
    P.inputs['Roughness'].default_value = .38
    # light gathers towards the top edge of each wall
    geo = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sep.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value = 15; mr.inputs['To Min'].default_value = .015; mr.inputs['To Max'].default_value = .95
    L.new(sep.outputs['Z'], mr.inputs['Value']); L.new(mr.outputs[0], P.inputs['Emission Strength']); L.new(ramp.outputs[0], P.inputs['Emission Color'])
else:
    stops((0, (.80, .83, .84, 1)), (.45, (.74, .80, .82, 1)), (.68, (.36, .62, .70, 1)), (.84, (.9, .30, .30, 1)), (1, (.78, .02, .12, 1)))
    P.inputs['Roughness'].default_value = .62
L.new(ramp.outputs[0], P.inputs['Base Color']); m.materials.append(rm)

bpy.ops.mesh.primitive_plane_add(size=3000); g = bpy.context.object
gm, N2, L2, G = mat('ground')
bg = (.0024, .0044, .0062, 1) if theme == 'dark' else (.78, .835, .855, 1)
G.inputs['Base Color'].default_value = bg; G.inputs['Roughness'].default_value = .3 if theme == 'dark' else .9
g.data.materials.append(gm)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (.004, .008, .012, 1) if theme == 'dark' else (.80, .86, .89, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = .6 if theme == 'dark' else .62
def area(loc, target, size, power, color):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = power; l.color = color
    x = bpy.data.objects.new('a', l); x.location = loc; x.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(x)
if theme == 'dark': area((-190, 130, 120), (10, 0, 0), 70, 60000, (.45, .8, 1)); area((190, -60, 60), (20, 0, 0), 40, 16000, (1, .45, .42))
else: area((-230, 120, 130), (10, 0, 0), 55, 1500000, (1, .965, .91))
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); S.collection.objects.link(co); S.camera = co
focus = Vector((26, -18, 6))
co.location = Vector((-62, -222, 158)) if shape == 'wide' else Vector((-60, -300, 250))
c.lens = 50 if shape == 'wide' else 60
aim = Vector((12, -8, 0)) if shape == 'wide' else Vector((14, -6, 0))
co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
c.dof.use_dof = True; c.dof.focus_distance = (focus - co.location).length; c.dof.aperture_fstop = .05
r = S.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = (2400, 1350) if shape == 'wide' else (1080, 1620)
r.resolution_percentage = scale; r.filepath = out; r.image_settings.file_format = 'PNG'
S.view_settings.view_transform = 'Filmic' if theme == 'dark' else 'AgX'; S.view_settings.look = 'High Contrast' if theme == 'dark' else 'AgX - Punchy'
S.view_settings.exposure = .55 if theme == 'dark' else 1.0
pr = bpy.context.preferences.addons['cycles'].preferences if 'cycles' in bpy.context.preferences.addons else None
if pr is None: bpy.ops.preferences.addon_enable(module='cycles'); pr = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try:
        pr.compute_device_type = kind; pr.get_devices()
        for d in pr.devices: d.use = d.type == kind
        S.cycles.device = 'GPU'; break
    except Exception as e: print(kind, e)
S.cycles.samples = samples; S.cycles.use_denoising = True
if not frames: bpy.ops.render.render(write_still=True)
else:
    home = co.location.copy()
    r.resolution_x, r.resolution_y = 1600, 900
    for n in range(frames):
        fill(m, (16 + n * 96 / frames) % 96)                       # the loop opens at 04:00
        a = math.radians(7) * math.sin(2 * math.pi * n / frames)   # slow sway that closes on itself
        co.location = Vector((home.x * math.cos(a) - home.y * math.sin(a), home.x * math.sin(a) + home.y * math.cos(a), home.z))
        co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
        c.dof.focus_distance = (focus - co.location).length
        r.filepath = f'{out}{n:04d}.png'; bpy.ops.render.render(write_still=True)

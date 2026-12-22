"""Top-down car for the road rail. Front points DOWN (matches CarIcon's SVG).
   python car.py <out.png> <dark|light>
   python car.py <out.glb> <dark|light>   exports the model itself; named materials are recoloured by the site."""
import bpy, math, sys
from mathutils import Vector
out, theme = sys.argv[1:3]; GLB = out.endswith('.glb')
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def mat(name, color, rough=.4, metal=0, coat=0, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .04
    p.inputs['Emission Color'].default_value = (*color, 1); p.inputs['Emission Strength'].default_value = emit
    return m
paint = mat('paint', (.02, .50, .62) if theme == 'dark' else (.62, .012, .07), .3, .55, 1)
glass = mat('glass', (.006, .012, .018), .06, 0, 1); black = mat('black', (.01, .01, .012), .5); tyre = mat('tyre', (.012, .012, .014), .85)
lamp = mat('lamp', (.85, .95, 1), .2, 0, 0, 5); tail = mat('tail', (1, .02, .05), .3, 0, 0, 3.5)
def interp(t, k):
    for (a, va), (b, vb) in zip(k, k[1:]):
        if t <= b:
            f = (t - a) / (b - a); f = f * f * (3 - 2 * f); return va + (vb - va) * f
    return k[-1][1]
def loft(name, y0, y1, width, height, base, material, power=3.2, n=36 if GLB else 96, k=18 if GLB else 36, nose=0, tail=0):
    """Superellipse cross-sections swept along the car; width/height are keyed profiles."""
    V, F = [], []
    for i in range(n + 1):
        t = i / n; y = y0 + (y1 - y0) * t; W = interp(t, width); H = interp(t, height)
        for r, d in ((nose, t), (tail, 1 - t)):   # rounded ends in plan view
            if r and d < r: e = max(0, 1 - ((r - d) / r) ** 2.6) ** (1 / 2.6); W *= .30 + .70 * e; H *= .55 + .45 * e
        for j in range(k + 1):
            a = math.pi * j / k; c, s = math.cos(a), math.sin(a)
            V.append((W * math.copysign(abs(c) ** (2 / power), c), y, base + H * abs(s) ** (2 / power)))
    for i in range(n):
        for j in range(k): q = i * (k + 1) + j; F.append((q, q + k + 1, q + k + 2, q + 1))
    for e in (0, n): F.append([e * (k + 1) + j for j in range(k + 1)])
    m = bpy.data.meshes.new(name); m.from_pydata(V, [], F); m.materials.append(material); m.validate()
    for p in m.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, m); S.collection.objects.link(o); return o
# y: -2.35 nose .. +2.35 tail
loft('body', -2.35, 2.35, [(0, .90), (.2, .97), (.45, .92), (.6, .93), (.8, .99), (1, .90)],
     [(0, .30), (.08, .46), (.3, .62), (.5, .68), (.8, .72), (.95, .60), (1, .42)], .22, paint, 3.4, nose=.13, tail=.085)
loft('cabin', -.98, 1.62, [(0, .78), (.5, .80), (1, .70)], [(0, .02), (.25, .28), (.5, .42), (.75, .36), (1, .02)], .84, glass, 3, nose=.10, tail=.16)
loft('roof', -.30, 1.02, [(0, .64), (.5, .66), (1, .60)], [(0, .345), (.35, .43), (.7, .425), (1, .35)], .86, paint, 5, nose=.12, tail=.14)
def box(loc, size, material, rot=0, bevel=.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot)); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2 if GLB else 4; o.data.materials.append(material); return o
for x in (-1, 1):
    for y in (-1.42, 1.42): box((x * .87, y, .34), (.24, .70, .66), tyre, 0, .09)
    box((x * 1.05, -.62, .92), (.26, .13, .13), paint, x * .25, .05)          # mirrors
    box((x * .62, -2.02, .70), (.36, .085, .10), lamp, x * .42, .04)           # headlights
    box((x * .028, -1.65, .855), (.012, .95, .012), black, 0, .001) if x > 0 else None
for x in (-1, 1): box((x * .52, -1.55, .845), (.014, 1.0, .02), black, x * .10, .001)   # bonnet creases
box((0, 2.2, .80), (1.12, .06, .06), tail, 0, .02)                             # full-width tail light
box((0, 1.86, .925), (1.05, .012, .015), black, 0, .001)                       # boot line
if GLB:
    # Wheels as cylinders with their own names, so they can turn.
    for o in [o for o in S.objects if o.data.materials and o.data.materials[0].name == 'tyre']:
        x, y = o.location.x, o.location.y; bpy.data.objects.remove(o)
        bpy.ops.mesh.primitive_cylinder_add(radius=.36, depth=.27, vertices=24, location=(x, y, .36), rotation=(0, math.pi / 2, 0)); q = bpy.context.object
        q.name = 'wheel'; q.data.materials.append(tyre); bpy.ops.object.shade_smooth_by_angle(angle=.6)
        for k in range(5):
            a = k * math.pi * 2 / 5; bpy.ops.mesh.primitive_cube_add(size=1, location=(x + math.copysign(.135, x), y + .14 * math.cos(a), .36 + .14 * math.sin(a)), rotation=(a, 0, 0)); h = bpy.context.object
            h.scale = (.03, .26, .06); h.data.materials.append(lamp); h.name = 'spoke'; h.select_set(True); q.select_set(True); bpy.context.view_layer.objects.active = q; bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False); sys.exit()
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .62, .7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
def area(loc, sx, sy, e, color=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = e; l.color = color
    o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
area((-3.2, 0, 5), .7, 8, 420); area((3.6, -1, 4), .35, 7, 160, (.8, .92, 1)); area((0, 6, 4), 4, .5, 120)
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 5.2; co = bpy.data.objects.new('c', c); co.location = (0, 0, 12); S.collection.objects.link(co); S.camera = co
r = S.render; r.engine = 'CYCLES'; r.film_transparent = True; r.resolution_x, r.resolution_y = 312, 600; r.filepath = out; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Punchy'; S.view_settings.exposure = .95
S.cycles.samples = 256; S.cycles.use_denoising = True
bpy.ops.render.render(write_still=True)

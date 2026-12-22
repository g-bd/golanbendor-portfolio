"""The scroll car: public/city/car.glb plus its two textures.
   python scripts/living/car.py public/city            textures (needs Pillow)
   python scripts/living/car.py public/city [preview]  mesh (needs bpy); preview renders four stills
One lofted skin (sections are B-splines whose control points are functions of the length). The
windows, lamps, panel gaps and wheel arches are painted in texture space from each texel's own
3D position, so they stay crisp on a light mesh. Metres; nose at -y (+z after export).
   car-map.webp   colour of everything that is not paint; alpha 0 = wheel arch opening
   car-orm.webp   R = emission, G = roughness, B = paint mask"""
import math, sys, os
import numpy as np
try:
    import bpy
    from mathutils import Vector
except ImportError: bpy = None
OUT = sys.argv[1]; PREVIEW = sys.argv[2] if len(sys.argv) > 2 else None
AXLE, ARCH, WHEEL = 1.43, .405, .35

def keys(y, pts):
    """Smooth monotone-ish interpolation (cubic Hermite with Catmull slopes) through (y, value)."""
    a = np.array(pts, float); x, v = a[:, 0], a[:, 1]; d = np.diff(v) / np.diff(x)
    m = np.concatenate([[d[0]], np.where(d[1:] * d[:-1] > 0, 2 * d[1:] * d[:-1] / (d[1:] + d[:-1] + 1e-12), 0), [d[-1]]])
    i = np.clip(np.searchsorted(x, y) - 1, 0, len(x) - 2); h = x[i + 1] - x[i]; t = np.clip((y - x[i]) / h, 0, 1)
    return (2*t**3 - 3*t**2 + 1) * v[i] + (t**3 - 2*t**2 + t) * h * m[i] + (-2*t**3 + 3*t**2) * v[i+1] + (t**3 - t**2) * h * m[i+1]
halfwidth = lambda y: keys(y, [(-2.35, .66), (-2.3, .76), (-2.18, .845), (-1.95, .9), (-1.43, .955), (-.7, .925), (.2, .915), (.9, .935), (1.45, .97), (1.95, .93), (2.2, .87), (2.31, .8), (2.35, .72)])
top = lambda y: keys(y, [(-2.35, .56), (-2.28, .655), (-2.1, .72), (-1.5, .83), (-1.0, .905), (-.82, .945), (-.45, 1.17), (-.1, 1.345), (.2, 1.405), (.55, 1.4), (1.0, 1.285), (1.5, 1.09), (1.9, .965), (2.2, .945), (2.3, .925), (2.35, .82)])
belt = lambda y: keys(y, [(-2.35, .5), (-2.2, .61), (-1.9, .69), (-1.43, .765), (-.8, .8), (.3, .825), (1.45, .865), (2.0, .85), (2.3, .82), (2.35, .72)])
roofw = lambda y: keys(y, [(-2.35, .5), (-1.9, .74), (-1.0, .74), (-.5, .68), (0, .61), (.6, .59), (1.2, .6), (1.8, .7), (2.35, .6)])
bottom = lambda y: keys(y, [(-2.35, .27), (-2.1, .2), (-1.4, .17), (1.4, .17), (2.1, .23), (2.35, .33)])
CAP = .1
def basis(s, n, p=3):
    k = np.concatenate([np.zeros(p), np.linspace(0, 1, n - p + 1), np.ones(p)]); s = np.clip(s, 0, 1 - 1e-9)
    B = [((s >= k[i]) & (s < k[i+1])).astype(float) for i in range(n + p)]
    for q in range(1, p + 1):
        B = [((s - k[i]) / (k[i+q] - k[i]) * B[i] if k[i+q] > k[i] else 0) + ((k[i+q+1] - s) / (k[i+q+1] - k[i+1]) * B[i+1] if k[i+q+1] > k[i+1] else 0) for i in range(len(B) - 1)]
    return B
def surface(u, v):
    """u 0..1 nose to tail (the first and last CAP are the bumpers' faces), v 0..1 left sill over the roof to the right sill."""
    side = np.where(v < .5, -1., 1.); s = 1 - np.abs(v * 2 - 1); e = np.ones_like(u)
    front, back = u < CAP, u > 1 - CAP; e = np.where(front, u / CAP, np.where(back, (1 - u) / CAP, 1.)); y = -2.35 + 4.7 * np.clip((u - CAP) / (1 - 2 * CAP), 0, 1)
    hw, zt, zb, w0, z0 = halfwidth(y), top(y), belt(y), roofw(y), bottom(y); g = np.clip((zt - zb - .1) / .35, 0, 1)   # g: how much cabin stands here
    C = [(hw * .9, z0), (hw * .985, z0 + .03), (hw * 1.0, z0 + .2), (hw * .985, zb - .19), (hw * 1.012, zb - .07), (hw * .985, zb + .004), (hw * (.955 - .03 * g), zb + .02 + .01 * g),
         (np.minimum(hw * .93, w0 + .16 * g + .1 * (1 - g)), zb + (zt - zb) * (.42 + .2 * (1 - g))), (w0 + .02 * g, zb + (zt - zb) * .93), (w0 * .78, zt - .008), (w0 * .4, zt + .002), (0 * hw, zt + .004)]
    B = basis(s, len(C)); x = sum(b * c[0] for b, c in zip(B, C)); z = sum(b * c[1] for b, c in zip(B, C))
    zc = z0   # the bumpers close towards the sill line, so nothing is left open below
    round_ = np.sqrt(np.clip(1 - (1 - e) ** 2.4, 0, 1)); bulge = .055 * (1 - e ** 2)
    x = x * round_; z = zc + (z - zc) * round_; y = y - np.where(front, bulge, 0) + np.where(back, bulge * .8, 0)
    return side * x, y, z, s

# ---------------------------------------------------------------- textures
if not bpy:
    TW, TH = 2048, 1024; SS = int(os.environ.get('SS', 2))
    U, V = np.meshgrid((np.arange(TW * SS, dtype='f4') + .5) / (TW * SS), (np.arange(TH * SS, dtype='f4') + .5) / (TH * SS)); X, Y, Z, S_ = surface(U, V); A = np.abs(X); T = top(Y); BL = belt(Y)
    soft = lambda d, w=.004: np.clip(.5 - d / w, 0, 1)                                   # d < 0 is inside
    box = lambda a, b, c: np.maximum(a - b, c - a)                                      # c < a < b
    line = lambda d, w=.0075: soft(np.abs(d) - w / 2, .004)
    rgb = np.zeros(X.shape + (3,)); rough = np.full(X.shape, .3); paint = np.ones(X.shape); glow = np.zeros(X.shape)
    def put(mask, color, r=None, g=0.):
        global rough, paint, glow
        for i in range(3): rgb[..., i] = rgb[..., i] * (1 - mask) + color[i] * mask
        paint = paint * (1 - mask); glow = glow * (1 - mask) + g * mask
        if r is not None: rough = rough * (1 - mask) + r * mask
    GAP, BLACK, GLASS = (.012, .013, .015), (.02, .021, .024), (.018, .026, .032)
    flank = soft(.62 - A, .02); deck = soft(-(Z - BL - .03), .02)
    # Gaps first; glass and trims cover their ends.
    for y0, lean in ((-.78, .10), (.26, .0), (1.16, -.30)): put(line(Y - y0 - lean * (Z - .55)) * soft(-(Z - .3)) * soft(Z - BL + .005) * flank, GAP, .7)
    put(line(Z - .3, .009) * soft(box(Y, 1.0, -.8)) * flank, GAP, .7)
    put(line(A - (.70 - .035 * (Y + 1.4)), .008) * soft(box(Y, -.9, -2.05)) * soft(-(Z - .6)), GAP, .7)
    put(line(Y + 2.05 - .13 * (A / .7) ** 2, .008) * soft(A - .7) * soft(-(Z - .62)), GAP, .7)
    put(line(Y - 2.02 + .1 * (A / .66) ** 2, .008) * soft(A - .66) * soft(-(Z - .8)), GAP, .7); put(line(A - .66, .008) * soft(box(Y, 2.3, 1.95)) * soft(-(Z - .8)), GAP, .7)
    for y0 in (.12, 1.0): put(soft(np.maximum(np.abs(Y - y0) - .085, np.abs(Z - BL + .085) - .011)) * flank, (.05, .055, .06), .25)
    # Canopy: screen, roof and rear window are one dark glass surface; the pillars stay painted.
    edge = roofw(Y) * .985 - .035 * np.clip(1 - (Y + .85) / .6, 0, 1); canopy = np.maximum(A - edge, np.maximum(-(Y + .84 - .1 * (A / .7) ** 2), Y - 1.80 + .12 * (A / .7) ** 2)); put(soft(canopy) * deck, GLASS, .05)
    put(line(Y + .04, .02) * soft(canopy) * deck, BLACK, .5); put(line(Y - .86, .02) * soft(canopy) * deck, BLACK, .5)
    front_edge = Y + .62 - (Z - BL) * 1.55; rear_edge = Y - 1.42 + (Z - BL) * 1.25
    side = np.maximum(np.maximum(-front_edge, rear_edge), np.maximum(-(Z - BL - .035), Z - T + .085)); put(soft(side) * soft(-(A - edge - .02), .01), GLASS, .05)
    put(line(Y - .27, .05) * soft(side) * soft(-(A - edge - .02), .01), BLACK, .3); put(line(np.maximum(side, -.5), .012) * soft(-(A - edge - .03), .01) * soft(side - .02), (.3, .32, .34), .2)
    # Bumpers, sills, lamps.
    put(soft(Z - .245, .006), BLACK, .6)
    nose, stern = soft(Y + 2.0, .01), soft(-(Y - 1.95), .01)
    put(soft(np.maximum(np.maximum(A - .66 + (Z - .3) * .7, Z - .415), -(Z - .2)), .006) * nose, BLACK, .45)
    for k in range(5): put(line(Z - .235 - k * .036, .008) * soft(A - .56) * nose, (.10, .105, .11), .35)
    lampz = .625 + (A - .5) * .13; lamp = np.maximum(np.maximum(np.abs(Z - lampz) - .036 - (A - .5) * .02, .43 - A), Y + 1.93 + (.86 - A) * .3)
    put(soft(lamp, .006), (.03, .035, .04), .08)
    put(soft(np.maximum(np.abs(Z - lampz - .022) - .008, lamp + .006)), (1, 1, 1), .2, 1.)
    for c in (.55, .67, .79): put(soft(np.hypot(A - c, (Z - lampz + .009) * 1.1) - .021, .005) * soft(lamp, .006), (.95, .98, 1), .15, .85)
    bar = np.maximum(np.abs(Z - .775) - .026, -(Y - 2.02)); put(soft(bar - .012), (.02, .004, .006), .1); put(soft(np.maximum(np.abs(Z - .775) - .014, -(Y - 2.05))), (1, .012, .04), .2, 1.)
    put(soft(np.maximum(Z - .40 - .02 * A, .0 * Z - 1)) * soft(-(Y - 2.0), .01), BLACK, .55)
    for k in (-.36, -.12, .12, .36): put(line(X - k, .014) * soft(Z - .37) * soft(-(Y - 2.25), .01), (.07, .07, .075), .4)
    put(soft(np.maximum(A - .255, np.abs(Z - .555) - .055)) * soft(-(Y - 2.3), .01), (.82, .72, .12), .5); put(soft(np.maximum(A - .2, np.abs(Z - .555) - .022)) * soft(-(Y - 2.3), .01) * (np.sin(X * 105) > -.45), (.03, .03, .03), .6)
    arch = np.minimum(np.hypot(Y - AXLE, Z - .35), np.hypot(Y + AXLE, Z - .35)); put(soft(arch - ARCH - .022) * flank, BLACK, .6); alpha = 1 - soft(arch - ARCH, .003) * flank
    down = lambda a: a.reshape(TH, SS, TW, SS, *a.shape[2:]).mean(axis=(1, 3))
    srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, 1) ** (1 / 2.4) - .055)
    from PIL import Image
    flip = lambda a: Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype('uint8'))
    color = flip(np.dstack([srgb(down(rgb)), down(alpha)])); orm = flip(np.dstack([down(glow), down(rough), down(paint)]))
    color.save(OUT + '/car-map.webp', quality=88, method=6, exact=True); orm.save(OUT + '/car-orm.webp', quality=88, method=6)
    color.save(os.path.expanduser('~/render-out/car-map.png')); orm.save(os.path.expanduser('~/render-out/car-orm.png'))
    sys.exit()

# ---------------------------------------------------------------- mesh
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def mat(name, color, rough=.4, metal=0, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; p.inputs['Coat Weight'].default_value = coat; return m
skin, paintm, black, tyre, rim, disc = mat('skin', (.02, .3, .4), .3, .6, 1), mat('paint', (.02, .3, .4), .3, .6, 1), mat('black', (.008, .008, .01), .8), mat('tyre', (.014, .014, .016), .85), mat('rim', (.55, .57, .6), .22, 1), mat('disc', (.25, .25, .27), .4, 1)
def mesh(name, verts, faces, material, uv=None, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata(verts, [], faces); m.materials.append(material)
    if uv is not None:
        layer = m.uv_layers.new(name='uv'); layer.data.foreach_set('uv', np.array([uv[i] for f in faces for i in f]).ravel())
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    o = bpy.data.objects.new(name, m); S.collection.objects.link(o); return o
caps = np.sin(np.linspace(0, 1, 8) * math.pi / 2) * CAP; us = np.concatenate([caps * .999 + 1e-5, CAP + np.linspace(0, 1, 53)[1:-1] ** 1 * (1 - 2 * CAP), 1 - caps[::-1] * .999 - 1e-5]); vs = np.linspace(0, 1, 49)
gu, gv = np.meshgrid(us, vs, indexing='ij'); x, y, z, _ = surface(gu, gv); n, k = gu.shape
F = [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(n - 1) for j in range(k - 1)]
body = mesh('body', np.stack([x, y, z], -1).reshape(-1, 3).tolist(), F, skin, np.stack([gu, gv], -1).reshape(-1, 2).tolist())
bpy.context.view_layer.objects.active = body; body.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
def cube(loc, size, material, rot=(0, 0, 0), bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=True)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
    o.data.materials.append(material); return o
cube((0, 0, .33), (1.16, 4.2, .28), black); cube((0, 0, .5), (1.62, 1.9, .5), black)      # what shows inside the arches
for q in (-1, 1): cube((0, q * AXLE, .52), (1.7, .86, .36), black)
for q in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, location=(q * 1.03, -.56, .93)); o = bpy.context.object; o.scale = (.125, .062, .068); o.rotation_euler = (0, 0, q * .22); o.data.materials.append(paintm); bpy.ops.object.shade_smooth()
    cube((q * .93, -.54, .885), (.17, .05, .03), black, bevel=.01)
def lathe(profile, material, seg=40):
    V = [(px, r * math.cos(a), r * math.sin(a)) for px, r in profile for a in [i * 2 * math.pi / seg for i in range(seg)]]; m = len(profile)
    return mesh('l', V, [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(m - 1) for j in range(seg)], material)
for q in (-1, 1) if PREVIEW else (1,):       # the site places four copies of one wheel
    for a in (-1, 1) if PREVIEW else (0,):
        parts = [lathe([(-.11, .245), (-.12, .31), (-.095, .345), (.095, .345), (.12, .315), (.112, .262), (.1, .25)], tyre), lathe([(.1, .252), (.112, .246), (.1, .232), (.02, .222), (-.1, .222)], rim), lathe([(.015, .17), (.015, .05), (.02, .001)], disc, 28), lathe([(.07, .052), (.085, .04), (.088, .001)], rim, 20)]
        for s in range(5):
            for d in (-.15, .15):
                t = s * 2 * math.pi / 5 + d; o = cube((.078, .14 * math.cos(t - d * .25), .14 * math.sin(t - d * .25)), (.024, .2, .026), rim, (t + d * .35, 0, 0), .006); parts.append(o)
        for o in parts: o.rotation_mode = 'XYZ'
        bpy.ops.object.select_all(action='DESELECT')
        for o in parts:
            bpy.context.view_layer.objects.active = o; o.select_set(True)
            for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
        bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); w = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); w.name = 'wheel'
        w.rotation_euler = (0, 0, math.pi if q < 0 else 0); bpy.ops.object.transform_apply(location=False, rotation=True, scale=False); w.location = (q * .83, a * AXLE, WHEEL) if PREVIEW else (0, 0, 0)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.export_scene.gltf(filepath=OUT + '/car.glb', export_format='GLB', export_apply=True, export_yup=True, export_texcoords=True)
print('verts', sum(len(o.data.vertices) for o in S.objects if o.type == 'MESH'))
if PREVIEW:
    nt = skin.node_tree; p = nt.nodes['Principled BSDF']; a = nt.nodes.new('ShaderNodeTexImage'); a.image = bpy.data.images.load(os.path.abspath('car-map.png')); b = nt.nodes.new('ShaderNodeTexImage'); b.image = bpy.data.images.load(os.path.abspath('car-orm.png')); b.image.colorspace_settings.name = 'Non-Color'
    sep = nt.nodes.new('ShaderNodeSeparateColor'); mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.inputs[7].default_value = (.01, .22, .3, 1); nt.links.new(b.outputs[0], sep.inputs[0]); nt.links.new(sep.outputs[2], mix.inputs[0]); nt.links.new(a.outputs[0], mix.inputs[6]); nt.links.new(mix.outputs[2], p.inputs['Base Color']); nt.links.new(sep.outputs[1], p.inputs['Roughness']); nt.links.new(sep.outputs[2], p.inputs['Metallic']); nt.links.new(a.outputs[1], p.inputs['Alpha']); nt.links.new(a.outputs[0], p.inputs['Emission Color']); nt.links.new(sep.outputs[0], p.inputs['Emission Strength'])
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.4, .45, .5, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
    bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(mat('floor', (.05, .055, .06), .5))
    for loc, sx, sy, e in (((0, 0, 5), 1.2, 7, 500), ((-5, -2, 3), .6, 6, 260), ((5, 2, 3), .6, 6, 160), ((0, -7, 3), 5, .6, 200)):
        l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = e; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
    c = bpy.data.cameras.new('c'); c.lens = 60; co = bpy.data.objects.new('c', c); S.collection.objects.link(co); S.camera = co; r = S.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = 900, 560; S.cycles.samples = 48; S.cycles.use_denoising = True; S.view_settings.view_transform = 'AgX'
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'
    for i, loc in enumerate([(-5.5, -7, 2.4), (6, 7, 3), (-9, 0, 1.5), (0, -6, 8)]):
        co.location = loc; co.rotation_euler = (Vector((0, 0, .6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); r.filepath = os.path.abspath(PREVIEW.replace('.png', f'{i}.png')); bpy.ops.render.render(write_still=True)

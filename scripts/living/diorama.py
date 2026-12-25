"""The two small street scenes of the papers: public/city/{grid,avenue}.json and their light, baked for day and night.
   blender -b -P scripts/living/diorama.py -- grid|avenue OUT [quick]
Writes OUT/<name>.json (geometry with one set of texture coordinates) and OUT/<name>-{day,night}.npy (the baked
light); scripts/living/diorama-light.py turns those into the web textures. Metres; x right, y away from the reader."""
import base64, json, math, random, sys
import bpy, bmesh
import numpy as np
name, OUT = sys.argv[sys.argv.index('--') + 1:][:2]; QUICK = 'quick' in sys.argv
random.seed(11); bpy.ops.wm.read_factory_settings(use_empty=True)
V, F, C, E, G = [], [], [], [], []       # vertices, faces, colours, glow of each face, and the part it belongs to
part = 0
def face(pts, color, glow=0.):
    o = len(V); V.extend(tuple(map(float, p)) for p in pts); F.append(list(range(o, o + len(pts)))); C.append(color); E.append(glow); G.append(part)
def hexa(lo, hi, color, glow=0., top=None, bottom=False):
    """A solid between two outlines with the same number of points."""
    n = len(lo)
    for i in range(n): face([lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]], color, glow)
    face(hi, top or color, glow)
    if bottom: face(lo[::-1], color, glow)
def box(x0, x1, y0, y1, z0, z1, color, glow=0., top=None, bottom=False): r = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; hexa([(*p, z0) for p in r], [(*p, z1) for p in r], color, glow, top, bottom)
def rounded(x0, x1, y0, y1, r, z, n=6):
    out = []
    for cx, cy, a in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for t in range(n + 1): b = math.radians(a + 90 * t / n); out.append((cx + math.cos(b) * r, cy + math.sin(b) * r, z))
    return out
def slab(x0, x1, y0, y1, r, z0, z1, color, side=None, bevel=.04): hexa(rounded(x0, x1, y0, y1, r, z0), rounded(x0, x1, y0, y1, r, z1 - bevel), side or color); hexa(rounded(x0, x1, y0, y1, r, z1 - bevel), rounded(x0 + bevel, x1 - bevel, y0 + bevel, y1 - bevel, r - bevel, z1), color)

WALLS = [(.86, .84, .79), (.9, .89, .86), (.8, .74, .64), (.83, .8, .74), (.72, .6, .5)]; GLASS, FRAME, CONCRETE = (.13, .2, .25), (.3, .32, .33), (.62, .62, .6)
ROAD, WALK, KERB, PAINT, GRASS, LEAF, TRUNK = (.105, .112, .12), (.56, .55, .52), (.68, .67, .64), (.85, .85, .82), (.17, .29, .11), (.1, .21, .07), (.2, .14, .09)
def wall(p, q, z, h, color, bays, balcony=0., lit=.55, shop=False, glow=2.2):
    """One storey of one facade from p to q (outside on the right): windows set back into the wall, and balconies."""
    p, q = np.array(p, float), np.array(q, float); d = q - p; l = np.linalg.norm(d); d /= l; n = np.array([d[1], -d[0]]); at = lambda u, v, o=0.: (*(p + d * u + n * o), z + v)
    w = l / bays; gap = .12 * w if shop else .2 * w; lo, hi = (.12, h * .78) if shop else (h * (.12 if balcony else .3), h * .8)
    u = 0.
    for i in range(bays):
        a, b = i * w + gap, (i + 1) * w - gap; on = random.random() < (.95 if shop else lit); warm = random.choice([(1, .62, .3), (1, .7, .42), (1, .8, .58), (.75, .85, 1)] if shop else [(1, .58, .26), (1, .66, .36), (1, .74, .46)])
        face([at(u, 0), at(a, 0), at(a, h), at(u, h)], color); face([at(a, 0), at(b, 0), at(b, lo), at(a, lo)], color); face([at(a, hi), at(b, hi), at(b, h), at(a, h)], color)
        k = -.16; face([at(a, lo), at(b, lo), at(b, lo, k), at(a, lo, k)], color); face([at(a, hi, k), at(b, hi, k), at(b, hi), at(a, hi)], color); face([at(a, lo), at(a, lo, k), at(a, hi, k), at(a, hi)], color); face([at(b, lo, k), at(b, lo), at(b, hi), at(b, hi, k)], color)
        m = (a + b) / 2
        for s, e in ((a, m - .03), (m + .03, b)): face([at(s, lo, k), at(e, lo, k), at(e, hi, k), at(s, hi, k)], tuple(g * c for g, c in zip((1, 1, 1), warm)) if on else GLASS, glow * random.uniform(.5, 1.15) * (1.6 if shop else 1) if on else 0)
        face([at(m - .03, lo, k + .01), at(m + .03, lo, k + .01), at(m + .03, hi, k + .01), at(m - .03, hi, k + .01)], FRAME)
        u = b
    face([at(u, 0), at(l, 0), at(l, h), at(u, h)], color)
    if balcony:
        for i in range(0, bays, 2):
            a, b = i * w + .06, min(l - .06, (i + (1.95 if i + 1 < bays else .95)) * w); r = lambda v: [at(a, v, 0), at(a, v, balcony), at(b, v, balcony), at(b, v, 0)]
            hexa(r(-.09), r(.05), color, bottom=True)
            for o0, o1, s, e in ((balcony - .07, balcony, a, b), (0, balcony, a, a + .07), (0, balcony, b - .07, b)): g = lambda v: [at(s, v, o1), at(e, v, o1), at(e, v, o0), at(s, v, o0)]; hexa(g(.05), g(h * .34), color)
def house(x0, x1, y0, y1, floors, color, h=2.7, balconies=(), shops=(), lit=.55):
    """balconies / shops: sides that have them (0 front, 1 right, 2 back, 3 left)."""
    corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; z = .16
    for f in range(floors):
        hh = h * 1.15 if f == 0 else h
        for s in range(4): p, q = corners[s], corners[(s + 1) % 4]; l = math.dist(p, q); wall(p, q, z, hh, color, max(1, round(l / (2.6 if f == 0 and s in shops else 1.9))), .95 if f and s in balconies else 0, lit, f == 0 and s in shops)
        z += hh
    random.seed(int((x0 * 7 + y0 * 3) * 10)); t = .18; box(x0 - .06, x1 + .06, y0 - .06, y1 + .06, z, z + .12, color, bottom=True)
    for a in ((x0 - .06, x1 + .06, y0 - .06, y0 + t), (x0 - .06, x1 + .06, y1 - t, y1 + .06), (x0 - .06, x0 + t, y0 + t, y1 - t), (x1 - t, x1 + .06, y0 + t, y1 - t)): box(*a, z + .12, z + .62, color)
    face([(x0 + t, y0 + t, z + .13), (x1 - t, y0 + t, z + .13), (x1 - t, y1 - t, z + .13), (x0 + t, y1 - t, z + .13)], (.7, .69, .66))
    for i in range(max(1, int((x1 - x0) * (y1 - y0) / 14))):    # water heaters and the stair head
        x, y = random.uniform(x0 + 1, x1 - 1.2), random.uniform(y0 + 1, y1 - 1.2); face([(x - .42, y - .5, z + .22), (x + .42, y - .5, z + .22), (x + .42, y + .3, z + .75), (x - .42, y + .3, z + .75)], (.12, .2, .32)); drum((x - .46, y + .36, z + .85), (x + .46, y + .36, z + .85), .22, (.86, .87, .88))
    x, y = (x0 + x1) / 2 + random.uniform(-.6, .6), (y0 + y1) / 2 + random.uniform(-.6, .6); box(x - .9, x + .9, y - .9, y + .9, z + .13, z + 1.9, color)
def drum(a, b, r, color, glow=0., n=10):
    a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); s = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)); s /= np.linalg.norm(s); t = np.cross(d, s); c = lambda p: [tuple(p + (s * math.cos(k) + t * math.sin(k)) * r) for k in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    hexa(c(a), c(b), color, glow, bottom=True)
def tree(x, y, s=1., z=.16):
    drum((x, y, z), (x, y, z + 1.5 * s), .09 * s, TRUNK, n=6); me = bmesh.new()
    for i in range(5): dx, dy, dz, r = (0, 0, 0, 1.05) if i == 0 else (random.uniform(-.75, .75), random.uniform(-.75, .75), random.uniform(-.25, .55), random.uniform(.55, .8)); m = bmesh.new(); bmesh.ops.create_icosphere(m, subdivisions=2, radius=r * s); k = random.uniform(.85, 1.2); col = tuple(c * k * (1 + i * .06) for c in LEAF); [face([(v.co.x * (1 + .1 * math.sin(v.co.y * 7)) + x + dx * s, v.co.y + y + dy * s, v.co.z * .86 + z + (2.25 + dz) * s) for v in f.verts], col) for f in m.faces]; m.free()
lamps = []
def lamp(x, y, dx, dy, h=4.6):
    drum((x, y, .16), (x, y, h), .055, FRAME, n=6); drum((x, y, h), (x + dx, y + dy, h + .12), .04, FRAME, n=6); a, b = x + dx, y + dy; box(a - .24, a + .24, b - .16, b + .16, h + .04, h + .14, FRAME); face([(a - .2, b + .12, h + .035), (a + .2, b + .12, h + .035), (a + .2, b - .12, h + .035), (a - .2, b - .12, h + .035)], (1, .8, .52), 26.); lamps.append((a, b, h - .05))
def bench(x, y, turn=0): w, d = ((.8, .22) if not turn else (.22, .8)); box(x - w, x + w, y - d, y + d, .5, .58, (.42, .25, .13), bottom=True); box(x - w * .8, x + w * .8, y - d * .7, y + d * .7, .16, .5, FRAME)
def umbrella(x, y, color): drum((x, y, .16), (x, y, 2.3), .035, FRAME, n=5); r = [(x + math.cos(t) * 1.15, y + math.sin(t) * 1.15, 2.05) for t in np.linspace(0, 2 * math.pi, 8, endpoint=False)]; [face([r[i], r[(i + 1) % 8], (x, y, 2.55)], color if i % 2 else (.9, .88, .84)) for i in range(8)]; drum((x, y, .16), (x, y, .85), .05, FRAME, n=5); drum((x, y, .85), (x, y, .9), .42, (.86, .85, .82), n=12)
def shelter(x, y, side):
    """A bus stop: glass back, roof, bench, a lit poster. `side`: where the road is, -1 or 1 along y."""
    b = y - side * .75
    for sx in (-2, 2): drum((x + sx, b, .16), (x + sx, b, 2.5), .05, FRAME, n=6)
    box(x - 2.2, x + 2.2, min(b, b + side * 1.5), max(b, b + side * 1.5), 2.5, 2.6, (.72, .74, .74), bottom=True); box(x - 1.9, x + 1.2, b - .02, b + .02, .5, 2.2, (.42, .56, .6)); bench(x - .4, b + side * .4); box(x + 1.35, x + 1.9, b - .08, b + .08, .3, 2.2, (.95, .9, .75), 1.6)

if name == 'grid':
    H, R0, R1 = 23., 7., 14.                       # half the model, and where the streets run
    slab(-H, H, -H, H, 1.6, -1.5, 0, ROAD, (.2, .22, .24), .08)
    B = [(-H + .02, -R1), (-R0, R0), (R1, H - .02)]
    for i, (x0, x1) in enumerate(B):
        for j, (y0, y1) in enumerate(B): slab(x0, x1, y0, y1, 1.5, 0, .16, WALK, KERB)
    mid = (R0 + R1) / 2
    for s in (-1, 1):
        for a in np.arange(-H + .8, H - .8, 1.9):
            if all(abs(abs(a + .5) - mid) > 5.2 for _ in (0,)):
                face([(a, s * mid - .06, .012), (a + 1, s * mid - .06, .012), (a + 1, s * mid + .06, .012), (a, s * mid + .06, .012)], PAINT); face([(s * mid - .06, a, .012), (s * mid + .06, a, .012), (s * mid + .06, a + 1, .012), (s * mid - .06, a + 1, .012)], PAINT)
    for cx in (-mid, mid):                         # zebra crossings around each junction
        for cy in (-mid, mid):
            for k in np.arange(-2.9, 3, .92):
                for o in (-4.45, 4.45): face([(cx + k, cy + o - .75, .012), (cx + k + .46, cy + o - .75, .012), (cx + k + .46, cy + o + .75, .012), (cx + k, cy + o + .75, .012)], PAINT); face([(cx + o - .75, cy + k, .012), (cx + o + .75, cy + k, .012), (cx + o + .75, cy + k + .46, .012), (cx + o - .75, cy + k + .46, .012)], PAINT)
    # Tall houses at the back, low ones in front, so the streets stay in view.
    house(-21.8, -16.2, 16.2, 21.8, 4, WALLS[1], balconies=(0, 1)); house(-5.2, 5.4, 16.4, 21.8, 3, WALLS[2], balconies=(0,), shops=(0,)); house(16.4, 21.8, 16.4, 21.6, 3, WALLS[0], balconies=(3, 0), shops=(0,))
    house(-21.8, -16.4, -5.3, 5.2, 3, WALLS[3], balconies=(1,), shops=(1,)); house(-21.8, -16.4, -21.6, -16.4, 2, WALLS[1], balconies=(1,), shops=(1,))
    slab(-5.1, 5.1, -5.1, 5.1, 1.2, .16, .24, GRASS, (.5, .49, .46)); face([(p[0], p[1], .25) for p in rounded(-2.1, 2.1, -2.1, 2.1, 2.05, 0, 8)], (.62, .58, .5)); face([(p[0], p[1], .245) for p in rounded(-.7, .7, -5.1, 5.1, .1, 0, 1)], (.62, .58, .5)); face([(p[0], p[1], .247) for p in rounded(-5.1, 5.1, -.7, .7, .1, 0, 1)], (.62, .58, .5))
    drum((0, 0, .25), (0, 0, .6), 1.15, (.7, .69, .65), n=20); face([(math.cos(t) * .98, math.sin(t) * .98, .61) for t in np.linspace(0, 2 * math.pi, 20, endpoint=False)], (.1, .36, .42), .25); drum((0, 0, .6), (0, 0, 1.25), .14, (.7, .69, .65))
    for x, y, s in ((-3.6, 3.6, 1.05), (3.5, 3.7, .95), (-3.7, -3.3, .85), (3.7, -3.5, .8), (17.6, -19.4, .8), (20.6, -17.2, .7), (-1.8, -19.8, .75), (2.6, -20.4, .8), (20.4, 4.2, .8), (20.2, -4.4, .8), (-15.0, 10.6 - 5.8, .62), (-15, -4.6, .62)): tree(x, y, s)
    for x, y in ((-3.6, 0), (3.6, 0)): bench(x, y, 1)
    for x, y, c in ((17.3, 2.2, (.75, .2, .16)), (16.9, -.2, (.85, .55, .15)), (17.2, -2.6, (.12, .45, .5)), (-4.2, -18.6, (.85, .55, .15)), (4.6, -18.2, (.75, .2, .16))): umbrella(x, y, c)
    kx, ky = 19.9, .4; box(kx - 1.5, kx + 1.5, ky - 1.1, ky + 1.1, .16, 2.6, (.13, .36, .38), top=(.7, .69, .66)); box(kx - 1.65, kx + 1.65, ky - 1.25, ky + 1.25, 2.6, 2.74, (.86, .84, .79), bottom=True)      # the coffee kiosk
    face([(kx - 1.2, ky - 1.11, 1.05), (kx + 1.2, ky - 1.11, 1.05), (kx + 1.2, ky - 1.11, 2.1), (kx - 1.2, ky - 1.11, 2.1)], (1, .72, .42), 2.6); face([(kx + 1.51, ky - .75, 1.05), (kx + 1.51, ky + .75, 1.05), (kx + 1.51, ky + .75, 2.1), (kx + 1.51, ky - .75, 2.1)], (1, .72, .42), 2.6); box(kx - 1.35, kx + 1.35, ky - 1.5, ky - 1.1, .95, 1.03, (.5, .32, .18), bottom=True)
    for i in range(8): a = kx - 1.5 + i * .375; face([(a, ky - 1.1, 2.5), (a, ky - 1.95, 2.16), (a + .375, ky - 1.95, 2.16), (a + .375, ky - 1.1, 2.5)], (.75, .2, .16) if i % 2 else (.92, .9, .86))
    for x, y, dx, dy in ((-6.4, 6.4, -.9, .0), (6.4, 6.4, .0, .9), (6.4, -6.4, .9, 0), (-6.4, -6.4, 0, -.9), (14.6, 14.6, 0, -.9), (-14.6, 14.6, .9, 0), (-14.6, -14.6, 0, .9), (14.6, -14.6, -.9, 0)): lamp(x, y, dx, dy)
else:
    L, ROW = 37., 7.1                              # half the length, and the kerb when the road has two lanes each way
    part = 0; slab(-L, L, ROW, ROW + 12.6, .8, -1.5, .16, WALK, (.2, .22, .24), .08); x = -L + .7
    for w, f, c, bal in ((9.4, 4, 1, (0,)), (7.6, 3, 2, ()), (10.6, 5, 0, (0,)), (8.4, 3, 4, ()), (9.8, 4, 3, (0,)), (10.6, 5, 1, (0,)), (9.2, 3, 2, ())):
        house(x, x + w, ROW + 4.6, ROW + 11.8, f, WALLS[c], balconies=bal, shops=(0,), lit=.5)
        a, b = x + .3, x + w - .3; col = random.choice([(.7, .18, .15), (.1, .42, .48), (.85, .6, .2), (.8, .79, .75)]); face([(a, ROW + 4.6, 3.0), (a, ROW + 3.5, 2.55), (b, ROW + 3.5, 2.55), (b, ROW + 4.6, 3.0)], col); face([(a, ROW + 4.6, 2.98), (a, ROW + 3.5, 2.53), (b, ROW + 3.5, 2.53), (b, ROW + 4.6, 2.98)][::-1], col); x += w + .72
    for x in (-30, -21.5, -4.5, 3.5, 21, 29.5): tree(x, ROW + 1.1, .78)
    for x in (-25.5, -8.6, 7.4, 25.2): lamp(x, ROW + .5, 0, -1.1, 5)
    shelter(-13.5, ROW + 1.5, -1); bench(-27.5, ROW + 1.3); bench(26, ROW + 1.4)
    part = 1; slab(-L, L, -ROW - 5.6, -ROW, .8, -1.5, .16, WALK, (.2, .22, .24), .08); slab(-L + .6, L - .6, -ROW - 5.1, -ROW - 3.1, .5, .16, .3, GRASS, KERB)
    for x in (-32, -25, -6.8, .4, 20.5, 27.5, 33): tree(x, -ROW - 4.1, .62, .28)
    for x in (-21, -3.4, 7.6, 24): lamp(x, -ROW - .5, 0, 1.1, 5)
    shelter(-13.5, -ROW - 1.5, 1); bench(3.8, -ROW - 2.3); bench(30, -ROW - 2.3)

me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
a, e = me.attributes.new('Tone', 'FLOAT_COLOR', 'FACE'), me.attributes.new('Glow', 'FLOAT', 'FACE'); a.data.foreach_set('color', np.array([(*c, 1.) for c in C], 'f4').ravel()); e.data.foreach_set('value', np.array(E, 'f4'))
def shade(on):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; n = t.nodes; n.clear(); out = n.new('ShaderNodeOutputMaterial'); add = n.new('ShaderNodeAddShader'); d = n.new('ShaderNodeBsdfDiffuse'); g = n.new('ShaderNodeEmission'); c = n.new('ShaderNodeAttribute'); c.attribute_name = 'Tone'; k = n.new('ShaderNodeAttribute'); k.attribute_name = 'Glow'
    dim = n.new('ShaderNodeMath'); dim.operation = 'MULTIPLY'; dim.inputs[1].default_value = on; t.links.new(k.outputs['Fac'], dim.inputs[0]); t.links.new(c.outputs['Color'], g.inputs['Color']); t.links.new(dim.outputs[0], g.inputs['Strength'])
    # By day a lit window is only glass.
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; lit = n.new('ShaderNodeMath'); lit.operation = 'GREATER_THAN'; lit.inputs[1].default_value = .3; t.links.new(k.outputs['Fac'], lit.inputs[0]); t.links.new(lit.outputs[0], mix.inputs['Factor']); t.links.new(c.outputs['Color'], mix.inputs['A']); mix.inputs['B'].default_value = (*GLASS, 1); t.links.new(mix.outputs['Result'], d.inputs['Color'])
    t.links.new(d.outputs[0], add.inputs[0]); t.links.new(g.outputs[0], add.inputs[1]); t.links.new(add.outputs[0], out.inputs[0]); return m
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0005); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0009, area_weight=0, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pref = bpy.context.preferences.addons['cycles'].preferences; pref.compute_device_type = 'OPTIX'; pref.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pref.devices]; sc.cycles.device = 'GPU'
SIZE = 1024 if QUICK else 4096; sc.cycles.samples = 64 if QUICK else 420; sc.render.bake.margin = 8; sc.cycles.max_bounces = 5
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']
from mathutils import Vector
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun); sun.rotation_euler = Vector((40, 26, -70)).to_track_quat('-Z', 'Y').to_euler()
points = []
for x, y, z in lamps: l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SPOT')); l.location = (x, y, z - .05); l.data.spot_size = math.radians(150); l.data.spot_blend = .9; l.data.shadow_soft_size = .16; l.data.color = (1, .7, .4); sc.collection.objects.link(l); points.append(l)
for when in ('day', 'night'):
    day = when == 'day'; bg.inputs[0].default_value = (.72, .86, 1, 1) if day else (.16, .42, .62, 1); bg.inputs[1].default_value = .85 if day else .1
    sun.data.energy = 3.4 if day else .22; sun.data.color = (1, .93, .82) if day else (.55, .8, 1); sun.data.angle = math.radians(2.5 if day else 8)
    for l in points: l.data.energy = 0 if day else 210
    m = shade(0 if day else 1); me.materials.clear(); me.materials.append(m); im = bpy.data.images.new(when, SIZE, SIZE, float_buffer=True, alpha=True); node = m.node_tree.nodes.new('ShaderNodeTexImage'); node.image = im; m.node_tree.nodes.active = node
    bpy.ops.object.bake(type='COMBINED'); px = np.empty(SIZE * SIZE * 4, 'f4'); im.pixels.foreach_get(px); np.save(f'{OUT}/{name}-{when}.npy', px.reshape(SIZE, SIZE, 4)[::-1].astype('f2')); print('baked', when)
b64 = lambda a: base64.b64encode(a.tobytes()).decode(); me.calc_loop_triangles(); uv = me.uv_layers.active.data; kind = me.attributes.get('Part'); out = {}
# Which part a face belongs to follows from its place: the two pavements of the avenue move apart.
rows = [{}, {}]; index = [[], []]
for t in me.loop_triangles:
    ps = [me.vertices[me.loops[l].vertex_index].co for l in t.loops]; k = 1 if name == 'avenue' and sum(p.y for p in ps) < 0 else 0
    for l, p in zip(t.loops, ps): r = (round(p.x * 200), round(p.z * 200), round(-p.y * 200), round(uv[l].uv.x * 65535), round((1 - uv[l].uv.y) * 65535)); index[k].append(rows[k].setdefault(r, len(rows[k])))
for k, r in enumerate(rows):
    if r: a = np.array(list(r)); out[str(k)] = {'p': b64(a[:, :3].astype('<i2')), 'u': b64(a[:, 3:].astype('<u2')), 'i': b64(np.array(index[k], '<u4' if len(a) > 65535 else '<u2')), 'wide': len(a) > 65535}; print('part', k, 'vertices', len(a), 'triangles', len(index[k]) // 3)
json.dump(out, open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))

"""public/ride-models.json: the shared car, its wheel and its passengers.
   blender -b -P scripts/living/ride.py -- public/ride-models.json [preview.png]
A glass-roofed car with four armchairs facing each other, and four people who sit in it or wait for it. The car is
lofted from sections; bodies and clothes are melted into one skin; soft shade is baked into the colours. Metres; nose at -y (+z after export). Colours live in the vertices: rgb is the colour,
alpha says what the page may change (1 plain, .75 the theme's paint or a passenger's own colour, .5 white lamp,
.25 red lamp)."""
import base64, json, math, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
PLAIN, TINT, LAMP, TAIL = 1., .75, .5, .25

class Shape:
    """A pile of lofted parts with one colour each."""
    def __init__(s): s.v, s.f, s.c = [], [], []
    def add(s, v, f, color, kind=PLAIN):
        o = len(s.v); s.v += [tuple(p) for p in v]; s.f += [[i + o for i in q] for q in f]; s.c += [(*color, kind)] * len(f)
    def rings(s, rings, color, kind=PLAIN, caps=(True, True)):
        n = len(rings[0]); v = [p for r in rings for p in r]; f = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(rings) - 1) for j in range(n)]
        if caps[0]: f.append(list(range(n))[::-1])
        if caps[1]: f.append([len(v) - n + j for j in range(n)])
        s.add(v, f, color, kind)
    def tube(s, pts, radii, color, kind=PLAIN, n=8, ends=True, steps=3):
        """A limb: a round tube through the points, bent smoothly, with round ends."""
        P = [Vector(p) for p in pts]; path, rad = [], []
        for i in range(len(P) - 1):
            a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
            for t in np.linspace(0, 1, steps, endpoint=False): path.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); rad.append(radii[i] + (radii[i + 1] - radii[i]) * t)
        path.append(P[-1]); rad.append(radii[-1])
        if ends:
            a, b = (path[0] - path[1]).normalized(), (path[-1] - path[-2]).normalized(); r0, r1 = rad[0], rad[-1]
            path = [path[0] + a * r0 * .95, path[0] + a * r0 * .7] + path + [path[-1] + b * r1 * .7, path[-1] + b * r1 * .95]; rad = [r0 * .3, r0 * .72] + rad + [r1 * .72, r1 * .3]
        rings, side = [], None
        for i, p in enumerate(path):
            d = (path[min(len(path) - 1, i + 1)] - path[max(0, i - 1)]).normalized(); side = (Vector((1, 0, 0)) if side is None and abs(d.x) < .9 else side if side is not None else Vector((0, 1, 0))); side = (side - d * side.dot(d)).normalized(); up = d.cross(side)
            rings.append([p + (side * math.cos(a) + up * math.sin(a)) * rad[i] for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
        s.rings(rings, color, kind)
    def ball(s, at, size, color, kind=PLAIN, n=12, m=8, warp=None):
        rings = []
        for i in range(m + 1):
            t = math.pi * (i + .02) / (m + .04); ring = []
            for a in np.linspace(0, 2 * math.pi, n, endpoint=False):
                p = np.array([math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), -math.cos(t)]); p = warp(p) if warp else p; ring.append(tuple(np.array(at) + p * np.array(size)))
            rings.append(ring)
        s.rings(rings, color, kind)
    def make(s, name, smooth=35, cut=None):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
        col = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        for poly, c in zip(me.polygons, s.c):
            for l in poly.loop_indices: col.data[l].color = c
        bpy.context.view_layer.objects.active = ob; ob.select_set(True)
        if cut:
            mod = ob.modifiers.new('cut', 'BOOLEAN'); mod.object = cut; mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'; bpy.ops.object.modifier_apply(modifier='cut')
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth)); ob.select_set(False); return ob

def outline(a, b, z, n=44, e=3.4, y=0.):
    """A rounded rectangle (superellipse), half length a along y and half width b along x."""
    out = []
    for t in np.linspace(0, 2 * math.pi, n, endpoint=False):
        c, s = math.cos(t), math.sin(t); out.append((b * math.copysign(abs(c) ** (2 / e), c), y + a * math.copysign(abs(s) ** (2 / e), s), z))
    return out

# ---------------------------------------------------------------- the car
WHITE, DARK, CUSHION, FLOOR = (.86, .88, .89), (.018, .022, .026), (.56, .37, .23), (.3, .2, .12)
A, B = 2.12, .95; E = 3.6
tub = [(.17, .9, .83), (.2, .945, .9), (.3, .975, .955), (.36, .985, .975), (.52, 1., 1.), (.66, 1., 1.), (.8, .992, .99), (.9, .98, .972), (.96, .968, .952)]
glass = [(.955, .964, .948), (1.15, .956, .938), (1.36, .93, .908), (1.54, .885, .862), (1.66, .825, .805), (1.715, .76, .745)]
ring = lambda z, a, b, n=56: outline(A * a, B * b, z, n, E)
body = Shape(); body.rings([ring(*t) for t in tub[:4]], DARK, PLAIN, (True, False)); body.rings([ring(*t) for t in tub[3:]], WHITE, TINT, (False, False))
body.rings([ring(.96, .968, .952), ring(.972, .955, .93), ring(.965, .938, .9), ring(.9, .932, .885), ring(.6, .93, .88), ring(.33, .92, .87)], (.05, .055, .06), PLAIN, (False, False)); body.rings([ring(.33, .92 * k, .87 * k) for k in (1, .8, .55, .3, .1)], FLOOR, PLAIN, (False, True))   # sill, inner wall and a wooden floor
arch = Shape()
for y in (-1.3, 1.3):
    for x in (-1, 1): arch.rings([[(x * r, y + math.cos(t) * .41, .335 + math.sin(t) * .41) for t in np.linspace(0, 2 * math.pi, 32, endpoint=False)] for r in (.68, 1.2)], DARK)
cutter = arch.make('cutter'); hull = body.make('hull', 40, cutter); bpy.data.objects.remove(cutter)
rest = Shape()
def strip(z0, z1, lo, hi, color, kind=PLAIN, out=1.006, prof=tub, n=19, m=3):
    """A lamp, a pillar or a band that follows the skin (or the glass), between two angles."""
    k = lambda z, i: np.interp(z, [t[0] for t in prof], [t[i] for t in prof]); r = []
    for z in np.linspace(z0, z1, m):
        row = []
        for t in np.linspace(lo, hi, n): c, s_ = math.cos(t), math.sin(t); row.append((B * k(z, 2) * out * math.copysign(abs(c) ** (2 / E), c), A * k(z, 1) * out * math.copysign(abs(s_) ** (2 / E), s_), z))
        r.append(row)
    rest.add([p for q in r for p in q], [[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(m - 1) for j in range(n - 1)], color, kind)
def block(x0, x1, y0, y1, z0, z1, r, color, kind=PLAIN, tilt=0.):
    """A cushion: a box with soft edges, leaning back by `tilt`."""
    cx, cy, a, b = (x0 + x1) / 2, (y0 + y1) / 2, (y1 - y0) / 2, (x1 - x0) / 2; row = []
    for z, k in ((z0, r), (z0 + r * .3, r * .3), (z0 + r, 0), ((z0 + z1) / 2, 0), (z1 - r, 0), (z1 - r * .3, r * .3), (z1, r)): row.append([(cx + x, cy + y + tilt * (z - z0), z) for x, y, _ in outline(a - k, b - k, 0, 18, 5)])
    rest.rings(row, color, kind)
q = math.pi / 2
# The light bars at both ends, with a dark face around them, and the lamps in the corners.
for s_, tone, kind in ((-1, (1, 1, 1), LAMP), (1, (.9, .02, .03), TAIL)):
    strip(.5, .84, s_ * q - .98, s_ * q + .98, DARK, PLAIN, 1.004, n=29); strip(.755, .8, s_ * q - .94, s_ * q + .94, tone, kind, 1.009, n=29)
    for d in (-1, 1): a = s_ * q + d * .93; strip(.56, .8, min(a, a - d * .13), max(a, a - d * .13), tone, kind, 1.01, n=5)
# Sliding doors: seams, a handle and dark glass edges.
for x in (-1, 1):
    side = lambda y0, y1, z0, z1, color, kind=PLAIN, out=1.004: rest.rings([[(x * B * r, y, z) for y, z in ((y0, z0), (y1, z0), (y1, z1), (y0, z1))] for r in (.99, out)], color, kind)
    for y in (-.66, 0, .66): side(y - .007, y + .007, .36, .93, DARK)
    side(-.66, .66, .352, .366, DARK); side(-.16, -.05, .72, .745, (.75, .78, .8), PLAIN, 1.012); side(.05, .16, .72, .745, (.75, .78, .8), PLAIN, 1.012)
    # The posts beside the doors.
    for y in (-.68, .68):
        r_ = [[(x * (B * b * (1 - (abs(y) / (A * a)) ** E) ** (1 / E) * o), y + d, z) for d, o in ((-.028, .985), (.028, .985), (.028, 1.006), (-.028, 1.006))] for z, a, b in glass[:5]]; rest.rings(r_, DARK)
# Painted corner pillars that run up into the roof frame.
for c_ in (q / 2, q * 1.5, -q / 2, -q * 1.5): e = math.copysign(1, math.sin(c_)); mid = math.atan2(e * .985, math.copysign(.62, math.cos(c_))); strip(.95, 1.665, mid - .13, mid + .13, WHITE, TINT, 1.007, glass, 9, 8); strip(1.665, .95, mid - .13, mid + .13, (.04, .045, .05), PLAIN, .985, glass, 9, 8)
frame = [(1.64, .835, .815), (1.675, .825, .806), (1.725, .775, .762), (1.745, .71, .69), (1.742, .655, .62), (1.72, .64, .6), (1.69, .65, .61), (1.65, .8, .78), (1.64, .835, .815)]
rest.rings([ring(*t) for t in frame], WHITE, TINT, (False, False))
rest.rings([[(x, y + d, 1.728 + h - .012 * (x / .6) ** 2) for d, h in ((-.05, 0), (.05, 0), (.04, .016), (-.04, .016))] for y in (0,) for x in np.linspace(-.6, .6, 7)], WHITE, TINT)       # a rib across the glass roof
for sx in (-1, 1):
    for sy in (-1, 1):       # laser scanners on the four corners
        x, y = sx * .5, sy * 1.42; c = lambda r, z: [(x + math.cos(t) * r, y + math.sin(t) * r, z) for t in np.linspace(0, 2 * math.pi, 14, endpoint=False)]
        rest.rings([c(.085, 1.73), c(.085, 1.755)], WHITE, TINT, (False, True)); rest.rings([c(.066, 1.755), c(.07, 1.765), c(.07, 1.81), c(.05, 1.83)], DARK, PLAIN, (False, True)); rest.rings([c(.0715, 1.78), c(.0715, 1.79)], (.3, .85, 1), LAMP, (False, False))
# Four armchairs, two and two face to face, and a small table with a screen between them.
PIPE = tuple(v * .55 for v in CUSHION)
for d in (-1, 1):
    for x in (-.36, .36):
        yy = lambda a, b: (min(a * d, b * d), max(a * d, b * d)); block(x - .3, x + .3, *yy(.66, 1.2), .44, .575, .045, CUSHION); block(x - .26, x + .26, *yy(.74, 1.14), .34, .45, .02, (.09, .095, .1))
        block(x - .29, x + .29, *yy(1.13, 1.27), .5, 1.1, .055, CUSHION, tilt=.13 * d); block(x - .15, x + .15, *yy(1.2, 1.3), 1.11, 1.33, .04, CUSHION, tilt=.1 * d); block(x - .19, x + .19, *yy(1.115, 1.14), .62, 1.02, .012, PIPE, tilt=.13 * d)
        for a in (-.315, .315): block(x + a - .035, x + a + .035, *yy(.78, 1.16), .66, .72, .02, PIPE)
block(-.13, .13, -.2, .2, .76, .785, .012, (.62, .5, .36)); block(-.03, .03, -.03, .03, .33, .77, .01, (.5, .53, .55)); block(-.075, .075, -.12, .12, .785, .792, .003, (.25, .7, .85), LAMP)
rest = rest.make('rest', 40)
bpy.ops.object.select_all(action='DESELECT'); rest.select_set(True); hull.select_set(True); bpy.context.view_layer.objects.active = hull; bpy.ops.object.join(); hull.name = 'car'
g = Shape(); g.rings([ring(*t, 44) for t in glass] + [ring(1.73, .5, .45, 44), ring(1.738, .2, .2, 44)], (1, 1, 1), PLAIN, (False, True)); g.make('glass', 80)
w = Shape(); ringy = lambda r, x, n=28: [(x, math.cos(t) * r, math.sin(t) * r) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
w.rings([ringy(.2, -.1), ringy(.3, -.115), ringy(.33, -.09), ringy(.335, -.05), ringy(.335, .05), ringy(.33, .085), ringy(.3, .11), ringy(.262, .112)], (.02, .022, .025), PLAIN, (True, False)); w.rings([ringy(.262, .112), ringy(.255, .1), ringy(.235, .118), ringy(.1, .13), ringy(.06, .128), ringy(.05, .135)], (.66, .69, .72), PLAIN, (False, True))
for k in range(6):       # dark slots in a flat, aerodynamic wheel
    t = k * math.pi / 3; pt = lambda r, a: (.1325 - abs(r - .16) * .05, math.cos(t + a) * r, math.sin(t + a) * r); w.add([pt(.225, -.2), pt(.225, 0), pt(.225, .2), pt(.12, .1), pt(.12, -.1)], [[0, 1, 2, 3, 4]], (.03, .034, .038))
w.make('wheel', 40)

# ---------------------------------------------------------------- the bus and the ordinary cars
def wheels(shape, places, r=.33, x=.8, wide=.2):
    for y in places:
        for sx in (-1, 1):
            c = lambda rr, xx: [(sx * xx, y + math.cos(t) * rr, r + math.sin(t) * rr) for t in np.linspace(0, 2 * math.pi, 18, endpoint=False)]
            shape.rings([c(r * .9, x - wide), c(r, x - wide * .8), c(r, x - .02), c(r * .93, x), c(r * .68, x + .004)], (.02, .022, .025)); shape.rings([c(r * .68, x + .004), c(r * .6, x - .02), c(r * .15, x)], (.5, .53, .56), PLAIN, (False, True))
def quad(shape, pts, color, kind=PLAIN): shape.add(pts, [[0, 1, 2, 3]], color, kind)
INK = (.012, .016, .02)
def bus():
    s = Shape(); L, W2 = 5.9, 1.27; o = lambda z, k=1., j=1.: outline(L * k, W2 * j, z, 44, 9)
    s.rings([o(.28, .985, .95), o(.36, 1, .99), o(.9), o(1.12), o(1.14, .996, .985)], WHITE, TINT, (True, False)); s.rings([o(1.14, .996, .985), o(1.14, .975, .9), o(.8, .975, .9)], INK, PLAIN, (False, True))
    s.rings([o(2.5, .985, .965), o(2.52, .997, .985), o(2.86, .99, .97), o(2.98, .97, .92), o(3.02, .92, .8)], WHITE, TINT, (False, True)); s.rings([o(2.5, .975, .9), o(2.5, .985, .965)], INK, PLAIN, (True, False))
    for y in (-4.25, -2.2, -.2, 1.8, 3.8, 5.0):
        for sx in (-1, 1): s.rings([[(sx * W2 * .985 + a * .03, y + b * .055, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (1.1, 2.54)], INK, PLAIN, (False, False))
    for y0, y1, x in ((-2.6, .3, .0), (2.2, 4.4, .0)): s.rings([outline((y1 - y0) / 2 * k, .72 * k, z, 20, 6, (y0 + y1) / 2) for z, k in ((3.0, 1), (3.18, 1), (3.24, .93))], (.62, .65, .67), PLAIN, (False, True))   # air conditioning
    for y in (-3.9, .1, 3.6): quad(s, [(-W2 * 1.004, y - .62, .4), (-W2 * 1.004, y + .62, .4), (-W2 * 1.004, y + .62, 1.12), (-W2 * 1.004, y - .62, 1.12)], INK)         # the doors
    face_ = lambda x, k=1.: -L * k * (1 - (abs(x) / W2) ** 9) ** (1 / 9) - .02; f = face_(0); quad(s, [(-.7, f, 2.58), (.7, f, 2.58), (.7, f, 2.8), (-.7, f, 2.8)], (1, .8, .3), LAMP)
    for sx in (-1, 1): g0, g1 = face_(.62), face_(1.06); quad(s, [(sx * .62, g0, .56), (sx * 1.06, g1, .56), (sx * 1.06, g1, .74), (sx * .62, g0, .74)], (1, 1, 1), LAMP); g0 = face_(.78); quad(s, [(sx * .78, -g0, .7), (sx * 1.06, -g1, .7), (sx * 1.06, -g1, 1.02), (sx * .78, -g0, 1.02)], (.9, .02, .03), TAIL)
    wheels(s, (-3.5, 3.1), .48, 1.275, .3)
    for y in np.arange(-3.4, 5, .86):
        for x in (-.62, .62): s.rings([outline(.22, .4, z, 12, 5, y) for z in (.75, 1.2)] , (.06, .2, .26)); s.rings([outline(.05, .4, z, 12, 5, y + .2) for z in (1.1, 1.75)], (.06, .2, .26))
    s.make('bus', 40)
    g = Shape(); g.rings([o(1.14, .99, .975), o(2.5, .982, .96)], (1, 1, 1), PLAIN, (False, False)); g.make('bus-glass', 60)
def car(name, prof, cab, length, w):
    """A closed car: sections along its length (y, half width, sill, bonnet line), and a cabin on top (y, half width, roof)."""
    s = Shape(); ring = lambda y, hw, z0, z1, e=4.5, n=20, yy=None: [(hw * math.copysign(abs(math.cos(t)) ** (2 / e), math.cos(t)), y if yy is None else yy(math.sin(t)), (z0 + z1) / 2 + (z1 - z0) / 2 * math.copysign(abs(math.sin(t)) ** (2 / e), math.sin(t))) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    s.rings([ring(*p) for p in prof], WHITE, TINT)
    base, top_ = cab; grid = []
    for k in np.linspace(0, 1, 5):
        z = base[4] + (top_[4] - base[4]) * k; b = 1 - (1 - k) ** 1.3; y0, y1, w0 = (base[i] + (top_[i] - base[i]) * k for i in (0, 1, 2)); grid.append((y0, y1, w0, z))
    rect = lambda y0, y1, hw, z, e=5: [(x, (y0 + y1) / 2 + y, z) for x, y, _ in outline((y1 - y0) / 2, hw, 0, 28, e)]
    s.rings([rect(*g) for g in grid], INK, PLAIN, (False, False)); y0, y1, hw, z = grid[-1]; s.rings([rect(y0, y1, hw, z), rect(y0 + .06, y1 - .06, hw * .96, z + .05), rect(y0 + .3, y1 - .3, hw * .7, z + .075)], WHITE, TINT, (False, True))
    for sx in (-1, 1):   # the pillars
        for y_ in (.28, .7): a, b = grid[0], grid[-1]; p = lambda g, d: (sx * (g[2] + .008), g[0] + (g[1] - g[0]) * y_ + d, g[3]); q4 = [p(a, -.05), p(a, .05), p(b, .05), p(b, -.05)]; quad(s, q4, WHITE, TINT)
    f, r = -length / 2, length / 2
    for sx in (-1, 1): quad(s, [(sx * w * .5, f - .012, .56), (sx * w * .88, f + .03, .56), (sx * w * .88, f + .03, .67), (sx * w * .5, f - .012, .67)], (1, 1, 1), LAMP); quad(s, [(sx * w * .5, r + .012, .68), (sx * w * .9, r - .02, .68), (sx * w * .9, r - .02, .8), (sx * w * .5, r + .012, .8)], (.9, .02, .03), TAIL)
    wheels(s, (-length * .305, length * .3), .33, w * 1.004, .2); s.make(name, 45)
car('sedan', [(-2.25, .7, .32, .62), (-2.2, .8, .24, .7), (-1.9, .88, .2, .8), (-1.0, .9, .19, .92), (.0, .9, .19, .95), (1.2, .9, .19, .97), (1.9, .88, .22, .96), (2.2, .82, .28, .9), (2.25, .74, .36, .82)], [(-1.15, 1.75, .84, 0, .92), (-.35, 1.0, .62, 0, 1.4)], 4.5, .89)
car('hatch', [(-1.95, .68, .34, .66), (-1.9, .78, .26, .76), (-1.6, .85, .21, .86), (-.9, .87, .2, .97), (.6, .87, .2, 1.0), (1.6, .86, .24, 1.0), (1.9, .8, .3, .96), (1.95, .72, .38, .88)], [(-1.2, 1.9, .82, 0, .96), (-.35, 1.5, .64, 0, 1.5)], 3.9, .86)
bus()

# ---------------------------------------------------------------- people
def grow(s, name, voxel, triangles, color, kind=PLAIN, smooth=6):
    """Melts a pile of parts into one skin: fused, smoothed, and thinned to about so many triangles."""
    ob = s.make(name, 60); bpy.context.view_layer.objects.active = ob
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth
    for k in ('r', 's'): bpy.ops.object.modifier_apply(modifier=k)
    n = sum(len(p.vertices) - 2 for p in ob.data.polygons); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, triangles / n); bpy.ops.object.modifier_apply(modifier='d')
    me = ob.data; [me.color_attributes.remove(c) for c in list(me.color_attributes)]; col = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); [setattr(c, 'color', (*color, kind)) for c in col.data]
    for p in me.polygons: p.use_smooth = True
    return ob
def person(name, pose, look, low=False):
    skin, haircolor, legs, hair, shoes = (look[k] for k in ('skin', 'hair', 'legs', 'cut', 'shoes')); woman = look.get('woman'); sit = pose == 'sit'; up = .48 if sit else .9; lean = .1 if sit else 0; q_ = .5 if low else 1; parts = []; V = .011
    at = lambda x, y, z: (x, y + lean * z / .6 * .5, z + up)     # points measured from the hips
    # Jacket and sleeves, with a hem, a collar and folds at the elbows.
    c = Shape(); wide, waist = (.186, .142) if woman else (.206, .165)
    c.rings([[at(*p) for p in outline(d, w, z, 20, 2.4)] for z, w, d in ((-.07, .172, .118), (-.03, .178, .124), (.05, .168, .118), (.16, waist, .108), (.28, waist + .02, .118), (.4, wide * .98, .124), (.47, wide * .95, .112), (.52, wide * .74, .094), (.555, .098, .078), (.58, .076, .074))], WHITE, TINT)
    c.tube([at(math.cos(t) * .072, math.sin(t) * .07 - .008, .572 + .012 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 9)], [.022] * 9, WHITE, TINT, 6, steps=2)
    hands = []
    for x in (-1, 1):
        if pose == 'call' and x == 1: arm = [at(wide * .86, 0, .465), at(.285, -.03, .56), at(.325, -.05, .7), at(.29, -.075, .88)]
        elif sit: arm = [at(x * wide * .86, .0, .455), at(x * .24, .025, .3), at(x * .232, -.05, .185), at(x * .13, -.24, .15)]
        else: arm = [at(x * wide * .86, 0, .455), at(x * .236, .02, .3), at(x * .252, .005, .15), at(x * .24, -.06, .0)]
        c.tube(arm, [.066, .056, .05, .043], WHITE, TINT, 12, True, 4); hands.append((Vector(arm[-1]), (Vector(arm[-1]) - Vector(arm[-2])).normalized(), x))
    parts.append(grow(c, 'top', V, 430 * q_, WHITE, TINT))
    # Trousers.
    t = Shape(); t.ball(at(0, .0, -.03), (.158, .112, .1), legs, n=16, m=10); feet = []
    for x in (-1, 1):
        if sit: t.tube([at(x * .085, .02, .0), at(x * .1, -.2, .05), at(x * .105, -.42, .045), at(x * .108, -.465, -.08), at(x * .108, -.45, -.35)], [.092, .086, .072, .06, .05], legs, PLAIN, 12, True, 4); feet.append(at(x * .108, -.49, -.425))
        else: s_ = x * (.02 if pose == 'call' else .05); t.tube([at(x * .086, 0, -.02), at(x * .098, -.02 - s_, -.24), at(x * .1, -.015 - s_, -.44), at(x * .1, .012 - s_, -.62), at(x * .1, .02 - s_, -.81)], [.094, .083, .066, .058, .05], legs, PLAIN, 12, True, 4); feet.append(at(x * .104, -.02 - s_, -.855))
    parts.append(grow(t, 'legs', V, 330 * q_, legs))
    for f in feet:
        k = Shape(); k.ball((f[0], f[1] + .045, f[2] + .012), (.042, .055, .045), shoes, n=12, m=8); k.ball((f[0], f[1] - .045, f[2] - .005), (.046, .1, .034), shoes, n=12, m=8); parts.append(grow(k, 'shoe', .009, 70 * q_, shoes, smooth=3))
        k = Shape(); k.rings([[(f[0] + x * r, f[1] - .018 + y * r, f[2] + z) for x, y, _ in outline(.128, .047, 0, 12, 2.6)] for z, r in ((-.044, .96), (-.026, 1.))], (.9, .9, .88)); parts.append(k.make('sole', 40))
    # Head: skull, jaw, nose, ears and neck in one skin; hands with a thumb.
    h = at(0, -.022, .765); k = Shape(); k.ball((h[0], h[1] + .008, h[2] + .02), (.094, .112, .108), skin, n=20, m=14); k.ball((h[0], h[1] - .022, h[2] - .062), (.07, .078, .068), skin, n=16, m=10); k.ball((h[0], h[1] - .112, h[2] - .02), (.015, .02, .026), skin, n=8, m=6)
    [k.ball((h[0] + x * .094, h[1] + .01, h[2] - .012), (.014, .024, .032), skin, n=8, m=6) for x in (-1, 1)]; k.tube([at(0, .008, .5), at(0, -.004, .7)], [.054, .05], skin, n=12, ends=False); parts.append(grow(k, 'head', .0085, 330 * q_, skin, smooth=3))
    for p, d, x in hands: k = Shape(); k.ball(p + d * .055, (.032, .034, .05) if abs(d.z) > .6 else (.034, .052, .026), skin, n=10, m=8); k.ball(p + d * .05 + Vector((-x * .025, -.018, .0)), (.013, .024, .018), skin, n=6, m=5); parts.append(grow(k, 'hand', .008, 60 * q_, skin, smooth=2))
    if not low:
        k = Shape(); [k.ball((h[0] + x * .036, h[1] - .098, h[2] + .012), (.012, .008, .009), (.03, .025, .025), n=8, m=5) for x in (-1, 1)]; [k.ball((h[0] + x * .037, h[1] - .1, h[2] + .036), (.02, .008, .005), haircolor, n=8, m=4) for x in (-1, 1)]; k.ball((h[0], h[1] - .097, h[2] - .068), (.024, .008, .006), (.45, .16, .14), n=8, m=4); parts.append(k.make('face', 60))
    # Hair is its own volume over the skull, open at the face.
    k = Shape(); H = Vector((h[0], h[1] + .016, h[2] + .03))
    def over(low_, grow_=1.):
        def f(p): face = p[1] < -.3 and p[2] < .5 or p[2] < low_ + max(0, -p[1]) * .6; return p * (.8 if face else grow_ * (1 + .02 * math.sin(p[0] * 17) * math.cos(p[1] * 13)))
        return f
    k.ball(H, (.107, .124, .12), haircolor, n=24, m=18, warp=over({'short': -.35, 'long': -.8, 'bun': -.45, 'curly': -.5, 'cap': -.3}[hair], 1.1 if hair == 'curly' else 1.))
    if hair == 'long': k.rings([[(H[0] + x, H[1] + .045 + y, H[2] + z) for x, y, _ in outline(d, w, 0, 16, 2.6)] for z, w, d in ((.03, .1, .07), (-.1, .115, .072), (-.2, .118, .06), (-.28, .1, .045), (-.31, .06, .03))], haircolor)
    if hair == 'bun': k.ball((H[0], H[1] + .105, H[2] + .075), (.056, .056, .052), haircolor, n=14, m=10)
    if hair == 'curly': [k.ball(H + Vector((math.sin(a) * math.cos(b) * .1, abs(math.sin(a) * math.sin(b)) * .11 - .02, math.cos(a) * .1 + .02)), (.036,) * 3, haircolor, n=8, m=6) for a in (.3, .9, 1.4) for b in np.arange(0, 6.2, .9)]
    parts.append(grow(k, 'hair', .009, 300 * q_, haircolor, smooth=2))
    if hair == 'cap': tone = (.75, .74, .7); k = Shape(); k.rings([[(H[0] + x * r, H[1] + y * r, H[2] + z) for x, y, _ in outline(.13, .115, 0, 20, 2.1)] for z, r in ((.02, 1), (.05, 1), (.09, .88), (.118, .6), (.13, .2))], tone); k.rings([[(H[0] + x, H[1] - .13 + y, H[2] + z - abs(x) * .12) for x, y, _ in outline(.085, .082, 0, 14, 2.4)] for z in (.018, .03)], tone); parts.append(k.make('cap', 50))
    if look.get('beard'): k = Shape(); k.ball((h[0], h[1] - .034, h[2] - .078), (.073, .074, .056), haircolor, n=14, m=10); parts.append(grow(k, 'beard', .009, 70 * q_, haircolor, smooth=1))
    if not sit and look.get('bag') == 'back': tone = look['bagtone']; k = Shape(); k.rings([[at(x, .165 + y, z) for x, y, _ in outline(d, w, 0, 14, 4)] for z, w, d in ((.06, .11, .05), (.09, .135, .07), (.3, .14, .075), (.42, .12, .06), (.45, .08, .03))], tone); [k.tube([at(x * .1, .12, .46), at(x * .105, -.03, .53), at(x * .11, -.125, .4), at(x * .13, -.08, .2), at(x * .13, .1, .12)], [.013] * 5, tone, n=5, steps=2) for x in (-1, 1)]; parts.append(k.make('bag', 45))
    if not sit and look.get('bag') == 'side': tone = look['bagtone']; k = Shape(); k.rings([[at(-.25 + x, .02 + y, z) for x, y, _ in outline(.13, .045, 0, 12, 4)] for z in (-.18, .02)], tone); k.tube([at(-.24, -.07, .02), at(-.18, -.03, .42), at(-.12, .02, .53), at(-.17, .08, .42), at(-.24, .1, .02)], [.012] * 5, tone, n=5, steps=2); parts.append(k.make('bag', 45))
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in parts]; bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); parts[0].name = parts[0].data.name = name
LOOKS = {'a': dict(skin=(.62, .36, .24), hair=(.035, .022, .016), legs=(.035, .06, .12), cut='short', shoes=(.8, .82, .83), bag='back', bagtone=(.07, .08, .1), beard=True), 'b': dict(skin=(.78, .53, .4), hair=(.2, .09, .035), legs=(.07, .075, .085), cut='long', shoes=(.75, .72, .66), woman=True, bag='side', bagtone=(.5, .3, .16)),
    'c': dict(skin=(.3, .16, .1), hair=(.014, .011, .01), legs=(.42, .37, .29), cut='bun', shoes=(.12, .12, .13), woman=True), 'd': dict(skin=(.7, .44, .31), hair=(.06, .035, .02), legs=(.1, .12, .1), cut='cap', shoes=(.7, .2, .14), bag='back', bagtone=(.3, .34, .22))}
for k_, look_ in LOOKS.items(): person(f'sit-{k_}', 'sit', look_); person(f'call-{k_}', 'call', look_); person(f'stand-{k_}', 'stand', look_, low=True); person(f'ride-{k_}', 'sit', look_, low=True)

# A lighter copy of the car for the traffic further away.
far = hull.copy(); far.data = hull.data.copy(); bpy.context.collection.objects.link(far); far.name = far.data.name = 'car-far'; bpy.context.view_layer.objects.active = far; m = far.modifiers.new('d', 'DECIMATE'); m.ratio = .2; bpy.ops.object.modifier_apply(modifier='d')

# Soft shade: how much open sky each point sees, worked out by Cycles and kept in the colours.
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .7; sc.render.bake.target = 'VERTEX_COLORS'
try: pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'
except Exception as error: print('CPU', error)
AO = {}; everything = list(bpy.data.objects); base_ = bpy.data.materials.new('ao')
for o in everything:
    for x in everything: x.hide_render = x is not o
    if o.name in ('glass', 'bus-glass'): continue
    o.data.materials.clear(); o.data.materials.append(base_); at_ = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = at_; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO')
    at_ = o.data.color_attributes['AO']; AO[o.name] = np.array([d.color[0] for d in at_.data])
for x in everything: x.hide_render = False
# Each mesh as indexed triangles: positions in half millimetres, normals and colours in bytes (colours as display values).
out, b64 = {}, lambda a: base64.b64encode(a.tobytes()).decode()
for o in bpy.data.objects:
    m = o.data; m.calc_loop_triangles(); rows, index = {}, []; col = m.color_attributes['Color'].data
    for t in m.loop_triangles:
        for l in t.loops:
            p, n, c = m.vertices[m.loops[l].vertex_index].co, m.corner_normals[l].vector, col[l].color; v_ = m.loops[l].vertex_index; k = 1 if o.name not in AO or .2 < c[3] < .6 else .3 + .7 * min(1, round(AO[o.name][v_] * 24) / 24 * 1.08); c = (c[0] * k, c[1] * k, c[2] * k, c[3])
            row = (round(p.x * 2000), round(p.z * 2000), round(-p.y * 2000), round(n.x * 127), round(n.z * 127), round(-n.y * 127), *[round(max(0, min(1, v)) ** (1 / 2.2) * 255) for v in c[:3]], round(c[3] * 255))
            index.append(rows.setdefault(row, len(rows)))
    r = np.array(list(rows)); out[o.name] = {'p': b64(r[:, :3].astype('<i2')), 'n': b64(r[:, 3:6].astype('i1')), 'c': b64(r[:, 6:].astype('u1')), 'i': b64(np.array(index, '<u2'))}; print(o.name, 'triangles', len(index) // 3, 'vertices', len(r))
json.dump(out, open(args[0], 'w'), separators=(',', ':'))

if len(args) > 1:
    for o in bpy.data.objects:
        if o.name in AO: m = o.data; sh = m.color_attributes.new('Shown', 'FLOAT_COLOR', 'CORNER'); c = m.color_attributes['Color'].data; TINTED = {'car': (.06, .5, .62), 'b': (.9, .5, .12), 'a': (.85, .13, .2), 'c': (.2, .55, .85), 'd': (.3, .62, .35)}; tone = TINTED.get(o.name if o.name == 'car' else o.name[-1], (1, 1, 1)); [setattr(sh.data[l.index], 'color', (*[c[l.index].color[i] * (tone[i] if .6 < c[l.index].color[3] < .9 else 1) * (.3 + .7 * AO[o.name][l.vertex_index]) for i in range(3)], 1)) for l in m.loops]
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; n = mat.node_tree.nodes; bsdf = n['Principled BSDF']; at = n.new('ShaderNodeVertexColor'); at.layer_name = 'Shown'; mat.node_tree.links.new(at.outputs[0], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .45
    gm = bpy.data.materials.new('g'); gm.use_nodes = True; b = gm.node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value = .16; b.inputs['Roughness'].default_value = .05; gm.surface_render_method = 'BLENDED' if hasattr(gm, 'surface_render_method') else None
    O = bpy.data.objects
    for o in O: o.data.materials.clear(); o.data.materials.append(gm if o.name == 'glass' else mat)
    for x in (-.83, .83):
        for y in (-1.3, 1.3): c = O['wheel'].copy(); bpy.context.collection.objects.link(c); c.location = (x, y, .335); c.rotation_euler.z = 0 if x > 0 else math.pi
    O['wheel'].hide_render = True
    for i, (x, y, r, k) in enumerate(((-.36, -.92, math.pi, 'sit-a'), (.36, -.92, math.pi, 'sit-b'), (-.36, .92, 0, 'sit-c'), (.36, .92, 0, 'sit-d'))): O[k].location = (x, y, .1); O[k].rotation_euler.z = r
    for k in ('bus', 'bus-glass', 'sedan', 'hatch', 'car-far', *(f'ride-{i}' for i in 'abcd')): O[k].hide_render = True
    for i, k in enumerate(('call-a', 'call-b', 'call-c', 'call-d', 'stand-a', 'stand-b', 'stand-c', 'stand-d')): O[k].location = (1.7 + (i % 4) * .8, -1.4 + (i // 4) * 1.5, 0)
    bpy.ops.mesh.primitive_plane_add(size=40); sc = bpy.context.scene; sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.55, .62, .68, 1)
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (.6, .4, .3); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60; cam.location = (3.2, -8.5, 6.2); cam.rotation_euler = (Vector((1.1, 0, .75)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.cycles.samples = 64; sc.render.resolution_x, sc.render.resolution_y = 1700, 1000; sc.render.filepath = args[1]; bpy.ops.render.render(write_still=True)

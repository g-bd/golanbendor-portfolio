"""public/ride-models.json: the shared car, its wheel and its passengers.
   blender -b -P scripts/living/ride.py -- public/ride-models.json [C:/full/path/preview.png [which cameras, such as 45]]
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
    light = 1.      # below 1, tubes and balls get fewer sides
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
        if s.light < 1: n = max(4 if s.light < .5 else 5, round(n * s.light)); steps = max(1, round(steps * s.light))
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
        if s.light < 1: n, m = max(5, round(n * s.light)), max(3, round(m * s.light))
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
    t = np.linspace(0, 2 * math.pi, 1441); c, s_ = np.cos(t), np.sin(t); px, py = b * np.sign(c) * np.abs(c) ** (2 / e), a * np.sign(s_) * np.abs(s_) ** (2 / e)
    dx, dy = np.diff(px), np.diff(py); long = np.hypot(dx, dy); way = np.unwrap(np.arctan2(dy, dx)); bend = np.abs(np.diff(way, append=way[0] + 2 * math.pi)); pace = np.concatenate([[0], np.cumsum(long / long.sum() * .5 + bend / bend.sum() * .5)]); at = np.interp(np.arange(n) / n, pace, np.arange(1441))
    out = [(float(np.interp(k, np.arange(1441), px)), float(y + np.interp(k, np.arange(1441), py)), z) for k in at]      # half by distance, half by how much the line turns: straight sides stay straight
    return out

# ---------------------------------------------------------------- the car
WHITE, DARK, CUSHION, FLOOR = (.86, .88, .89), (.018, .022, .026), (.74, .58, .42), (.3, .2, .13)
A, B = 2.12, .95; E = 4.1
tub = [(.17, .9, .83), (.2, .945, .9), (.3, .975, .955), (.36, .985, .975), (.44, .998, .996), (.55, 1.003, 1.004), (.66, 1., 1.), (.735, .991, .988), (.755, .993, .991), (.84, .99, .986), (.91, .981, .973), (.96, .966, .95)]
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
def slab(x0, x1, y0, y1, z0, z1, color, kind=PLAIN): rest.rings([[(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)] for z in (z0, z1)], color, kind, (False, True))
def block(x0, x1, y0, y1, z0, z1, r, color, kind=PLAIN, tilt=0., n=10):
    """A cushion: a box with soft edges, leaning back by `tilt`."""
    cx, cy, a, b = (x0 + x1) / 2, (y0 + y1) / 2, (y1 - y0) / 2, (x1 - x0) / 2; row = []
    for z, k in ((z0, r), (z0 + r * .5, r * .15), (z1 - r, 0), (z1 - r * .3, r * .3), (z1, r)): row.append([(cx + x, cy + y + tilt * (z - z0), z) for x, y, _ in outline(a - k, b - k, 0, n, 5)])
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
for c_ in (q / 2, q * 1.5, -q / 2, -q * 1.5): e = math.copysign(1, math.sin(c_)); mid = math.atan2(e * .985, math.copysign(.62, math.cos(c_))); strip(.95, 1.665, mid - .085, mid + .085, (.012, .014, .017), PLAIN, 1.007, glass, 7, 8); strip(1.665, .95, mid - .085, mid + .085, (.04, .045, .05), PLAIN, .985, glass, 9, 8)
frame = [(1.635, .842, .822), (1.655, .846, .827), (1.69, .826, .806), (1.718, .785, .763), (1.727, .735, .708), (1.722, .703, .674), (1.695, .7, .671), (1.65, .8, .78), (1.635, .842, .822)]
rest.rings([ring(*t) for t in frame], WHITE, TINT, (False, False))
rest.rings([[(x, d, 1.722 + h - .012 * (x / .68) ** 2) for d, h in ((-.022, -.006), (.022, -.006), (.018, .007), (-.018, .007))] for x in np.linspace(-.68, .68, 7)], DARK)       # a slim rib across the glass roof
rest.rings([ring(z, a, b) for z, a, b in ((1.722, .716, .688), (1.728, .711, .682), (1.728, .7, .671), (1.722, .696, .667))], (.012, .014, .017), PLAIN, (False, False))      # a black seal between the roof and its glass
rest.rings([ring(z, a * 1.0045, b * 1.005) for z, a, b in ((.928, .976, .9665), (.936, .975, .965), (.944, .972, .9605))], (.82, .84, .86), PLAIN, (False, False))      # a bright line under the windows
for sy in (-1, 1):       # the scanners: one slim pod over each end
    y = sy * 1.665; pod = lambda k, j, z: outline(.062 * j, .27 * k, z, 28, 4, y - sy * (1 - j) * .03); rest.rings([pod(1.08, 1.12, 1.69), pod(1, 1, 1.735), pod(.97, .9, 1.758), pod(.9, .6, 1.766)], (.012, .014, .017), PLAIN, (False, True)); rest.rings([pod(1.006, 1.05, 1.728), pod(1.006, 1.05, 1.742)], (.3, .85, 1), LAMP, (False, False))
# Four armchairs, two and two face to face, and a small table with a screen between them.
PIPE, SHELL = (.44, .33, .23), (.08, .085, .09)
for d in (-1, 1):
    for x in (-.36, .36):
        yy = lambda a, b: (min(a * d, b * d), max(a * d, b * d)); block(x - .285, x + .285, *yy(.66, 1.18), .45, .575, .05, CUSHION); block(x - .25, x + .25, *yy(.72, 1.14), .3, .46, .03, SHELL)
        for e in (-1, 1): block(x + e * .245 - .045, x + e * .245 + .045, *yy(.69, 1.16), .5, .615, .035, CUSHION); block(x + e * .235 - .05, x + e * .235 + .05, *yy(1.09, 1.23), .56, 1.06, .04, CUSHION, tilt=.13 * d)      # raised edges of the seat and of its back
        block(x - .27, x + .27, *yy(1.14, 1.27), .5, 1.12, .06, CUSHION, tilt=.13 * d); block(x - .28, x + .28, *yy(1.24, 1.3), .5, 1.08, .04, SHELL, tilt=.13 * d); block(x - .13, x + .13, *yy(1.21, 1.3), 1.15, 1.34, .045, CUSHION, tilt=.08 * d); block(x - .025, x + .025, *yy(1.25, 1.28), 1.06, 1.18, .01, SHELL, tilt=.1 * d)
        for z in (.76, .94): slab(x - .18, x + .18, *yy(1.128 + (z - .5) * .13, 1.142 + (z - .5) * .13), z, z + .009, PIPE)      # stitching
        for y in (.88,): slab(x - .19, x + .19, *yy(y, y + .009), .572, .578, PIPE)
        for a in (-.315, .315): block(x + a - .033, x + a + .033, *yy(.77, 1.14), .665, .715, .022, SHELL); block(x + a - .028, x + a + .028, *yy(.79, 1.1), .712, .724, .01, PIPE); block(x + a - .018, x + a + .018, *yy(.98, 1.1), .5, .68, .01, SHELL)
block(-.15, .15, -.21, .21, .755, .782, .012, (.5, .34, .21), n=20); block(-.035, .035, -.035, .035, .33, .76, .01, (.6, .62, .64)); block(-.1, .1, -.1, .1, .335, .35, .012, (.6, .62, .64)); block(-.08, .08, -.125, .125, .782, .788, .003, (.02, .025, .03), n=16); block(-.072, .072, -.117, .117, .788, .79, .001, (.35, .78, .92), LAMP, n=16)
rest.rings([ring(z, a, b, 48) for z, a, b in ((.372, .902, .85), (.384, .902, .85), (.384, .89, .838), (.372, .89, .838))], (1., .86, .66), LAMP, (False, False))      # a warm line of light round the floor
for x in np.linspace(-.7, .7, 8): slab(x - .004, x + .004, -1.5, 1.5, .331, .3335, tuple(v * .88 for v in FLOOR))      # floor boards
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
def tubes(s, pts, r, color, kind=PLAIN, n=6): s.tube(pts, [r] * len(pts), color, kind, n, steps=1)
def region(ob, name, inside, planes, below=99):
    """Cuts along the planes and moves the faces that `inside` accepts into an object of their own (or drops them, without a name)."""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for co, no in planes:      # only what lies `below` is cut, so a roof above a door stays in one piece
        f_ = [f for f in bm.faces if min(v.co.z for v in f.verts) < below]; bmesh.ops.bisect_plane(bm, geom=list({v for f in f_ for v in f.verts}) + list({e for f in f_ for e in f.edges}) + f_, plane_co=co, plane_no=no)
    pick = [f for f in bm.faces if inside(f.calc_center_median())]; made = None
    if name:
        two = bm.copy(); two.faces.ensure_lookup_table(); keep = {f.index for f in pick}; bmesh.ops.delete(two, geom=[f for f in two.faces if f.index not in keep], context='FACES'); me = ob.data.copy(); two.to_mesh(me); two.free(); made = bpy.data.objects.new(name, me); me.name = name; bpy.context.collection.objects.link(made)
    bmesh.ops.delete(bm, geom=pick, context='FACES'); bm.to_mesh(ob.data); bm.free(); return made
def bus():
    """A low-floor electric city bus, 11.8 m, with two double doors on its right side (x < 0). The leaves and the wheels are parts of their own."""
    L, W2 = 5.9, 1.27; o = lambda z, k=1., j=1., n=60, e=10: outline(L * k, W2 * j, z, n, e); GREY, SEAT, RAIL = (.1, .11, .12), (.035, .11, .17), (.95, .62, .06)
    doors = ((-5.28, -4.18), (-1.05, .35)); axles = (-3.3, 2.95)
    # Shell: dark skirt, painted sides, white shoulder and roof.
    h = Shape(); h.rings([o(.3, .985, .955), o(.34, .996, .985), o(.44, 1, .995)], GREY, PLAIN, (True, False)); h.rings([o(.44, 1, .995), o(.7), o(.95), o(1.03, .999, .998)], WHITE, TINT, (False, False)); h.rings([o(1.03, .999, .998), o(1.05, .995, .985), o(1.05, .982, .93), o(.42, .98, .925)], INK, PLAIN, (False, False)); h.rings([o(.42, .98 * k, .925 * k) for k in (1, .6, .2)], (.2, .21, .22), PLAIN, (False, True))
    arch = Shape()
    for y in axles:
        for x in (-1, 1): arch.rings([[(x * r, y + math.cos(t) * .59, .48 + math.sin(t) * .59) for t in np.linspace(0, 2 * math.pi, 36, endpoint=False)] for r in (.86, 1.5)], INK)
    cut = arch.make('arches'); hull = h.make('bus', 40, cut); bpy.data.objects.remove(cut)
    for y0, y1 in doors: region(hull, None, lambda c: c.x < -1.0 and y0 < c.y < y1 and c.z > .36, [((0, y0, 0), (0, 1, 0)), ((0, y1, 0), (0, 1, 0)), ((0, 0, .36), (0, 0, 1))])
    region(hull, None, lambda c: abs(c.x) > .9 and c.z < 1.0 and min(math.hypot(c.y - y, c.z - .48) for y in axles) < .575, [])
    s = Shape(); lower = lambda x: -L * (1 - min(.999, abs(x) / W2) ** 10) ** .1
    # Roof: a white cap that rolls into the sides, with a dark glazing band under it.
    s.rings([o(2.44, .984, .93), o(2.44, .994, .978), o(2.5, .995, .982), o(2.56, .995, .98)], INK, PLAIN, (False, False)); s.rings([o(2.56, .995, .98), o(2.62, .994, .978), o(2.78, .988, .96), o(2.88, .975, .92), o(2.94, .955, .84), o(2.965, .93, .72)], (.9, .91, .91), PLAIN, (False, True)); s.rings([o(2.44, .984, .93), o(2.43, .7, .6)], (.62, .64, .65), PLAIN, (False, True))
    for x in (-.62, .62): s.rings([[(x + a * .05, y, 2.425 + b * .012) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y in (-4.6, 5.2)], (1, .97, .9), LAMP)      # ceiling lights
    s.rings([outline(1.5 * k, .8 * j, z, 24, 7, 2.6) for z, k, j in ((2.95, 1, 1), (3.12, .99, .98), (3.17, .95, .92))], (.8, .82, .83), PLAIN, (False, True)); s.rings([outline(1.75 * k, .86 * j, z, 24, 7, -1.7) for z, k, j in ((2.95, 1, 1), (3.15, .99, .98), (3.21, .95, .92))], (.8, .82, .83), PLAIN, (False, True))
    for y in np.arange(1.5, 3.8, .32): s.rings([[(a * .55, y + b * .07, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (3.165, 3.18)], GREY, PLAIN, (False, True))
    for y in (-2.6, -.8): s.rings([[(math.cos(t) * .38, y + math.sin(t) * .38, z) for t in np.linspace(0, 2 * math.pi, 20, endpoint=False)] for z in (3.2, 3.225)], GREY, PLAIN, (False, True))
    # Window posts, body seams and side markers.
    for x in (-1, 1):
        for y in (-4.1, -2.75, -1.12, .43, 1.95, 3.5, 5.05):
            s.rings([[(x * W2 * .978 + a * .018, y + b * .045, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (1.04, 2.5)], INK, PLAIN, (False, False))
        for y in (-3.98, -1.6, .95, 2.2, 3.7, 4.85):
            if x < 0 and any(a - .05 < y < b + .05 for a, b in doors): continue
            quad(s, [(x * W2 * 1.0015, y - .008, .46), (x * W2 * 1.0015, y + .008, .46), (x * W2 * 1.0015, y + .008, 1.02), (x * W2 * 1.0015, y - .008, 1.02)], (.05, .055, .06))
        for y in (-2.1, .8, 4.2): quad(s, [(x * W2 * 1.003, y - .06, .5), (x * W2 * 1.003, y + .06, .5), (x * W2 * 1.003, y + .06, .54), (x * W2 * 1.003, y - .06, .54)], (1, .55, .08), LAMP)
        for y in axles:     # a dark lip round each wheel arch
            s.rings([[(x * W2 * k, y + math.cos(t) * r, .48 + math.sin(t) * r) for t in np.linspace(-.18, math.pi + .18, 22)] for r, k in ((.585, 1.0), (.585, 1.012), (.625, 1.012), (.625, 1.0))], INK, PLAIN, (False, False))
            s.rings([[(x * r, y + math.cos(t) * .59, .48 + math.sin(t) * .59) for t in np.linspace(-.25, math.pi + .25, 16)] for r in (.86, W2 * .99)], (.03, .033, .036), PLAIN, (False, False))
    # Front: one dark glass face with the sign behind it, slim lamps in a black bumper insert; back: engine grille, tall lamps.
    face = lambda sy, z0, z1, x0, x1, out, color, kind=PLAIN, n=12: s.add([(x, sy * (-lower(x) + out), z) for z in (z0, z1) for x in np.linspace(x0, x1, n)], [[i, i + 1, n + i + 1, n + i] for i in range(n - 1)], color, kind)
    face(-1, .52, .86, -1.12, 1.12, .012, INK); face(-1, .84, 1.06, -1.2, 1.2, .008, INK); face(-1, 2.3, 2.6, -1.16, 1.16, .006, INK)
    for q_ in (-1, 1):
        a, b = sorted((q_ * .66, q_ * 1.13)); face(-1, .72, .76, a, b, .02, (1, 1, 1), LAMP, 6)
        for m in (.76, .96): face(-1, .6, .68, q_ * m - .06, q_ * m + .06, .02, (.95, .97, 1), LAMP, 3)
        a, b = sorted((q_ * .9, q_ * 1.16)); face(1, .62, 1.0, a, b, .012, INK, PLAIN, 5); face(1, .82, .98, a * 1.0, b, .02, (.9, .02, .03), TAIL, 5); face(1, .66, .72, a, b, .02, (1, .5, .06), LAMP, 5); face(1, 2.62, 2.68, q_ * .8 - .09, q_ * .8 + .09, .0, (.9, .02, .03), TAIL, 3)
    # The line number and destination, in amber dots.
    glyph = {'1': '010110010010111', '8': '111101111101111', 'T': '111010010010010', 'L': '100100100100111', 'V': '101101101101010', '-': '000000111000000'}
    def sign(text, x0, z0, d, sy=-1):
        for i, ch in enumerate(text):
            for k, on in enumerate(glyph.get(ch, '0' * 15)):
                if on == '1': x = x0 + (i * 4 + k % 3) * d; z = z0 + (4 - k // 3) * d; a, b_ = sorted((-sy * x, -sy * (x + d * .8))); face(sy, z, z + d * .8, a, b_, .02, (1, .62, .1), LAMP, 2)
    sign('18', -.95, 2.35, .042); sign('TLV', -.2, 2.35, .042); sign('18', .2, 2.2, .04, 1)
    face(1, 1.2, 2.3, -.95, .95, .004, INK)
    for z in np.arange(.5, .98, .08): face(1, z, z + .03, -.7, .7, .012, (.03, .033, .036), PLAIN, 6)
    face(1, .4, .5, -.26, .26, .02, (.82, .72, .12), PLAIN, 3); face(-1, .4, .5, -.26, .26, .02, (.82, .72, .12), PLAIN, 3)
    for y0 in (-1.02, .04): s.tube([(y0, -L - .02, .96), (y0 + .5, -L - .035, 1.45)], [.012, .009], GREY, PLAIN, 5, steps=1)      # wipers
    for x in (-1, 1):       # mirrors on arms
        s.tube([(x * 1.12, -5.72, 2.62), (x * 1.34, -6.02, 2.6), (x * 1.42, -6.06, 2.4)], [.03, .028, .026], GREY, PLAIN, 6, steps=3); s.rings([outline(.055 * k, .13 * k, z, 12, 4, -6.07) for z, k in ((1.92, .7), (1.95, 1), (2.36, 1), (2.4, .7))], GREY); n0 = len(s.v); v = s.v[-48:]; s.v[-48:] = [(p[0] + x * 1.42, p[1], p[2]) for p in v]
    # Inside: seats in pairs, poles, a driver's corner. The middle stays open in front of the second door.
    def seat(x, y, back=1):
        s.rings([outline(.21, .2, z, 12, 5, y) for z in (.86, .94)], SEAT); s.rings([outline(.045, .2 * k, z, 12, 5, y + back * (.2 + (z - .94) * .12)) for z, k in ((.92, 1), (1.5, 1), (1.58, .8))], SEAT); s.rings([[(x_ * .04, y + y_ * .1, z) for x_, y_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (.42, .87)], GREY); s.v[-56:] = [(p[0] + x, p[1], p[2]) for p in s.v[-56:]]
    for y in (-3.3, -2.4, 1.2, 2.1, 3.0, 3.9, 4.8):
        for x in (-.86, -.43, .43, .86): seat(x, y)
    for x in (.43, .86): seat(x, -1.5); seat(x, .3)
    for x, y in ((-.42, -4.1), (.3, -4.1), (-.42, -1.15), (-.42, .48), (.22, -.35), (.22, 1.75), (-.22, 2.6), (.22, 3.5)): s.tube([(x, y, .43), (x, y, 2.43)], [.018, .018], RAIL, PLAIN, 6, steps=1)
    for x in (-.3, .3): s.tube([(x, -3.9, 2.2), (x, 5, 2.2)], [.015, .015], RAIL, PLAIN, 6, steps=1)
    seat(.55, -4.75); s.rings([outline(.2, .95, z, 16, 6, -5.45) for z in (.45, 1.12, 1.2)], GREY); s.rings([[(.12 + a * .02, -4.75 + b * .5, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (.42, 1.5)], (.3, .32, .34))
    t = np.linspace(0, 2 * math.pi, 15); s.tube([(.55 + math.cos(a) * .2, -5.18 + math.sin(a) * .1, 1.2 + math.sin(a) * .16) for a in t], [.018] * 15, INK, PLAIN, 5, steps=1)
    for y0, y1 in doors:     # frames round the openings
        for y in (y0 - .02, y1 + .02): s.rings([[(-W2 * .975 + a * .035, y + b * .025, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (.36, 2.5)], INK, PLAIN, (False, False))
        s.rings([[(x, y, .37 + d) for x, d in ((-W2 * .995, 0), (-1.05, 0), (-1.05, .02), (-W2 * .995, .02))] for y in (y0, y1)], (.95, .75, .1), PLAIN)
    rest = s.make('bus-rest', 40); bpy.ops.object.select_all(action='DESELECT'); rest.select_set(True); hull.select_set(True); bpy.context.view_layer.objects.active = hull; bpy.ops.object.join()
    g = Shape(); g.rings([o(1.05, .992, .975, 60), o(1.8, .9915, .972, 60), o(2.46, .99, .968, 60)], (1, 1, 1), PLAIN, (False, False)); g = g.make('bus-glass', 60)
    for y0, y1 in doors: region(g, None, lambda c: c.x < -1.0 and y0 < c.y < y1, [((0, y0, 0), (0, 1, 0)), ((0, y1, 0), (0, 1, 0))])
    # One door leaf, half a metre and a bit wide, centred on its own middle: a black frame with a rail; its pane is glass.
    d = Shape(); w_, z0, z1 = .345, .4, 2.43
    for y in (-w_ + .03, w_ - .03): d.rings([[(a * .02, y + b * .03, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (z0, z1)], INK)
    for z, k in ((z0, .06), (z1 - .07, .07), (1.02, .05)): d.rings([[(a * .02, y, z + b * k) for a, b in ((-1, 0), (1, 0), (1, 1), (-1, 1))] for y in (-w_, w_)], INK)
    d.tube([(.05, w_ - .1, .95), (.05, w_ - .1, 1.6)], [.014, .014], RAIL, PLAIN, 6, steps=1); d.make('bus-leaf', 40); d = Shape(); d.rings([[(a * .004, y, z) for a, z in ((-1, z0), (1, z0), (1, z1), (-1, z1))] for y in (-w_, w_)], (1, 1, 1)); d.make('bus-pane', 40)
    w = Shape(); c = lambda r, x, n=36: [(x, math.cos(t) * r, math.sin(t) * r) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    w.rings([c(.3, -.14), c(.45, -.15), c(.48, -.12), c(.485, -.05), c(.485, .07), c(.478, .115), c(.45, .14), c(.32, .142)], (.022, .024, .027), PLAIN, (True, False)); w.rings([c(.32, .142), c(.31, .12), c(.285, .1), c(.2, .06), c(.17, .075), c(.12, .12), c(.09, .155), c(.05, .16)], (.6, .62, .65), PLAIN, (False, True))
    for k in range(10): a = k * math.pi / 5; w.rings([[(x, math.cos(a) * .235 + math.cos(t) * .016, math.sin(a) * .235 + math.sin(t) * .016) for t in np.linspace(0, 2 * math.pi, 6, endpoint=False)] for x in (.07, .115)], (.75, .77, .8), PLAIN, (False, True))
    for k in range(8): a = (k + .5) * math.pi / 4; w.add([(.0975, math.cos(a + d_) * r, math.sin(a + d_) * r) for r, d_ in ((.268, -.16), (.268, .16), (.24, .13), (.24, -.13))], [[0, 1, 2, 3]], (.03, .033, .036))
    w.make('bus-wheel', 40)
bus()

# ---------------------------------------------------------------- people
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
FACE = .97      # small painted details keep their own colour: no shade is baked into them
def grow(s, name, voxel, triangles, color, kind=PLAIN, smooth=6):
    """Melts a pile of parts into one skin: fused, smoothed, and thinned to about so many triangles."""
    ob = s.make(name, 60); bpy.context.view_layer.objects.active = ob
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth
    for k in ('r', 's'): bpy.ops.object.modifier_apply(modifier=k)
    n = sum(len(p.vertices) - 2 for p in ob.data.polygons); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, triangles / n); bpy.ops.object.modifier_apply(modifier='d')
    me = ob.data; [me.color_attributes.remove(c) for c in list(me.color_attributes)]; col = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); [setattr(c, 'color', (*color, kind)) for c in col.data]
    for p in me.polygons: p.use_smooth = True
    return ob
class Front:
    """Lays thin things (a lapel, a zip, an eyebrow) on the front of a shape, by looking at it from ahead."""
    def __init__(s, ob, under=None): s.t, s.under = BVHTree.FromPolygons([tuple(v.co) for v in ob.data.vertices], [tuple(p.vertices) for p in ob.data.polygons]), under
    def on(s, x, z, lift=0.):
        hit = s.t.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0)))[0]
        if s.under: low_ = s.under.on(x, z); hit = hit if hit and abs(hit.y - low_.y) < .02 else low_      # `under` tells the body from a sleeve in front of it
        return Vector((x, (hit.y if hit else 0) - lift, z))
    def patch(s, shape, left, right, color, kind=PLAIN, lift=.004, n=7):
        """A piece of cloth between two edges, each a list of (x, z) from top to bottom."""
        n = 2 if Shape.light < .6 else min(n, 4); gap = .09 if Shape.light < .6 else .045; stops = [0.]; edge = lambda e, t: tuple(np.array(e[int(t)]) * (1 - t % 1) + np.array(e[min(len(e) - 1, int(t) + 1)]) * (t % 1))
        for i in range(len(left) - 1): k = max(1, round(abs(left[i][1] - left[i + 1][1]) / gap)); stops += [i + (j + 1) / k for j in range(k)]
        left, right = [edge(left, t) for t in stops], [edge(right, t) for t in stops]      # short steps, so the cloth follows the body
        m = len(left); pts = []
        for i in range(m):
            for j in range(n + 1): k = j / n; pts.append(tuple(s.on(left[i][0] * (1 - k) + right[i][0] * k, left[i][1] * (1 - k) + right[i][1] * k, lift)))
        shape.add(pts, [[i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j] for i in range(m - 1) for j in range(n)], color, kind)
    def line(s, shape, pts, r, color, kind=FACE, lift=0., n=5, steps=2):
        if not isinstance(r, list) and len(pts) < 4: pts = [tuple(np.array(a) * (1 - t) + np.array(b) * t) for a, b in zip(pts, pts[1:]) for t in ((0, .5) if Shape.light < .6 else (0, .25, .5, .75))] + [pts[-1]]; steps = 1
        shape.tube([s.on(x, z, lift) for x, z in pts], r if isinstance(r, list) else [r] * len(pts), color, kind, n, steps=steps)

def strands(ob, middle, cut):
    """Paints hair in lighter and darker streaks that run the way it is combed."""
    me = ob.data; col = me.color_attributes['Color'].data
    for l in me.loops:
        p = me.vertices[l.vertex_index].co - middle; a = math.atan2(p.x, -p.y) if cut in ('long', 'bob') and p.z < .03 else p.x * 11; c = col[l.index].color; k = .95 + .42 * math.sin(a * 13) + .3 * math.sin(a * 29 + p.z * 25) + max(0, p.z) * 2.6 if cut != 'curly' else 1.1 + .5 * math.sin(p.x * 90) * math.sin(p.y * 80 + p.z * 70) + max(0, p.z) * 3
        col[l.index].color = (*[min(1, v * max(.42, k) + .004 * k) for v in c[:3]], c[3])
def person(name, pose, look, low=False):
    skin, haircolor, legs, hair, shoes, wear = (look[k] for k in ('skin', 'hair', 'legs', 'cut', 'shoes', 'wear')); woman = look.get('woman'); sit = pose == 'sit'; who = name[-1]
    up = .48 if sit else .9; lean = .13 if sit else 0; q_ = .4 if low else 1; Shape.light = .3 if low else .5; parts = []; DEEP = (.6, .6, .6)     # a deeper shade of the passenger's own colour
    at = lambda x, y, z: (x, y + lean * z / .6 * .5, z + up)     # points measured from the hips
    wide, waist, hip = (.172, .122, .15) if woman else (.2, .15, .148)
    # The top: a body with sloping shoulders, and sleeves that hang from it.
    hem = -.13 if wear == 'coat' and not sit else -.07; c = Shape(); body = Shape()
    rows = [(hem, hip + .012, .118), (-.03, hip + .01, .12), (.05, (hip + waist) / 2 + .008, .112), (.15, waist, .102), (.27, waist + .024, .112), (.37, wide * .98, .12), (.43, wide * 1.0, .112), (.47, wide * .93, .1), (.5, wide * .74, .086), (.525, wide * .5, .074), (.55, .066, .064), (.57, .06, .06)]
    for s_ in (c, body): s_.rings([[at(*p) for p in outline(d, w, z, 24, 2.35)] for z, w, d in rows], WHITE, TINT)
    # Where each arm goes: shoulder, elbow, wrist, and which way the palm looks.
    S = lambda x: at(x * wide * .9, .004, .43); arms = {}
    for x in (-1, 1):
        rest = ([S(x), at(x * .215, .03, .31), at(x * .2, -.03, .19), at(x * .125, -.215, .145)], (0, 0, 1), .25)
        if not sit: rest = ([S(x), at(x * .222, .018, .31), at(x * .24, .008, .16), at(x * .24, -.045, .01)], (x, 0, 0), .5)
        arms[x] = rest
    if pose == 'call': arms[1] = ([S(1), at(.262, -.03, .53), at(.3, -.05, .66), at(.272, -.085, .83)], (0, 1, 0), .1)
    if sit and who == 'b': arms[1] = ([S(1), at(.212, .02, .3), at(.19, -.07, .2), at(.075, -.225, .275)], (-.2, .75, .6), .7)      # looks at her phone
    if sit and who == 'c': arms[1] = ([S(1), at(.21, .03, .3), at(.19, -.05, .19), at(.055, -.2, .15)], (0, .2, 1), .5); arms[-1] = ([S(-1), at(-.21, .03, .3), at(-.19, -.05, .19), at(-.06, -.215, .13)], (0, .2, 1), .4)
    if sit and who == 'd': arms[-1] = ([S(-1), at(-.235, .04, .32), at(-.262, -.02, .22), at(-.285, -.19, .215)], (0, 0, 1), .3); arms[1] = ([S(1), at(.215, .03, .31), at(.2, -.06, .2), at(.13, -.24, .24)], (-1, 0, 0), .8)      # an arm on the rest, a cup in the other hand
    slim = .9 if woman else 1.; short = wear == 'tee'
    for x, (arm, n_, curl) in arms.items():
        a = [Vector(p) for p in arm]; mid = (a[0] + a[1]) / 2 + Vector((x * .006, 0, 0)); path = [a[0], mid, a[1], (a[1] + a[2]) / 2, a[2], a[3]]; c.tube(path, [r * slim for r in (.056, .055, .05, .05, .045, .037)], WHITE, TINT, 14, True, 3)
    parts.append(grow(c, 'top', .0095, 600 * q_, WHITE, TINT, smooth=5)); front = Front(parts[0], Front(body.make('body'))); bpy.data.objects.remove(bpy.data.objects['body'])
    d = Shape(); line = lambda pts, r, color, kind=PLAIN, lift=.002, n=5: front.line(d, [(x, z + up) for x, z in pts], r, color, kind, lift, n); piece = lambda l, r, color, kind=PLAIN, lift=.005, n=6: front.patch(d, [(x, z + up) for x, z in l], [(x, z + up) for x, z in r], color, kind, lift, n)
    collar = lambda r, z, tone, kind=PLAIN, k=1., tilt=.014: d.tube([at(math.cos(t) * .06 * k, math.sin(t) * .062 * k - .002, z + tilt * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 13)], [r] * 13, tone, kind, 7, steps=1)
    cream = (.86, .82, .74)
    if wear == 'hoodie':
        piece([(-.05, .55), (-.022, .5), (0, .47)], [(.05, .55), (.022, .5), (0, .47)], (.85, .86, .86), n=4); collar(.017, .556, DEEP, TINT, 1.12); line([(0, .47), (0, .2), (0, hem + .01)], .0035, (.75, .77, .78))
        d.tube([at(math.cos(t) * .092, .03 + math.sin(t) * .062, .53 - .02 * math.sin(t)) for t in np.linspace(-.35, math.pi + .35, 9)], [.012, .028, .036, .041, .043, .041, .036, .028, .012], WHITE, TINT, 9, steps=2)    # the hood, lying on the back
        for x in (-1, 1): line([(x * .03, .525), (x * .034, .45), (x * .036, .38)], .0035, (.9, .9, .88), lift=.006); low or piece([(x * .03, .14), (x * .03, .0)], [(x * .105, .1), (x * .115, .0)], (.8, .8, .8), TINT, .006, 4)
    if wear == 'coat':
        low_ = .0 if sit else hem + .015; piece([(-.05, .553), (-.044, .45), (-.036, .3), (-.034, .15), (-.045, low_)], [(.05, .553), (.044, .45), (.036, .3), (.034, .15), (.045, low_)], cream, lift=.004)
        for x in (-1, 1): piece([(x * .05, .56), (x * .085, .47), (x * .078, .4), (x * .036, .27)], [(x * .034, .548), (x * .036, .45), (x * .034, .38), (x * .033, .26)], DEEP, TINT, .01, 3); line([(x * .038, .27), (x * .036, .15), (x * .048, low_)], .004, DEEP, TINT, .006)
        collar(.013, .565, DEEP, TINT, 1.1); line([(-.05, .5), (-.02, .455), (0, .445), (.02, .455), (.05, .5)], .0022, (.95, .72, .3), FACE, .007)
    if wear == 'knit':
        for k, r in ((1.12, .024), (1., .021)): collar(r, .55 + (1.12 - k) * .2, cream, PLAIN, k, .02)      # a scarf, wound twice, with one end hanging
        piece([(-.055, .535), (-.062, .42), (-.06, .3)], [(-.005, .53), (-.012, .42), (-.012, .29)], cream, lift=.016, n=3); low or [line([(-.055 + i * .011, .3), (-.055 + i * .011, .275)], .003, cream, lift=.014) for i in range(5)]
        low or [line([(x - .1, z) for x in (0, .05, .1, .15, .2)], .003, DEEP, TINT, .001) for z in (.21, .16, .11)]
    if wear == 'bomber':
        piece([(-.046, .553), (-.04, .4), (-.03, .2), (-.034, -.03)], [(.046, .553), (.04, .4), (.03, .2), (.034, -.03)], (.88, .89, .89), lift=.004); collar(.018, .558, DEEP, TINT, 1.08)
        for x in (-1, 1): line([(x * .045, .53), (x * .04, .4), (x * .031, .2), (x * .036, -.04)], .005, DEEP, TINT, .006); line([(x * .07, .12), (x * .098, .03)], .0035, (.8, .82, .83), PLAIN, .005)
        for x in (-1, 1): d.ball(at(x * .078, -.05, .53), (.022, .03, .03), INK, FACE, 10, 7)
        d.tube([at(math.cos(t) * .084, -.045 + math.sin(t) * .115, .535 + .01 * math.sin(t)) for t in np.linspace(0, math.pi, 9)], [.008] * 9, INK, FACE, 6, steps=1)     # headphones round the neck
    # A ribbed hem, and cuffs at the wrists.
    tone = WHITE if wear == 'coat' else DEEP; d.rings([[at(*p) for p in outline(b_, w_, z, 10 if low else 20, 2.35)] for z, w_, b_ in ((hem - .016, hip + .006, .116), (hem - .012, hip + .017, .126), (hem + .022, hip + .021, .129), (hem + .034, hip + .012, .12))], tone, TINT, (True, False))
    parts.append(d.make('wear', 50)); hands = Shape(); extra = Shape()
    for x, (arm, n_, curl) in arms.items():
        a = [Vector(p) for p in arm]; way = (a[3] - a[2]).normalized(); d = Shape(); d.tube([a[3] - way * .012, a[3] + way * .016], [.039 * slim, .035 * slim], DEEP, TINT, 12, steps=1); parts.append(d.make('cuff', 50))
        # A hand: palm, four fingers that curl a little, and a thumb.
        nrm = Vector(n_); nrm = (nrm - way * nrm.dot(way)).normalized(); across = way.cross(nrm); o = a[3] + way * .012; inward = -1 if across.dot(Vector((0, -1, 0)) if abs(n_[0]) > .5 else Vector((-x, 0, 0))) < 0 else 1
        palm = lambda u, v, w: tuple(o + way * u + across * v + nrm * w)      # nrm points to the back of the hand
        hands.tube([palm(-.01, 0, 0), palm(.02, 0, 0)], [.023, .026], skin, n=10, steps=1); hands.tube([palm(.022, .012, 0), palm(.062, .017, -.003)], [.019, .017], skin, n=8, steps=1); hands.tube([palm(.022, -.012, 0), palm(.062, -.017, -.003)], [.019, .016], skin, n=8, steps=1)
        for i, v in enumerate((-.026, -.009, .009, .026)): l = (.05, .06, .064, .056)[i if inward > 0 else 3 - i]; hands.tube([palm(.062, v, -.004), palm(.062 + l * .55, v * 1.03, -.006 - curl * .016), palm(.062 + l * (1 - curl * .35), v * 1.03, -.012 - curl * .048)], [.0105, .01, .0085], skin, n=7, steps=1)
        hands.tube([palm(.012, inward * .02, -.006), palm(.04, inward * .042, -.016), palm(.068, inward * .044, -.024 - curl * .012)], [.014, .012, .009], skin, n=7, steps=1)
        if sit and who == 'b' and x == 1 or pose == 'call' and x == 1 and who in 'bd':
            f = lambda u, v, w: tuple(o + way * u + across * v + nrm * (w - .032)); extra.add([f(u, v, w) for w in (-.004, .004) for u, v in ((.02, -.036), (.165, -.036), (.165, .036), (.02, .036))], [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], (.03, .035, .04)); extra.add([f(u, v, -.0052) for u, v in ((.026, -.032), (.159, -.032), (.159, .032), (.026, .032))], [[0, 1, 2, 3]], (.45, .8, .95), FACE)
        if sit and who == 'd' and x == 1:
            m = o + way * .055 - nrm * .034; r = lambda k, z: [(m.x + math.cos(t) * k, m.y + math.sin(t) * k, m.z + z) for t in np.linspace(0, 2 * math.pi, 12, endpoint=False)]; extra.rings([r(.024, -.05), r(.031, .042)], (.86, .84, .8)); extra.rings([r(.028, -.022), r(.0305, .016)], (.5, .3, .17), FACE, (False, False)); extra.rings([r(.033, .042), r(.033, .05), r(.027, .054)], (.05, .055, .06), PLAIN)
        if sit and who == 'c' and x == 1:
            y_, z_ = -.25, .165; book = lambda x0, x1, z0, z1, y0, y1, dz: [at(x0, y0, z0), at(x1, y0, z1), at(x1, y1, z1 + dz), at(x0, y1, z0 + dz)]
            for s_ in (-1, 1): lower, upper = book(0, s_ * .1, z_, z_ + .016, y_ - .075, y_ + .075, .05), book(0, s_ * .097, z_ + .012, z_ + .026, y_ - .072, y_ + .072, .05); extra.add(lower + upper, [[0, 1, 2, 3], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6]], (.12, .3, .42)); extra.add(upper, [[0, 1, 2, 3]], (.93, .91, .85))
            for s_ in (-1, 1):
                for i in range(5): t = .02 + i * .025; extra.add([at(s_ * u, y_ - .072 + v, z_ + .0128 + u * .15 + v * .347) for u, v in ((.014, t), (.085, t), (.085, t + .007), (.014, t + .007))], [[0, 1, 2, 3]], (.55, .55, .53), FACE)
    parts.append(grow(hands, 'hands', .0058, 330 * q_, skin, smooth=2)); extra.v and parts.append(extra.make('extra', 40))
    # Trousers, with a turn-up, an ankle and a shoe.
    t = Shape(); t.ball(at(0, .006, -.035), (hip - .004, .108, .1), legs, n=18, m=10); feet = []; loose = look.get('loose', 1.); knees = {'a': (.125, .125), 'b': (.07, .07), 'c': (.085, .085), 'd': (.12, .13)}[who]; tips = {'a': (-.45, -.44), 'b': (-.4, -.44), 'c': (-.45, -.47), 'd': (-.56, -.4)}[who]; turn = Shape()
    for i, x in enumerate((-1, 1)):
        if sit: k_ = knees[i]; y_ = tips[i]; side = {'b': .05}.get(who, 0); pts = [at(x * .078, .02, .0), at(x * (k_ * .6 + .035), -.2, .05), at(x * k_ + side, -.41, .055), at(x * k_ + side, min(-.44, y_), -.08), at(x * k_ + side * .7, y_, -.33)]; foot = at(x * k_ + side * .7, y_ - .012, -.425)
        else: s_ = x * (.02 if pose == 'call' else .045); pts = [at(x * .08, 0, -.02), at(x * .09, -.018 - s_, -.24), at(x * .092, -.014 - s_, -.44), at(x * .092, .012 - s_, -.62), at(x * .092, .02 - s_, -.785)]; foot = at(x * .094, .008 - s_, -.853)
        t.tube(pts, [r * (1 if j < 2 else loose) * slim for j, r in enumerate((.094, .083, .066, .056, .05))], legs, PLAIN, 14, True, 4); feet.append(foot); e = Vector(pts[-1]); g_ = (e - Vector(pts[-2])).normalized(); r = .054 * loose * slim
        turn.tube([e + g_ * .01, e + g_ * .045], [r, r * .98], tuple(min(1, v * 1.5 + .02) for v in legs) if who in 'ad' else legs, PLAIN, 14, steps=1); turn.tube([e, (foot[0], foot[1] + .03, foot[2] + .03)], [.032, .03], skin if who != 'd' else (.85, .86, .86), PLAIN, 10, steps=1)
    parts.append(grow(t, 'legs', .0095, 400 * q_, legs, smooth=5)); parts.append(turn.make('turn', 50))
    for f in feet:
        k = Shape(); k.ball((f[0], f[1] + .04, f[2] + .016), (.036, .05, .046), shoes, n=14, m=9); k.ball((f[0], f[1] - .03, f[2] + .004), (.038, .075, .034), shoes, n=14, m=9); k.ball((f[0], f[1] - .09, f[2] - .008), (.041, .058, .026), shoes, n=14, m=9); parts.append(grow(k, 'shoe', .007, 90 * q_, shoes, smooth=3))
        k = Shape(); k.rings([[(f[0] + x * r * (1. if y < 0 else .88), f[1] - .035 + y * r, f[2] + z) for x, y, _ in outline(.124, .044, 0, 8 if low else 12, 2.5)] for z, r in ((-.047, .96), (-.02, 1.01), (-.014, .96))], look.get('sole', (.92, .92, .9))); [k.tube([(f[0] - .02, f[1] - .035 - i * .022, f[2] + .036 - i * .008), (f[0], f[1] - .038 - i * .022, f[2] + .041 - i * .008), (f[0] + .02, f[1] - .035 - i * .022, f[2] + .036 - i * .008)], [.003] * 3, (.93, .93, .92), FACE, 4, steps=1) for i in range(0 if low or who == 'c' else 3)]; parts.append(k.make('sole', 40))

    # The head is made facing ahead, then turned. Everything is measured from the middle of the skull.
    first = len(parts); h = Vector(at(0, -.022, .742)); P = lambda x, y, z: tuple(h + Vector((x, y, z))); n_ = .94 if woman else 1.; k = Shape()
    k.ball(P(0, .012, .03), (.079, .099, .093), skin, n=24, m=16); k.ball(P(0, -.028, -.022), (.066 * n_, .067, .07), skin, n=20, m=12); k.ball(P(0, -.034, -.064), (.054 * n_, .053, .038), skin, n=16, m=10); k.ball(P(0, -.07, -.082), (.022 * n_, .018, .017), skin, n=10, m=8)
    for x in (-1, 1): k.ball(P(x * .037, -.066, -.022), (.026, .022, .02), skin, n=10, m=8); k.ball(P(x * .08, .012, -.008), (.009, .019, .03), skin, n=10, m=8)
    k.tube([P(0, -.09, .02), P(0, -.103, -.004), P(0, -.112, -.02)], [.0085, .0095, .0125], skin, n=8, steps=2); k.tube([P(0, .02, -.19), P(0, .012, -.12), P(0, .0, -.05)], [.056 * n_, .049 * n_, .05 * n_], skin, n=14, ends=False)
    head = grow(k, 'head', .0062, 640 * q_, skin, smooth=3); parts.append(head); face = Front(head); d = Shape(); L = lambda pts, r, color, lift=.0: face.line(d, [(h.x + x, h.z + z) for x, z in pts], r, color, FACE, lift, 5)
    brow = tuple(v * .72 + skin[i] * .28 for i, v in enumerate(haircolor)); lip = tuple(a * b for a, b in zip(skin, (1.02, .62, .62) if woman else (.92, .7, .68))); blush = tuple(a * b for a, b in zip(skin, (1.06, .82, .78)))
    for x in (-1, 1):
        e = face.on(h.x + x * .031, h.z + .008); d.ball((e.x, e.y + .003, e.z), (.0145, .0055, .0092), (.93, .92, .9), FACE, 10, 7); d.ball((e.x - x * .001, e.y - .0005, e.z), (.0082, .0034, .0088), look.get('eyes', (.075, .04, .022)), FACE, 9, 6)
        L([(x * .0465, .010), (x * .038, .0172), (x * .03, .0186), (x * .0195, .0145)], .0018 if not woman else .0024, (.03, .02, .018), .001); L([(x * .048, .0315), (x * .037, .0375), (x * .026, .037), (x * .017, .0345)], [.0018, .003, .0034, .0028] if not woman else [.0014, .0022, .0026, .002], brow, .0005)
    L([(-.021, -.0545), (-.009, -.0525), (0, -.0538), (.009, -.0525), (.021, -.0545)], [.0014, .003, .003, .003, .0014], lip, .0002); L([(-.016, -.058), (0, -.061), (.016, -.058)], [.0016, .0038, .0016], tuple(min(1, v * 1.1) for v in lip), .0002)
    if woman: [d.ball(P(x * .083, .006, -.05), (.004, .009, .011), (.95, .7, .28), FACE, 8, 6) for x in (-1, 1)]
    parts.append(d.make('face', 60))
    # Hair in locks: each one is a tapering tube laid over the skull, then all are melted together.
    H = h + Vector((0, .014, .03)); k = Shape(); rnd = np.random.default_rng(ord(who)); deg = math.radians
    def sag(u, s, o=1.): w = math.sqrt(max(0, 1 - u * u)); s = deg(s); return H + Vector((u * .083, -.103 * w * math.cos(s), .097 * w * math.sin(s))) * o     # u: from ear to ear; s: 0 the brow, 90 the crown, 180 the back
    lock = lambda pts, r: k.tube(pts, [r * .75, *[r] * (len(pts) - 2), r * .4], haircolor, n=8, steps=3)
    if hair != 'curly':       # what lies under the locks
        for u in np.linspace(-.93, .93, 9): lock([sag(u, 62 if abs(u) < .8 else 78, .98), sag(u, 100, 1.), sag(u, 150, 1.), sag(u, 195 if hair != 'short' else 200, 1.)], .02)
    if hair == 'short':
        for u in np.linspace(-.8, .8, 9): j = rnd.uniform(-.03, .03); lock([sag(u * .75, 165, 1.03), sag(u * .9, 120, 1.11 + j), sag(u + .06 + j, 84, 1.22 + j), sag(u + .16 + j, 60, 1.27 + j), sag(min(.93, u + .3), 47 + 8 * abs(u), 1.12)], .0135)
        for x in (-1, 1): [lock([sag(x * .9, 110 + a, 1.06), sag(x * .985, 115 + a, 1.05), sag(x * 1., 90 + a, 1.05) + Vector((0, a * .0008, -.03 - a * .0002))], .012) for a in (-34, -14, 6, 26, 46)]
    if hair in ('long', 'bob'):
        end = -.3 if hair == 'long' else -.17
        for x in (-1, 1):
            for i, s in enumerate((52, 66, 84, 104, 126, 150)):
                y = lambda o: Vector((0, o, 0)); a0 = sag(.16 + .0 * x, s, 1.07); a1 = sag(x * .62 + .06, s - 4, 1.13); a2 = sag(x * 1., s, 1.) + Vector((x * .016, max(-.045, (i - 2) * .03) + .01, .0)); wave = rnd.uniform(-.008, .008); back = .02 + i * .013
                lock([a0, a1, a2, H + Vector((x * (.1 + .006 * math.sin(i)), back - .02, -.1)), H + Vector((x * (.103 - i * .004 + wave), back + .012, end * .72)), H + Vector((x * (.088 - i * .007), back + .006, end + i * -.006))], .017)
        for u in np.linspace(-.7, .7, 7): lock([sag(.1 + u * .2, 100, 1.06), sag(u, 140, 1.1), sag(u, 180, 1.1), H + Vector((u * .1, .098, -.12)), H + Vector((u * .1 + .006 * math.sin(u * 9), .092, end * .75)), H + Vector((u * .085, .082, end - .01))], .019)
    if hair == 'bun':
        B_ = H + Vector((0, .1, .075))
        for u in np.linspace(-.86, .86, 10): lock([sag(u, 48 + 16 * u * u, 1.02), sag(u * .92, 82, 1.07), sag(u * .6, 118, 1.08), B_ + Vector((u * .02, -.02, 0))], .014)
        for x in (-1, 1): [lock([sag(x * .97, 85 + a, 1.03) + Vector((0, a * .0006, -a * .0006)), sag(x * .9, 130 + a * .5, 1.06), B_ + Vector((x * .02, -.01, -.02))], .013) for a in (0, 26, 52)]
        for u in (-.5, 0, .5): lock([sag(u, 208, 1.04), sag(u * .8, 175, 1.06), B_ + Vector((u * .02, -.01, -.03))], .015)
        for j in range(3): k.tube([B_ + Vector((math.cos(a) * .03, .018 + j * .012 - .012, 0)) + Vector((0, math.sin(a * 2 + j) * .006, math.sin(a) * .03)) for a in np.linspace(j, j + 5.8, 9)], [.017 - abs(j - 1) * .003] * 9, haircolor, n=8, steps=2)
        k.ball(B_ + Vector((0, .016, 0)), (.03, .024, .03), haircolor, n=10, m=8)
    if hair == 'curly':
        k.ball(H + Vector((0, .012, .016)), (.078, .092, .086), haircolor, n=18, m=12)
        for i in range(120):
            z = 1 - 2 * (i + .5) / 120; a = i * 2.39996; r = math.sqrt(1 - z * z); v = Vector((r * math.cos(a), r * math.sin(a), z))
            if v.z < -.42 or v.y < -.2 and v.z < .5 - max(0, abs(v.x) - .5) * .4 or abs(v.x) > .75 and v.y < .1 and v.z < .1: continue
            k.ball(H + Vector((v.x * .086, v.y * .102 + .004, v.z * (.108 if v.z > 0 else .09) + .006)) * 1., (rnd.uniform(.018, .026),) * 3, haircolor, n=8, m=6)
    parts.append(grow(k, 'hair', .0062, (760 if hair in ('long', 'curly') else 640) * q_, haircolor, smooth=2))
    strands(parts[-1], H, hair)
    if look.get('beard'):
        k = Shape(); [k.tube([P(x * .077, -.004, -.02), P(x * .069, -.018, -.058), P(x * .048, -.054, -.088), P(x * .02, -.083, -.099), P(0, -.089, -.1)], [.006, .012, .0155, .0165, .017], haircolor, n=8, steps=3) for x in (-1, 1)]; [k.tube([P(x * .001, -.1, -.042), P(x * .016, -.095, -.046), P(x * .029, -.083, -.066), P(x * .03, -.075, -.085)], [.0055, .0062, .0055, .009], haircolor, n=7, steps=2) for x in (-1, 1)]; parts.append(grow(k, 'beard', .0058, 170 * q_, haircolor, smooth=1))
    pitch, yaw = look.get('gaze', (0, 0)) if sit else (0, 0); R = Matrix.Translation(h + Vector((0, .02, -.12))) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X') @ Matrix.Translation(-(h + Vector((0, .02, -.12))))
    G_ = Matrix.Translation(h + Vector((0, 0, -.12))) @ Matrix.Diagonal((1.13, 1.13, 1.1, 1)) @ Matrix.Translation(-(h + Vector((0, 0, -.12))))      # a touch larger than life, so faces read from above
    for o in parts[first:]: o.data.transform(R @ G_)
    if not sit and look.get('bag') == 'back':
        tone = look['bagtone']; k = Shape(); k.rings([[at(x, .165 + y, z) for x, y, _ in outline(d, w, 0, 10 if low else 18, 3.6)] for z, w, d in ((.05, .1, .045), (.07, .125, .066), (.18, .132, .076), (.32, .128, .07), (.41, .11, .055), (.445, .07, .03))], tone); k.rings([[at(x, .232 + y, z) for x, y, _ in outline(d, w, 0, 8 if low else 14, 3.6)] for z, w, d in ((.09, .08, .012), (.1, .092, .02), (.2, .092, .022), (.215, .08, .012))], tuple(v * 1.4 for v in tone))
        [k.tube([at(x * .085, .12, .47), at(x * .09, .0, .535), at(x * .095, -.1, .43), at(x * .115, -.115, .25), at(x * .15, .0, .13), at(x * .12, .1, .1)], [.012] * 6, tone, n=6, steps=2) for x in (-1, 1)]; parts.append(k.make('bag', 45))
    if not sit and look.get('bag') == 'side':
        tone = look['bagtone']; k = Shape(); k.rings([[at(-.215 + x, .03 + y, z) for x, y, _ in outline(d, w, 0, 10 if low else 16, 3.4)] for z, w, d in ((-.17, .03, .1), (-.15, .042, .115), (-.02, .04, .11), (.0, .03, .1))], tone); k.tube([at(-.2, -.06, .0), at(-.15, -.1, .2), at(-.02, -.12, .4), at(.09, -.03, .525), at(.03, .1, .4), at(-.12, .12, .2), at(-.2, .1, .0)], [.008] * 7, tone, n=5, steps=2); parts.append(k.make('bag', 45))
    for o in parts:      # seams, soles and straps need no more triangles than they show
        kind = o.name.split('.')[0]; keep = {'wear': .5, 'turn': .4, 'sole': .5, 'cuff': .6, 'bag': .5, 'face': .55 if low else .8}.get(kind)
        if keep: bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = keep; bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in parts]; bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); parts[0].name = parts[0].data.name = name
LOOKS = {'a': dict(skin=(.66, .4, .27), hair=(.035, .021, .014), legs=(.055, .1, .19), cut='short', shoes=(.86, .87, .87), wear='hoodie', bag='back', bagtone=(.07, .08, .1), beard=True, gaze=(.02, .35)),
    'b': dict(skin=(.83, .57, .44), hair=(.2, .085, .032), legs=(.07, .075, .09), cut='long', shoes=(.82, .78, .7), wear='coat', woman=True, bag='side', bagtone=(.5, .29, .15), eyes=(.06, .1, .05), gaze=(.42, -.1)),
    'c': dict(skin=(.33, .175, .105), hair=(.018, .013, .012), legs=(.66, .6, .49), loose=1.22, cut='bun', shoes=(.45, .24, .13), sole=(.2, .13, .09), wear='knit', woman=True, gaze=(.45, .0)),
    'd': dict(skin=(.76, .49, .35), hair=(.09, .045, .022), legs=(.13, .15, .16), cut='curly', shoes=(.12, .13, .14), wear='bomber', bag='back', bagtone=(.32, .36, .24), gaze=(.0, -.4))}
for k_, look_ in LOOKS.items(): person(f'sit-{k_}', 'sit', look_); person(f'call-{k_}', 'call', look_); person(f'stand-{k_}', 'stand', look_, low=True); person(f'ride-{k_}', 'sit', look_, low=True)
Shape.light = 1.

# A lighter copy of the car for the traffic further away.
far = hull.copy(); far.data = hull.data.copy(); bpy.context.collection.objects.link(far); far.name = far.data.name = 'car-far'; bpy.context.view_layer.objects.active = far; m = far.modifiers.new('d', 'DECIMATE'); m.ratio = .13; bpy.ops.object.modifier_apply(modifier='d')

# The two doors on the right-hand side slide open, so they are cut out of the body and its glass.
for whole, part, low_, high_, side_ in ((hull, 'car-door', .367, 1.0, -.7), (bpy.data.objects['glass'], 'car-pane', .9, 1.64, -.6)):
    cuts = [((0, y, 0), (0, 1, 0)) for y in (-.655, 0, .655)] + [((0, 0, .367), (0, 0, 1)), ((0, 0, 1.64), (0, 0, 1))]
    for name_, y0, y1 in (('a', -.655, 0), ('b', 0, .655)): region(whole, f'{part}-{name_}', lambda c: c.x < side_ and y0 < c.y < y1 and low_ < c.z < high_, cuts, 1.2 if whole is hull else 99)

# Soft shade: how much open sky each point sees, worked out by Cycles and kept in the colours.
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .7; sc.render.bake.target = 'VERTEX_COLORS'
try: pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'
except Exception as error: print('CPU', error)
AO = {}; everything = list(bpy.data.objects); base_ = bpy.data.materials.new('ao')
for o in everything:
    for x in everything: x.hide_render = x is not o
    if o.name in ('glass', 'bus-glass', 'bus-pane', 'car-pane-a', 'car-pane-b'): continue
    o.data.materials.clear(); o.data.materials.append(base_); at_ = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = at_; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO')
    at_ = o.data.color_attributes['AO']; AO[o.name] = np.array([d.color[0] for d in at_.data])
for x in everything: x.hide_render = False
# Each mesh as indexed triangles: positions in half millimetres, normals and colours in bytes (colours as display values).
out, b64 = {}, lambda a: base64.b64encode(a.tobytes()).decode()
for o in bpy.data.objects:
    m = o.data; m.calc_loop_triangles(); rows, index = {}, []; col = m.color_attributes['Color'].data
    for t in m.loop_triangles:
        for l in t.loops:
            p, n, c = m.vertices[m.loops[l].vertex_index].co, m.corner_normals[l].vector, col[l].color; v_ = m.loops[l].vertex_index; k = 1 if o.name not in AO or .2 < c[3] < .6 or .94 < c[3] < .99 else .3 + .7 * min(1, round(AO[o.name][v_] * 24) / 24 * 1.08); c = (c[0] * k, c[1] * k, c[2] * k, c[3])
            row = (round(p.x * 2000), round(p.z * 2000), round(-p.y * 2000), round(n.x * 127), round(n.z * 127), round(-n.y * 127), *[round(max(0, min(1, v)) ** (1 / 2.2) * 255) for v in c[:3]], round(c[3] * 255))
            index.append(rows.setdefault(row, len(rows)))
    r = np.array(list(rows)); out[o.name] = {'p': b64(r[:, :3].astype('<i2')), 'n': b64(r[:, 3:6].astype('i1')), 'c': b64(r[:, 6:].astype('u1')), 'i': b64(np.array(index, '<u2'))}; print(o.name, 'triangles', len(index) // 3, 'vertices', len(r))
json.dump(out, open(args[0], 'w'), separators=(',', ':'))

if len(args) > 1:
    for o in bpy.data.objects:
        if o.name in AO: m = o.data; sh = m.color_attributes.new('Shown', 'FLOAT_COLOR', 'CORNER'); c = m.color_attributes['Color'].data; TINTED = {'car': (.06, .5, .62), 'b': (.9, .5, .12), 'a': (.85, .13, .2), 'c': (.2, .55, .85), 'd': (.3, .62, .35)}; tone = TINTED.get(o.name if o.name == 'car' else o.name[-1], (1, 1, 1)); [setattr(sh.data[l.index], 'color', (*[c[l.index].color[i] * (tone[i] if .6 < c[l.index].color[3] < .9 else 1) * (1 if .94 < c[l.index].color[3] < .99 else .3 + .7 * AO[o.name][l.vertex_index]) for i in range(3)], 1)) for l in m.loops]
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; n = mat.node_tree.nodes; bsdf = n['Principled BSDF']; at = n.new('ShaderNodeVertexColor'); at.layer_name = 'Shown'; mat.node_tree.links.new(at.outputs[0], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .45
    gm = bpy.data.materials.new('g'); gm.use_nodes = True; b = gm.node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value = .05; b.inputs['Roughness'].default_value = .05; gm.surface_render_method = 'BLENDED' if hasattr(gm, 'surface_render_method') else None
    O = bpy.data.objects
    for o in O: o.data.materials.clear(); o.data.materials.append(gm if 'glass' in o.name or 'pane' in o.name else mat)
    for x in (-.83, .83):
        for y in (-1.3, 1.3): c = O['wheel'].copy(); bpy.context.collection.objects.link(c); c.location = (x, y, .335); c.rotation_euler.z = 0 if x > 0 else math.pi
    O['wheel'].hide_render = True
    for i, (x, y, r, k) in enumerate(((-.36, -.92, math.pi, 'sit-a'), (.36, -.92, math.pi, 'sit-b'), (-.36, .92, 0, 'sit-c'), (.36, .92, 0, 'sit-d'))): O[k].location = (x, y, .1); O[k].rotation_euler.z = r
    for k in ('car-far', *(f'ride-{i}' for i in 'abcd')): O[k].hide_render = True
    for i, k in enumerate(('call-a', 'call-b', 'call-c', 'call-d', 'stand-a', 'stand-b', 'stand-c', 'stand-d')): O[k].location = (1.7 + (i % 4) * .8, -1.4 + (i // 4) * 1.5, 0)
    bpy.ops.mesh.primitive_plane_add(size=40); sc = bpy.context.scene; sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.55, .62, .68, 1)
    for k in ('bus', 'bus-glass'): O[k].location = (-6.5, 1, 0)
    for y0, y1 in ((-5.28, -4.18), (-1.05, .35)):
        for y in (y0 + (y1 - y0) * .25, y0 + (y1 - y0) * .75):
            for k in ('bus-leaf', 'bus-pane'): c = O[k].copy(); bpy.context.collection.objects.link(c); c.scale.y = (y1 - y0) / 2 / .69; c.location = (-6.5 - 1.255, 1 + y, 0)
    for x in (-1.1, 1.1):
        for y in (-3.3, 2.95): c = O['bus-wheel'].copy(); bpy.context.collection.objects.link(c); c.location = (-6.5 + x, 1 + y, .48); c.rotation_euler.z = 0 if x > 0 else math.pi
    for k in ('bus-leaf', 'bus-pane', 'bus-wheel'): O[k].hide_render = True
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (.6, .4, .3); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50
    sc.cycles.samples = 64; sc.render.resolution_x, sc.render.resolution_y = 1500, 900
    for i, (at_, to_) in enumerate((((-15, -9, 5), (-6.3, .6, 1.4)), ((1.5, 13, 5.5), (-5.5, 1.2, 1.2)), ((-3.6, -5.5, 3.6), (.3, 0, .8)), ((-11, -7.2, 1.9), (-7, -3.6, 1.5)), ((2.9, -5.6, 2.3), (2.9, -1.4, .95)), ((-1.6, -3.1, 4.6), (0, -.12, .8)))):
        if len(args) > 2 and str(i) not in args[2]: continue
        cam.location = at_; cam.rotation_euler = (Vector(to_) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = args[1].replace('.png', f'{i}.png'); bpy.ops.render.render(write_still=True)

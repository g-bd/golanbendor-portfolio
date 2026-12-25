"""public/ride-models.json: the shared car, its wheel and its passengers.
   blender -b -P scripts/living/ride.py -- public/ride-models.json [preview.png]
A glass-roofed car with four seats facing each other, and people who sit in it or wait for it. Everything is
lofted from sections. Metres; nose at -y (+z after export). Colours live in the vertices: rgb is the colour,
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
WHITE, DARK, CUSHION, FLOOR = (.86, .88, .89), (.018, .022, .026), (.52, .36, .24), (.16, .18, .2)
A, B = 2.12, .93
tub = [(.2, .9, .84), (.24, .965, .93), (.34, .99, .975), (.6, 1., 1.), (.8, .995, 1.), (.9, .985, .985), (.95, .972, .965)]
body = Shape(); body.rings([outline(A * a, B * b, z) for z, a, b in tub], WHITE, TINT, (True, False))
body.rings([outline(A * .972, B * .965, .95), outline(A * .95, B * .925, .955), outline(A * .93, B * .89, .93), outline(A * .92, B * .87, .36)], DARK, PLAIN, (False, True))   # sill, inner wall and floor
# Wheel arches are cut through the skin.
arch = Shape()
for y in (-1.3, 1.3):
    for x in (-1, 1): arch.rings([[(x * r, y + math.cos(t) * .42, .33 + math.sin(t) * .42) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)] for r in (.6, 1.2)], DARK)
cutter = arch.make('cutter'); hull = body.make('hull', 40, cutter); bpy.data.objects.remove(cutter)
rest = Shape()
def strip(z0, z1, lo, hi, color, kind, out=1.006):
    """A lamp or a band that follows the skin, between two angles."""
    k = lambda z, i: np.interp(z, [t[0] for t in tub], [t[i] for t in tub]); r = []
    for z in np.linspace(z0, z1, 3):
        row = []
        for t in np.linspace(lo, hi, 19): c, s = math.cos(t), math.sin(t); e = 3.4; row.append((B * k(z, 2) * out * math.copysign(abs(c) ** (2 / e), c), A * k(z, 1) * out * math.copysign(abs(s) ** (2 / e), s), z))
        r.append(row)
    n = 19; rest.add([p for q in r for p in q], [[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(2) for j in range(n - 1)], color, kind)
q = math.pi / 2
strip(.66, .74, -q - .95, -q + .95, (1, 1, 1), LAMP); strip(.66, .74, q - .95, q + .95, (.9, .02, .03), TAIL)
strip(.34, .46, -q - .8, -q + .8, DARK, PLAIN, 1.004); strip(.34, .46, q - .8, q + .8, DARK, PLAIN, 1.004)
for x in (-1, 1): rest.rings([[(x * r, y, z) for y, z in ((-.62, .3), (.62, .3), (.62, .92), (-.62, .92))] for r in (B * 1.0005, B * 1.003)], (.7, .73, .75), TINT)   # the sliding door
# Two benches that face each other, with four headrests.
for d in (-1, 1):
    def bench(y0, y1, z0, z1, w, color): rest.rings([outline(abs(y1 - y0) / 2 * k, w * j, z, 24, 5, (y0 + y1) / 2 * d) for z, k, j in ((z0, .9, .97), (z0 + .03, 1, 1), (z1 - .04, 1, 1), (z1, .86, .96))], color)
    bench(.62, 1.18, .36, .58, .74, CUSHION); bench(1.13, 1.34, .4, 1.06, .74, CUSHION)
    for x in (-.36, .36): rest.ball((x, 1.25 * d, 1.13), (.15, .06, .1), CUSHION, n=10, m=6)
# The frame that holds the glass: a thin ring at the roof and four posts.
glass = [(.945, .965, .955), (1.12, .945, .93), (1.35, .875, .875), (1.52, .77, .79), (1.62, .63, .66), (1.665, .5, .53)]
rest.rings([outline(A * a, B * b, z) for z, a, b in ((1.6, .665, .69), (1.655, .6, .63), (1.685, .53, .56), (1.665, .49, .52), (1.62, .53, .56), (1.6, .665, .69))], WHITE, TINT, (False, False))
for sx in (-1, 1):
    for sy in (-1, 1):
        rest.tube([(sx * B * b * .84, sy * A * a * .84, z) for z, a, b in glass[:5]], [.034, .032, .03, .03, .03], WHITE, TINT, 6)
rest = rest.make('rest', 40)
bpy.ops.object.select_all(action='DESELECT'); rest.select_set(True); hull.select_set(True); bpy.context.view_layer.objects.active = hull; bpy.ops.object.join(); hull.name = 'car'
g = Shape(); g.rings([outline(A * a, B * b, z) for z, a, b in glass] + [outline(A * .25, B * .26, 1.695)], (1, 1, 1), PLAIN, (False, True)); g.make('glass', 80)
w = Shape(); ringy = lambda r, x: [(x, math.cos(t) * r, math.sin(t) * r) for t in np.linspace(0, 2 * math.pi, 26, endpoint=False)]
w.rings([ringy(.2, -.1), ringy(.31, -.11), ringy(.335, -.08), ringy(.335, .07), ringy(.31, .1), ringy(.235, .105)], (.02, .022, .025), PLAIN, (True, False)); w.rings([ringy(.235, .105), ringy(.225, .085), ringy(.08, .095), ringy(.05, .11)], (.62, .66, .69), PLAIN, (False, True))
for k in range(5): t = k * 2 * math.pi / 5; w.tube([(.1, math.cos(t) * .06, math.sin(t) * .06), (.095, math.cos(t) * .22, math.sin(t) * .22)], [.022, .03], (.2, .22, .24), n=5)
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
def person(name, pose, hair, skin, haircolor, legs, shoes=(.8, .82, .83), low=False):
    s = Shape(); L, T, R, M = (5, 2, 9, 7) if low else (7, 3, 13, 9); sit = pose == 'sit'; up = .48 if sit else .88; lean = .1 if sit else 0     # height of the hips
    at = lambda x, y, z: (x, y + lean * (z - .0) / .6 * .5, z + up)     # points measured from the hips
    # The jacket: hips, waist, chest, shoulders, collar.
    torso = [(-.03, .165, .117), (.02, .17, .118), (.14, .162, .112), (.27, .178, .12), (.4, .2, .122), (.485, .2, .108), (.535, .165, .09), (.565, .1, .072), (.585, .066, .062)]
    s.rings([[at(*p) for p in outline(d, w, z, 10 if low else 14, 2.5)] for z, w, d in torso], WHITE, TINT)
    for x in (-1, 1):
        if sit: s.tube([at(x * .085, .02, .02), at(x * .11, -.24, .06), at(x * .115, -.43, .05), at(x * .115, -.47, -.12), at(x * .115, -.45, -.36)], [.092, .086, .075, .064, .05], legs, PLAIN, L, True, T); foot = at(x * .115, -.5, -.42)
        else: s.tube([at(x * .085, 0, .02), at(x * .095, -.015, -.22), at(x * .1, -.01, -.42), at(x * .1, .015, -.62), at(x * .1, .02, -.79)], [.088, .082, .068, .062, .05], legs, PLAIN, L, True, T); foot = at(x * .105, -.035, -.835)
        s.ball(foot, (.052, .125, .048), shoes, n=8, m=5)
        if pose == 'call' and x == 1: arm = [at(.19, 0, .47), at(.29, -.03, .56), at(.33, -.05, .72), at(.29, -.07, .92)]
        elif sit: arm = [at(x * .19, .0, .46), at(x * .25, .02, .3), at(x * .235, -.08, .17), at(x * .12, -.27, .15)]
        elif x == -1 or pose == 'stand': arm = [at(x * .19, 0, .47), at(x * .245, .02, .3), at(x * .26, .0, .16), at(x * .245, -.07, -.02)]
        s.tube(arm, [.064, .056, .05, .04], WHITE, TINT, L, True, T); d = (Vector(arm[-1]) - Vector(arm[-2])).normalized(); s.ball(Vector(arm[-1]) + d * .05, (.038, .038, .046), skin, n=6, m=4)
    s.tube([at(0, .0, .55), at(0, -.01, .66)], [.056, .052], skin, n=8, ends=False)
    h = at(0, -.02, .775); s.ball(h, (.1, .118, .135), skin, n=R, m=M)
    s.ball(at(0, .0, -.01), (.158, .112, .1), legs, n=10, m=6)
    s.ball((h[0], h[1] - .115, h[2] - .012), (.016, .022, .022), skin, n=6, m=4)
    # Hair is a slightly larger head whose face side is pushed inside.
    def crop(low):
        def f(p):
            face = p[1] < -.25 and p[2] < .42 or p[2] < low + max(0, -p[1]) * .5
            return p * (.86 if face else 1.)
        return f
    H = (h[0], h[1] + .012, h[2] + .018)
    if hair == 'short': s.ball(H, (.111, .125, .137), haircolor, n=R + 1, m=M + 2, warp=crop(-.3))
    if hair == 'long':
        s.ball(H, (.118, .13, .14), haircolor, n=R + 1, m=M + 2, warp=crop(-.75)); s.rings([[(H[0] + x, H[1] + .035 + y, H[2] + z) for x, y, _ in outline(d, w, 0, 14, 2.6)] for z, w, d in ((.02, .112, .085), (-.12, .118, .08), (-.22, .108, .06), (-.27, .08, .04))], haircolor)
    if hair == 'bun': s.ball(H, (.113, .127, .138), haircolor, n=R + 1, m=M + 2, warp=crop(-.35)); s.ball((H[0], H[1] + .1, H[2] + .11), (.058, .058, .055), haircolor, n=10, m=7)
    s.make(name, 60)
SKIN = [(.62, .36, .24), (.76, .5, .36), (.36, .19, .12)]; HAIR = [(.035, .022, .016), (.16, .07, .03), (.012, .011, .012)]; LEGS = [(.035, .055, .1), (.07, .075, .085), (.24, .2, .15)]
person('sit-a', 'sit', 'short', SKIN[0], HAIR[0], LEGS[0]); person('sit-b', 'sit', 'long', SKIN[1], HAIR[1], LEGS[1])
person('call-a', 'call', 'short', SKIN[0], HAIR[0], LEGS[0]); person('call-b', 'call', 'long', SKIN[1], HAIR[1], LEGS[1])
person('stand-a', 'stand', 'short', SKIN[0], HAIR[0], LEGS[0], low=True); person('stand-b', 'stand', 'long', SKIN[1], HAIR[1], LEGS[1], low=True)
# Each mesh as indexed triangles: positions in half millimetres, normals and colours in bytes (colours as display values).
out, b64 = {}, lambda a: base64.b64encode(a.tobytes()).decode()
for o in bpy.data.objects:
    m = o.data; m.calc_loop_triangles(); rows, index = {}, []; col = m.color_attributes['Color'].data
    for t in m.loop_triangles:
        for l in t.loops:
            p, n, c = m.vertices[m.loops[l].vertex_index].co, m.corner_normals[l].vector, col[l].color
            row = (round(p.x * 2000), round(p.z * 2000), round(-p.y * 2000), round(n.x * 127), round(n.z * 127), round(-n.y * 127), *[round(max(0, min(1, v)) ** (1 / 2.2) * 255) for v in c[:3]], round(c[3] * 255))
            index.append(rows.setdefault(row, len(rows)))
    r = np.array(list(rows)); out[o.name] = {'p': b64(r[:, :3].astype('<i2')), 'n': b64(r[:, 3:6].astype('i1')), 'c': b64(r[:, 6:].astype('u1')), 'i': b64(np.array(index, '<u2'))}; print(o.name, 'triangles', len(index) // 3, 'vertices', len(r))
json.dump(out, open(args[0], 'w'), separators=(',', ':'))

if len(args) > 1:
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; n = mat.node_tree.nodes; bsdf = n['Principled BSDF']; at = n.new('ShaderNodeVertexColor'); at.layer_name = 'Color'; mat.node_tree.links.new(at.outputs[0], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .45
    gm = bpy.data.materials.new('g'); gm.use_nodes = True; b = gm.node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value = .16; b.inputs['Roughness'].default_value = .05; gm.surface_render_method = 'BLENDED' if hasattr(gm, 'surface_render_method') else None
    O = bpy.data.objects
    for o in O: o.data.materials.clear(); o.data.materials.append(gm if o.name == 'glass' else mat)
    for x in (-.83, .83):
        for y in (-1.3, 1.3): c = O['wheel'].copy(); bpy.context.collection.objects.link(c); c.location = (x, y, .335); c.rotation_euler.z = 0 if x > 0 else math.pi
    O['wheel'].hide_render = True
    for i, (x, y, r, k) in enumerate(((-.36, -.92, math.pi, 'sit-a'), (.36, -.92, math.pi, 'sit-b'), (-.36, .92, 0, 'sit-b'), (.36, .92, 0, 'sit-a'))): c = O[k].copy(); bpy.context.collection.objects.link(c); c.location = (x, y, .1); c.rotation_euler.z = r
    for k in ('sit-a', 'sit-b'): O[k].location = (2.2 + (k == 'sit-b') * .8, 1.4, 0)
    O['bus'].location = O['bus-glass'].location = (-3.6, 1, 0); O['sedan'].location = (-6.4, -1, 0); O['hatch'].location = (-6.4, 4, 0); O['bus-glass'].data.materials[0] = gm
    for i, k in enumerate(('call-a', 'call-b', 'stand-a', 'stand-b')): O[k].location = (1.7 + i * .75, -.6, 0)
    bpy.ops.mesh.primitive_plane_add(size=40); sc = bpy.context.scene; sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.55, .62, .68, 1)
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (.6, .4, .3); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60; cam.location = (3.5, -15, 11); cam.rotation_euler = (Vector((-1.8, 0, .7)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'; sc.render.resolution_x, sc.render.resolution_y = 1500, 1000; sc.render.filepath = args[1]; bpy.ops.render.render(write_still=True)

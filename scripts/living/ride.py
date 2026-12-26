"""public/ride-models.json: the shared car, its wheel, and a city bus. The people in them come from people.py.
   blender -b -P scripts/living/ride.py -- public/ride-models.json [C:/full/path/preview.png [which cameras, such as 45]]
A glass-roofed car with four armchairs facing each other, lofted from sections; soft shade is baked into the colours.
Metres; nose at -y (+z after export). Colours live in the vertices: rgb is the colour, alpha says what the page may
change (1 plain, .75 the theme's paint, .5 white lamp, .25 red lamp)."""
import base64, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
from shapes import Shape, outline, PLAIN, TINT, LAMP, TAIL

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
            p, n, c = m.vertices[m.loops[l].vertex_index].co, m.corner_normals[l].vector, col[l].color; v_ = m.loops[l].vertex_index; k = 1 if o.name not in AO or .2 < c[3] < .6 else .3 + .7 * min(1, round(AO[o.name][v_] * 24) / 24 * 1.08); c = (c[0] * k, c[1] * k, c[2] * k, c[3])
            row = (round(p.x * 2000), round(p.z * 2000), round(-p.y * 2000), round(n.x * 127), round(n.z * 127), round(-n.y * 127), *[round(max(0, min(1, v)) ** (1 / 2.2) * 255) for v in c[:3]], round(c[3] * 255))
            index.append(rows.setdefault(row, len(rows)))
    r = np.array(list(rows)); out[o.name] = {'p': b64(r[:, :3].astype('<i2')), 'n': b64(r[:, 3:6].astype('i1')), 'c': b64(r[:, 6:].astype('u1')), 'i': b64(np.array(index, '<u2'))}; print(o.name, 'triangles', len(index) // 3, 'vertices', len(r))
json.dump(out, open(args[0], 'w'), separators=(',', ':'))

if len(args) > 1:
    for o in bpy.data.objects:
        if o.name in AO: m = o.data; sh = m.color_attributes.new('Shown', 'FLOAT_COLOR', 'CORNER'); c = m.color_attributes['Color'].data; tone = (.06, .5, .62) if o.name == 'car' else (1, 1, 1); [setattr(sh.data[l.index], 'color', (*[c[l.index].color[i] * (tone[i] if .6 < c[l.index].color[3] < .9 else 1) * (.3 + .7 * AO[o.name][l.vertex_index]) for i in range(3)], 1)) for l in m.loops]
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; n = mat.node_tree.nodes; bsdf = n['Principled BSDF']; at = n.new('ShaderNodeVertexColor'); at.layer_name = 'Shown'; mat.node_tree.links.new(at.outputs[0], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .45
    gm = bpy.data.materials.new('g'); gm.use_nodes = True; b = gm.node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value = .05; b.inputs['Roughness'].default_value = .05; gm.surface_render_method = 'BLENDED' if hasattr(gm, 'surface_render_method') else None
    O = bpy.data.objects
    for o in O: o.data.materials.clear(); o.data.materials.append(gm if 'glass' in o.name or 'pane' in o.name else mat)
    for x in (-.83, .83):
        for y in (-1.3, 1.3): c = O['wheel'].copy(); bpy.context.collection.objects.link(c); c.location = (x, y, .335); c.rotation_euler.z = 0 if x > 0 else math.pi
    O['wheel'].hide_render = True
    O['car-far'].hide_render = True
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

"""The two small street scenes of the papers: public/city/{grid,avenue}.json and their light, baked for day and night.
   blender -b -P scripts/living/diorama.py -- grid|avenue OUT [quick]
Writes OUT/<name>.json (geometry with one set of texture coordinates) and OUT/<name>-{day,night}.npy (the baked
light); scripts/living/diorama-light.py turns those into the web textures. Metres; x right, y away from the reader."""
import base64, json, math, random, sys
import bpy, bmesh
import numpy as np
name, OUT = sys.argv[sys.argv.index('--') + 1:][:2]; QUICK = 'quick' in sys.argv
random.seed(11); bpy.ops.wm.read_factory_settings(use_empty=True)
V, F, C, E, G, K = [], [], [], [], [], []       # vertices, faces, colours, glow of each face, the part it belongs to, and what it is made of
part = 0
def face(pts, color, glow=0.):
    o = len(V); V.extend(tuple(map(float, p)) for p in pts); F.append(list(range(o, o + len(pts)))); C.append(color); E.append(glow); G.append(part); K.append(1 if color == ROAD else 2 if color == WALK else 3 if color == GRASS else 4 if color == GLASS else 5 if color in WALLS else 6 if color == ROOF else 0)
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
ROAD, WALK, KERB, PAINT, GRASS, LEAF, TRUNK = (.105, .112, .12), (.56, .55, .52), (.68, .67, .64), (.85, .85, .82), (.17, .29, .11), (.1, .21, .07), (.2, .14, .09); ROOF = (.7, .69, .66)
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
        if not shop:       # frames, shutters half down, an air conditioner under the sill
            for s, e, v0, v1 in ((a, b, lo, lo + .07), (a, b, hi - .07, hi), (a, a + .06, lo, hi), (b - .06, b, lo, hi)): face([at(s, v0, k + .015), at(e, v0, k + .015), at(e, v1, k + .015), at(s, v1, k + .015)], FRAME if color != WALLS[4] else (.85, .84, .8))
            shut = random.random()
            if shut < .34:
                down = random.choice([.3, .45, .7]) * (hi - lo); steps = max(3, int(down / .16))
                for y in range(steps): v = hi - down * y / steps; face([at(a + .02, v - .125, -.05), at(b - .02, v - .125, -.05), at(b - .02, v, -.02), at(a + .02, v, -.02)], (.66, .67, .65))
            elif shut < .56 and not balcony and z > 3:
                c = random.uniform(a, max(a, b - .8)); q = [at(c, lo - .62, .02), at(c + .78, lo - .62, .02), at(c + .78, lo - .62, .34), at(c, lo - .62, .34)]; up = [(p_[0], p_[1], p_[2] + .5) for p_ in q]; hexa([q[3], q[2], q[1], q[0]], [up[3], up[2], up[1], up[0]], (.72, .73, .72), bottom=True)
                face([at(c + .05, lo - .57, .345), at(c + .5, lo - .57, .345), at(c + .5, lo - .17, .345), at(c + .05, lo - .17, .345)], (.2, .21, .22))
        face([at(m - .03, lo, k + .01), at(m + .03, lo, k + .01), at(m + .03, hi, k + .01), at(m - .03, hi, k + .01)], FRAME)
        u = b
    face([at(u, 0), at(l, 0), at(l, h), at(u, h)], color)
    if balcony:
        for i in range(0, bays, 2):
            a, b = i * w + .06, min(l - .06, (i + (1.95 if i + 1 < bays else .95)) * w); r = lambda v: [at(a, v, 0), at(a, v, balcony), at(b, v, balcony), at(b, v, 0)]
            hexa(r(-.09), r(.05), color, bottom=True)
            for o0, o1, s, e in ((balcony - .07, balcony, a, b), (0, balcony, a, a + .07), (0, balcony, b - .07, b)): g = lambda v: [at(s, v, o1), at(e, v, o1), at(e, v, o0), at(s, v, o0)]; hexa(g(.05), g(h * .34), color)
            if random.random() < .6:
                s0 = random.uniform(a, max(a, b - 1.6))
                for _ in range(9): q = at(random.uniform(s0, s0 + 1.5), h * .34 + random.uniform(-.06, .16), balcony - random.uniform(-.06, .16)); bush(*q, random.uniform(.08, .17))
def bush(x, y, z, r, color=None):
    c = color or LEAF; c = tuple(q * random.uniform(.8, 1.7) for q in c); t = random.uniform(0, 1.5); p = [(x + math.cos(t + i * 1.571) * r, y + math.sin(t + i * 1.571) * r, z) for i in range(4)]
    for i in range(4): face([p[i], p[(i + 1) % 4], (x, y, z + r)], c)
def rounded_house(x0, x1, y0, y1, floors, color, corner=(1, 0), h=2.7):
    """A white house of the 1930s: ribbon balconies that sweep round the corner. corner: which end of x and y is round."""
    r = 2.7; sx, sy = (1 if corner[0] else -1), (1 if corner[1] else -1); cx, cy = (x1 if sx > 0 else x0) - sx * r, (y1 if sy > 0 else y0) - sy * r; fx, fy = (x0 if sx > 0 else x1), (y0 if sy > 0 else y1)
    arc = [(cx + sx * math.sin(t) * r, cy + sy * math.cos(t) * r) for t in np.linspace(0, math.pi / 2, 7)]; ring = [(fx, cy + sy * r), *arc, (cx + sx * r, fy), (fx, fy)]
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])) < 0: ring = ring[::-1]
    n, z = len(ring), .16
    for f in range(floors):
        hh = h * 1.15 if f == 0 else h
        for i in range(n): p, q = ring[i], ring[(i + 1) % n]; l = math.dist(p, q); on_arc = l < 1.2; wall(p, q, z, hh, color, 1 if on_arc else max(1, round(l / 1.95)), 0, .6, f == 0 and not (i in ()))
        if f:
            out = lambda d, v: [(p[0] + (s[0]) * d, p[1] + (s[1]) * d, v) for p, s in zip(ring, away)]
            away = []
            for i in range(n):
                a, b = ring[i - 1], ring[i]; c = ring[(i + 1) % n]; n1, n2 = np.array([b[1] - a[1], a[0] - b[0]]), np.array([c[1] - b[1], b[0] - c[0]]); n1, n2 = n1 / np.linalg.norm(n1), n2 / np.linalg.norm(n2); away.append((n1 + n2) / max(.5, 1 + n1 @ n2))
            keep = [i for i in range(n) if abs(ring[i][0] - fx) > .1 and abs(ring[i][1] - fy) > .1]; keep.sort(key=lambda i: i); ids = [(i - 1) % n for i in keep[:1]] + keep + [(keep[-1] + 1) % n]
            for a, b in zip(ids, ids[1:]):
                for d0, d1, v0, v1 in ((0, 1.05, -.1, .06), (.93, 1.05, .06, .82)):
                    o0, o1, u0, u1 = out(d0, z + v0), out(d1, z + v0), out(d0, z + v1), out(d1, z + v1); hexa([o1[a], o1[b], o0[b], o0[a]], [u1[a], u1[b], u0[b], u0[a]], color, bottom=True)
        z += hh
    face([(*p, z + .1) for p in ring], ROOF); m = np.mean(ring, 0)
    for i in range(n): p, q = np.array(ring[i]), np.array(ring[(i + 1) % n]); ip, iq = p + (m - p) / np.linalg.norm(m - p) * .2, q + (m - q) / np.linalg.norm(m - q) * .2; hexa([(*p, z), (*q, z), (*iq, z), (*ip, z)], [(*p, z + .6), (*q, z + .6), (*iq, z + .6), (*ip, z + .6)], color)
    roof_things((x0 + x1) / 2 - sx * .4, (y0 + y1) / 2 - sy * .4, z)
def roof_things(x, y, z):
    box(x - .9, x + .9, y - .9, y + .9, z + .1, z + 1.9, WALLS[1])
    for dx, dy in ((-1.6, .4), (1.7, -.3), (.2, 1.7)): face([(x + dx - .42, y + dy - .5, z + .22), (x + dx + .42, y + dy - .5, z + .22), (x + dx + .42, y + dy + .3, z + .75), (x + dx - .42, y + dy + .3, z + .75)], (.12, .2, .32)); drum((x + dx - .46, y + dy + .36, z + .85), (x + dx + .46, y + dy + .36, z + .85), .22, (.86, .87, .88))
def bicycle(x, y, a=0.):
    c, s = math.cos(a), math.sin(a); at = lambda u, v: (x + c * u, y + s * u, .16 + v); col = random.choice([(.7, .15, .12), (.1, .4, .5), (.08, .09, .1), (.2, .55, .3)])
    for u in (-.5, .5):
        w = [(math.cos(t * math.pi / 5), math.sin(t * math.pi / 5)) for t in range(10)]
        for (p0, p1), (q0, q1) in zip(w, w[1:] + w[:1]): o = [at(u + p0 * .34, .34 + p1 * .34), at(u + q0 * .34, .34 + q1 * .34), at(u + q0 * .28, .34 + q1 * .28), at(u + p0 * .28, .34 + p1 * .28)]; face(o, (.06, .06, .07)); face(o[::-1], (.06, .06, .07))
    for p, q in (((-.5, .34), (-.1, .8)), ((-.1, .8), (.4, .85)), ((.4, .85), (.5, .34)), ((-.05, .34), (.4, .85)), ((-.5, .34), (-.05, .34)), ((-.05, .34), (-.15, .98))): drum(at(*p), at(*q), .03, col, n=3)
def hedge(x0, x1, y0, y1, h=.75):
    box(x0, x1, y0, y1, .16, .16 + h * .8, tuple(q * .8 for q in LEAF))
    for _ in range(int((x1 - x0) * (y1 - y0) * 14) + 10): bush(random.uniform(x0, x1), random.uniform(y0, y1), .16 + h * random.uniform(.6, 1), random.uniform(.12, .24))
def cafe(x, y):
    drum((x, y, .16), (x, y, .82), .035, FRAME, n=5); drum((x, y, .82), (x, y, .86), .36, (.84, .82, .77), n=12)
    for t in range(3): a = t * 2.1 + x; cx, cy = x + math.cos(a) * .68, y + math.sin(a) * .68; box(cx - .2, cx + .2, cy - .2, cy + .2, .56, .61, (.62, .42, .24), bottom=True); [drum((cx + i, cy + j, .16), (cx + i, cy + j, .57), .02, FRAME, n=4) for i in (-.16, .16) for j in (-.16, .16)]; bx, by = cx + math.cos(a) * .2, cy + math.sin(a) * .2; box(bx - .13, bx + .13, by - .13, by + .13, .66, 1.05, (.62, .42, .24), bottom=True)
def bin_(x, y): drum((x, y, .16), (x, y, 1.), .2, (.2, .36, .3), n=10); drum((x, y, 1.), (x, y, 1.06), .22, FRAME, n=10)
def house(x0, x1, y0, y1, floors, color, h=2.7, balconies=(), shops=(), lit=.55):
    """balconies / shops: sides that have them (0 front, 1 right, 2 back, 3 left)."""
    corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; z = .16
    for f in range(floors):
        hh = h * 1.15 if f == 0 else h
        for s in range(4): p, q = corners[s], corners[(s + 1) % 4]; l = math.dist(p, q); wall(p, q, z, hh, color, max(1, round(l / (2.6 if f == 0 and s in shops else 1.9))), .95 if f and s in balconies else 0, lit, f == 0 and s in shops)
        z += hh
    random.seed(int((x0 * 7 + y0 * 3) * 10)); t = .18; box(x0 - .06, x1 + .06, y0 - .06, y1 + .06, z, z + .12, color, bottom=True)
    for a in ((x0 - .06, x1 + .06, y0 - .06, y0 + t), (x0 - .06, x1 + .06, y1 - t, y1 + .06), (x0 - .06, x0 + t, y0 + t, y1 - t), (x1 - t, x1 + .06, y0 + t, y1 - t)): box(*a, z + .12, z + .62, color)
    face([(x0 + t, y0 + t, z + .13), (x1 - t, y0 + t, z + .13), (x1 - t, y1 - t, z + .13), (x0 + t, y1 - t, z + .13)], ROOF)
    for i in range(max(1, int((x1 - x0) * (y1 - y0) / 14))):    # water heaters and the stair head
        x, y = random.uniform(x0 + 1, x1 - 1.2), random.uniform(y0 + 1, y1 - 1.2); face([(x - .42, y - .5, z + .22), (x + .42, y - .5, z + .22), (x + .42, y + .3, z + .75), (x - .42, y + .3, z + .75)], (.12, .2, .32)); drum((x - .46, y + .36, z + .85), (x + .46, y + .36, z + .85), .22, (.86, .87, .88))
    x, y = (x0 + x1) / 2 + random.uniform(-.6, .6), (y0 + y1) / 2 + random.uniform(-.6, .6); box(x - .9, x + .9, y - .9, y + .9, z + .13, z + 1.9, color)
def drum(a, b, r, color, glow=0., n=10):
    a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); s = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)); s /= np.linalg.norm(s); t = np.cross(d, s); c = lambda p: [tuple(p + (s * math.cos(k) + t * math.sin(k)) * r) for k in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    hexa(c(a), c(b), color, glow, bottom=True)
def tree(x, y, s=1., z=.16):
    """A trunk that forks, dark lumps inside the crown, and hundreds of tufts of leaves over them."""
    s *= 1.18; top = z + 1.5 * s; drum((x, y, z), (x + .05 * s, y, top), .1 * s, TRUNK, n=7); lumps = [(0, 0, .95, .92)] + [(math.cos(a) * .72, math.sin(a) * .72, random.uniform(.55, 1.05), random.uniform(.56, .74)) for a in np.linspace(0, 6.28, 6)[:-1] + random.random()]; tone = random.uniform(.85, 1.25)
    for dx, dy, dz, r in lumps:
        drum((x, y, top - .2 * s), (x + dx * s * .7, y + dy * s * .7, top + dz * s * .55), .045 * s, TRUNK, n=5); m = bmesh.new(); bmesh.ops.create_icosphere(m, subdivisions=1, radius=r * s * .86); [face([(v.co.x + x + dx * s, v.co.y + y + dy * s, v.co.z * .8 + top + dz * s * .72) for v in f.verts], tuple(c * .5 for c in LEAF)) for f in m.faces]; m.free()
        for _ in range(int(52 * r)):
            d = np.array([random.gauss(0, 1) for _ in range(3)]); d /= np.linalg.norm(d); p = d * r * s * random.uniform(.86, 1.06) * (1, 1, .82); up = .72 + .5 * d[2]
            if d[2] < -.55: continue
            q = np.cross(d, (.3, .5, .8)); q /= np.linalg.norm(q); w = np.cross(d, q); a = random.uniform(.2, .34) * s; c = (x + dx * s + p[0], y + dy * s + p[1], top + dz * s * .72 + p[2]); k = random.uniform(.7, 1.45) * up * tone; col = tuple(l * k * g for l, g in zip(LEAF, (1.5, 1.3, 1.)))
            lean = d * random.uniform(-.3, .3) * a; face([tuple(np.array(c) + q * a * math.cos(t) + w * a * math.sin(t) * .8 + lean * math.cos(t)) for t in (0, 1.57, 3.14, 4.71)], col)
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
    rounded_house(-21.8, -16.0, 16.0, 21.8, 4, WALLS[1], (1, 0)); house(-5.2, 5.4, 16.4, 21.8, 3, WALLS[2], balconies=(0,), shops=(0,)); house(16.4, 21.8, 16.4, 21.6, 3, WALLS[0], balconies=(3, 0), shops=(0,))
    house(-21.8, -16.4, -5.3, 5.2, 3, WALLS[3], balconies=(1,), shops=(1,)); rounded_house(-21.8, -16.2, -21.7, -16.2, 2, WALLS[1], (1, 0))
    slab(-5.1, 5.1, -5.1, 5.1, 1.2, .16, .24, GRASS, (.5, .49, .46)); face([(p[0], p[1], .25) for p in rounded(-2.1, 2.1, -2.1, 2.1, 2.05, 0, 8)], (.62, .58, .5)); face([(p[0], p[1], .245) for p in rounded(-.7, .7, -5.1, 5.1, .1, 0, 1)], (.62, .58, .5)); face([(p[0], p[1], .247) for p in rounded(-5.1, 5.1, -.7, .7, .1, 0, 1)], (.62, .58, .5))
    drum((0, 0, .25), (0, 0, .6), 1.15, (.7, .69, .65), n=20); face([(math.cos(t) * .98, math.sin(t) * .98, .61) for t in np.linspace(0, 2 * math.pi, 20, endpoint=False)], (.1, .36, .42), .25); drum((0, 0, .6), (0, 0, 1.25), .14, (.7, .69, .65))
    for x, y, s in ((-3.6, 3.6, 1.05), (3.5, 3.7, .95), (-3.7, -3.3, .85), (3.7, -3.5, .8), (17.6, -19.4, .8), (20.6, -17.2, .7), (-5.2, -20.6, .8), (5.0, -20.6, .75), (5.2, -16.0, .7), (20.4, 4.2, .8), (20.2, -4.4, .8), (-15.0, 10.6 - 5.8, .62), (-15, -4.6, .62)): tree(x, y, s)
    for x, y in ((-3.6, 0), (3.6, 0)): bench(x, y, 1)
    for x, y, c in ((17.3, 2.2, (.75, .2, .16)), (16.9, -.2, (.85, .55, .15)), (17.2, -2.6, (.12, .45, .5)), (17.8, -18.6, (.85, .55, .15))): umbrella(x, y, c); cafe(x + .05, y + .05)
    for x, y in ((16.6, -20.2), (18.4, -21.2), (-15.4, 1.6), (-15.4, -1.4), (-2.6, 15.6), (1.8, 15.6), (17.6, -4.6)): cafe(x, y)
    for x, y, a in ((-6.2, 2.4, 1.57), (-6.2, 1.5, 1.57), (6.1, -2.2, 1.57), (15.0, 4.6, 0), (15.0, -5.7, 0.), (-15.2, -15.2, .8), (4.2, 14.9, 0), (3.0, 14.9, 0.)): bicycle(x, y, a)
    for x, y in ((-6.3, -3.8), (6.3, 3.8), (14.9, 1.8), (-14.9, 3.4), (-14.8, 16.6), (6.2, 14.8)): bin_(x, y)
    hedge(20.6, 21.6, -21.6, -15.2); hedge(15.4, 20.4, -22.3, -21.8, .6); hedge(-5.9, 5.9, -22.3, -21.7); hedge(20.9, 21.7, 2.6, 5.8); hedge(20.9, 21.7, -5.9, -2.8); hedge(-4.9, -.9, 4.5, 4.95, .5); hedge(.9, 4.9, 4.5, 4.95, .5); hedge(-4.9, -.9, -4.95, -4.5, .5); hedge(.9, 4.9, -4.95, -4.5, .5)
    # A small playground in the front square: a slide, swings, and coloured ground.
    face([(p[0] + .2, p[1] - 18.6, .18) for p in rounded(-4.4, 4.4, -2.5, 2.5, 1.2, 0, 8)], (.62, .4, .26)); face([(p[0] - 1.6, p[1] - 18.8, .215) for p in rounded(-1.5, 1.5, -1.3, 1.3, 1.25, 0, 8)], (.16, .42, .46))
    for sx in (-2.4, -.8): drum((sx, -19.6, .16), (sx + .3, -19, 2.1), .05, (.8, .5, .12), n=6); drum((sx + .6, -18.4, .16), (sx + .3, -19, 2.1), .05, (.8, .5, .12), n=6)
    drum((-2.1, -19, 2.1), (-.5, -19, 2.1), .05, (.8, .5, .12), n=6)
    for sx in (-1.7, -.95): [drum((sx + o, -19, 2.1), (sx + o, -19.15, .72), .012, FRAME, n=4) for o in (-.18, .18)]; box(sx - .22, sx + .22, -19.27, -19.03, .66, .71, (.12, .13, .14), bottom=True)
    hexa([(2.6, -19.4, 1.5), (3.3, -19.4, 1.5), (3.3, -17.4, .24), (2.6, -17.4, .24)], [(2.6, -19.4, 1.58), (3.3, -19.4, 1.58), (3.3, -17.4, .32), (2.6, -17.4, .32)], (.78, .2, .15), bottom=True); box(2.55, 3.35, -20.3, -19.4, 1.42, 1.5, (.85, .6, .15), bottom=True); [drum((px, py, .16), (px, py, 2.5), .045, (.12, .42, .5), n=6) for px in (2.6, 3.3) for py in (-20.25, -19.45)]; hexa([(2.45, -20.4, 2.5), (3.45, -20.4, 2.5), (3.45, -19.3, 2.5), (2.45, -19.3, 2.5)], [(2.9, -19.9, 3.), (3., -19.9, 3.), (3., -19.8, 3.), (2.9, -19.8, 3.)], (.78, .2, .15), bottom=True)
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
    for x in (-33.5, -31.6, -19.2, -17.6, 9.6, 11.4, 13.2, 32.2, 34): cafe(x, ROW + 2.7)
    for x in (-24.2, -23.4, -2.6, 16.5, 17.3, 18.1): bicycle(x, ROW + 1.0, 1.57)
    for x in (-29, -6.8, 6, 23.2): bin_(x, ROW + .8)
    part = 1; slab(-L, L, -ROW - 5.6, -ROW, .8, -1.5, .16, WALK, (.2, .22, .24), .08); slab(-L + .6, L - .6, -ROW - 5.1, -ROW - 3.1, .5, .16, .3, GRASS, KERB)
    for x in (-32, -25, -6.8, .4, 20.5, 27.5, 33): tree(x, -ROW - 4.1, .62, .28)
    for x in (-21, -3.4, 7.6, 24): lamp(x, -ROW - .5, 0, 1.1, 5)
    shelter(-13.5, -ROW - 1.5, 1); bench(3.8, -ROW - 2.3); bench(30, -ROW - 2.3)
    for x0, x1 in ((-35.5, -27), (-9, 7), (17, 35.5)): hedge(x0, x1, -ROW - 5.0, -ROW - 4.5, .55)
    for x in (-23, -22.2, 10.4, 11.2): bicycle(x, -ROW - 1.0, 1.57)
    for x in (-18.6, 1.6, 26): bin_(x, -ROW - .8)

me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
a, e = me.attributes.new('Tone', 'FLOAT_COLOR', 'FACE'), me.attributes.new('Glow', 'FLOAT', 'FACE'); me.attributes.new('Made', 'FLOAT', 'FACE').data.foreach_set('value', np.array(K, 'f4')); a.data.foreach_set('color', np.array([(*c, 1.) for c in C], 'f4').ravel()); e.data.foreach_set('value', np.array(E, 'f4'))
def shade(on):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; n = t.nodes; n.clear(); out = n.new('ShaderNodeOutputMaterial'); add = n.new('ShaderNodeAddShader'); d = n.new('ShaderNodeBsdfDiffuse'); g = n.new('ShaderNodeEmission'); c = n.new('ShaderNodeAttribute'); c.attribute_name = 'Tone'; k = n.new('ShaderNodeAttribute'); k.attribute_name = 'Glow'
    # What a face is made of: asphalt with patches and oil, paving slabs, grass, weathered plaster, a stained roof; glass mirrors the sky.
    L, co, made = t.links.new, n.new('ShaderNodeTexCoord'), n.new('ShaderNodeAttribute'); made.attribute_name = 'Made'
    def ramp(v, a, b, lo, hi): q = n.new('ShaderNodeMapRange'); q.inputs['From Min'].default_value = a; q.inputs['From Max'].default_value = b; q.inputs['To Min'].default_value = lo; q.inputs['To Max'].default_value = hi; L(v, q.inputs['Value']); return q.outputs[0]
    def noise(scale, a, b, lo, hi, stretch=(1, 1, 1), detail=5): mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = scale; q.inputs['Detail'].default_value = detail; L(co.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], q.inputs['Vector']); return ramp(q.outputs[0], a, b, lo, hi)
    def times(*v):
        for b in v[1:]: q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; L(v[0], q.inputs[0]); L(b, q.inputs[1]); v = (q.outputs[0],)
        return v[0]
    brick = n.new('ShaderNodeTexBrick'); brick.inputs['Scale'].default_value = 1.; brick.inputs['Brick Width'].default_value = .6; brick.inputs['Row Height'].default_value = .3; brick.inputs['Mortar Size'].default_value = .016; brick.inputs['Color1'].default_value = (1, 1, 1, 1); brick.inputs['Color2'].default_value = (.84, .84, .84, 1); brick.inputs['Mortar'].default_value = (.5, .5, .5, 1); L(co.outputs['Object'], brick.inputs['Vector']); crack = n.new('ShaderNodeTexVoronoi'); crack.feature = 'DISTANCE_TO_EDGE'; crack.inputs['Scale'].default_value = .16; L(co.outputs['Object'], crack.inputs['Vector'])
    grain = {1: times(noise(.35, .35, .65, .78, 1.22), noise(9, .3, .7, .86, 1.16), noise(60, .3, .7, .8, 1.22), ramp(crack.outputs[0], 0, .012, .72, 1.)), 2: times(ramp(brick.outputs['Color'], .5, 1, .62, 1.06), noise(.8, .35, .65, .86, 1.08), noise(24, .3, .7, .94, 1.06)), 3: times(noise(1.1, .35, .65, .72, 1.3), noise(16, .3, .7, .62, 1.45), noise(70, .3, .7, .7, 1.35)), 5: times(noise(1.6, .38, .66, .8, 1.05, (2.4, 2.4, .25)), noise(.5, .35, .65, .9, 1.05), noise(30, .3, .7, .95, 1.05)), 6: times(noise(.8, .35, .65, .72, 1.1), noise(6, .3, .7, .88, 1.08))}
    tone = c.outputs['Color']
    for kind, v in grain.items():
        q = n.new('ShaderNodeMath'); q.operation = 'COMPARE'; q.inputs[1].default_value = kind; q.inputs[2].default_value = .4; L(made.outputs['Fac'], q.inputs[0]); one = n.new('ShaderNodeMix'); one.data_type = 'FLOAT'; one.inputs[2].default_value = 1.; L(q.outputs[0], one.inputs[0]); L(v, one.inputs[3]); u = n.new('ShaderNodeVectorMath'); u.operation = 'SCALE'; L(tone, u.inputs[0]); L(one.outputs[0], u.inputs['Scale']); tone = u.outputs[0]
    dim = n.new('ShaderNodeMath'); dim.operation = 'MULTIPLY'; dim.inputs[1].default_value = on; t.links.new(k.outputs['Fac'], dim.inputs[0]); t.links.new(c.outputs['Color'], g.inputs['Color']); t.links.new(dim.outputs[0], g.inputs['Strength'])
    # By day a lit window is only glass.
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; lit = n.new('ShaderNodeMath'); lit.operation = 'GREATER_THAN'; lit.inputs[1].default_value = .3; t.links.new(k.outputs['Fac'], lit.inputs[0]); t.links.new(lit.outputs[0], mix.inputs['Factor']); t.links.new(tone, mix.inputs['A']); mix.inputs['B'].default_value = (*(GLASS if on else (.2, .3, .36)), 1); t.links.new(mix.outputs['Result'], d.inputs['Color'])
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

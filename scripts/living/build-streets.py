"""public/streets.json: the miniature city around the shared ride.
   python scripts/living/build-streets.py [preview.png]      (needs shapely; reads public/ride.json and public/shared.json)
The street network and the coast are the model's. City blocks are the land between its streets; the houses,
trees and lamps on them are drawn, not surveyed. One unit is 25 m; everything is stored in hundredths."""
import base64, json, math, random, sys
import numpy as np
from shapely import STRtree, affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union, polygonize
random.seed(7); S = 25
ride, shared = json.load(open('public/ride.json')), json.load(open('public/shared.json'))
streets = [((a / S, b / S), (c / S, d / S), n) for a, b, c, d, n in ride['streets'] if (a, b) != (c, d)]
width = lambda n: 1.05 + min(8, n) * .27                       # one lane 1.3, two 1.6, four 2.1, eight 3.2
route = LineString([(x / S, z / S) for _, x, z in ride['route']])
ends = [Point(r[k] / S, r[k + 1] / S) for r in ride['riders'] for k in (2, 4)]
W, E, N, D = min(min(a[0], b[0]) for a, b, _ in streets), max(max(a[0], b[0]) for a, b, _ in streets), min(min(a[1], b[1]) for a, b, _ in streets), max(max(a[1], b[1]) for a, b, _ in streets)

# The coast of the study area, moved out where its simplified line would cut the seafront road.
area = np.frombuffer(base64.b64decode(shared['area']), '<i2').reshape(-1, 2) / 50 * 10 - np.array(ride['at']) * 10
roads = unary_union([LineString([a, b]).buffer(width(n) / 2, quad_segs=6) for a, b, n in streets])
land = Polygon(area).buffer(0).intersection(box(W - 60, N - 40, E + 60, D + 40)).union(roads.buffer(2.2)).buffer(3).buffer(-3)
if land.geom_type != 'Polygon': land = max(land.geoms, key=lambda g: g.area)

net = unary_union([LineString([a, b]) for a, b, _ in streets]); faces = [f for f in polygonize(net)]
city = unary_union(faces).buffer(.01)
# West of the last street there is only a strip of sand.
solid = unary_union([city, roads]).buffer(16).buffer(-16); rows = np.arange(N - 40, D + 40, 1.); west = []
for z in rows:
    cut = solid.intersection(LineString([(W - 80, z), (E + 80, z)])); west.append(cut.bounds[0] if not cut.is_empty else np.nan)
west = np.array(west); ok = ~np.isnan(west); a, c = rows[ok][0], rows[ok][-1]; west = np.where(rows < a, west[ok][0] - (rows - a) * .33, np.where(rows > c, west[ok][-1] - (rows - c) * .33, np.interp(rows, rows[ok], west[ok])))
soft = np.convolve(np.pad(west, 6, mode='edge'), np.hanning(15)[1:-1] / np.hanning(15).sum(), 'valid'); coast = np.minimum(soft, west + .3) - 2.6 + np.sin(rows * .23) * .22
land = Polygon([*zip(coast, rows), (E + 60, rows[-1]), (E + 60, rows[0])]).simplify(.06); edge = LineString([*zip(coast, rows)])
sand = max(getattr(edge.buffer(4.5).intersection(land).difference(solid.buffer(.3)), 'geoms', [edge.buffer(4.5).intersection(land).difference(solid.buffer(.3))]), key=lambda g: g.area).simplify(.05); foam = edge.buffer(.2).difference(land).simplify(.04)
foam = max(getattr(foam, 'geoms', [foam]), key=lambda g: g.area)
# A block is what the roads leave of a face, with rounded kerbs.
blocks = []
for f in faces:
    g = f.difference(roads).buffer(-.32).buffer(.32, quad_segs=3)
    for p in getattr(g, 'geoms', [g]):
        if not p.is_empty and p.area > .5: blocks.append(Polygon(p.exterior).simplify(.03))

def rect(cx, cz, w, d, a): return affinity.translate(affinity.rotate(box(-w / 2, -d / 2, w / 2, d / 2), a, origin=(0, 0), use_radians=True), cx, cz)
houses, trees, parks = [], [], []
def tree(x, z, r): trees.append((x, z, r))
shore = edge
for i, b in enumerate(blocks):
    inner = b.buffer(-.24, join_style=2); far = b.distance(route)
    green = b.area > 30 and random.random() < .1 or b.area > 160 and random.random() < .5
    if green: parks.append(i)
    placed = []
    def put(cx, cz, w, d, a, tall=1.):
        r = rect(cx, cz, w, d, a)
        if not inner.buffer(.03).contains(r) or any(r.distance(q) < .16 for q in placed): return False
        away, sea = r.distance(route), Point(cx, cz).distance(shore)
        h = random.choice([.72, .9, 1.08, 1.08, 1.26, 1.44]) * tall
        if away < 3.2: h = min(h, .72 if away < 1.9 else .9)      # low beside the route, so the ride stays in view
        elif sea < 7 and random.random() < .4: h = random.uniform(2.2, 3.6)                 # the hotels on the seafront
        elif away > 6 and w * d > 1.7 and random.random() < .07: h = random.uniform(2.6, 5)   # a tower here and there
        placed.append(r); houses.append((cx, cz, w, d, a, round(h / .18) * .18, random.random() < .3)); return True
    if not green and not inner.is_empty:
        for ring in [inner.exterior] if inner.geom_type == 'Polygon' else [g.exterior for g in inner.geoms]:
            c = list(ring.simplify(.12).coords)
            ccw = ring.is_ccw
            for (x, z), (x2, z2) in zip(c, c[1:]):
                l = math.hypot(x2 - x, z2 - z); a = math.atan2(z2 - z, x2 - x); s = .05
                if l < .9: continue
                nx, nz = (-math.sin(a), math.cos(a)) if ccw else (math.sin(a), -math.cos(a))
                while s < l - .8:
                    w = min(random.uniform(1.05, 1.9), l - s - .02); d = random.uniform(.95, 1.35)
                    for dd in (d, .8):
                        if put(x + math.cos(a) * (s + w / 2) + nx * (dd / 2 + .02), z + math.sin(a) * (s + w / 2) + nz * (dd / 2 + .02), w, dd, a): break
                    s += w + random.uniform(.2, .34)
        mr = np.array(b.minimum_rotated_rectangle.exterior.coords); a = math.atan2(*(mr[1] - mr[0])[::-1]); c0 = b.centroid
        for u in np.arange(-14, 14, 2.1):
            for v in np.arange(-14, 14, 1.9):
                x, z = c0.x + math.cos(a) * u - math.sin(a) * v, c0.y + math.sin(a) * u + math.cos(a) * v
                if random.random() < .8: put(x, z, random.uniform(1.2, 1.7), random.uniform(1, 1.3), a)
    # Trees along the kerb, and in the yards and parks.
    kerb = b.buffer(-.12)
    if not kerb.is_empty and kerb.geom_type == 'Polygon':
        s = random.random()
        while s < kerb.exterior.length:
            p = kerb.exterior.interpolate(s)
            if random.random() < .46 and all(p.distance(q) > .1 for q in placed) and all(p.distance(e) > .7 for e in ends): tree(p.x, p.y, random.uniform(.17, .27))
            s += random.uniform(.75, 1.25)
    x0, z0, x1, z1 = b.bounds
    for _ in range(int(b.area * (.42 if green else .12))):
        p = Point(random.uniform(x0, x1), random.uniform(z0, z1))
        if inner.contains(p) and all(p.distance(q) > .2 for q in placed): tree(p.x, p.y, random.uniform(.2, .36))

# Dashes down the middle of each street, kept clear of the junctions; lamps on alternating sides.
seen, dash, lamps = set(), [], []
for a, b, n in streets:
    l = math.dist(a, b); ang = math.atan2(b[1] - a[1], b[0] - a[0]); s = 1.3
    if n >= 2 and l > 3.4:
        while s < l - 1.3: dash.append((a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l, ang)); s += .8
    for k, s in enumerate(np.arange(1.2, l - .8, 2.6)):
        o = (width(n) / 2 - .05) * (1 if k % 2 else -1); lamps.append((a[0] + math.cos(ang) * s - math.sin(ang) * o, a[1] + math.sin(ang) * s + math.cos(ang) * o))
q = lambda v: int(round(v * 100)); flat = lambda rows: [q(v) for r in rows for v in r]
out = {'land': flat(land.exterior.coords[:-1]), 'sand': flat(sand.exterior.coords[:-1]), 'foam': flat(foam.exterior.coords[:-1]), 'blocks': [flat(b.exterior.coords[:-1]) for b in blocks], 'parks': parks, 'houses': [v for h in houses for v in (*map(q, h[:6]), int(h[6]))], 'trees': flat(trees), 'dash': flat(dash), 'lamps': flat(lamps)}
json.dump(out, open('public/streets.json', 'w'), separators=(',', ':'))
import os, gzip
print('blocks', len(blocks), 'houses', len(houses), 'trees', len(trees), 'dashes', len(dash), 'lamps', len(lamps), 'KB', os.path.getsize('public/streets.json') // 1024, 'gz', len(gzip.compress(open('public/streets.json', 'rb').read())) // 1024)
if len(sys.argv) > 1:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.collections import PolyCollection
    fig, ax = plt.subplots(1, 2, figsize=(22, 14))
    for x in ax:
        x.add_collection(PolyCollection([np.array(land.exterior.coords)], fc='#777')); x.add_collection(PolyCollection([np.array(sand.exterior.coords)], fc='#ec8')); x.add_collection(PolyCollection([np.array(foam.exterior.coords)], fc='#08f')); x.add_collection(PolyCollection([np.array(b.exterior.coords) for b in blocks], fc='#ddd')); x.add_collection(PolyCollection([np.array(blocks[i].exterior.coords) for i in parks], fc='#9c9'))
        x.add_collection(PolyCollection([np.array(rect(*h[:5]).exterior.coords) for h in houses], array=np.array([h[5] for h in houses]), cmap='viridis')); x.plot(*route.xy, 'r', lw=1); x.set_aspect('equal')
    ax[0].set_xlim(-100, 100); ax[0].set_ylim(130, -130); ax[1].set_xlim(-30, 10); ax[1].set_ylim(0, -45); t = np.array(trees); ax[1].scatter(t[:, 0], t[:, 1], s=9, c='g')
    plt.tight_layout(); plt.savefig(sys.argv[1], dpi=60)

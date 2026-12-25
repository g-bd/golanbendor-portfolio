"""public/streets.json: the miniature city around the shared ride.
   python scripts/living/build-streets.py BUILDINGS.json [preview.png]      (needs shapely; reads public/ride.json and public/shared.json)
BUILDINGS.json: the buildings layer of the Tel Aviv-Yafo municipality (gisn.tel-aviv.gov.il, IView2, layer 513), as
the service returns it, in the Israeli grid: outline, measured height, number of storeys, year. The street network is
the model's. The houses keep their true shape, place and height; where the drawn street is wider than the real one they
stand back from it, or lose a corner. Which facade a house gets follows from its year, height and street. The coast line,
trees and lamps are drawn. One unit is 25 m; everything is stored in hundredths."""
import base64, json, math, random, sys
import numpy as np
from shapely import STRtree, affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union, polygonize
random.seed(7); S = 25
ride, shared = json.load(open('public/ride.json')), json.load(open('public/shared.json'))
streets = [((a / S, b / S), (c / S, d / S), n) for a, b, c, d, n in ride['streets'] if (a, b) != (c, d)]
width = lambda n: .5 + min(8, n) * .15                        # one lane 16 m, two 20, four 27, eight 42
REACH = (58, 78)                                              # half the drawn area, as in scenes/streets.ts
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
soft = np.convolve(np.pad(west, 6, mode='edge'), np.hanning(15)[1:-1] / np.hanning(15).sum(), 'valid'); coast = np.minimum(soft, west + .3) - 3.3 + np.sin(rows * .23) * .22
land = Polygon([*zip(coast, rows), (E + 60, rows[-1]), (E + 60, rows[0])]).simplify(.06); edge = LineString([*zip(coast, rows)])
pieces = lambda g, least: [x for x in getattr(g, 'geoms', [g]) if x.geom_type == 'Polygon' and x.area > least]
sand = [Polygon(g.exterior) for g in pieces(edge.buffer(4.5).intersection(land).difference(solid.buffer(.12)).simplify(.05), .3)]; foam = [Polygon(g.exterior) for g in pieces(edge.buffer(.2).difference(land).simplify(.04), .05)]
# A block is what the roads leave of a face, with rounded kerbs.
blocks = []
for f in faces:
    g = f.difference(roads).buffer(-.16).buffer(.16, quad_segs=3)
    for p in getattr(g, 'geoms', [g]):
        if not p.is_empty and p.area > .12: blocks.append(Polygon(p.exterior).simplify(.02))

seen = lambda x, z: (x / REACH[0]) ** 2 + (z / REACH[1]) ** 2 < 1.02
blocks = [b for b in blocks if seen(*affinity.scale(b, .999, .999).exterior.interpolate(b.exterior.project(Point(0, 0))).coords[0]) or b.contains(Point(0, 0))]
houses, trees, parks, palms, tops = [], [], [], [], []; FLOOR = .14
def tidy(g):
    g = max(getattr(g, 'geoms', [g]), key=lambda x: x.area); return Polygon(g.exterior)
middle = (184000 + ride['at'][0] * 250, 664500 - ride['at'][1] * 250); clear = roads.buffer(.07); axes = STRtree([LineString([a, b]) for a, b, _ in streets]); lanes = [n for *_, n in streets]; lost = moved = 0
for f in json.load(open(sys.argv[1], encoding='utf8')):
    a = f['attributes']; h = (a['gova_simplex_2019'] or 0) / S; g = Polygon([((x - middle[0]) / S, (middle[1] - y) / S) for x, y in f['geometry']['rings'][0]]).buffer(0)
    if g.is_empty: continue
    g = tidy(g); c = g.centroid
    if g.area < .09 or h < .11 or not seen(c.x, c.y) or not land.contains(c): continue
    floors = a['ms_komot'] or 0
    if g.area > 5 and h > 1.2 and floors: h = min(h, max(.6, floors * FLOOR))      # a whole precinct is measured by its tallest tower
    # Off the street: first a step back, then whatever still stands on it is cut away.
    if g.intersects(clear):
        size = g.area; k = axes.nearest(c); axis = axes.geometries[k]; n = axis.interpolate(axis.project(c)); d = math.hypot(c.x - n.x, c.y - n.y) or 1; best = g
        for step in np.arange(.04, .37, .04):
            t = affinity.translate(g, (c.x - n.x) / d * step, (c.y - n.y) / d * step); best = t
            if not t.intersects(clear): break
        g = best; moved += 1
        if g.intersects(clear): g = g.difference(clear); g = g if g.is_empty else tidy(g.buffer(-.02, join_style=2).buffer(.02, join_style=2)) if not g.buffer(-.02).is_empty else Polygon()
        if g.is_empty or g.area < size * .45: lost += 1; continue
    g = tidy(g.simplify(.022)); away = g.distance(route); year = a['year'] or 1955; sea = g.distance(edge)
    if g.area < .07 or len(g.exterior.coords) > 70: continue
    n = max(1, round(h / FLOOR)); u = random.random()
    kind = (5 if sea < 7 or u < .2 else 4 if u < .72 else 3) if h > 1.5 else 4 if h > .95 and g.area > 1.6 and year > 1965 else 2 if year <= 1932 and n <= 5 else 3 if year >= 1994 else 0 if year < 1953 else 1
    k = axes.query_nearest(g)[0]; busy = lanes[k] >= 3 and g.distance(axes.geometries[k]) < width(lanes[k]) / 2 + .35; front = 0 if busy and kind < 4 or g.area > 4 and kind != 4 else 3 if kind > 3 else 1 if 1950 <= year < 1992 and u < .7 else 2
    gable = kind == 2 and n < 5 and len(g.exterior.coords) == 5 and u < .7; houses.append((g, max(.13, n * FLOOR), kind, front, 10 if gable else random.choices([7, 8, 9], [55, 27, 18])[0], away))
    if gable or away > 26: continue
    roof = g.buffer(-.1, join_style=2)
    if roof.is_empty: continue
    x0, z0, x1, z1 = roof.bounds; used = []; r = np.array(g.minimum_rotated_rectangle.exterior.coords); turn = math.atan2(*(r[1] - r[0])[::-1])
    for t in ([1] if n > 1 else []) + [0] * min(7 if away < 9 else 2, int(roof.area * 11)) + ([2] if away < 9 and (random.random() < .6 or n > 9) else []) + ([3] if away < 9 and random.random() < .16 else []):
        for _ in range(12):
            p = Point(random.uniform(x0, x1), random.uniform(z0, z1)); size = (.05, .1, .08, .12)[t]
            if roof.buffer(-size * .6).contains(p) and all(p.distance(q) > size + s for q, s in used): used.append((p, size)); tops.append((t, p.x, p.y, n * FLOOR, turn if t else .35)); break
print('houses', len(houses), 'stepped back', moved, 'dropped', lost)
walls = STRtree([h[0] for h in houses])
def tree(x, z, r):
    if walls.query_nearest(Point(x, z), max_distance=r * .62).size == 0: trees.append((x, z, r))
# Open ground inside the blocks is grass and trees: in this part of the city that is mostly what it is.
lawns = []
for b in blocks:
    near_by = [houses[k][0].buffer(.28) for k in walls.query(b)]
    for g in pieces(b.buffer(-.14).difference(unary_union(near_by)).buffer(-.62).buffer(.62, quad_segs=3).simplify(.03), 3.2): lawns.append(Polygon(g.exterior))
for g in lawns:
    x0, z0, x1, z1 = g.bounds
    for _ in range(int((x1 - x0) * (z1 - z0) * 2.6)):
        p = Point(random.uniform(x0, x1), random.uniform(z0, z1))
        if g.contains(p): tree(p.x, p.y, random.uniform(.12, .25))
for i, b in enumerate(blocks):
    inner = b.buffer(-.12); built = sum(houses[k][0].intersection(b).area for k in walls.query(b)); green = b.area > 6 and built / b.area < .07
    if green: parks.append(i)
    kerb = b.buffer(-.09)
    if not kerb.is_empty and kerb.geom_type == 'Polygon':
        s = random.random()
        while s < kerb.exterior.length:
            p = kerb.exterior.interpolate(s)
            if random.random() < .62 and all(p.distance(e) > .34 for e in ends): tree(p.x, p.y, random.uniform(.1, .17))
            s += random.uniform(.36, .7)
    x0, z0, x1, z1 = b.bounds
    for _ in range(int(b.area * (.8 if green else 1.15))):
        p = Point(random.uniform(x0, x1), random.uniform(z0, z1))
        if inner.contains(p): tree(p.x, p.y, random.uniform(.12, .24) if green else random.uniform(.08, .17))
trees = [t for t in trees if seen(*t[:2])]
line = LineString([(x + 2.75, z) for x, z in edge.coords]); s = 0
while s < line.length:
    p = line.interpolate(s); s += random.uniform(.5, 1.3)
    if land.contains(p) and seen(p.x, p.y) and roads.distance(p) > .06 and walls.query_nearest(p, max_distance=.2).size == 0: palms.append((p.x, p.y, random.uniform(.65, .95)))
# Dashes down the middle of each street, kept clear of the junctions; lamps on alternating sides; zebra crossings where streets meet.
dash, lamps, zebra, arms = [], [], [], {}
for a, b, n in streets:
    l = math.dist(a, b); ang = math.atan2(b[1] - a[1], b[0] - a[0]); s = .8
    for p, o in ((a, b), (b, a)): arms.setdefault(p, []).append((o, n))
    if n >= 2 and l > 1.9:
        while s < l - .8:
            x, z = a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l; s += .42
            if seen(x, z): dash.append((x, z, ang))
    for k, s in enumerate(np.arange(.7, l - .4, 1.7)):
        o = (width(n) / 2 + .03) * (1 if k % 2 else -1); x, z = a[0] + math.cos(ang) * s - math.sin(ang) * o, a[1] + math.sin(ang) * s + math.cos(ang) * o
        if seen(x, z): lamps.append((x, z))
for p, list_ in arms.items():
    if len(list_) < 3 or not seen(*p): continue
    reach = max(width(n) for _, n in list_) / 2 + .16
    for o, n in list_:
        l = math.dist(p, o)
        if n < 2 or l < reach * 2 + .4: continue
        ang = math.atan2(o[1] - p[1], o[0] - p[0]); w = width(n) / 2 - .06; c, s = math.cos(ang), math.sin(ang)
        for v in np.arange(-w + .02, w, .075): zebra.append((p[0] + c * reach - s * v, p[1] + s * reach + c * v, ang))
def outline(g):
    """The first corner, then the steps from one corner to the next."""
    p = [(q(x), q(z)) for x, z in list(orient(g).exterior.coords)[:-1]]; p = [a for i, a in enumerate(p) if a != p[i - 1]]; return [len(p), *p[0], *[v for a, b in zip(p, p[1:]) for v in (b[0] - a[0], b[1] - a[1])]]
q = lambda v: int(round(v * 100)); flat = lambda rows: [q(v) for r in rows for v in r]
out = {'land': flat(land.exterior.coords[:-1]), 'sand': [flat(g.exterior.coords[:-1]) for g in sand], 'foam': [flat(g.exterior.coords[:-1]) for g in foam], 'lawns': [flat(g.exterior.coords[:-1]) for g in lawns], 'blocks': [flat(b.exterior.coords[:-1]) for b in blocks], 'parks': parks, 'houses': [v for g, h, kind, front, roof, away in houses for v in (kind + 10 * (away < 9), front, roof, q(h), *outline(g))], 'tops': [v for t, *r in tops for v in (t, *map(q, r))], 'zebra': flat(zebra), 'palms': flat(palms), 'trees': flat(trees), 'dash': flat(dash), 'lamps': flat(lamps)}
json.dump(out, open('public/streets.json', 'w'), separators=(',', ':'))
import os, gzip
print('blocks', len(blocks), 'houses', len(houses), 'trees', len(trees), 'dashes', len(dash), 'lamps', len(lamps), 'tops', len(tops), 'zebra', len(zebra), 'palms', len(palms), 'KB', os.path.getsize('public/streets.json') // 1024, 'gz', len(gzip.compress(open('public/streets.json', 'rb').read())) // 1024)
if len(sys.argv) > 2:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.collections import PolyCollection
    fig, ax = plt.subplots(1, 2, figsize=(22, 14))
    for x in ax:
        x.add_collection(PolyCollection([np.array(land.exterior.coords)], fc='#777')); x.add_collection(PolyCollection([np.array(g.exterior.coords) for g in sand], fc='#ec8')); x.add_collection(PolyCollection([np.array(g.exterior.coords) for g in foam], fc='#08f')); x.add_collection(PolyCollection([np.array(b.exterior.coords) for b in blocks], fc='#ddd')); x.add_collection(PolyCollection([np.array(blocks[i].exterior.coords) for i in parks] + [np.array(g.exterior.coords) for g in lawns], fc='#9c9', zorder=2))
        x.add_collection(PolyCollection([np.array(h[0].exterior.coords) for h in houses], array=np.array([h[1] for h in houses]), cmap='viridis')); x.plot(*route.xy, 'r', lw=1); x.set_aspect('equal')
    ax[0].set_xlim(-100, 100); ax[0].set_ylim(130, -130); ax[1].set_xlim(-30, 10); ax[1].set_ylim(0, -45); t = np.array(trees); ax[1].scatter(t[:, 0], t[:, 1], s=9, c='g')
    plt.tight_layout(); plt.savefig(sys.argv[2], dpi=60)

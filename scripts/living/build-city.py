"""All of Tel Aviv-Yafo, for the pull back from the streets to the metropolis.
   python -I scripts/living/build-city.py BUILDINGS.json public/city      (needs Pillow, scipy, shapely; reads public/shared.json, ride.json, streets.json)
BUILDINGS.json: every building of the municipality's layer (gisn.tel-aviv.gov.il, IView2, layer 513) in the Israeli grid.
city.bin: one box per building, in its true place, direction and height, with the area of its outline; eight bytes each.
city-ground.webp: streets of the model, open ground, sand, shade and the shadows of the buildings, seen from above.
city-glow.webp: red is lamp light at night, green is how far the drawn land reaches, blue the same for the sea.
Open ground, sand and the coast line are drawn. One unit is 25 m, as in scenes/streets.ts."""
import base64, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from shapely.geometry import Polygon
out = sys.argv[2]; rng = np.random.default_rng(4)
ride, shared, near = (json.load(open(f'public/{f}.json')) for f in ('ride', 'shared', 'streets'))
X0, X1, Z0, Z1 = -200, 310, -350, 210; H = 3072; R = H / (Z1 - Z0); W = round((X1 - X0) * R)
middle = (184000 + ride['at'][0] * 250, 664500 - ride['at'][1] * 250); px = lambda p: [((x - X0) * R, (z - Z0) * R) for x, z in p]
rows, polys, tall = [], [], []
for f in json.load(open(sys.argv[1], encoding='utf8'))['features']:
    a = f['attributes']; h = (a['gova_simplex_2019'] or (a['ms_komot'] or 0) * 3.3) / 25
    if not f.get('geometry') or h < .1: continue
    g = Polygon([((x - middle[0]) / 25, (middle[1] - y) / 25) for x, y in f['geometry']['rings'][0]]).buffer(0)
    if g.is_empty: continue
    g = max(getattr(g, 'geoms', [g]), key=lambda q: q.area)
    if g.area < .06: continue
    if g.area > 5 and h > 1.2 and a['ms_komot']: h = min(h, max(.6, a['ms_komot'] * .14))
    r = np.array(g.minimum_rotated_rectangle.exterior.coords); u, v = r[1] - r[0], r[2] - r[1]; w, d = np.hypot(*u), np.hypot(*v); k = math.sqrt(g.area / (w * d)); c = g.centroid if k > .8 else g.representative_point()
    rows.append((c.x, c.y, w * k, d * k, h, math.atan2(u[1], u[0]) % math.pi)); polys.append(np.array(g.exterior.coords)); tall.append(h)
B = np.array(rows); order = np.lexsort((B[:, 1] // 60, B[:, 0] // 60)); B = B[order]
rec = np.zeros(len(B), np.dtype([('x', '<i2'), ('z', '<i2'), ('w', 'u1'), ('d', 'u1'), ('h', 'u1'), ('a', 'u1')]))
rec['x'], rec['z'] = np.round(B[:, 0] * 80), np.round(B[:, 1] * 80); q8 = lambda v: np.clip(np.round(v), 1, 255)
rec['w'], rec['d'], rec['h'], rec['a'] = q8(np.sqrt(B[:, 2]) * 64), q8(np.sqrt(B[:, 3]) * 64), q8(np.sqrt(B[:, 4]) * 72), np.round(B[:, 5] / math.pi * 256) % 256
rec.tofile(f'{out}/city.bin'); print('buildings', len(B), 'KB', os.path.getsize(f'{out}/city.bin') // 1024, 'x', B[:, 0].min(), B[:, 0].max(), 'z', B[:, 1].min(), B[:, 1].max(), 'highest', B[:, 4].max(), 'middle', np.median(B[:, 0]), np.median(B[:, 1]))

tops = Image.new('F', (W, H)); draw = ImageDraw.Draw(tops)
for i in np.argsort(tall): draw.polygon(px(polys[i]), fill=float(tall[i]))
tops = np.array(tops); solid = tops > 0
nodes = np.frombuffer(base64.b64decode(shared['nodes']), '<i2').reshape(-1, 2) / 5 - np.array(ride['at']) * 10; A, C = (np.frombuffer(base64.b64decode(shared[k]), '<u2') for k in 'ab')
big = Image.new('L', (W * 2, H * 2)); draw = ImageDraw.Draw(big); lamps = np.zeros((H, W), 'f4')
inside = lambda p: X0 < p[0] < X1 and Z0 < p[1] < Z1
for a, b in {(min(a, b), max(a, b)) for a, b in zip(A.tolist(), C.tolist())}:
    p, q = nodes[a], nodes[b]
    if not (inside(p) or inside(q)): continue
    s = [tuple(2 * c for c in t) for t in px((p, q))]; r = .36 * R * 2; draw.line(s, fill=255, width=round(r * 2)); [draw.ellipse((x - r, y - r, x + r, y + r), fill=255) for x, y in s]
    l = math.dist(p, q)
    for t in np.arange(.4, l, 1.7):
        x, z = p + (q - p) * t / l
        if inside((x, z)): lamps[int((z - Z0) * R), int((x - X0) * R)] = 1
road = np.array(big.resize((W, H), Image.BOX)) / 255.

# The coast: a line a little west of the last street or house, as in build-streets.py; around the ride it is that very line.
some = solid | (road > .5); z = Z0 + (np.arange(H) + .5) / R; first = np.where(some.any(1), some.argmax(1), W) / R + X0; first = np.where(z < -118, nd.minimum_filter1d(first, int(56 * R), mode='nearest'), nd.minimum_filter1d(first, int(12 * R), mode='nearest'))
bad = first > X1 - 5; first[bad] = np.interp(z[bad], z[~bad], first[~bad]); coast = nd.gaussian_filter1d(first, np.float64(7) * R) - 3.0 + np.sin(z * .23) * .22
land = np.array(near['land']).reshape(-1, 2) / 100; land = land[land[:, 0] < land[:, 0].max() - 1]; land = land[np.argsort(land[:, 1])]; blend = np.clip((78 - abs(z)) / 14, 0, 1); coast = coast * (1 - blend) + np.interp(z, land[:, 1], land[:, 0]) * blend; calm = nd.gaussian_filter1d(coast, 9 * R); coast = calm * (1 - blend) + coast * blend
xs = X0 + (np.arange(W) + .5) / R; east = xs[None] - coast[:, None]; dry = east > 0

soft = lambda a, s: nd.gaussian_filter(a.astype('f4'), s * R)
free = nd.distance_transform_edt(~solid) / R; off = nd.distance_transform_edt(road < .5) / R; reach = nd.distance_transform_edt(~nd.binary_opening(solid, iterations=1)) / R
grain = lambda s: (lambda g: (g - g.mean()) / g.std())(soft(rng.standard_normal((H, W)), s))
open_ = np.clip((free - .55) / .4, 0, 1) * np.clip((off - .5) / .25, 0, 1); sand = np.clip((5.2 - east) / .8, 0, 1) * np.clip(off - .5, 0, 1) * np.clip(free * 2, 0, 1)
col = lambda t: np.array([int(t[i:i + 2], 16) for i in (1, 3, 5)], 'f4'); mix = lambda a, b, k: a + (b - a) * k[..., None]
pic = np.broadcast_to(col('#d9d5cb'), (H, W, 3)); pic = mix(pic, col('#9dae7c'), open_ * .92); pic = pic * (1 + .035 * grain(1.2) * open_ + .03 * grain(.3))[..., None]
# Trees: dark crowns with a lit side, dense on open ground, sparse between the houses.
trees = Image.new('L', (W, H)); light = Image.new('L', (W, H)); d1, d2 = ImageDraw.Draw(trees), ImageDraw.Draw(light); ty, tx = rng.integers(0, H, 420000), rng.integers(0, W, 420000)
wood = np.clip(grain(4) * .5 + .45, .06, 1); ok = (free[ty, tx] > .14) & (off[ty, tx] > .4) & (east[ty, tx] > 5) & (reach[ty, tx] < 20) & (rng.random(len(ty)) < np.where(open_[ty, tx] > .5, .34 * wood[ty, tx], .5))
for y, x in zip(ty[ok], tx[ok]): r = rng.uniform(.1, .22) * R; d1.ellipse((x - r, y - r, x + r, y + r), fill=255); r *= .6; d2.ellipse((x - r * 1.3, y - r * .2, x + r * .5, y + r * 1.4), fill=255)
pic = mix(mix(pic, col('#5f7d45'), np.array(trees) / 255 * .9), col('#86a45c'), np.array(light) / 255 * .8)
pic = mix(mix(pic, col('#ead7ae'), sand), col('#8a9197'), road)
# Shade: open sky around each point, and the sun from the south-west (as in scenes/ride.ts, follow).
shade = 1 - .5 * np.clip(soft(tops, .45) * .9, 0, 1) - .12 * np.clip(soft(tops, 1.6), 0, 1); sun = np.zeros((H, W), 'f4'); way = np.array([40, -26]) / 70; most = min(6., float(tops.max())); step = 1 / R / np.hypot(*way)
for k in range(1, int(most / step)):
    up = k * step; dx, dz = round(way[0] * up * R), round(way[1] * up * R)
    high = np.zeros_like(tops); high[:H + dz, dx:] = tops[-dz:, :W - dx] if dz else tops[:, :W - dx]; sun = np.maximum(sun, high > up)
shade *= 1 - .42 * soft(sun, .06); pic = np.clip(pic * shade[..., None], 0, 255).astype('u1'); pic[~dry & (east < -1.5)] = col('#d9d5cb')
im = Image.fromarray(pic)
for tail, k, quality in (('', 1, 52), ('-sm', .5, 50)): f = f'{out}/city-ground{tail}.webp'; im.resize((round(W * k), round(H * k)), Image.LANCZOS).save(f, quality=quality, method=6); print(f, os.path.getsize(f) // 1024, 'KB')
glow = np.clip(soft(lamps, .34) * 2.6 * (R ** 2) * .34 ** 2 + soft(lamps, 1.1) * R ** 2 * .5 + road * .1, 0, 1); rim = np.clip(np.minimum.reduce([(xs - X0)[None] + 0 * z[:, None], (X1 - xs)[None] + 0 * z[:, None], (z - Z0)[:, None] + 0 * xs[None], (Z1 - z)[:, None] + 0 * xs[None]]) / 25, 0, 1)
fade = lambda a, b: np.clip(1 - (reach - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip(1 - (reach - a) / (b - a), 0, 1)) * rim
aux = np.stack([glow, soft(fade(5, 24), 2), soft(fade(20, 90), 3) * np.clip((4 - east) / 2, 0, 1)], -1); f = f'{out}/city-glow.webp'; Image.fromarray((aux * 255).astype('u1')).resize((W * 2 // 5, H * 2 // 5), Image.LANCZOS).save(f, quality=70, method=6); print(f, os.path.getsize(f) // 1024, 'KB')
line = np.arange(0, H, int(2 * R)); json.dump({'box': [X0, X1, Z0, Z1], 'coast': [round(float(v), 2) for i in line for v in (coast[i], z[i])]}, open(f'{out}/city.json', 'w'), separators=(',', ':'))
im.save(sys.argv[3]) if len(sys.argv) > 3 else None

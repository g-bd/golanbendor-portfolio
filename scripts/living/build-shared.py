"""Tel Aviv metropolitan runs -> public/shared.json, public/shared-stops.json and public/ride.json, for the shared-fleet chapter.

  python scripts/living/build-shared.py <folder of extracted events and networks> <TLVM polygon .shp>

Three archived MATSim runs (10% sample, so one vehicle here stands for ten): the calibrated model,
100,000 shared vehicles to the door, and 75,000 shared vehicles between stops. Keeps twelve minutes
of the morning: the exact links every vehicle drove, who was on board, and where people waited.
"""
import base64, json, re, struct, sys
import numpy as np

SIM, SHP = sys.argv[1:3]
T0, T1 = 8 * 3600, 8 * 3600 + 720
net = open(f'{SIM}/tama_net.xml', encoding='utf8').read()
nodes = re.findall(r'<node id="([^"]+)" x="([^"]+)" y="([^"]+)"', net); links = re.findall(r'<link id="([^"]+)" from="([^"]+)" to="([^"]+)" length="([^"]+)" freespeed="([^"]+)"', net)
nid = {n[0]: i for i, n in enumerate(nodes)}; xy = np.array([[float(n[1]), float(n[2])] for n in nodes]); X0, Y0 = 184000, 664500
# 10 m steps, west to east and north to south.
grid = lambda p: np.stack([np.round((p[:, 0] - X0) / 5), np.round(-(p[:, 1] - Y0) / 5)], 1).astype('<i2')
lid = {l[0]: i for i, l in enumerate(links)}; a = np.array([nid[l[1]] for l in links]); b = np.array([nid[l[2]] for l in links]); length = np.array([float(l[3]) for l in links])
out = [[] for _ in nodes]; [out[f].append(i) for i, f in enumerate(a)]; turn = np.zeros(len(links), int)
for o in out:
    for k, i in enumerate(o): turn[i] = k
assert turn.max() < 32, turn.max()
b64 = lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode()
two = lambda s: int(round(s / 2))

def run(name, prefix):
    z, j = np.load(f'{SIM}/{name}.npz'), json.load(open(f'{SIM}/{name}.json')); veh = j['veh']; road = np.array([lid.get(l, -1) for l in j['link']])
    keep = np.array([v[:1].isdigit() if prefix == '' else v.startswith(prefix) for v in veh]); m = keep[z['mv']] & (z['mt'] < T1 + 900)
    v, t, l, k = z['mv'][m], z['mt'][m], road[z['ml'][m]], z['mk'][m]; o = np.lexsort((np.arange(len(v)), v)); v, t, l, k = v[o], t[o], l[o], k[o]
    paths = bytearray(); head = []; ids = []; broken = 0
    for s, e in zip(*[np.concatenate(x) for x in (([0], np.flatnonzero(np.diff(v)) + 1), (np.flatnonzero(np.diff(v)) + 1, [len(v)]))]):
        tt, ll, kk = t[s:e], l[s:e], k[s:e]
        # Visits: link, time in, time at its far end.
        seq = []
        for x, y, q in zip(tt, ll, kk):
            if q == 0:
                if seq and seq[-1][2] is None: seq[-1][2] = x
                elif seq and seq[-1][3] is None: seq[-1][3] = x
                seq.append([y, x, None, None])
            elif q == 2 and seq and seq[-1][2] is None: seq[-1][2] = x
            elif q == 1 and not seq: seq.append([y, x, x, None])
        for i, q in enumerate(seq):
            nxt = seq[i + 1][1] if i + 1 < len(seq) else 10 ** 6
            if q[2] is None: q[2] = nxt if nxt < 10 ** 6 else q[1] + 60
            q[3] = nxt
        at = [i for i, q in enumerate(seq) if q[3] > T0 and q[1] < T1]
        if not at: continue
        moving = any(q[2] > T0 and q[2] > q[1] for q in (seq[i] for i in at))
        if prefix == '' and not moving: continue
        first = seq[at[0]]; rec = bytearray(); prev = first[0]
        for i in at:
            y, x, far, nxt = seq[i]; go = two(min(far, T1 + 400) - max(x, T0 - 400)) if i == at[0] else two(far - x); rest = max(0, two(min(nxt, T1 + 60) - far)) if nxt - far > 3 else 0
            if i != at[0]:
                if a[y] != b[prev]: broken += 1; break
            code = int(turn[y]) if i != at[0] else 0
            rec += bytes([code | (128 if rest else 0), min(255, max(0, go))]) + (bytes([min(255, rest // 4)]) if rest else b''); prev = y
        head.append((first[0], two(max(first[1], T0 - 400) - T0), len(rec))); ids.append(veh[v[s]]); paths += rec
    h = np.array(head, 'i4'); res = {'n': len(head), 'start': b64(h[:, 0].astype('<u2')), 'at': b64(h[:, 1].astype('<i2')), 'len': b64(h[:, 2].astype('<u2')), 'path': b64(np.frombuffer(bytes(paths), 'u1'))}
    print(name, 'vehicles', len(head), 'path bytes', len(paths), 'broken', broken)
    if prefix:
        per = j['person']; who = {x: i for i, x in enumerate(ids)}; vi = np.array([who.get(x, -1) for x in veh]); taxi = np.array([p.startswith('taxi') for p in per])
        bk = vi[z['bv']] >= 0; bk &= ~taxi[z['bp']]; bv, bp, bt, bd = vi[z['bv']][bk], z['bp'][bk], z['bt'][bk], z['bk'][bk]
        base = np.zeros(len(ids), int); early = bt < T0; np.add.at(base, bv[early], bd[early]); w = (bt >= T0) & (bt < T1); o = np.lexsort((bt[w], bv[w])); ev = []; now = base.copy()
        for q, x, d in zip(bv[w][o], bt[w][o], bd[w][o]): now[q] += d; ev.append((q, two(x - T0) | (int(max(0, min(4, now[q]))) << 12)))
        ev = np.array(ev); res |= {'on': b64(base.clip(0, 4).astype('u1')), 'evAt': b64(ev[:, 0].astype('<u2')), 'ev': b64(ev[:, 1].astype('<u2'))}
        # People waiting: from the request until they get in.
        r = z['req']; board = {}
        for p, x, d, q in zip(bp, bt, bd, bv):
            if d == 1: board.setdefault(int(p), []).append((int(x), int(q)))
        wait = []; full = []
        for p, x, f, g in r[(r[:, 1] < T1) & (r[:, 1] > T0 - 5400)][:, :4]:
            c = [y for y in board.get(int(p), []) if y[0] >= x]
            if c and c[0][0] > T0: wait.append((road[int(f)], max(0, two(x - T0)), min(1023, two(c[0][0] - T0)))); full.append((int(p), int(x), c[0][0], c[0][1], road[int(f)], road[int(g)]))
        wa = np.array(wait); res |= {'waitLink': b64(wa[:, 0].astype('<u2')), 'waitFrom': b64(wa[:, 1].astype('<u2')), 'waitTo': b64(wa[:, 2].astype('<u2'))}; print('   waiting', len(wa), 'events', len(ev), 'on board', base.sum())
    return res

def ride(pick):
    """One vehicle to follow, from its first pickup to its last drop-off: four people who shared it at once, close together."""
    z, j = np.load(f'{SIM}/d2d.npz'), json.load(open(f'{SIM}/d2d.json')); road = np.array([lid.get(l, -1) for l in j['link']]); r = z['req']
    taxi = np.array([p.startswith('taxi') for p in j['person']]); fleet = np.array([v.startswith('taxi') for v in j['veh']]); m = fleet[z['bv']] & ~taxi[z['bp']]; o = np.lexsort((z['bt'][m], z['bv'][m])); v, p, t, d = (z[k][m][o] for k in ('bv', 'bp', 'bt', 'bk'))
    asked = {}; [asked.setdefault(int(x[0]), []).append((x[1], road[int(x[2])], road[int(x[3])])) for x in r]
    best = []; s = 0
    for e in np.append(np.flatnonzero(np.diff(v)) + 1, len(v)):
        on, start = 0, s
        for i in range(s, e):
            if on == 0: start = i
            on += d[i]
            if on == 0 and i - start == 7 and 7.5 * 3600 < t[start] < 9 * 3600 and t[i] - t[start] < 2100:
                people = {}
                for q in range(start, i + 1): people.setdefault(int(p[q]), []).append(int(t[q]))
                if len(people) != 4 or any(len(x) != 2 for x in people.values()): continue
                rs = [(*x, *[c for c in asked[k] if c[0] <= x[0]][-1]) for k, x in people.items()]; peak = max(sum(x[0] <= y < x[1] for x in rs) for y in [x[0] for x in rs])
                places = np.array([xy[b[x[k]]] for x in rs for k in (3, 4)]); spread = len(np.unique(np.round(places / 250), axis=0)); gaps = np.diff(sorted(x[0] for x in rs)).min()
                if peak >= 3 and gaps > 45 and spread >= 7: best.append((np.ptp(places, 0).max(), peak, int(v[s]), int(t[start]), int(t[i]), rs, places.mean(0).round()))
        s = e
    best.sort(key=lambda x: (-x[1], x[0])); print('ride candidates', len(best)); [print('  ', i, 'size', round(x[0]), 'peak', x[1], 'min', round((x[4] - x[3]) / 60), 'at', x[6]) for i, x in enumerate(best[:14])]
    _, _, car, t0, t1, rs, _ = best[pick]; m = (z['mv'] == car) & (z['mk'] == 0) & (z['mt'] > t0) & (z['mt'] <= t1); rs = sorted(rs)
    # The moment the car passes each junction, in metres around the middle of the trip.
    first = b[rs[0][3]]; pts = [(0, first)] + [(int(x - t0), a[road[y]]) for x, y in zip(z['mt'][m], z['ml'][m])] + [(int(t1 - t0), b[road[z['ml'][m][-1]]])]
    box = xy[[n for _, n in pts]]; mid = (box.min(0) + box.max(0)) / 2; near = lambda n, r: (np.abs(xy[n] - mid) < np.ptp(box, 0) / 2 + r).all(1)
    lanes = np.array([float(x) for x in re.findall(r'<link id="[^"]+"[^>]*? permlanes="([^"]+)"', net)]); at = lambda n: [int(round(xy[n][0] - mid[0])), int(round(mid[1] - xy[n][1]))]
    streets = {}
    for i in np.flatnonzero(near(a, 1500) & near(b, 1500)): k = tuple(sorted((int(a[i]), int(b[i])))); streets[k] = streets.get(k, 0) + lanes[i]
    json.dump({'length': int(t1 - t0), 'at': [round((mid[0] - X0) / 250, 3), round((Y0 - mid[1]) / 250, 3)], 'route': [[t, *at(n)] for t, n in pts], 'riders': [[int(x[0] - t0), int(x[1] - t0), *at(b[x[3]]), *at(b[x[4]])] for x in rs], 'streets': [[*at(i), *at(j), int(round(n))] for (i, j), n in streets.items()]}, open('public/ride.json', 'w'), separators=(',', ':'))
    print('ride', len(pts), 'junctions', len(streets), 'streets', 'span', np.ptp(box, 0).round())

raw = open(SHP, 'rb').read(); parts, points = struct.unpack('<2i', raw[144:152]); poly = np.frombuffer(raw[152 + 4 * parts:152 + 4 * parts + 16 * points], '<f8').reshape(-1, 2)
from shapely.geometry import Polygon
area = np.array(Polygon(poly).simplify(120).exterior.coords); print('outline', len(poly), '->', len(area))
data = {'from': T0, 'to': T1, 'nodes': b64(grid(xy)), 'a': b64(a.astype('<u2')), 'b': b64(b.astype('<u2')), 'area': b64(grid(area)), 'door': run('d2d', 'taxi')}
ride(int(sys.argv[3]) if len(sys.argv) > 3 else 9)
json.dump(data, open('public/shared.json', 'w'), separators=(',', ':'))
json.dump(run('stop', 'taxi'), open('public/shared-stops.json', 'w'), separators=(',', ':'))
json.dump(run('cal', ''), open('public/shared-today.json', 'w'), separators=(',', ':'))

"""Sioux Falls bus-lane scenarios -> public/lanes.json, for the 3D scene of the 2018 paper.

  python scripts/living/build-lanes.py <folder of the archived MATSim inputs> <folder of extracted events>

Reads the three published scenarios for the doubled population (no bus lanes, lanes added, lanes
converted) and keeps the morning peak: every bus with the time it reached each link, and how
full each road was. Nothing here is invented; the scene only enlarges the vehicles.
"""
import json, sys, xml.etree.ElementTree as ET
import numpy as np

SRC, EV = sys.argv[1:3]
START, END, STEP = 7.25 * 3600, 8.75 * 3600, 300
base = ET.parse(f'{SRC}/Siouxfalls_network_PT.xml').getroot()
nodes = {n.get('id'): (float(n.get('x')), float(n.get('y'))) for n in base.iter('node')}
links = [(l.get('id'), l.get('from'), l.get('to'), float(l.get('permlanes')), 'bus' in l.get('modes'), float(l.get('length')), float(l.get('freespeed'))) for l in base.iter('link')]
at = {l[0]: i for i, l in enumerate(links)}
xy = np.array([nodes[l[1]] + nodes[l[2]] for l in links]); lo, hi = xy.reshape(-1, 2).min(0), xy.reshape(-1, 2).max(0)
mid, scale = (lo + hi) / 2, 200 / (hi - lo).max()
place = lambda x, y: [round((x - mid[0]) * scale, 2), round(-(y - mid[1]) * scale, 2)]
out = {'from': START, 'to': END, 'step': STEP, 'links': [[*place(*nodes[a]), *place(*nodes[b]), int(n), int(bus)] for _, a, b, n, bus, _, _ in links], 'runs': []}
for name in ('sf_no', 'sf_add', 'sf_conv'):
    z, names = np.load(f'{EV}/{name}.npz'), json.load(open(f'{EV}/{name}.json'))
    road = np.array([at.get(l[4:] if l.startswith('car_') else l, -1) for l in names['link']])
    assert (road >= 0).all(), [l for l, r in zip(names['link'], road) if r < 0][:5]
    bus = np.array([v.startswith('bus') for v in names['veh']])
    order = np.lexsort((np.arange(len(z['mt'])), z['mv'])); v, t, l, k = z['mv'][order], z['mt'][order], road[z['ml'][order]], z['mk'][order]
    same = v[1:] == v[:-1]
    # How many cars stand on each link, from the time between entering it and entering the next one.
    spent = [(a, t0, t1) for a, t0, t1, ok, q, b in zip(l[:-1], t[:-1], t[1:], same, k[:-1], bus[v[:-1]]) if ok and q != 2 and not b and t1 > START and t0 < END]
    bins = int((END - START) / STEP); cars = np.zeros((len(links), bins)); trips = np.zeros((len(links), bins)); time = np.zeros((len(links), bins))
    for a, t0, t1 in spent:
        for i in range(max(0, int((t0 - START) // STEP)), min(bins, int((t1 - START) // STEP) + 1)): cars[a, i] += max(0, min(t1, START + (i + 1) * STEP) - max(t0, START + i * STEP)) / STEP
        i = int((t0 - START) // STEP)
        if 0 <= i < bins: trips[a, i] += 1; time[a, i] += t1 - t0
    lanes = np.array([x[3] - (name == 'sf_conv' and x[4]) for x in links]); length = np.array([x[5] for x in links]); free = length / np.array([x[6] for x in links])
    full = np.clip(cars * 7.5 / (length * lanes * .5)[:, None], 0, 1)          # storage factor 0.5: the doubled population
    speed = np.where(trips > 0, free[:, None] / np.maximum(time / np.maximum(trips, 1), free[:, None]), 1)
    rides = []
    for b in np.flatnonzero(bus):
        a0, a1 = np.searchsorted(v, b), np.searchsorted(v, b, 'right')
        path = [(int(tt), int(ll)) for tt, ll, q in zip(t[a0:a1], l[a0:a1], k[a0:a1]) if q != 2]; end = int(t[a1 - 1])
        if end > START and path[0][0] < END: rides.append([int(names['veh'][b].split('Line')[1].split('_')[0]), end - int(START), *[n for tt, ll in path for n in (tt - int(START), ll)]])
    out['runs'].append({'full': [''.join(chr(48 + int(round(x * 40))) for x in row) for row in full], 'speed': [''.join(chr(48 + int(round(x * 40))) for x in row) for row in speed], 'rides': rides})
    took = np.array([r[1] - r[2] for r in rides]); print(name, 'buses', len(rides), 'mean minutes', round(took.mean() / 60, 1), 'mean fill', full.mean().round(3), 'full>.5', (full > .5).mean().round(3), 'speed', speed.mean().round(2))
with open('public/lanes.json', 'w') as f: json.dump(out, f, separators=(',', ':'))

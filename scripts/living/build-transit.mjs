// Builds public/transit.json (the two public-transport survey scenes) and src/data/globe.json (the talks globe).
//   node scripts/living/build-transit.mjs <rail-viewer data/rail> <onboard-viewer data/onboard> <cobe index.esm.js>
// Read-only on its inputs, which are the data files of two public viewers:
//   https://mot-rail-viewer.pages.dev and https://mot-onboard-viewer.pages.dev
// Nothing is invented: a rail column is the boardings counted at that station on its own survey date, and a bus
// wall is the passengers counted on board along that street, summed over every surveyed trip.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const [railDir, busDir, cobe] = process.argv.slice(2);
const json = (...p) => JSON.parse(readFileSync(path.join(...p), 'utf8'));
const HEIGHT = 200;
const frame = (points, lat) => {
  const k = Math.cos(lat * Math.PI / 180), q = points.map(([x, y]) => [x * k, -y]);
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = HEIGHT / (y1 - y0);
  return ([x, y]) => [Math.round((x * k - (x0 + x1) / 2) * s * 10), Math.round((-y - (y0 + y1) / 2) * s * 10)];
};

// ---- Rail: the national stations, the unique station-to-station links, and the 32 surveyed stations.
const stations = json(railDir, 'stations.geojson').features, lines = json(railDir, 'lines.geojson').features;
const surveyed = new Map(json(railDir, 'rail_ayalon_2021_2025/campaign-stations_geo.geojson').features.map(f => [f.properties.station_id, f.properties]));
const near = c => stations.reduce((best, f, i) => { const [x, y] = f.geometry.coordinates, d = (x - c[0]) ** 2 + (y - c[1]) ** 2; return d < best.d ? { d, i } : best; }, { d: 1e9, i: -1 }).i;
const hops = new Map();
for (const f of lines) { const ids = f.geometry.coordinates.map(near); ids.slice(1).forEach((b, k) => { const a = ids[k]; if (a !== b) hops.set([a, b].sort((x, y) => x - y).join(), (hops.get([a, b].sort((x, y) => x - y).join()) ?? 0) + 1); }); }
// An express train skips stations; its straight hop would cut the corner, so it is left out when the stopping trains cover the same stretch.
const links = [...hops.keys()].map(k => k.split(',').map(Number)), next = stations.map(() => []); links.forEach(([a, b]) => { next[a].push(b); next[b].push(a); });
const span = (a, b) => { const p = stations[a].geometry.coordinates, q = stations[b].geometry.coordinates; return Math.hypot((p[0] - q[0]) * .85, p[1] - q[1]); };
const covered = (from, to) => { const limit = span(from, to) * 1.32, best = new Map([[from, 0]]), queue = [from]; while (queue.length) { const at = queue.shift(); for (const n of next[at]) { if ((at === from && n === to) || (at === to && n === from)) continue; const d = best.get(at) + span(at, n); if (d <= limit && d < (best.get(n) ?? 1e9)) { best.set(n, d); queue.push(n); } } } return best.has(to); };
links.sort((x, y) => span(...y) - span(...x)); const kept = [];
for (const [a, b] of links) { if (covered(a, b)) { next[a].splice(next[a].indexOf(b), 1); next[b].splice(next[b].indexOf(a), 1); } else kept.push([a, b]); }
// Stations the line table does not reach (the valley line and the fast line to Jerusalem) have nothing to stand on here.
const reached = [...new Set(kept.flat())].sort((a, b) => a - b), index = new Map(reached.map((n, i) => [n, i]));
const spot = frame(reached.map(n => stations[n].geometry.coordinates), 31.9);
const rail = {
  links: kept.flat().map(n => index.get(n)),
  stations: reached.map(n => stations[n]).map(f => { const s = surveyed.get(f.properties.station_id); return [...spot(f.geometry.coordinates), s?.boardings ?? 0, f.properties.name_en, f.properties.name_he, s?.survey_date?.slice(0, 4) ?? '']; }),
};

// ---- Bus: every surveyed route in the Tel Aviv area, laid on one shared street graph.
const SURVEY = 'tlvm/tlvm_all_2020_2025', BOX = [34.735, 31.985, 34.925, 32.195];
const routes = json(busDir, SURVEY, 'routes.geojson').features, profile = json(busDir, SURVEY, 'route_profiles.json'), stops = new Map(json(busDir, SURVEY, 'stops.geojson').features.map(f => [f.properties.station_id, f.geometry?.coordinates]));
const col = Object.fromEntries(profile.columns.map((c, i) => [c, i])), KX = 111320 * Math.cos(32.09 * Math.PI / 180), KY = 110900, metres = ([x, y]) => [(x - BOX[0]) * KX, (y - BOX[1]) * KY];
const STEP = 45, SNAP = 32, CELL = 40, nodes = [], grid = new Map(), edges = new Map();
const node = ([x, y]) => {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); let best = -1, d = SNAP * SNAP;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const n of grid.get(`${cx + i},${cy + j}`) ?? []) { const e = (nodes[n][0] - x) ** 2 + (nodes[n][1] - y) ** 2; if (e < d) { d = e; best = n; } }
  if (best < 0) { best = nodes.push([x, y]) - 1; const k = `${cx},${cy}`; grid.has(k) ? grid.get(k).push(best) : grid.set(k, [best]); }
  return best;
};
for (const f of routes) {
  const load = profile.routes[f.properties.route_id]; if (!load) continue;
  for (const raw of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates) {
    const line = raw.map(metres), at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    // Where along the route each stop is, moving forward only.
    let from = 0; const marks = [];
    for (const row of load) { const c = stops.get(row[col.station_id]); if (!c) continue; const [x, y] = metres(c); let best = 1e12, where = from; for (let i = from; i < line.length; i++) { const d = (line[i][0] - x) ** 2 + (line[i][1] - y) ** 2; if (d < best) { best = d; where = i; } if (at[i] - at[from] > 6000) break; } if (best < 250 ** 2) { from = where; marks.push([at[where], row[col.through_pass]]); } }
    let k = -1, last = -1;
    for (let d = 0, i = 0; d <= at.at(-1); d += STEP) {
      while (i < line.length - 2 && at[i + 1] < d) i++;
      const u = (d - at[i]) / Math.max(1e-6, at[i + 1] - at[i]), n = node([line[i][0] + (line[i + 1][0] - line[i][0]) * u, line[i][1] + (line[i + 1][1] - line[i][1]) * u]);
      while (k < marks.length - 1 && marks[k + 1][0] <= d) k++;
      if (last >= 0 && n !== last && k >= 0) { const key = last < n ? `${last},${n}` : `${n},${last}`; edges.set(key, (edges.get(key) ?? 0) + marks[k][1]); }
      last = n;
    }
  }
}
const W = (BOX[2] - BOX[0]) * KX, H = (BOX[3] - BOX[1]) * KY, S = HEIGHT / H, inside = ([x, y]) => x > 0 && x < W && y > 0 && y < H;
// Straight runs of equal load become one wall, which keeps the file small.
let list = [...edges].map(([k, v]) => ({ e: k.split(',').map(Number), v })).filter(({ e }) => e.every(n => inside(nodes[n])));
const degree = new Map(); list.forEach((l, i) => l.e.forEach(n => (degree.get(n) ?? degree.set(n, new Set()).get(n)).add(i)));
for (const [n, set] of degree) {
  if (set.size !== 2) continue; const [i, j] = [...set], p = list[i], q = list[j]; if (!p || !q || i === j) continue;
  const a = p.e.find(x => x !== n), b = q.e.find(x => x !== n); if (a === undefined || b === undefined || a === b) continue;
  const A = nodes[a], N = nodes[n], B = nodes[b], l1 = Math.hypot(N[0] - A[0], N[1] - A[1]), l2 = Math.hypot(B[0] - N[0], B[1] - N[1]), cos = ((N[0] - A[0]) * (B[0] - N[0]) + (N[1] - A[1]) * (B[1] - N[1])) / (l1 * l2);
  if (cos < .985 || Math.abs(p.v - q.v) > .22 * Math.max(p.v, q.v) || l1 + l2 > 420) continue;
  list[i] = { e: [a, b], v: (p.v * l1 + q.v * l2) / (l1 + l2) }; list[j] = null; degree.get(b).delete(j); degree.get(b).add(i); set.clear();
}
list = list.filter(l => l && l.v >= 40).sort((a, b) => b.v - a.v);
const peak = list[Math.floor(list.length * .002)].v, place = n => [Math.round((nodes[n][0] - W / 2) * S * 10), Math.round((H / 2 - nodes[n][1]) * S * 10)];
const bus = { peak: Math.round(peak), links: list.flatMap(({ e, v }) => [...place(e[0]), ...place(e[1]), Math.round(99 * Math.sqrt(Math.min(1, v / peak)))]) };
const text = JSON.stringify({ rail, bus }); writeFileSync('public/transit.json', text);

// ---- Globe: land as dots, sampled from the land mask that ships with cobe (MIT), and the cities of the talks.
const png = Buffer.from(readFileSync(cobe, 'utf8').match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/)[1], 'base64'), { data, info } = await sharp(png).flatten({ background: '#000' }).greyscale().raw().toBuffer({ resolveWithObject: true });
const DOTS = 15000, land = [], golden = Math.PI * (3 - Math.sqrt(5));
for (let i = 0; i < DOTS; i++) { const y = 1 - (i + .5) / DOTS * 2, lon = ((i * golden) % (2 * Math.PI)) - Math.PI, lat = Math.asin(y); const px = Math.min(info.width - 1, Math.floor((lon / (2 * Math.PI) + .5) * info.width)), py = Math.min(info.height - 1, Math.floor((.5 - lat / Math.PI) * info.height)); if (data[(py * info.width + px) * info.channels] > 127) land.push(i); }
// Stored as the gaps between land dots.
const gaps = land.map((n, i) => (n - (i ? land[i - 1] : 0)).toString(36)).join(' ');
const CITIES = [[32.08, 34.78], [31.77, 35.22], [41.88, -87.63], [1.35, 103.82], [48.14, 11.58], [45.76, 4.84], [59.33, 18.07], [52.23, 21.01], [41.15, -8.61], [50.88, 4.7], [51.51, -.13], [53.48, -2.24], [54.69, 25.28], [34.71, 33.02], [28.54, -81.38], [52.52, 13.4]];
writeFileSync('src/data/globe.json', JSON.stringify({ dots: DOTS, land: gaps, cities: CITIES }));
console.log({ rail: { stations: stations.length, surveyed: rail.stations.filter(s => s[2]).length, boardings: [...surveyed.values()].reduce((n, s) => n + s.boardings, 0), hops: hops.size, kept: kept.length }, bus: { routes: routes.length, nodes: nodes.length, edges: edges.size, walls: list.length, peak }, kb: Math.round(text.length / 1024), land: land.length });

"""Data for the 3D project scenes and the knowledge-base scene.
   python scripts/living/build-scenes.py <dev root>      (reads the source projects, never writes to them)
Writes public/scenes.json: only geometry, scores and totals. No names, no document text."""
import glob, json, math, os, re, sqlite3, sys
root = sys.argv[1]
view = root + '/eshed/projects/validation-viewer/frontend/public/data/'
load = lambda p: json.load(open(view + p, encoding='utf8'))['features']

def simplify(p, tol):
    if len(p) < 3: return p
    (ax, ay), (bx, by) = p[0], p[-1]; dx, dy = bx - ax, by - ay; n = math.hypot(dx, dy) or 1e-9
    d = [abs((x - ax) * dy - (y - ay) * dx) / n if n > 1e-8 else math.hypot(x - ax, y - ay) for x, y in p]
    i = max(range(len(p)), key=d.__getitem__)
    return [p[0], p[-1]] if d[i] < tol else simplify(p[:i + 1], tol)[:-1] + simplify(p[i:], tol)
def lines(f):
    g = f['geometry']; return [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']

def network(groups, box=None, size=1800, tol=2.2):
    """groups: [(features, value fn)] -> flat [x1,y1,x2,y2,value]*; units: the longer side spans `size` tenths."""
    raw = [([(c[0], c[1]) for c in l], v(f['properties'])) for fs, v in groups for f in fs for l in lines(f)]
    k = math.cos(math.radians(raw[0][0][0][1]))
    raw = [([(x * k, -y) for x, y in p], v) for p, v in raw]
    xs = sorted(x for p, _ in raw for x, _ in p); ys = sorted(y for p, _ in raw for _, y in p)
    q = lambda a, f: a[int(f * (len(a) - 1))]
    lo, hi = box or (0, 1); x0, x1, y0, y1 = q(xs, lo), q(xs, hi), q(ys, lo), q(ys, hi)
    s = size / max(x1 - x0, y1 - y0); out = []
    for p, v in raw:
        if not all(x0 <= x <= x1 and y0 <= y <= y1 for x, y in p): continue
        p = simplify([((x - (x0 + x1) / 2) * s, (y - (y0 + y1) / 2) * s) for x, y in p], tol)
        for a, b in zip(p, p[1:]):
            if math.hypot(b[0] - a[0], b[1] - a[1]) > 1: out += [round(a[0]), round(a[1]), round(b[0]), round(b[1]), v]
    return out

base, rej = load('google/tlvm/basemap.geojson'), load('google/tlvm/rejected.geojson')
google = network([(base, lambda p: 1), (rej, lambda p: 0)], (.1, .9))
links = load('counts/haifa/all_links.geojson')
counts = network([(links, lambda p: round(float(p['cent_q'] or 0) * 99) + (100 if p['selected'] else 0))], (.07, .93))
# Table ids only: the match rates in the app and in its reports are different measures, so none is published.
tables = [os.path.basename(d)[6:].replace('_', '.') for d in sorted(glob.glob(root + '/ayalon/projects/beer-sheva-out-control/tables/table_*'))]
db = sqlite3.connect(f'file:{root}/eshed/projects/ai-docs/data/binat.db?mode=ro', uri=True)
docs = sorted((n for n, in db.execute("select count(*) from pages p join corpus_documents c on c.doc_id=p.doc_id join corpora k on k.id=c.corpus_id where k.slug='pt' group by p.doc_id")), reverse=True)
stats = {'matched': len(base), 'rejected': len(rej), 'links': len(links), 'selected': sum(bool(f['properties']['selected']) for f in links)}
json.dump({'google': google, 'counts': counts, 'tables': tables, 'docs': docs, 'stats': stats}, open('public/scenes.json', 'w'), separators=(',', ':'))
print(stats, {k: len(v) // 5 for k, v in (('google', google), ('counts', counts))}, len(docs), sum(docs), tables, os.path.getsize('public/scenes.json'))

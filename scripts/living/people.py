"""The four passengers: public/ride-people.json, ride-people.webp (what they wear) and ride-people-n.webp (its relief).
   python scripts/living/people.py            models every pose at once, each in its own Blender, then packs them
   python scripts/living/people.py pack       only packs what is in .audit/people
Each of them is modelled finely first: the clothes fall over the body in a cloth simulation, seams, knit and faces are pressed
into the surface, and Cycles works out how much light reaches every fold. All of that is then baked into one picture, and the
page draws a light copy that wears it. The relief picture keeps x and y of the normal in red and green, and in blue which
parts take the passenger's own colour. Metres; they face -y (+z after export)."""
import json, math, os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = os.path.join(ROOT, '.audit', 'people'); TILE = 512; POSES = ('sit', 'call', 'stand')

def pack():
    import base64
    from PIL import Image
    b64 = lambda a: base64.b64encode(a.tobytes()).decode(); out = {}; W, H = TILE * 4, TILE * 3; tone, relief = np.zeros((H, W, 3), 'u1'), np.zeros((H, W, 3), 'u1')
    for c, who in enumerate('abcd'):
        data = {k: v for q in POSES for k, v in np.load(f'{OUT}/{who}{q}.npz').items()}
        if data:
            for r, pose in enumerate(POSES):
                tone[r * TILE:(r + 1) * TILE, c * TILE:(c + 1) * TILE] = data[f'{pose}-tone'][::-1]; relief[r * TILE:(r + 1) * TILE, c * TILE:(c + 1) * TILE] = data[f'{pose}-relief'][::-1]
            for name, r in (('sit', 0), ('ride', 0), ('call', 1), ('stand', 2)):
                uv = data[f'{name}-uv']; u = np.stack([(uv[:, 0] + c) / 4, 1 - (r + 1 - uv[:, 1]) / 3], 1)
                out[f'{name}-{who}'] = {'p': b64(np.round(data[f'{name}-p'] * 2000).astype('<i2')), 'n': b64(np.round(data[f'{name}-n'] * 127).astype('i1')), 'u': b64(np.round(np.clip(u, 0, 1) * 65535).astype('<u2')), 'i': b64(data[f'{name}-i'].astype('<u2'))}; print(name, who, len(data[f'{name}-i']) // 3, 'triangles', len(uv), 'vertices')
    json.dump(out, open(f'{ROOT}/public/ride-people.json', 'w'), separators=(',', ':'))
    for name, a, q in (('ride-people', tone, 82), ('ride-people-n', relief, 80)):
        full = Image.fromarray(a); full.save(f'{ROOT}/public/{name}.webp', quality=q, method=6); full.resize((W // 2, H // 2), Image.LANCZOS).save(f'{ROOT}/public/{name}-sm.webp', quality=q, method=6); print(name, os.path.getsize(f'{ROOT}/public/{name}.webp') // 1024, 'kB')

if __name__ == '__main__' and 'bpy' not in sys.modules and not any('blender' in a.lower() for a in sys.argv[:1]):
    if 'pack' not in sys.argv:
        os.makedirs(OUT, exist_ok=True); blender = os.environ.get('BLENDER', 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'); every = [w + q for w in 'abcd' for q in POSES]; logs = {w: open(f'{OUT}/{w}.log', 'w') for w in every}
        jobs = {w: subprocess.Popen([blender, '-b', '-t', '3', '-P', os.path.abspath(__file__), '--', w[0], w[1:], *sys.argv[1:]], stdout=logs[w], stderr=subprocess.STDOUT) for w in every}
        for w, job in jobs.items():
            job.wait(); text = open(f'{OUT}/{w}.log', errors='replace').read()
            if 'finished' not in text: sys.exit(f'{w}: ' + text[-2500:])
    pack()
    sys.exit()

sys.path.insert(0, HERE)
import bpy, bmesh
from mathutils import Matrix, Vector
from shapes import Shape, outline, PLAIN, TINT
args = sys.argv[sys.argv.index('--') + 1:]; who, only = args[0], args[1]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pr.devices]; sc.cycles.device = 'GPU'
INK, WHITE = np.array((.012, .016, .02)), np.array((.86, .88, .89))

# ---------------------------------------------------------------- tools
def points(ob, normal=False): a = np.empty(len(ob.data.vertices) * 3, 'f4'); (ob.data.vertex_normals if normal else ob.data.vertices).foreach_get('vector' if normal else 'co', a); return a.reshape(-1, 3)
def move(ob, v): ob.data.vertices.foreach_set('co', np.asarray(v, 'f4').ravel()); ob.data.update()
def apply(ob, kind, **how):
    bpy.context.view_layer.objects.active = ob; m = ob.modifiers.new('m', kind); [setattr(m, k, v) for k, v in how.items()]; bpy.ops.object.modifier_apply(modifier='m'); return ob
def melt(shape, name, voxel, smooth=3):
    """Fuses a pile of parts into one skin."""
    ob = shape.make(name, 60); apply(ob, 'REMESH', mode='VOXEL', voxel_size=voxel); smooth and apply(ob, 'SMOOTH', factor=.5, iterations=smooth); [ob.data.color_attributes.remove(c) for c in list(ob.data.color_attributes)]; ob.data.polygons.foreach_set('use_smooth', np.ones(len(ob.data.polygons), bool)); return ob
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
band = lambda x, middle, half, soft=.0015: 1 - step(half, half + soft, np.abs(x - middle))
mix = lambda a, b, t: a + (np.asarray(b) - a) * np.asarray(t)[..., None]
def noise(p, size, seed=0):
    """Smooth lumps about `size` across, from -1 to 1."""
    r = np.random.default_rng(seed); out = 0
    for i in range(10): d = r.normal(size=3); d *= r.uniform(.7, 1.5) / np.linalg.norm(d) / size * 2 * math.pi / 2; out = out + np.sin(p @ d + r.uniform(0, 6.28))
    return out / 4.5
def drape(ob, pinned, grow, inset=.011, frames=24, bend=.6, weight=1.):
    """Lets the cloth hang: it is cut a little larger than the body under it, and held where `pinned` is 1. Its flat shape stays in `rest`."""
    v, n = points(ob), points(ob, True); ob.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', v.ravel())
    body = ob.copy(); body.data = ob.data.copy(); sc.collection.objects.link(body); move(body, v - n * inset); body.modifiers.new('c', 'COLLISION'); body.collision.thickness_outer = .003; body.collision.cloth_friction = 12
    g = ob.vertex_groups.new(name='pin')
    for level in range(1, 11): at = np.nonzero(np.round(pinned * 10) == level)[0]; len(at) and g.add(at.tolist(), level / 10, 'REPLACE')
    m = ob.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 4; s.mass = .25; s.air_damping = 2.5; s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 6; s.bending_stiffness = bend; s.shrink_min = -grow; s.vertex_group_mass = 'pin'; s.effector_weights.gravity = weight; m.collision_settings.distance_min = .003; m.collision_settings.collision_quality = 2; m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .003; m.point_cache.frame_end = frames
    m = ob.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1
    for f in range(1, frames + 1): sc.frame_set(f)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = me; bpy.data.objects.remove(body); sc.frame_set(1); a = np.empty(len(me.vertices) * 3, 'f4'); me.attributes['rest'].data.foreach_get('vector', a); return a.reshape(-1, 3)
def paint(ob, colour, mask=0., relief=None, skin=False):
    """Presses the relief in, and gives every point its colour; `mask` 1 where the passenger's own colour goes."""
    n = len(ob.data.vertices); colour = np.broadcast_to(np.asarray(colour, float), (n, 3)); mask = np.broadcast_to(np.asarray(mask, float), (n,))
    if relief is not None: move(ob, points(ob) + points(ob, True) * relief[:, None]); colour = colour * np.clip(1 + relief * 60, .72, 1.12)[:, None]      # dirt and shade gather in what is pressed in
    a = np.empty(len(ob.data.loops), 'i4'); ob.data.loops.foreach_get('vertex_index', a); full = np.concatenate([np.clip(colour, 0, 1), mask[:, None]], 1)[a]; ob.data.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', full.astype('f4').ravel()); ob['skin'] = float(skin); return ob
def strip(shape, pts, half, thick, colour, axis):
    """A flat band through the points, lying against a body whose middle line is x = 0, y = axis(z)."""
    P_ = [np.array(q) for q in pts]; path = [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip([P_[0], *P_], P_, P_[1:], [*P_[2:], P_[-1]]) for t in np.linspace(0, 1, 6, endpoint=False)] + [P_[-1]]; rings = []
    for i, q in enumerate(path): d = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]; d /= np.linalg.norm(d); n = np.array((q[0] * .6, q[1] - axis(q[2]), max(0, q[2] - axis(None)) * 2.2)); n -= d * (n @ d); n /= np.linalg.norm(n); s = np.cross(d, n); rings.append([tuple(q + s * a * half + n * b * thick) for a, b in ((-1, 0), (-.92, 1), (0, 1.15), (.92, 1), (1, 0), (.92, -1), (0, -1), (-.92, -1))])
    shape.rings(rings, colour)
def slab(shape, quad, lift, colour): q = [np.array(a) for a in quad]; shape.add(q + [a + np.array(lift) for a in q], [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], colour)
def simple(shape, name, smooth=40):
    """A part whose faces have one colour each."""
    ob = shape.make(name, smooth); n = len(ob.data.loops); a = np.empty(n * 4, 'f4'); old = ob.data.color_attributes[0]; old.data.foreach_get('color', a); a = a.reshape(-1, 4); a[:, 3] = np.abs(a[:, 3] - TINT) < .1; ob.data.color_attributes.remove(old); ob.data.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', a.ravel()); ob['skin'] = 0.; return ob
def along(p, path):
    """For each point: how far it is from a bent line, and how far along it (0 to 1)."""
    path = np.array([tuple(q) for q in path]); d = np.diff(path, axis=0); long = np.linalg.norm(d, axis=1); start = np.concatenate([[0], np.cumsum(long)]); best, where = np.full(len(p), 9.), np.zeros(len(p))
    for i in range(len(d)): t = np.clip(((p - path[i]) @ d[i]) / long[i] ** 2, 0, 1); r = np.linalg.norm(p - path[i] - t[:, None] * d[i], axis=1); near = r < best; best[near] = r[near]; where[near] = (start[i] + t[near] * long[i]) / start[-1]
    return best, where
def around(p, path, turns):
    """Ribs that run along a sleeve or a leg: a wave round its axis."""
    path = np.array([tuple(q) for q in path]); d = path[-1] - path[0]; d = d / np.linalg.norm(d); s = np.cross(d, (0, 0, 1.) if abs(d[2]) < .8 else (0, 1., 0)); s /= np.linalg.norm(s); u = np.cross(d, s); q = p - path[-1]; return np.sin(np.arctan2(q @ u, q @ s) * turns)

# ---------------------------------------------------------------- a person
def person(pose, look):
    """Returns the parts, finely modelled: (object, triangles in the page's copy, how much of the picture it gets)."""
    skin, haircolor, legs = (np.array(look[k]) for k in ('skin', 'hair', 'legs')); wear, hair, woman, sit = look['wear'], look['cut'], look.get('woman'), pose == 'sit'
    up = .48 if sit else .9; lean = .13 if sit else 0; parts = []; DEEP = WHITE * .6; keep = lambda ob, triangles, share=1.: parts.append((ob, triangles, share))
    at = lambda x, y, z: (x, y + lean * z / .6 * .5, z + up)     # points measured from the hips
    def own(p): z = p[:, 2] - up; return p[:, 0], p[:, 1] - lean * z / .6 * .5, z
    wide, waist, hip = (.16, .122, .148) if woman else (.188, .152, .15); slim = .9 if woman else 1.; long = wear == 'coat'; hem = 0. if sit else -.2 if long else -.075
    rows = [(hem, hip + (.045 if long and not sit else .014), .15 if long and not sit else .124), *([] if sit else [(-.03, hip + .012, .122)]), (.05, (hip + waist) / 2 + .01, .114), (.15, waist + .002, .104), (.27, waist + .026, .114), (.37, wide * .98, .121), (.43, wide * 1.0, .112), (.47, wide * .93, .1), (.5, wide * .74, .088), (.525, wide * .5, .076), (.55, .068, .066), (.572, .061, .062)]
    # Where each arm goes: shoulder, elbow, wrist, and which way the palm looks.
    S = lambda x: at(x * wide * .87, .004, .432); arms = {}
    for x in (-1, 1): arms[x] = ([S(x), at(x * (wide + .037), .03, .3), at(x * (wide + .03), -.035, .185), at(x * .13, -.215, .145)], (0, 0, 1), .25) if sit else ([S(x), at(x * (wide + .018), .02, .3), at(x * (wide + .03), .008, .15), at(x * (wide + .024), -.05, .005)], (x, 0, 0), .5)
    if pose == 'call': arms[1] = ([S(1), at(.262, -.03, .53), at(.3, -.05, .66), at(.272, -.085, .83)], (0, 1, 0), .1)
    if sit and who == 'b': arms[1] = ([S(1), at(.235, .02, .29), at(.215, -.07, .19), at(.075, -.225, .275)], (-.2, .75, .6), .7)      # looks at her phone
    if sit and who == 'c': arms[1] = ([S(1), at(.235, .03, .29), at(.215, -.055, .18), at(.1, -.195, .165)], (.3, .2, 1), .5); arms[-1] = ([S(-1), at(-.235, .03, .29), at(-.215, -.055, .18), at(-.1, -.195, .165)], (-.3, .2, 1), .5)
    if sit and who == 'd': arms[-1] = ([S(-1), at(-.235, .04, .32), at(-.262, -.02, .22), at(-.285, -.19, .215)], (0, 0, 1), .3); arms[1] = ([S(1), at(.24, .03, .3), at(.225, -.065, .195), at(.13, -.24, .24)], (-1, 0, 0), .8)      # an arm on the rest, a cup in the other hand

    # The top: a body with sloping shoulders and sleeves, left to hang.
    c = Shape(); c.rings([[at(*p) for p in outline(d, w, z, 40, 2.35)] for z, w, d in rows], WHITE, TINT); paths = {}
    for x, (arm, n_, curl) in arms.items():
        a = [Vector(p) for p in arm]; mid = (a[0] + a[1]) / 2 + Vector((x * .006, 0, 0)); paths[x] = path = [a[0], mid, a[1], (a[1] + a[2]) / 2, a[2], a[3]]; c.tube(path, [r * slim * (.94 if sit else 1) for r in (.052, .053, .05, .05, .045, .037)], WHITE, TINT, 20, True, 4)
    top = melt(c, 'top', .0075, 5); v = points(top); X, Y, Z = own(v)
    def sleeve_(v):
        X, Y, Z = own(v); d = [along(v, paths[s]) for s in (-1, 1)]; side = np.where(d[1][0] < d[0][0], 1, 0); t = np.where(side == 1, d[1][1], d[0][1]); near = np.minimum(d[0][0], d[1][0])
        zs, ws, ds = np.array(rows).T; e = (np.abs(X) / np.interp(Z, zs, ws, right=.01)) ** 2.35 + (np.abs(Y) / np.interp(Z, zs, ds, right=.01)) ** 2.35; return (e > 1.1) & (near < .085) & (t > .06), t, side
    sleeve, t, _ = sleeve_(v); hold = np.maximum(step(.515, .54, Z) * (~sleeve), np.where(sleeve, step(.9, .97, t), step(hem + .035, hem + .012, Z)))
    hold = np.maximum(hold, .1 * (~sleeve) * step(.36, .46, Z)); v = drape(top, hold, .085 if wear != 'knit' else .065, bend=.5 if wear in ('hoodie', 'bomber') else .9); X, Y, Z = own(v); sleeve, t, side = sleeve_(v)
    front, body = step(-.01, -.035, Y) * ~sleeve, (~sleeve).astype(float); tone = np.tile(WHITE, (len(v), 1)); own_, D = np.ones(len(v)), np.zeros(len(v)); ax = np.abs(X); turn = np.arctan2(Y * 1.4, X)
    tone = tone * (1 + .035 * noise(v, .09, 3))[:, None]; cuff = np.where(sleeve, step(.885, .895, t), 0); hem_ = body * step(hem + .05, hem + .045, Z); rib = np.where(side == 1, around(v, paths[1][-2:], 22), around(v, paths[-1][-2:], 22))
    def groove(where, deep=.0022, dark=.68):       # a seam
        nonlocal D, tone; D = D - deep * where; tone = tone * (1 - (1 - dark) * where)[:, None]
    def cloth(where, colour, tinted=0., lift=0.):
        nonlocal tone, own_, D; tone = mix(tone, colour, where); own_ = own_ + (tinted - own_) * where; D = D + lift * where
    groove(body * band(Z, .425 - .35 * np.maximum(0, ax - wide * .75), .001, .003) * step(wide * .7, wide * .8, ax) * (Y > 0), .001); groove(body * band(X, 0, .0008, .003) * (Y > .02) * (wear in ('coat', 'bomber')), .0016)
    groove(np.where(sleeve, band(t, .075, .004, .012), 0), .0024, .74)        # where the sleeve is set in
    if wear != 'coat':
        for part, wave in ((cuff, rib), (hem_, np.sin(turn * 74))): cloth(part, DEEP, 1.); D += part * (.0014 * wave - .001); tone *= (1 + part * .16 * wave)[:, None]
        groove(np.where(sleeve, band(t, .885, .003, .006), body * band(Z, hem + .048, .001, .003)), .0024)
    cream = np.array((.84, .79, .7))
    if wear == 'hoodie':
        neck = front * step(-.002, .003, Z - .49 - ax * 1.0); cloth(neck, (.8, .81, .81), 0, -.003); groove(band(Z - .49 - ax * 1.0, 0, .001, .003) * front * (Z > .47))
        zip_ = front * band(X, 0, .0045) * (Z < .49); cloth(zip_, (.5, .53, .55), 0, .0012); D += zip_ * .0012 * np.sin(Z * 700); [groove(front * band(ax, .013, .0008, .0025) * (Z < .49), .0018) for _ in (0,)]
        pocket = front * step(.028, .031, ax) * step(.0, .003, .125 - np.maximum(0, ax - .062) * 1.3 - Z) * step(.117, .114, ax) * step(hem + .05, hem + .054, Z); edge = pocket * (1 - step(.004, .008, np.minimum.reduce([ax - .029, .125 - np.maximum(0, ax - .062) * 1.3 - Z, .117 - ax]))); D += pocket * .0032; groove(edge * .6, .0012, .72)
        for s_, end in ((-1, .33), (1, .35)): cord = front * band(X, s_ * (.03 + .004 * np.sin(Z * 40)), .0028, .002) * (Z > end) * (Z < .52); cloth(cord, (.88, .88, .85), 0, .0042); cloth(front * band(X, s_ * (.03 + .004 * np.sin(Z * 40)), .0034, .0015) * band(Z, end, .008), (.6, .62, .62), 0, .004)
    if wear == 'coat':
        low_ = hem; open_ = .034 + .02 * step(.2, .53, Z) + .01 * step(.1, hem, Z); gap = front * step(open_ + .001, open_ - .001, ax); knit = .0014 * np.sin(X * 520) * (1 + .3 * np.sin(Z * 420)); cloth(gap, cream, 0, -.0045); D += gap * knit; tone *= (1 + gap * knit * 60)[:, None]
        roll = np.interp(Z, [.24, .36, .43, .455, .47, .56], [.035, .066, .088, .092, .07, .066]); lapel = front * step(open_ - .001, open_ + .001, ax) * step(roll + .001, roll - .001, ax) * (Z > .245); notch = band(Z + ax * .25, .468, .002, .002) * (ax > .068); cloth(lapel * (1 - notch), WHITE * .8, 1., .0046); groove(front * band(ax, roll, .0008, .003) * (Z > .245) * (Z < .5), .002, .6); groove(front * band(ax, open_ + .0015, .001, .003), .001, .62)
        for z in (.2, .09): r = np.hypot(X - .052, Z - z); cloth(front * step(.0085, .007, r), (.13, .075, .04), 0, .003); cloth(front * step(.0022, .0014, np.abs(np.hypot(X - .052, Z - z) - .0025)), (.05, .03, .02))
        flap = front * band(ax, .112, .036, .002) * band(Z - (ax - .112) * .12, .035, .018, .002); D += flap * .003; groove(front * band(ax, .112, .038, .002) * band(Z - (ax - .112) * .12, .016, .0012, .003), .002, .5)
        chain = np.hypot(X, (Z - .505) * 1.0) - .05; cloth(front * (np.abs(chain) < .0024) * (Z < .5), (.8, .55, .18), 0, .001); groove(np.where(sleeve, band(t, .87, .004, .006), 0), .002)
    if wear == 'knit':
        cable = np.sin(X * 190) * (1 - .0) ; row = np.sin(Z * 330 + 1.2 * np.sin(X * 380)); wave = np.where(sleeve, .7 * np.where(side == 1, around(v, paths[1][:3], 24), around(v, paths[-1][:3], 24)) , .55 * cable + .45 * row) * (1 - np.maximum(cuff, hem_)); D += .0013 * wave; tone *= (1 + .1 * wave)[:, None]
        twist = front * band(X, .055, .013, .004) * (Z > hem + .05) * (Z < .47); D += twist * (.0022 + .0016 * np.sin(Z * 130 + np.sign(X - .055) * 1.4))
    if wear == 'bomber':
        open_ = .03 + .014 * step(.15, .5, Z); gap = front * step(open_ + .001, open_ - .001, ax); cloth(gap, (.78, .79, .79), 0, -.0045); groove(gap * band(Z, .515 + ax * ax * 9, .004, .003), .001, .85); teeth = front * band(ax, open_ + .004, .003); cloth(teeth, (.35, .37, .38), 0, .001); D += teeth * .0012 * np.sin(Z * 650); groove(front * band(ax, open_ + .014, .0008, .0025), .0016)
        welt = front * band(ax - (Z - .07) * .35, .088, .0045, .002) * band(Z, .07, .045, .002); cloth(welt, DEEP, 1., .0016); groove(front * band(ax - (Z - .07) * .35, .0945, .001, .0025) * band(Z, .07, .045, .002), .002)
        for z in (.7,): groove(np.where(sleeve, band(t, .36, .003, .005) * (side == 0), 0), .0014)
    keep(paint(top, tone, own_, D), 950, 1.)

    # What stands off it: a hood, a scarf, headphones, a collar.
    collar = lambda r, z, k, tilt, name, colour, mask, relief=None: (lambda ob: paint(ob, colour, mask, None if relief is None else relief(points(ob))))(melt((lambda s: (s.tube([at(math.cos(a) * .06 * k, math.sin(a) * .063 * k - .002, z + tilt * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 17)], [r] * 17, (1, 1, 1), n=12, steps=2), s)[1])(Shape()), name, .0045, 3))
    if wear == 'hoodie':
        k = Shape(); k.tube([at(math.cos(a) * .096, .034 + math.sin(a) * .064, .53 - .024 * math.sin(a)) for a in np.linspace(-.45, math.pi + .45, 13)], [.012, .024, .033, .039, .043, .046, .047, .046, .043, .039, .033, .024, .012], WHITE, TINT, 16, steps=2); k.ball(at(0, .125, .475), (.085, .035, .06), WHITE, TINT); ob = melt(k, 'hood', .0055, 4); p = points(ob); keep(paint(ob, WHITE, 1., .004 * noise(p * (1, 1, 1.6), .06, 5) + .0016 * noise(p, .025, 6)), 160); keep(collar(.0145, .556, 1.1, .014, 'neck', WHITE * .85, 1.), 70)
    if wear == 'coat': keep(collar(.0135, .568, 1.12, .016, 'neck', WHITE * .8, 1.), 80)
    if wear == 'bomber':
        keep(collar(.016, .558, 1.08, .014, 'neck', DEEP, 1., lambda p: .0012 * np.sin(np.arctan2(p[:, 1] - .02, p[:, 0]) * 40)), 80); k = Shape()
        for x in (-1, 1): k.ball(at(x * .078, -.052, .53), (.022, .03, .031), INK * 2, PLAIN, 18, 12); k.ball(at(x * .096, -.058, .53), (.006, .021, .022), (.5, .52, .53), PLAIN, 16, 8)
        k.tube([at(math.cos(a) * .086, -.045 + math.sin(a) * .118, .54 + .012 * math.sin(a)) for a in np.linspace(0, math.pi, 11)], [.008] * 11, INK * 2, PLAIN, 10, steps=2); keep(simple(k, 'phones'), 190)
    if wear == 'knit':
        k = Shape()
        for z, r_, w_, tilt in ((.548, .025, 1.14, .02), (.578, .021, 1.0, .008)): k.tube([at(math.cos(a) * .062 * w_, math.sin(a) * .066 * w_ - .004, z + tilt * math.sin(a + .5)) for a in np.linspace(0, 2 * math.pi, 17)], [r_] * 17, cream, n=14, steps=2)
        k.tube([at(-.03, -.085, .55), at(-.038, -.118, .5), at(-.042, -.132, .42), at(-.04, -.134, .34), at(-.037, -.128, .275)], [.02, .027, .029, .03, .03], cream, n=14, steps=5); ob = melt(k, 'scarf', .0045, 3); p = points(ob); q = p - np.array(at(-.04, -.13, .4)); hang = step(.51, .49, p[:, 2] - up) * step(.02, -.02, p[:, 1]); axis = at(0, -.121, 0)[1] + lean * (p[:, 2] - up) / .6 * .5
        p[:, 1] = mix(p[:, 1:2], (axis + (p[:, 1] - axis) * .42)[:, None], hang)[:, 0]; move(ob, p); wave = np.where(hang > .5, np.sin(p[:, 0] * 480), np.sin(np.arctan2(p[:, 1] - .01, p[:, 0]) * 9 + p[:, 2] * 260)); fold = noise(p * (1, 1, 2.2), .05, 9); stripe = hang * (band(p[:, 2] - up, .315, .006) + band(p[:, 2] - up, .335, .006)); keep(paint(ob, mix(np.tile(cream, (len(p), 1)), cream * (.55, .5, .45), stripe) * (1 + .07 * wave)[:, None], 0., .001 * wave + .0025 * fold * (1 - hang)), 330)
        k = Shape(); [k.tube([at(-.062 + i * .0085, -.128 + .002 * (i % 2), .262), at(-.063 + i * .0088, -.13, .235)], [.0032, .002], cream, n=6, steps=1) for i in range(7)]; keep(simple(k, 'fringe'), 60)

    # Hands: a palm, four fingers that curl a little, and a thumb.
    hands, extra = Shape(), Shape(); nails = []
    for x, (arm, n_, curl) in arms.items():
        a = [Vector(p) for p in arm]; way = (a[3] - a[2]).normalized(); nrm = Vector(n_); nrm = (nrm - way * nrm.dot(way)).normalized(); across = way.cross(nrm); o = a[3] + way * .012; inward = -1 if across.dot(Vector((0, -1, 0)) if abs(n_[0]) > .5 else Vector((-x, 0, 0))) < 0 else 1; B = slim * .98
        palm = lambda u, v, w: tuple(o + way * u + across * v * B + nrm * w)      # nrm points to the back of the hand
        hands.tube([palm(-.05, 0, 0), palm(-.01, 0, 0), palm(.02, 0, 0)], [.022, .0205, .022], skin, n=14, steps=2); [hands.tube([palm(.01, s_ * .009, 0), palm(.035, s_ * .014, 0), palm(.064, s_ * .017, -.002)], [.017, .0175, .0145], skin, n=12, steps=2) for s_ in (-1, 0, 1)]; hands.ball(palm(.03, inward * .022, -.01), (.016, .016, .016), skin)
        for i, v_ in enumerate((-.0265, -.009, .009, .0262)):
            l = (.05, .062, .066, .057)[i if inward > 0 else 3 - i]; tip = palm(.062 + l * (1 - curl * .35), v_ * (1.45 if curl < .2 else 1.12), -.012 - curl * .048); hands.tube([palm(.055, v_ * .96, -.002), palm(.062 + l * .3, v_ * (1.12 if curl < .2 else 1.06), -.003 - curl * .004), palm(.062 + l * .62, v_ * (1.28 if curl < .2 else 1.1), -.006 - curl * .019), tip], [.0092, .0084, .0078, .0064], skin, n=10, steps=3); nails.append((np.array(tip), np.array(nrm)))
        hands.tube([palm(.01, inward * .02, -.006), palm(.038, inward * .041, -.016), palm(.055, inward * .046, -.021 - curl * .006), palm(.072, inward * .046, -.026 - curl * .012)], [.0145, .0125, .0105, .008], skin, n=10, steps=3)
        if sit and who == 'b' and x == 1 or pose == 'call' and x == 1 and who in 'bd':
            f = lambda u, v, w: tuple(o + way * u + across * v + nrm * (w - .032)); extra.add([f(u, v, w) for w in (-.004, .004) for u, v in ((.02, -.036), (.165, -.036), (.165, .036), (.02, .036))], [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], (.03, .035, .04)); slab(extra, [f(u, v, -.0035) for u, v in ((.026, -.032), (.159, -.032), (.159, .032), (.026, .032))], -nrm * .0015, (.45, .8, .95)); [slab(extra, [f(u, v, -.0045) for u, v in ((a_, b_), (c_, b_), (c_, d_), (a_, d_))], -nrm * .0012, tone_) for a_, b_, c_, d_, tone_ in ((.035, -.026, .085, .026, (.9, .95, .97)), (.092, -.026, .118, .004, (.1, .4, .6)), (.092, .009, .118, .026, (.95, .55, .2)), (.126, -.026, .15, .026, (.82, .9, .94)))]
        if sit and who == 'd' and x == 1:
            m = o + way * .055 - nrm * .034; r = lambda k, z: [(m.x + math.cos(t) * k, m.y + math.sin(t) * k, m.z + z) for t in np.linspace(0, 2 * math.pi, 20, endpoint=False)]; extra.rings([r(.024, -.05), r(.031, .042)], (.86, .84, .8)); extra.rings([r(.028, -.022), r(.0305, .016)], (.5, .3, .17), PLAIN, (False, False)); extra.rings([r(.033, .042), r(.033, .05), r(.027, .054)], (.05, .055, .06), PLAIN)
        if sit and who == 'c' and x == 1:
            y_, z_ = -.25, .165; book = lambda x0, x1, z0, z1, y0, y1, dz: [at(x0, y0, z0), at(x1, y0, z1), at(x1, y1, z1 + dz), at(x0, y1, z0 + dz)]
            for s_ in (-1, 1): lower, upper = book(0, s_ * .1, z_, z_ + .016, y_ - .075, y_ + .075, .05), book(0, s_ * .097, z_ + .012, z_ + .026, y_ - .072, y_ + .072, .05); extra.add(lower + upper, [[0, 1, 2, 3], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6]], (.12, .3, .42)); slab(extra, upper, (0, 0, .001), (.93, .91, .85))
            for s_ in (-1, 1):
                for i in range(8): t_ = .016 + i * .0155; slab(extra, [at(s_ * u, y_ - .072 + v_, z_ + .0124 + u * .144 + v_ * .347) for u, v_ in ((.014, t_), (.085 - .02 * (i % 4 == 3), t_), (.085 - .02 * (i % 4 == 3), t_ + .0045), (.014, t_ + .0045))], (0, 0, .0014), (.45, .45, .44))
    ob = melt(hands, 'hands', .0028, 2); p = points(ob); red = np.zeros(len(p)); nail = np.zeros(len(p))
    for tip, nrm in nails: q = p - tip; red += np.exp(-(np.linalg.norm(q, axis=1) / .013) ** 2); nail = np.maximum(nail, step(.0072, .0058, np.linalg.norm(q - nrm * .005, axis=1)))
    keep(paint(ob, mix(mix(np.tile(skin, (len(p), 1)), skin * (1.06, .8, .74), np.clip(red, 0, 1) * .6), skin * (1.12, 1.02, 1.) + .05, nail * .7) * (1 + .03 * noise(p, .03))[:, None], 0., None, True), 620, 1.35)
    if extra.v: keep(simple(extra, 'extra'), 0, .8)

    # Trousers that fall to the shoe, an ankle and a shoe.
    t = Shape(); t.ball(at(0, .006, -.035), (hip - .004, .112, .1), legs, n=28, m=16); feet, lines, turn_ = [], [], Shape(); loose = look.get('loose', 1.); knees = {'a': (.125, .125), 'b': (.07, .07), 'c': (.085, .085), 'd': (.12, .13)}[who]; tips = {'a': (-.45, -.44), 'b': (-.4, -.44), 'c': (-.45, -.47), 'd': (-.56, -.4)}[who]
    for i, x in enumerate((-1, 1)):
        if sit: k_ = knees[i]; y_ = tips[i]; off = {'b': .05}.get(who, 0); pts = [at(x * .078, .02, .0), at(x * (k_ * .6 + .035), -.2, .05), at(x * k_ + off, -.41, .055), at(x * k_ + off, min(-.44, y_), -.08), at(x * k_ + off * .7, y_, -.345)]; foot = at(x * k_ + off * .7, y_ - .012, -.425)
        else: s_ = x * (.02 if pose == 'call' else .045); pts = [at(x * .08, 0, -.02), at(x * .09, -.018 - s_, -.24), at(x * .092, -.014 - s_, -.44), at(x * .092, .012 - s_, -.62), at(x * .092, .02 - s_, -.785)]; foot = at(x * .094, .008 - s_, -.853)
        t.tube(pts, [r * (1 if j < 2 else loose) * slim for j, r in enumerate((.097, .086, .068, .06, .055))], legs, PLAIN, 22, True, 5); feet.append(foot); lines.append(pts); e = Vector(pts[-1]); turn_.tube([e, (foot[0], foot[1] + .03, foot[2] + .03)], [.034, .032], skin if who != 'd' else (.8, .81, .81), PLAIN, 12, steps=1)
    ob = melt(t, 'legs', .0075, 5); v = points(ob); far = [along(v, l) for l in lines]; hold = np.maximum(step(-.02, .03, v[:, 2] - up), .3 * np.where(far[0][0] < far[1][0], step(.97, .99, far[0][1]), step(.97, .99, far[1][1]))); v = drape(ob, hold, .065, inset=.012, bend=1.2 if who in 'ad' else .8); far = [along(v, l) for l in lines]
    one = far[1][0] < far[0][0]; t_ = np.where(one, far[1][1], far[0][1]); X, Y, Z = own(v); tone = np.tile(legs, (len(v), 1)) * (1 + .05 * noise(v, .08, 2))[:, None]; D = np.zeros(len(v)); ways = np.array([np.array(l[2]) - np.array(l[0]) for l in lines]); fwd = np.array((0, -.25, 1.)) if sit else np.array((0, -1., 0)); out_ = np.where(one, 1, -1); mid = np.where(one, np.interp(t_, np.linspace(0, 1, 5), [p[0] for p in lines[1]]), np.interp(t_, np.linspace(0, 1, 5), [p[0] for p in lines[0]])); x_ = X - mid
    seam = band(Y if not sit else v[:, 1] * 0 + 9, .004, .0012, .003) * (x_ * out_ > .03) * (t_ > .12); groove = lambda w, deep, dark: (D - deep * w, tone * (1 - (1 - dark) * w)[:, None]); D, tone = groove(seam, .0018, .62)
    if who == 'a':       # denim: worn on the thighs and knees, with a pale thread at the seams
        face_ = step(.02, .06, (v - np.where(one[:, None], np.array(lines[1][1]), np.array(lines[0][1]))) @ (np.array((0, -1., 0)) if not sit else np.array((0, 0, 1.)))); tone = mix(tone, legs * 2.3 + .02, .55 * np.exp(-((t_ - .28) / .17) ** 2) * np.exp(-(x_ / .035) ** 2) * (face_ * .5 + .5)); tone *= (1 + .12 * noise(v * (3, 3, 1), .02, 4))[:, None]
    if who in 'cd' and not sit: crease = band(x_, 0, .0012, .004) * (Y < -.02) * (t_ > .2); D += .0016 * crease; tone *= (1 + .12 * crease)[:, None]
    hemline = band(t_, .955, .0025, .004); D, tone = groove(hemline, .0018, .7); keep(paint(ob, tone, 0., D), 640, .85); keep(simple(turn_, 'ankles', 60), 40, .5)
    shoes = np.array(look['shoes']); sole = look.get('sole', (.88, .88, .86))
    for f in feet:
        k = Shape(); k.ball((f[0], f[1] + .036, f[2] + .02), (.035, .05, .05), shoes, n=20, m=14); k.ball((f[0], f[1] - .03, f[2] + .006), (.038, .08, .036), shoes, n=20, m=14); k.ball((f[0], f[1] - .092, f[2] - .008), (.041, .06, .028), shoes, n=20, m=14); ob = melt(k, 'shoe', .004, 3); p = points(ob) - np.array(f); tone = np.tile(shoes, (len(p), 1)); D = np.zeros(len(p)); y, z = p[:, 1], p[:, 2]; on = p[:, 2] > .008
        def line(w, deep=.0016, dark=.6):
            nonlocal D, tone; D = D - deep * w; tone = tone * (1 - (1 - dark) * w)[:, None]
        line(band(y + .3 * z, -.092, .001, .0025) * on); line(band(y - .9 * z, -.012, .001, .0025) * (np.abs(p[:, 0]) > .016)); line(band(np.abs(p[:, 0]), .0165, .001, .002) * (y < -.02) * (y > -.088) * on)
        if who != 'c':
            for i in range(4): w = band(y + .25 * z, -.032 - i * .015, .0026, .0015) * (np.abs(p[:, 0]) < .02) * on; tone = mix(tone, (.9, .9, .88) if shoes[0] < .5 else (.62, .65, .67), w); D += .0024 * w
        keep(paint(ob, tone, 0., D), 130, .9)
        k = Shape(); k.rings([[(f[0] + x * r * (1. if y_ < 0 else .88), f[1] - .035 + y_ * r, f[2] + z) for x, y_, _ in outline(.127, .045, 0, 26, 2.5)] for z, r in ((-.047, .95), (-.043, .985), (-.022, 1.01), (-.012, .97))], sole); keep(simple(k, 'sole'), 70, .5)

    # The head is made facing ahead, then turned. Everything is measured from the middle of the skull.
    first = len(parts); h = np.array(at(0, -.02, .71)); P = lambda x, y, z: tuple(h + np.array((x, y, z))); n_ = .94 if woman else 1.; k = Shape()
    k.ball(P(0, .014, .03), (.077, .098, .092), skin, n=36, m=24); k.ball(P(0, -.03, -.02), (.0655 * n_, .064, .068), skin, n=30, m=18); k.ball(P(0, -.033, -.062), (.054 * n_, .052, .038), skin, n=24, m=16); k.ball(P(0, -.069, -.084), (.022 * n_, .017, .016), skin, n=16, m=12)
    for x in (-1, 1):
        k.ball(P(x * .035 * n_, -.059, -.016), (.025, .021, .021), skin, n=16, m=12); k.ball(P(x * .0305, -.0735, .009), (.0155, .0155, .0145), skin, n=16, m=12); k.ball(P(x * .0105, -.095, -.0235), (.0078, .0085, .0068), skin, n=12, m=9)
        k.tube([P(x * .073, .004, -.024), P(x * .077, .014, -.012), P(x * .081, .021, .008), P(x * .079, .015, .023), P(x * .075, .002, .018)], [.0055, .0062, .0062, .006, .005], skin, n=9, steps=3); k.ball(P(x * .074, .009, .0), (.006, .013, .02), skin, n=12, m=9)
    k.tube([P(0, -.086, .024), P(0, -.097, .006), P(0, -.107, -.01), P(0, -.1095, -.02)], [.0068, .0075, .0088, .0108], skin, n=12, steps=3); k.tube([P(0, .024, -.2), P(0, .016, -.13), P(0, .004, -.05)], [.06 * n_, .05 * n_, .05 * n_], skin, n=20, ends=False)
    head = melt(k, 'head', .0027, 9); q = points(head) - h; x, y, z = q.T; ax = np.abs(x); face = step(-.03, -.055, y)
    def push(c, r, to, both=True): z_ = z - .0034 * np.clip(ax / .0225, 0, 1.4) ** 2 if -.065 < c[2] < -.045 else z; global_ = np.exp(-((ax - c[0]) / r[0]) ** 2 - ((y - c[1]) / r[1]) ** 2 - ((z_ - c[2]) / r[2]) ** 2); return global_[:, None] * np.array(to)
    q2 = q + push((.017, -.085, .014), (.008, .03, .012), (0, .005, 0)) + push((.028, -.085, .033), (.02, .03, .007), (0, -.0032 if not woman else -.0015, 0)) + push((0, -.1, -.0505), (.0165, .03, .0036), (0, -.0036 if woman else -.0026, 0)) + push((0, -.1, -.0605), (.0145, .03, .0042), (0, -.0048 if woman else -.0036, 0)) + push((0, -.1, -.0555), (.02, .03, .0017), (0, .0032, 0)) + push((0, -.09, -.0715), (.018, .03, .005), (0, .0034, 0)) + push((0, -.1, -.04), (.003, .03, .006), (0, .0018, 0)) + push((.007, -.103, -.031), (.0035, .012, .003), (0, .004, .003)) + push((.0245, -.09, -.038), (.004, .03, .013), (0, .0014, 0)) + push((.079, .012, .004), (.006, .008, .013), (-.004, 0, 0))
    ex, ez = .0305, .0092; u = (ax - ex) / .0162; lid = np.maximum(0, 1 - u * u); hi_, lo_ = ez + .0079 * lid ** .8 + .0012 * u, ez - .0052 * lid ** .9 + .0012 * u; eye = face * (np.abs(u) < 1) * step(-.0004, .0004, z - lo_) * step(-.0004, .0004, hi_ - z); q2[:, 1] += eye * .0016 - face * (np.abs(u) < 1.05) * band(z, hi_ + .0012, .0012, .001) * .0012
    base = np.tile(skin, (len(q), 1)); warm = lambda c, r, a, tone_=(1.1, .76, .7): mix(base, skin * tone_, a * np.exp(-((ax - c[0]) / r[0]) ** 2 - ((z - c[1]) / r[1]) ** 2) * step(0, -.04, y))
    base = warm((.04, -.022), (.02, .016), .55 if woman else .4); base = warm((0, -.02), (.014, .012), .35); base = warm((.085, .0), (.02, .03), .3); base = warm((.03, -.004), (.017, .007), .22, (.86, .72, .74)); base *= (1 + .035 * noise(q, .018, 7))[:, None]
    if not woman: base = mix(base, skin * (.8, .76, .76), .5 * step(-.028, -.045, z - .35 * np.maximum(0, ax - .03)) * step(.02, -.01, y) * step(-.12, -.1, z))
    smile = .0034 * np.clip(ax / .0225, 0, 1.4) ** 2; zm = z - smile; lip = skin * ((1.0, .5, .5) if woman else (.92, .66, .64)); shape = .0225 * n_; w = np.clip(1 - (ax / shape) ** 2, 0, 1); upper = face * step(-.0004, .0006, zm + .0556) * step(.0006, -.0004, zm + .0556 - .0062 * w ** .7 * (1 - .18 * np.exp(-(ax / .003) ** 2))); lower = face * step(.0006, -.0004, zm + .0554) * step(-.0004, .0006, zm + .0554 + .0084 * w ** .75); base = mix(base, lip * .88, upper * (w > 0)); base = mix(base, lip * 1.08, lower * (w > 0)); base = mix(base, skin * (.36, .2, .2), face * band(zm, -.0555, .0007, .0009) * (ax < shape))
    iris = np.array(look.get('eyes', (.085, .042, .02))); base = mix(base, (.66, .64, .62), eye); r = np.hypot((ax - ex) + .0003, (z - ez - .0008)); base = mix(base, iris * .55, eye * step(.0076, .007, r)); base = mix(base, iris * 1.7, eye * step(.0064, .0055, r)); base = mix(base, (.006, .006, .007), eye * step(.0034, .003, r)); base = mix(base, (.85, .87, .9), eye * step(.0015, .001, np.hypot(x - np.sign(x) * ex + .0022, z - ez - .003))); base *= (1 - .45 * eye * step(.0035, 0, hi_ - z))[:, None]
    lash = face * (np.abs(u) < 1.12) * band(z, hi_ + .0004 + (.0012 * np.maximum(0, u) if woman else 0), .0011 if woman else .0007, .0007); base = mix(base, (.02, .014, .012), lash); base = mix(base, skin * (.62, .42, .4), .6 * face * (np.abs(u) < 1) * band(z, lo_ - .0003, .0004, .0008)); base = mix(base, skin * (.66, .5, .46), .7 * face * (np.abs(u) < 1.02) * band(z, hi_ + .0034, .0004, .0012))
    brow_ = .0315 + .0052 * np.interp(ax, [.012, .024, .038, .05], [-.1, .75, 1., -.25]); thick = np.interp(ax, [.013, .018, .034, .0505], [.0012, .0034, .0028, .0004]) * (.72 if woman else 1.1); hairs = .75 + .25 * np.sin(ax * 2600 + z * 1500); browed = face * band(z, brow_, thick, .0012) * (ax > .0125) * (ax < .051) * hairs; base = mix(base, haircolor * 1.1 + skin * .06, browed * .9); q2[:, 1] -= browed * .0012
    base = mix(base, skin * (.3, .16, .14), step(.0042, .0024, np.hypot(ax - .0072, (z + .0305) * 1.5)) * (y < -.085))
    if look.get('beard'):
        a = np.abs(np.arctan2(x, -y)); top_ = np.interp(a, [0, .3, .5, .9, 1.3, 1.6], [-.066, -.062, -.047, -.036, -.008, .03]); beard = step(-.003, .003, top_ - z) * step(1.72, 1.6, a) * step(-.122, -.105, z); tash = face * step(.032, .027, ax) * step(-.0005, .002, -.0325 - .012 * (ax / .03) ** 2 - z) * step(-.0005, .0012, z + .0495 - .012 * (ax / .03) ** 2 + .003); beard = np.maximum(beard, np.maximum(tash, face * step(.036, .03, ax) * step(.022, .025, ax) * (z < -.044) * (z > -.075))) * (1 - np.maximum(upper, lower) * (w > 0)); fur = np.sin(x * 1500 + 3 * np.sin(z * 260)) * np.sin(z * 620 + x * 400); base = mix(base, haircolor * (1.15 + .5 * fur)[:, None] + skin * .03, beard * .93); N = points(head, True); q2 += N * (beard * (.0036 + .0012 * fur + .003 * step(-.07, -.09, z)))[:, None]
    move(head, h + q2); keep(paint(head, base, 0., None, True), 1250, 2.)
    if woman: k = Shape(); [k.tube([P(s * .081, .006 + math.sin(a) * .009, -.036 + math.cos(a) * .011) for a in np.linspace(0, 2 * math.pi, 11)], [.0018] * 11, (.85, .58, .2), n=8, steps=1) for s in (-1, 1)]; keep(simple(k, 'rings'), 90, .6)

    # Hair in locks: each one is a tapering tube laid over the skull, then all are melted together.
    H = Vector(h) + Vector((0, .014, .03)); k = Shape(); rnd = np.random.default_rng(ord(who)); deg = math.radians
    def sag(u, s, o=1.): w = math.sqrt(max(0, 1 - u * u)); s = deg(s); return H + Vector((u * .083, -.103 * w * math.cos(s), .097 * w * math.sin(s))) * o     # u: from ear to ear; s: 0 the brow, 90 the crown, 180 the back
    lock = lambda pts, r, root=.75: k.tube(pts, [r * root, *[r] * (len(pts) - 2), r * .22], haircolor, n=10, steps=5)
    if hair != 'curly':       # what lies under the locks
        for u in np.linspace(-.93, .93, 13): o_ = .955 if hair == 'bun' else 1.; lock([sag(u, 52 if abs(u) < .8 else 74, .96 * o_), sag(u, 100, o_), sag(u, 150, o_), sag(u, 195 if hair != 'short' else 203, o_)], .012 if hair == 'bun' else .016)
    if hair == 'short':
        for row, (a0, a1, high) in enumerate(((165, 60, 1.17), (150, 44, 1.2))):
            for u in np.linspace(-.82, .82, 15 - row): j = rnd.uniform(-.035, .035); lock([sag(u * .75, a0, 1.03), sag(u * .9, 122, 1.09 + j * .6), sag(min(.95, u + .06 + j), 86, high + j), sag(min(.95, u + .15 + j), (a1 + 66) / 2, high + .03 + j), sag(max(-.93, min(.9, u + .2 + j)), a1 + 6 * abs(u) + rnd.uniform(-5, 5), 1.02 + rnd.uniform(0, .07))], rnd.uniform(.0075, .0105))
        for x in (-1, 1): [lock([sag(x * .9, 110 + a, 1.05), sag(x * .985, 115 + a, 1.02), sag(x * 1., 90 + a, .985) + Vector((0, a * .0008, -.024 - a * .0002))], .0075) for a in range(-36, 56, 8)]
        for u in np.linspace(-.8, .8, 11): lock([sag(u, 160, 1.05), sag(u, 185, 1.06), sag(u * .9, 214, 1.04)], .0095)
    if hair == 'long':
        end = -.27
        for layer in range(2):
            for x in (-1, 1):
                for i, s in enumerate(np.linspace(48, 156, 11)):
                    g = i / 10 * 5; a0 = sag(.16, s, 1.05 + layer * .015); w_ = 1 - i / 10; a1 = sag(x * (.62 - .1 * w_) + .04, s - 4 - 15 * w_, 1.075 + layer * .02); a2 = sag(x * (1 - .06 * w_), s - 34 * w_, 1.03) + Vector((x * (.006 + layer * .005), 0, 0)); wave = rnd.uniform(-.01, .01); back = .02 + g * .013; curl_ = rnd.uniform(-.006, .012)
                    lock([a0, a1, a2, H + Vector((x * (.088 + .005 * math.sin(i * 1.7)), back - .035 + .03 * i / 10, -.085)), H + Vector((x * (.098 - g * .004) + wave, back - .012 + wave, end * .62)), H + Vector((x * (.1 - g * .006) - wave, back - .004, end * .86)), H + Vector((x * (.082 - g * .006 + curl_), back + .004 - curl_, end + rnd.uniform(-.025, .012)))], rnd.uniform(.009, .0125))
        for u in np.linspace(-.75, .75, 13): wave = rnd.uniform(-.008, .008); lock([sag(.1 + u * .2, 100, 1.05), sag(u, 140, 1.09), sag(u, 180, 1.1), H + Vector((u * .1, .098, -.12)), H + Vector((u * .1 + wave, .094, end * .75)), H + Vector((u * .085, .08, end + wave * 2))], rnd.uniform(.012, .015))
    if hair == 'bun':
        B_ = H + Vector((0, .1, .08))
        for u in np.linspace(-.88, .88, 19): lock([sag(u, 34 + 24 * u * u, .955), sag(u * .98, 52 + 14 * u * u, 1.025), sag(u * .92, 84, 1.055 + rnd.uniform(0, .02)), sag(u * .6, 118, 1.075), B_ + Vector((u * .02, -.02, 0))], .0088, .3)
        for x in (-1, 1): [lock([sag(x * .97, 85 + a, 1.02) + Vector((0, a * .0006, -a * .0006)), sag(x * .9, 130 + a * .5, 1.055), B_ + Vector((x * .02, -.01, -.02))], .0085) for a in range(-4, 60, 9)]
        for u in np.linspace(-.7, .7, 9): lock([sag(u, 210, 1.03), sag(u * .8, 175, 1.055), B_ + Vector((u * .02, -.01, -.03))], .0095)
        for j in range(5): k.tube([B_ + Vector((math.cos(a) * .031, .018 + j * .008 - .014, 0)) + Vector((0, math.sin(a * 2 + j) * .006, math.sin(a) * .031)) for a in np.linspace(j * 1.3, j * 1.3 + 5.8, 11)], [.0115 - abs(j - 2) * .001] * 11, haircolor, n=9, steps=2)
        k.ball(B_ + Vector((0, .016, 0)), (.03, .024, .03), haircolor, n=14, m=10)
    if hair == 'curly':
        k.ball(H + Vector((0, .012, .016)), (.084, .1, .094), haircolor, n=24, m=16)
        for i in range(340):
            z_ = 1 - 2 * (i + .5) / 340; a = i * 2.39996; r_ = math.sqrt(1 - z_ * z_); d = Vector((r_ * math.cos(a), r_ * math.sin(a), z_))
            if d.z < -.42 or d.y < -.2 and d.z < .42 - max(0, abs(d.x) - .5) * .4 or abs(d.x) > .75 and d.y < .1 and d.z < .1: continue
            c_ = H + Vector((d.x * .088, d.y * .104 + .004, d.z * (.11 if d.z > 0 else .09) + .006)); s1 = d.cross(Vector((.3, .2, 1))).normalized(); s2 = d.cross(s1); g = rnd.uniform(.008, .0125); a0 = rnd.uniform(0, 6); k.tube([c_ + (s1 * math.cos(a0 + b) + s2 * math.sin(a0 + b)) * g + d * (b * .0022) for b in np.linspace(0, 5.6, 8)], [.0068] * 8, haircolor, n=7, steps=1)
    ob = melt(k, 'hair', .003, 1); q = points(ob) - np.array(H); a = q[:, 1] * 11 if hair == 'long' else q[:, 0] * 11
    streak = .5 * np.sin(a * 23) + .35 * np.sin(a * 57 + q[:, 2] * 30) + .3 * np.sin(a * 91 - q[:, 2] * 50) if hair != 'curly' else noise(q, .012, 8); k_ = np.clip(1 + .34 * streak + np.maximum(0, q[:, 2]) * 2.4, .45, 2); keep(paint(ob, haircolor * k_[:, None] + .004 * k_[:, None], 0., .0007 * streak), 1500 if hair in ('long', 'curly') else 1150, 1.2)
    pitch, yaw = look.get('gaze', (0, 0)) if sit else (0, 0); hv = Vector(h); R = Matrix.Translation(hv + Vector((0, .02, -.12))) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X') @ Matrix.Translation(-(hv + Vector((0, .02, -.12))))
    G_ = Matrix.Translation(hv + Vector((0, 0, -.12))) @ Matrix.Diagonal((1.1, 1.1, 1.08, 1)) @ Matrix.Translation(-(hv + Vector((0, 0, -.12))))      # a touch larger than life, so faces read from above
    for o, *_ in parts[first:]: o.data.transform(R @ G_)
    if not sit and look.get('bag') == 'back':
        tone = np.array(look['bagtone']); k = Shape(); k.rings([[at(x, .168 + y, z) for x, y, _ in outline(d, w, 0, 30, 3.6)] for z, w, d in ((.05, .1, .045), (.07, .125, .066), (.18, .132, .076), (.32, .128, .07), (.41, .11, .055), (.445, .07, .03))], tone); ob = melt(k, 'bag', .006, 4); p = points(ob); X, Y, Z = own(p); w = band(Z, .33 - X * X * 6, .0015, .003) * (Y > .15) + band(np.maximum(np.abs(X) / .092, np.abs(Z - .15) / .068), 1, .012, .03) * (Y > .2); keep(paint(ob, tone * (1 - .5 * np.clip(w, 0, 1))[:, None], 0., .004 * noise(p, .07, 4) - .0025 * np.clip(w, 0, 1) + .004 * (np.maximum(np.abs(X) / .092, np.abs(Z - .15) / .068) < 1) * (Y > .2)), 170, .7)
        k = Shape(); [strip(k, [at(x * .08, .12, .47), at(x * .088, .06, .53), at(x * .092, .0, .543), at(x * .095, -.07, .505), at(x * .1, -.116, .42), at(x * .115, -.124, .27), at(x * .15, -.07, .16), at(x * .165, .03, .12), at(x * .11, .13, .1)], .019, .0045, tone * 1.15, lambda z: up + .42 if z is None else 0.) for x in (-1, 1)]; keep(simple(k, 'straps', 60), 130, .6)
    if not sit and look.get('bag') == 'side':
        tone = np.array(look['bagtone']); k = Shape(); k.rings([[at(-.228 + x, .03 + y, z) for x, y, _ in outline(d, w, 0, 30, 3.4)] for z, w, d in ((-.17, .03, .1), (-.15, .042, .115), (-.02, .04, .11), (.0, .03, .1))], tone); ob = melt(k, 'bag', .005, 3); p = points(ob); X, Y, Z = own(p); w = band(Z, -.075 - (Y - .03) ** 2 * 3, .001, .003) * (X < -.23); buckle = (np.hypot(Y - .03, Z + .078) < .011) * (X < -.235); keep(paint(ob, mix(tone * (1 - .5 * w)[:, None], (.75, .55, .22), buckle), 0., .002 * noise(p, .06, 4) - .002 * w + .003 * buckle), 130, .7)
        k = Shape(); strip(k, [at(-.215, -.06, -.03), at(-.17, -.128, .15), at(-.06, -.132, .33), at(.04, -.112, .47), at(.09, -.03, .54), at(.06, .08, .48), at(-.05, .12, .33), at(-.17, .125, .13), at(-.215, .1, -.03)], .0105, .003, tone * 1.1, lambda z: up + .42 if z is None else 0.); keep(simple(k, 'strap', 60), 90, .5)
    return parts

LOOKS = {'a': dict(skin=(.62, .37, .25), hair=(.03, .019, .013), legs=(.05, .092, .175), cut='short', shoes=(.84, .85, .85), wear='hoodie', bag='back', bagtone=(.07, .08, .1), beard=True, gaze=(.02, .35)),
    'b': dict(skin=(.8, .53, .41), hair=(.19, .08, .03), legs=(.07, .075, .09), cut='long', shoes=(.78, .74, .66), wear='coat', woman=True, bag='side', bagtone=(.44, .24, .12), eyes=(.06, .1, .05), gaze=(.42, -.1)),
    'c': dict(skin=(.31, .16, .095), hair=(.018, .013, .012), legs=(.6, .54, .43), loose=1.22, cut='bun', shoes=(.4, .2, .1), sole=(.2, .13, .09), wear='knit', woman=True, gaze=(.45, .0)),
    'd': dict(skin=(.74, .46, .33), hair=(.09, .045, .022), legs=(.12, .14, .15), cut='curly', shoes=(.12, .13, .14), wear='bomber', bag='back', bagtone=(.28, .32, .2), gaze=(.0, -.4))}

# ---------------------------------------------------------------- from the fine model to the page's
def select(*obs): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]
def join(obs, name): select(*obs); bpy.ops.object.join(); obs[0].name = name; return obs[0]
def shader(kind, *links):
    m = bpy.data.materials.new(kind); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); e = t.nodes.new('ShaderNodeEmission'); a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'
    if kind == 'mask':      # red: takes the passenger's own colour; green: skin
        c = t.nodes.new('ShaderNodeCombineColor'); k = t.nodes.new('ShaderNodeAttribute'); k.attribute_name = 'skin_'; t.links.new(a.outputs['Alpha'], c.inputs[0]); t.links.new(k.outputs['Fac'], c.inputs[1]); t.links.new(c.outputs[0], e.inputs[0])
    else: t.links.new(a.outputs['Color'], e.inputs[0])
    t.links.new(e.outputs[0], out.inputs[0]); return m
def spread(ob, way):
    i = np.empty(len(ob.data.vertices), 'i4'); ob.data.attributes['part'].data.foreach_get('value', i); v = points(ob); v[:, 0] += i * 3. * way; move(ob, v)
def wearing(fine, coarse, shares, near):
    """Unfolds the light copy and bakes the fine one onto it."""
    select(coarse); me = coarse.data; me.uv_layers.new(name='uv'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0, area_weight=.3); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    i, p = np.empty(len(me.loops), 'i4'), np.empty(len(me.vertices), 'i4'); me.loops.foreach_get('vertex_index', i); me.attributes['part'].data.foreach_get('value', p); uv = np.empty(len(i) * 2, 'f4'); me.uv_layers[0].uv.foreach_get('vector', uv); uv = uv.reshape(-1, 2) * np.array(shares)[p[i]][:, None]; me.uv_layers[0].uv.foreach_set('vector', uv.astype('f4').ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.004, margin_method='FRACTION'); bpy.ops.object.mode_set(mode='OBJECT')
    b = sc.render.bake; b.target = 'IMAGE_TEXTURES'; b.use_selected_to_active = True; b.use_cage = True; b.margin = 6; b.margin_type = 'EXTEND'; apply(fine, 'TRIANGULATE'); shots = {}; cage = twin(coarse, 'cage'); move(cage, points(cage) + points(cage, True) * np.array(near)[p][:, None]); cage.hide_render = True; b.cage_object = cage; mat = bpy.data.materials.new('low'); mat.use_nodes = True; node = mat.node_tree.nodes.new('ShaderNodeTexImage'); mat.node_tree.nodes.active = node; me.materials.clear(); me.materials.append(mat); coarse.visible_shadow = coarse.visible_diffuse = False; sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = .5
    for kind in ('light', 'tone', 'mask', 'relief'):      # `light`: how much open sky each point sees, with everything in its place
        if kind == 'tone': [spread(o, 1) for o in (fine, coarse, cage)]
        sc.cycles.samples = 128 if kind == 'light' else 16
        image = bpy.data.images.new(kind, TILE, TILE, float_buffer=True, is_data=True); node.image = image; fine.data.materials.clear(); fine.data.materials.append(shader('tone' if kind == 'tone' else 'mask')); select(coarse, fine); bpy.context.view_layer.objects.active = coarse; bpy.ops.object.bake(type={'relief': 'NORMAL', 'light': 'AO'}.get(kind, 'EMIT')); a = np.empty(TILE * TILE * 4, 'f4'); image.pixels.foreach_get(a); shots[kind] = a.reshape(TILE, TILE, 4)[..., :3]
    spread(fine, -1); spread(coarse, -1); bpy.data.objects.remove(cage); byte = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('u1')
    sky = np.clip(shots['light'][..., :1] * 1.1, 0, 1); shots['tone'] *= .24 + .76 * sky ** np.where(shots['mask'][..., 1:2] > .5, np.array([.6, 1., 1.1]), 1.)      # skin lets some red light through
    return byte(np.clip(shots['tone'], 0, 1) ** (1 / 2.2)), byte(np.dstack([shots['relief'][..., :2], shots['mask'][..., 0]]))
def export(ob):
    m = ob.data; m.calc_loop_triangles(); L = np.empty(len(m.loop_triangles) * 3, 'i4'); m.loop_triangles.foreach_get('loops', L); i = np.empty(len(m.loops), 'i4'); m.loops.foreach_get('vertex_index', i); uv = np.empty(len(i) * 2, 'f4'); m.uv_layers[0].uv.foreach_get('vector', uv); v, n = points(ob)[i[L]], points(ob, True)[i[L]]; uv = uv.reshape(-1, 2)[L]
    key = np.concatenate([np.round(v * 2000), np.round(n * 100), np.round(uv * 4096)], 1).astype('i4'); _, one, back = np.unique(key, axis=0, return_index=True, return_inverse=True); order = np.argsort(one := one); turn = lambda a: a[:, [0, 2, 1]] * np.array((1, 1, -1)); return {'p': turn(v[one]), 'n': turn(n[one]), 'uv': uv[one], 'i': back.ravel()}
def thin(ob, triangles):
    n = sum(len(p.vertices) - 2 for p in ob.data.polygons); triangles and n > triangles and apply(ob, 'DECIMATE', ratio=triangles / n); return ob
def bare(coarse):
    """Leaves out of the page's copy what is always covered: the skull under the hair, the wrists in the sleeves, the waist under the top."""
    from mathutils.bvhtree import BVHTree
    trees = {o['kind']: BVHTree.FromPolygons([tuple(v.co) for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons]) for o in coarse if o['kind'] in ('hair', 'top', 'scarf', 'neck')}
    for o in coarse:
        over = [t for k, t in trees.items() if (k, o['kind']) in (('hair', 'head'), ('top', 'head'), ('scarf', 'head'), ('neck', 'head'), ('top', 'hands'), ('top', 'legs'))]
        if not over: continue
        v, n = points(o), points(o, True); hid = np.array([any(t.ray_cast(Vector(a + b * .0005), Vector(b), .05)[0] and all(t.ray_cast(Vector(a + b * .0005), Vector(b) + Vector(w), .09)[0] for w in ((0, 0, .5), (0, 0, -.5), (.5, 0, 0), (-.5, 0, 0), (0, .5, 0), (0, -.5, 0))) for t in over) for a, b in zip(v, n)]); bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); gone = [f for f in bm.faces if all(hid[x.index] for x in f.verts)]; bmesh.ops.delete(bm, geom=gone, context='FACES'); bm.to_mesh(o.data); bm.free(); print(o['kind'], 'left out', len(gone))
def twin(ob, name): c = ob.copy(); c.data = ob.data.copy(); c.name = name; sc.collection.objects.link(c); return c

import time
began, result, shown = time.time(), {}, []
for pose in (only,):
    kept = f'{OUT}/{who}{only}.blend'
    if 'bake' in args: bpy.ops.wm.open_mainfile(filepath=kept); sc = bpy.context.scene; parts = sorted(((o, o['triangles'], o['share']) for o in sc.objects if 'order' in o), key=lambda p: p[0]['order'])      # modelled before; only the baking is done again
    else:
        parts = person(pose, LOOKS[who])
        for i, (o, triangles, share) in enumerate(parts): o['order'], o['triangles'], o['share'], o['kind'] = i, triangles, share, o.name.split('.')[0]
        bpy.ops.wm.save_as_mainfile(filepath=kept)
    print(pose, 'modelled', round(time.time() - began, 1), flush=True); less = .5 if pose == 'stand' else 1; coarse = []
    for i, (o, triangles, share) in enumerate(parts):
        n = len(o.data.vertices); o.data.attributes.new('part', 'INT', 'POINT').data.foreach_set('value', np.full(n, i, 'i4')); o.data.attributes.new('skin_', 'FLOAT', 'POINT').data.foreach_set('value', np.full(n, o.get('skin', 0.), 'f4')); c = twin(o, 'c'); coarse.append(thin(c, triangles * less)); [c.data.color_attributes.remove(a) for a in list(c.data.color_attributes)]; c.data.polygons.foreach_set('use_smooth', np.ones(len(c.data.polygons), bool))
    bare(coarse); near = [{'head': .0075, 'hands': .004, 'extra': .004, 'rings': .004, 'fringe': .004}.get(p[0]['kind'], .012) for p in parts]
    fine, coarse = join([p[0] for p in parts], f'fine-{pose}'), join(coarse, f'{pose}-{who}');     tone, relief = wearing(fine, coarse, [p[2] for p in parts], near); result[f'{pose}-tone'], result[f'{pose}-relief'] = tone, relief; result.update({f'{pose}-{k}': v for k, v in export(coarse).items()})
    if pose == 'sit': far = thin(twin(coarse, 'far'), 1900); result.update({f'ride-{k}': v for k, v in export(far).items()}); bpy.data.objects.remove(far)
    print(pose, 'baked', round(time.time() - began, 1), flush=True)
if result: np.savez(f'{OUT}/{who}{only}.npz', **result)

# A look at what the page gets.
own_ = {'a': (.85, .13, .2), 'b': (.9, .5, .12), 'c': (.2, .55, .85), 'd': (.3, .62, .35)}[who]; m = bpy.data.materials.new('look'); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']; x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[7].default_value = (*own_, 1); split = t.nodes.new('ShaderNodeSeparateColor'); whole = t.nodes.new('ShaderNodeCombineColor'); whole.inputs[2].default_value = 1; bump = t.nodes.new('ShaderNodeNormalMap'); pic = []
for a, space in ((tone, 'sRGB'), (relief, 'Non-Color')): i = bpy.data.images.new('i', TILE, TILE); i.colorspace_settings.name = space; i.pixels.foreach_set(np.dstack([a / 255., np.ones((TILE, TILE))]).astype('f4').ravel()); n = t.nodes.new('ShaderNodeTexImage'); n.image = i; pic.append(n)
t.links.new(pic[1].outputs[0], split.inputs[0]); [t.links.new(split.outputs[i], whole.inputs[i]) for i in (0, 1)]; t.links.new(whole.outputs[0], bump.inputs['Color']); t.links.new(bump.outputs[0], p.inputs['Normal']); t.links.new(split.outputs[2], x.inputs[0]); t.links.new(pic[0].outputs[0], x.inputs[6]); t.links.new(x.outputs[2], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .7
fine.hide_render = True; coarse.data.materials.clear(); coarse.data.materials.append(m); coarse.visible_shadow = coarse.visible_diffuse = True; coarse.rotation_euler.z = .22; sc.view_settings.view_transform = 'Standard'
bpy.ops.mesh.primitive_plane_add(size=30); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.42, .46, .5, 1); s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 2.4; s.data.angle = .05; s.rotation_euler = (.7, -.45, .3); sc.collection.objects.link(s)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 70; sc.cycles.samples = 48; sc.render.resolution_x, sc.render.resolution_y = 500, 900
for name, at_, to_ in (('whole', (0, -5.6, 2.6), (0, 0, .95 if only != 'sit' else .65)), ('close', (.1, -2.1, 1.85 if only != 'sit' else 1.6), (.0, 0, 1.5 if only != 'sit' else 1.08))): cam.location = at_; cam.rotation_euler = (Vector(to_) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{OUT}/{who}{only}-{name}.png'; sc.cycles.samples = 32; bpy.ops.render.render(write_still=True)
print('finished', round(time.time() - began, 1))

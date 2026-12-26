"""The four passengers: public/ride-people.json (their shapes and how they move), ride-people.webp (what they look like) and ride-people-n.webp (their relief).
   python scripts/living/people.py            works on all four at once, each in its own Blender, then packs them
   python scripts/living/people.py poses      only poses them again (seconds), then packs them
   python scripts/living/people.py pack       only packs what is in .audit/people
They are characters of grab3d.com, given to the public domain (CC0): "man", "woman", "woman-in-sweater" and "hoodie-teen". Each comes as
a detailed figure (grab3d.com/dl/<name>/<name>.glb) and as one with a skeleton and a walk (grab3d.com/dl/<name>-rigged/<name>-rigged.glb);
both are expected in .audit/grab3d. Here the detailed one, with the light in its folds, is baked onto a light copy that takes the skeleton;
standing, hailing, sitting and cycling are posed below. The page moves the skeletons itself. The relief picture keeps x and y of the normal in red and
green, and in blue which parts take the passenger's own colour (1) and which are skin (a half). Metres; they face +z, y is up."""
import json, math, os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = os.path.join(ROOT, '.audit', 'people'); FROM = os.path.join(ROOT, '.audit', 'grab3d'); TILE = 1024
WHO = {'a': 'man', 'b': 'woman', 'c': 'woman-in-sweater', 'd': 'hoodie-teen'}
# What the page draws near, in a crowd, and far away.
SIZES = {'near': 18000, 'crowd': 4000, 'far': 1700}
BONES = ['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase', 'Spine02', 'Spine01', 'Spine', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'neck', 'Head']
UP = {'Hips': None, 'LeftUpLeg': 'Hips', 'LeftLeg': 'LeftUpLeg', 'LeftFoot': 'LeftLeg', 'LeftToeBase': 'LeftFoot', 'RightUpLeg': 'Hips', 'RightLeg': 'RightUpLeg', 'RightFoot': 'RightLeg', 'RightToeBase': 'RightFoot', 'Spine02': 'Hips', 'Spine01': 'Spine02', 'Spine': 'Spine01', 'LeftShoulder': 'Spine', 'LeftArm': 'LeftShoulder', 'LeftForeArm': 'LeftArm', 'LeftHand': 'LeftForeArm', 'RightShoulder': 'Spine', 'RightArm': 'RightShoulder', 'RightForeArm': 'RightArm', 'RightHand': 'RightForeArm', 'neck': 'Spine', 'Head': 'neck'}
FRAMES = {'walk': 25, 'idle': 32, 'hail': 32, 'sit': 32, 'bike': 24}
# The bicycle of scenes/life.ts: its bottom bracket, the length of its cranks, and where the hands hold it.
BRACKET, CRANK, GRIP = (.29, -.02), .165, (.27, 1.06, .36)

def pack():
    import base64
    from PIL import Image
    b64 = lambda a: base64.b64encode(a.tobytes()).decode(); tone, relief = np.zeros((TILE * 2, TILE * 2, 3), 'u1'), np.zeros((TILE * 2, TILE * 2, 3), 'u1'); out = {}; moves, stride = [], []
    for i, who in enumerate('abcd'):
        d = np.load(f'{OUT}/{who}.npz'); c, r = i % 2, i // 2; cut = np.s_[r * TILE:(r + 1) * TILE, c * TILE:(c + 1) * TILE]; tone[cut] = d['tone'][::-1]; relief[cut] = d['relief'][::-1]; at = np.cumsum([0, *FRAMES.values()]); moves += [np.concatenate([d['moves'][a:b], d['moves'][a:a + 1]]) for a, b in zip(at, at[1:])]; stride.append(round(float(d['stride']), 3))
        for size in SIZES:
            uv = d[f'{size}-uv']; u = np.stack([(uv[:, 0] + c) / 2, 1 - (r + 1 - uv[:, 1]) / 2], 1)
            out[f'{size}-{who}'] = {'p': b64(np.round(d[f'{size}-p'] * 2000).astype('<i2')), 'n': b64(np.round(d[f'{size}-n'] * 127).astype('i1')), 'u': b64(np.round(np.clip(u, 0, 1) * 65535).astype('<u2')), 'b': b64(d[f'{size}-b'].astype('u1')), 'w': b64(d[f'{size}-w'].astype('u1')), 'i': b64(d[f'{size}-i'].astype('<u2'))}
            print(size, who, len(d[f'{size}-i']) // 3, 'triangles', len(uv), 'vertices, stride', stride[-1])
    moves = np.concatenate(moves); json.dump({'shapes': out, 'moves': {'wide': moves.shape[1], 'rows': moves.shape[0], 'data': b64(moves.astype('<f2')), 'frames': FRAMES, 'stride': stride}}, open(f'{ROOT}/public/ride-people.json', 'w'), separators=(',', ':'))
    for name, a, q in (('ride-people', tone, 84), ('ride-people-n', relief, 80)):
        full = Image.fromarray(a); full.save(f'{ROOT}/public/{name}.webp', quality=q, method=6); full.resize((TILE, TILE), Image.LANCZOS).save(f'{ROOT}/public/{name}-sm.webp', quality=q, method=6); print(name, os.path.getsize(f'{ROOT}/public/{name}.webp') // 1024, 'kB')

if __name__ == '__main__' and 'bpy' not in sys.modules and not any('blender' in a.lower() for a in sys.argv[:1]):
    if 'pack' not in sys.argv:
        os.makedirs(OUT, exist_ok=True); blender = os.environ.get('BLENDER', 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'); logs = {w: open(f'{OUT}/{w}.log', 'w') for w in WHO}
        jobs = {w: subprocess.Popen([blender, '-b', '--disable-autoexec', '-t', '8', '-P', os.path.abspath(__file__), '--', w, *sys.argv[1:]], stdout=logs[w], stderr=subprocess.STDOUT) for w in WHO}
        if any([j.wait() for j in jobs.values()]) or any('Traceback' in open(f'{OUT}/{w}.log', errors='ignore').read() for w in WHO): sys.exit('one of them failed, see .audit/people/*.log')
    pack(); sys.exit()

import time
import bpy
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree
args = sys.argv[sys.argv.index('--') + 1:]; who = args[0]; name = WHO[who]; began = time.time(); say = lambda *a: print(*a, round(time.time() - began, 1), flush=True)
PAGE = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)      # from Blender's axes to the page's

# ---------------------------------------------------------------- moving: everything here is in the page's axes
def turn(axis, angle): return np.array(Matrix.Rotation(math.radians(angle), 3, Vector(axis)))
def swing(a, b):
    """The shortest turn that brings direction a to direction b."""
    return np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())
class Pose:
    """Where every joint is and how it is turned, worked out from the hips outwards."""
    def __init__(self, rest, hips=(0, 0, 0)): self.rest, self.R, self.P = rest, {}, {}; self.R['Hips'] = np.eye(3); self.P['Hips'] = rest['Hips'] + np.array(hips)
    def set(self, bone, R=np.eye(3), whole=None):
        """`R` turns it against its parent; `whole` gives its final turn instead."""
        if bone == 'Hips': self.R[bone] = R; return self
        up = UP[bone]; self.P[bone] = self.P[up] + self.R[up] @ (self.rest[bone] - self.rest[up]); self.R[bone] = self.R[up] @ R if whole is None else whole; return self
    def reach(self, a, b, c, target, pole, roll=0., end=None):
        """Two bones that bring joint c to the target, bending towards the pole. `roll` turns the lower one about itself."""
        self.set(a); s = self.P[a]; u, v = self.rest[b] - self.rest[a], self.rest[c] - self.rest[b]; l1, l2 = np.linalg.norm(u), np.linalg.norm(v); t = np.array(target, float); d = t - s; far = min(np.linalg.norm(d), (l1 + l2) * .999); d = d / np.linalg.norm(d); k = (l1 * l1 - l2 * l2 + far * far) / (2 * far); side = np.array(pole, float); side -= d * (side @ d); side /= np.linalg.norm(side); elbow = s + d * k + side * math.sqrt(max(0, l1 * l1 - k * k)); hand = s + d * far
        base = self.R[UP[a]]; self.R[a] = swing(base @ u, elbow - s) @ base; self.set(b); self.R[b] = turn(hand - elbow, roll) @ swing(self.R[a] @ v, hand - elbow) @ self.R[a]; self.set(c, *([np.eye(3)] if end is None else [end])); return self
    def rows(self):
        out = []
        for b in BONES:
            if b not in self.R: self.set(b)
            out.append(np.concatenate([self.R[b], (self.P[b] - self.R[b] @ self.rest[b])[:, None]], 1))
        return np.array(out)
def clip(kind, rest):
    n = FRAMES[kind]; L = lambda b: rest['Left' + b]; tall = rest['Head'][1] / 1.613; made = []
    for f in range(n):
        t = 2 * math.pi * f / n; s1, c1, s2 = math.sin(t), math.cos(t), math.sin(2 * t); breath = math.sin(2 * t)
        if kind == 'sit':
            seat = .5; p = Pose(rest, (0, seat - L('UpLeg')[1], -.03)); p.set('Hips', turn((1, 0, 0), -9)); p.set('Spine02', turn((1, 0, 0), 3)).set('Spine01', turn((1, 0, 0), 5 + .5 * breath)).set('Spine', turn((1, 0, 0), 4 + .4 * breath)).set('neck', turn((0, 1, 0), 9 * s1) @ turn((1, 0, 0), 1)).set('Head', turn((0, 1, 0), 13 * s1) @ turn((1, 0, 0), -1 + 2.5 * c1))
            for x, side in ((1, 'Left'), (-1, 'Right')):
                knee = L('UpLeg')[1] - L('Leg')[1]; ankle = np.array((x * (.125 + .015 * (x > 0)), L('Foot')[1] + .02, p.P['Hips'][2] + knee * .97 + .03 * x)); p.reach(f'{side}UpLeg', f'{side}Leg', f'{side}Foot', ankle, (x * .16, 1, .55)); p.R[f'{side}Foot'] = turn((0, 1, 0), x * 7); p.set(f'{side}Shoulder')
                p.reach(f'{side}Arm', f'{side}ForeArm', f'{side}Hand', (x * .105, seat + .135 * tall, p.P['Hips'][2] + .26 * tall), (x * .8, -.25, -.65), x * 104, turn((0, 0, 1), 0)); p.R[f'{side}Hand'] = turn((1, 0, 0), 14) @ p.R[f'{side}Hand']
        elif kind == 'bike':
            # One turn of the cranks. The saddle is as high as these legs need it.
            leg = np.linalg.norm(L('UpLeg') - L('Leg')) + np.linalg.norm(L('Leg') - L('Foot')); hip = np.array((0, BRACKET[0] - CRANK + .1 + leg * .95, -.24)); p = Pose(rest, (0, hip[1] - L('UpLeg')[1], hip[2] - L('UpLeg')[2])); p.set('Hips', turn((0, 0, 1), 1.6 * c1) @ turn((1, 0, 0), 9)); p.set('Spine02', turn((1, 0, 0), 5)).set('Spine01', turn((1, 0, 0), 5)).set('Spine', turn((1, 0, 0), 4) @ turn((0, 0, 1), -1.4 * c1)).set('neck', turn((1, 0, 0), -8)).set('Head', turn((1, 0, 0), -10))
            for x, side in ((1, 'Left'), (-1, 'Right')):
                a_ = t + (0 if x > 0 else math.pi); tip = 12 * math.sin(a_ - .6); p.reach(f'{side}UpLeg', f'{side}Leg', f'{side}Foot', (x * .115, BRACKET[0] + CRANK * math.cos(a_) + .1, BRACKET[1] + CRANK * math.sin(a_) - .07), (x * .12, .25, 1)); p.R[f'{side}Foot'] = turn((1, 0, 0), tip); p.set(f'{side}Shoulder', turn((0, 1, 0), -x * 6))
                p.reach(f'{side}Arm', f'{side}ForeArm', f'{side}Hand', (x * GRIP[0], GRIP[1] + .035, GRIP[2] - .06), (x * .7, -.8, -.25), x * 70); p.R[f'{side}Hand'] = turn((1, 0, 0), 18) @ p.R[f'{side}Hand']
        else:
            p = Pose(rest, (.012 * s1, -.006 - .002 * c1, 0)); p.set('Hips', turn((0, 0, 1), .9 * s1)); p.set('Spine02', turn((0, 0, 1), -.7 * s1)).set('Spine01', turn((1, 0, 0), .7 * breath)).set('Spine', turn((1, 0, 0), .5 * breath)); look = 14 * s1 if kind == 'idle' else -10 + 3 * s1; p.set('neck', turn((0, 1, 0), look * .4)).set('Head', turn((0, 1, 0), look) @ turn((1, 0, 0), (2 * c1 if kind == 'idle' else -3)))
            for x, side in ((1, 'Left'), (-1, 'Right')):
                p.reach(f'{side}UpLeg', f'{side}Leg', f'{side}Foot', rest[f'{side}Foot'] * (.72, 1, 1), (x * .15, 0, 1)); p.R[f'{side}Foot'] = turn((0, 1, 0), x * 4); high = kind == 'hail' and x < 0; p.set(f'{side}Shoulder', turn((0, 0, 1), -4 if high else 0)); p.set(f'{side}Arm'); s = p.P[f'{side}Arm']
                if high: w = math.sin(3 * t) * (.55 + .45 * math.cos(t)); p.reach('RightArm', 'RightForeArm', 'RightHand', s + np.array((-.2 - .07 * w, .24 - .01 * abs(w), .17)) * tall, (-.75, -1, -.1), 0, turn((0, 0, 1), 11 * w))
                else: p.reach(f'{side}Arm', f'{side}ForeArm', f'{side}Hand', s + np.array((x * (.085 + .004 * breath), -.487, .055 + .012 * x * c1)) * tall, (x * .35, 0, -1), x * 50)
        made.append(p.rows())
    return np.array(made)

# ---------------------------------------------------------------- shapes
def fresh(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new = [o for o in bpy.data.objects if o not in before]; return max((o for o in new if o.type == 'MESH'), key=lambda o: len(o.data.vertices)), next((o for o in new if o.type == 'ARMATURE'), None)
def points(ob, normal=False): v = np.empty(len(ob.data.vertices) * 3, 'f4'); (ob.data.vertex_normals if normal else ob.data.vertices).foreach_get('vector' if normal else 'co', v); return v.reshape(-1, 3)
def alone(*obs): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]
def apply(ob, kind, **how): alone(ob); m = ob.modifiers.new('m', kind); [setattr(m, k, v) for k, v in how.items()]; bpy.ops.object.modifier_apply(modifier='m'); return ob
def twin(ob, name): c = ob.copy(); c.data = ob.data.copy(); c.name = name; bpy.context.scene.collection.objects.link(c); return c
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pr.devices]; sc.cycles.device = 'GPU'
rigged, arm = fresh(f'{FROM}/{name}-rigged.glb'); A = arm.matrix_world.copy(); rest = {b: PAGE @ np.array(A @ arm.data.bones[b].head_local) for b in BONES}
act = next(a for a in bpy.data.actions if a.name.startswith('walk')); arm.animation_data.action = act; arm.animation_data.action_slot = act.slots[0]; walk = []; turned = np.eye(4); turned[:3, :3] = PAGE
for m in list(rigged.modifiers): rigged.modifiers.remove(m)      # only the skeleton has to move here
for f in range(FRAMES['walk']):
    sc.frame_set(f); walk.append([(turned @ np.array(A @ arm.pose.bones[b].matrix @ arm.data.bones[b].matrix_local.inverted() @ A.inverted()) @ turned.T)[:3] for b in BONES])
moves = np.concatenate([np.array(walk), *(clip(k, rest) for k in list(FRAMES)[1:])]); say('moves', moves.shape)
# How far one round of the walk carries them: how fast the foot on the ground goes backwards.
paces = []
for side in ('Left', 'Right'):
    m = moves[:FRAMES['walk'], BONES.index(f'{side}ToeBase')]; toe = m[:, :, :3] @ rest[f'{side}ToeBase'] + m[:, :, 3]; back = toe - np.roll(toe, -1, 0); down = (toe[:, 1] < toe[:, 1].min() + .02) & (back[:, 2] > 0); paces.append(np.median(back[down, 2]) * FRAMES['walk'])
stride = float(np.mean(paces)); say('stride', stride, paces)
if 'poses' in args: old = dict(np.load(f'{OUT}/{who}.npz')); old.update(moves=moves.reshape(len(moves), -1, 4), stride=stride); np.savez(f'{OUT}/{who}.npz', **old); say('posed'); sys.exit()


# How much each point goes with each bone; fingers go with the hand.
place = {g.index: BONES.index(g.name) if g.name in BONES else BONES.index('LeftHand') if g.name.startswith('LeftHand') else BONES.index('RightHand') if g.name.startswith('RightHand') else BONES.index('Head') for g in rigged.vertex_groups}
M = np.array(rigged.matrix_world); v = points(rigged) @ M[:3, :3].T + M[:3, 3]; v = v if np.ptp(v[:, 2]) > 1 else points(rigged); pull = np.zeros((len(v), len(BONES)), 'f4')
for i, vert in enumerate(rigged.data.vertices):
    for g in vert.groups: pull[i, place[g.group]] += g.weight
# The skeletons as they come pull the side of the chest along with a raised arm. Only what is as near to the arm's middle as the sleeve is wide may follow it.
bone = {b: PAGE.T @ rest[b] for b in BONES}; trunk = [BONES.index(b) for b in ('Hips', 'Spine02', 'Spine01', 'Spine')]; levels = [bone[BONES[b]][2] for b in trunk]
def along(q, a, b): d = b - a; t = np.clip((q - a) @ d / (d @ d), 0, 1); return np.linalg.norm(q - a - t[:, None] * d, axis=1), t
for side, x in (('Left', 1), ('Right', -1)):
    arm_ = [BONES.index(side + b) for b in ('Arm', 'ForeArm', 'Hand')]; S, E, W = (bone[side + b] for b in ('Arm', 'ForeArm', 'Hand')); (d1, t1), (d2, _) = along(v, S, E), along(v, E, W + (W - E)); away = np.minimum(d1, d2); outer = (v[:, 0] * x > S[0] * x) & (t1 > .35) & (t1 < .8) & (pull[:, arm_].sum(1) > .8) & (v[:, 2] > (S + (E - S) * t1[:, None])[:, 2]); wide = np.percentile(away[outer], 80)
    t = np.clip((away - max(wide * 1.25, .08)) / .035, 0, 1); keep = 1 - t * t * (3 - 2 * t); keep = np.where((v[:, 0] * x < E[0] * x) & (v[:, 2] < S[2] - .01), keep, 1); lost = pull[:, arm_].sum(1) * (1 - keep); pull[:, arm_] *= keep[:, None]
    for i, b in enumerate(trunk):
        hat = np.clip(1 - np.abs(np.interp(v[:, 2], levels, range(4)) - i), 0, 1); pull[:, b] += lost * hat
    say(side, 'sleeve', round(float(wide), 3), 'given back', int((lost > .1).sum()))
tree = KDTree(len(v)); [tree.insert(q, i) for i, q in enumerate(v)]; tree.balance(); say('weights', len(v), v.min(0), v.max(0))
def weights(p):
    out = np.zeros((len(p), len(BONES)), 'f4')
    for i, q in enumerate(p):
        for _, j, d in tree.find_n(q, 4): out[i] += pull[j] / (d + 1e-4)
    order = np.argsort(-out, axis=1)[:, :4]; w = np.take_along_axis(out, order, 1); w = w / w.sum(1, keepdims=True); w8 = np.round(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1); return order, w8

fine, _ = fresh(f'{FROM}/{name}.glb'); alone(fine); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o is not fine]
near = twin(fine, 'near'); near.data.materials.clear(); alone(near); [near.data.uv_layers.remove(u) for u in list(near.data.uv_layers)]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.00005); bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.mesh.customdata_custom_splitnormals_clear()
# Most of the triangles go where people look: the face, then the hands.
p = points(near); H = {b: PAGE.T @ rest[b] for b in BONES}; head = np.exp(-(np.linalg.norm((p - (H['Head'] + (0, -.05, .1))) / (.14, .15, .21), axis=1)) ** 2); hands = np.maximum(*[np.exp(-(np.linalg.norm(p - (H[f'{s}Hand'] + (H[f'{s}Hand'] - H[f'{s}ForeArm']) * .4), axis=1) / .11) ** 2) for s in ('Left', 'Right')]); feet = np.clip((.16 - p[:, 2]) / .06, 0, 1); knees = np.maximum(*[np.exp(-((p[:, 2] - H[f'{s}Leg'][2]) / .13) ** 2) for s in ('Left', 'Right')]); care = np.maximum.reduce([head, .7 * hands, .5 * feet, .35 * knees]); g = near.vertex_groups.new(name='care')
for level in range(1, 11): at = np.nonzero(np.round(care * 10) == level)[0]; len(at) and g.add(at.tolist(), level / 10, 'REPLACE')
apply(near, 'TRIANGULATE')
for goal in (60000, SIZES['near']): apply(near, 'DECIMATE', ratio=min(1, goal / len(near.data.polygons)), vertex_group='care', invert_vertex_group=True, vertex_group_factor=.4)
near.vertex_groups.clear(); near.data.polygons.foreach_set('use_smooth', np.ones(len(near.data.polygons), bool)); say('light copy', len(near.data.polygons))
# Unfolded into pieces; the head gets more of the picture.
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(82 if who == 'c' else 62), island_margin=0); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); me = near.data
corner = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', corner); uv = np.empty(len(corner) * 2, 'f4'); me.uv_layers[0].uv.foreach_get('vector', uv); uv = uv.reshape(-1, 2)
import bmesh
bm = bmesh.new(); bm.from_mesh(me); layer = bm.loops.layers.uv.active; bm.faces.ensure_lookup_table(); island = np.full(len(bm.faces), -1); count = 0
for f in bm.faces:
    if island[f.index] >= 0: continue
    todo = [f]; island[f.index] = count
    while todo:
        a = todo.pop()
        for l in a.loops:
            o = l.link_loop_radial_next
            if o.face.index != a.index and island[o.face.index] < 0 and (l[layer].uv - o.link_loop_next[layer].uv).length < 1e-6 and (l.link_loop_next[layer].uv - o[layer].uv).length < 1e-6: island[o.face.index] = count; todo.append(o.face)
    count += 1
bm.free(); p = points(near); middle = p[corner].reshape(-1, 3, 3).mean(1); up_ = np.bincount(island, middle[:, 2]) / np.bincount(island); front = np.bincount(island, middle[:, 1]) / np.bincount(island); share = np.where(up_ > H['Head'][2] - .02, np.where(front < H['Head'][1] - .03, 2.3, 1.35), 1.); uv *= share[np.repeat(island, 3)][:, None]; me.uv_layers[0].uv.foreach_set('vector', uv.ravel())
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.0025, margin_method='FRACTION'); bpy.ops.object.mode_set(mode='OBJECT'); say('unfolded', count)

# ---------------------------------------------------------------- the pictures
b = sc.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .018; b.max_ray_distance = .045; b.margin = 8; b.margin_type = 'EXTEND'; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .35
low = bpy.data.materials.new('low'); low.use_nodes = True; node = low.node_tree.nodes.new('ShaderNodeTexImage'); low.node_tree.nodes.active = node; me.materials.append(low); near.visible_shadow = near.visible_diffuse = False
skin = fine.data.materials[0]; t = skin.node_tree; bsdf = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); colour = bsdf.inputs['Base Color'].links[0].from_socket; out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); glow = t.nodes.new('ShaderNodeEmission'); t.links.new(colour, glow.inputs[0]); shots = {}
def bake(kind, how, samples):
    sc.cycles.samples = samples; image = bpy.data.images.new(kind, TILE, TILE, float_buffer=True, is_data=True); node.image = image; alone(near, fine) if b.use_selected_to_active else alone(near); bpy.ops.object.bake(type=how); a = np.empty(TILE * TILE * 4, 'f4'); image.pixels.foreach_get(a); shots[kind] = a.reshape(TILE, TILE, 4)[..., :3]; say(kind)
bake('light', 'AO', 96); bake('relief', 'NORMAL', 8); t.links.new(glow.outputs[0], out.inputs[0]); bake('tone', 'EMIT', 8)
# The hand-over from arm to chest is softened along the cloth, then the lighter copies ask the nearest point that faces the same way.
order, w8 = weights(p); near_w = np.zeros((len(p), len(BONES))); np.put_along_axis(near_w, order, w8 / 255., 1); pair = np.empty(len(me.edges) * 2, 'i4'); me.edges.foreach_get('vertices', pair); pair = pair.reshape(-1, 2); welded = {}; same = np.array([welded.setdefault(tuple(q), i) for i, q in enumerate(np.round(p * 20000).astype(int))]); pair = same[pair]
S = (H['LeftArm'] + H['RightArm']) / 2; region = np.clip(1.6 - np.minimum(*[np.linalg.norm((p - (H[f'{side}Arm'] - (0, 0, .1))) / (1, 1, 1.35), axis=1) for side in ('Left', 'Right')]) / .13, 0, 1); region = np.maximum(region, np.clip(1.5 - np.minimum(*[np.linalg.norm(p - H[f'{side}Leg'], axis=1) for side in ('Left', 'Right')]) / .14, 0, 1))[:, None]
for _ in range(7):
    total, n_ = np.zeros_like(near_w), np.zeros(len(p))
    for a_, b_ in (pair.T, pair.T[::-1]): np.add.at(total, a_, near_w[b_]); np.add.at(n_, a_, 1)
    near_w = np.where(n_[:, None] > 0, near_w * (1 - .6 * region) + total / np.maximum(n_, 1)[:, None] * .6 * region, near_w)
near_w = near_w[same]; near_p, near_n = p.copy(), points(near, True).copy(); tree = KDTree(len(near_p)); [tree.insert(q, i) for i, q in enumerate(near_p)]; tree.balance()
def weights(q, n=None):
    out = np.zeros((len(q), len(BONES)))
    for i, at in enumerate(q):
        for _, j, d in tree.find_n(at, 10 if n is not None else 1): out[i] += near_w[j] * (max(.001, near_n[j] @ n[i]) ** 2 if n is not None else 1) / (d * d + 1e-6)
    order = np.argsort(-out, axis=1)[:, :4]; w = np.take_along_axis(out, order, 1); w = w / w.sum(1, keepdims=True); w8 = np.round(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1); return order, w8
# Which part of the body each spot of the picture belongs to.
order, w8 = weights(p); full = np.zeros((len(p), len(BONES))); np.put_along_axis(full, order, w8 / 255., 1); of = lambda *k: full[:, [BONES.index(x) for x in k]].sum(1)
part = np.stack([of('Head'), of('LeftHand', 'RightHand'), np.zeros(len(p)), np.ones(len(p))], 1); part[:, 2] = p[:, 2] / 2; me.color_attributes.new('part', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', part.astype('f4').ravel())
n = low.node_tree.nodes; a = n.new('ShaderNodeVertexColor'); a.layer_name = 'part'; e = n.new('ShaderNodeEmission'); low.node_tree.links.new(a.outputs[0], e.inputs[0]); low.node_tree.links.new(e.outputs[0], next(x for x in n if x.type == 'OUTPUT_MATERIAL').inputs[0]); b.use_selected_to_active = False; bake('part', 'EMIT', 4)
# Where the light copy strays too far from the detailed one, or lies between two layers of cloth, the picture has a hole: its surroundings fill it.
def fill(a, hole):
    a, hole = a.copy(), hole.copy()
    for _ in range(90):
        if not hole.any(): break
        total, n_ = np.zeros_like(a), np.zeros(hole.shape)
        for axis in (0, 1):
            for way in (1, -1): ok = ~np.roll(hole, way, axis); total += np.roll(a, way, axis) * ok[..., None]; n_ += ok
        now = hole & (n_ > 0); a[now] = total[now] / n_[now][:, None]; hole &= ~now
    return a
missed = shots['relief'].sum(2) < .05; shots['tone'] = fill(shots['tone'], missed); shots['relief'] = fill(shots['relief'], missed); shots['light'] = fill(shots['light'], missed | (shots['light'][..., 0] < {'a': .2, 'b': .34}.get(who, .12))); say('holes', int(missed.sum()))
np.savez(f'{OUT}/{who}-raw.npz', **shots)
import colorsys
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
tone = np.clip(shots['tone'], 0, 1); seen = tone ** (1 / 2.2); top, bottom = seen.max(2), seen.min(2); sat = (top - bottom) / (top + 1e-6); r, g_, b_ = np.moveaxis(seen, 2, 0); hue = np.degrees(np.arctan2(math.sqrt(3) * (g_ - b_), 2 * r - g_ - b_)) % 360; headed, handed, high = np.moveaxis(shots['part'], 2, 0)
lo, hi, least, dark, bright = {'a': (45, 100, .22, .12, .62), 'b': (6, 26, .62, .62, 1.), 'c': (28, 52, .6, .3, 1.), 'd': (75, 150, .14, .3, 1.)}[who]
high = high * 2; dark = np.where(high < H['LeftArm'][2] - .09, .16, dark) if who == 'b' else dark; near_hue = step(lo - 5, lo + 1, hue) * step(hi + 5, hi - 1, hue); coat = near_hue * step(least - .06, least + .03, sat) * step(dark - .05, dark + .03, top) * step(bright + .05, bright - .02, top) * step(.75, .4, headed) * step(.1, .16, high)
def spread(a, far, most):
    for _ in range(far):
        for axis in (0, 1): a = most(a, most(np.roll(a, 1, axis), np.roll(a, -1, axis)))
    return a
coat = np.maximum(coat, spread(spread(coat, 4, np.maximum), 4, np.minimum) * step(.6, .3, headed) * step(.6, .3, handed)) if who != 'd' else np.maximum(coat, spread(spread(coat, 1, np.maximum), 1, np.minimum))      # zips, seams and deep folds belong to it as well
flesh = np.maximum(headed, handed) * step(2, 8, hue) * step(42, 34, hue) * step(.45, .6, top) * (1 - coat)
grey = tone @ (.3, .59, .11); usual = np.average(grey, weights=coat + 1e-6); own = np.clip(.62 * (grey / usual) ** .9, 0, 1)[..., None]; coat = spread(coat, 1, np.maximum); grown = step(.5, .8, coat)[..., None]; tone = tone * (1 - grown) + own * grown
tone = tone * (1 - flesh[..., None] * np.array([.06, .15, .2])); sky = np.clip(shots['light'][..., :1] * 1.08, 0, 1); tone = tone * (.3 + .7 * sky ** np.where(flesh[..., None] > .5, np.array([.55, 1., 1.1]), 1.)); byte = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('u1')      # skin lets some red light through
result = {'tone': byte(np.clip(tone, 0, 1) ** (1 / 2.2)), 'relief': byte(np.dstack([shots['relief'][..., :2], np.maximum(coat, .5 * flesh)])), 'moves': moves.reshape(len(moves), -1, 4), 'stride': stride}

# ---------------------------------------------------------------- what the page gets
def export(ob, size):
    m = ob.data; m.calc_loop_triangles(); L = np.empty(len(m.loop_triangles) * 3, 'i4'); m.loop_triangles.foreach_get('loops', L); i = np.empty(len(m.loops), 'i4'); m.loops.foreach_get('vertex_index', i); uv = np.empty(len(i) * 2, 'f4'); m.uv_layers[0].uv.foreach_get('vector', uv); p = points(ob); order, w8 = weights(p, None if size == 'near' else points(ob, True)); i = i[L]; v, n, uv = p[i], points(ob, True)[i], uv.reshape(-1, 2)[L]
    key = np.concatenate([np.round(v * 2000), np.round(n * 100), np.round(uv * 8192)], 1).astype('i4'); _, one, back = np.unique(key, axis=0, return_index=True, return_inverse=True); result.update({f'{size}-p': v[one] @ PAGE.T, f'{size}-n': n[one] @ PAGE.T, f'{size}-uv': uv[one], f'{size}-b': order[i][one], f'{size}-w': w8[i][one], f'{size}-i': back.ravel()})
export(near, 'near')
for size in ('crowd', 'far'): export(apply(twin(near, size), 'DECIMATE', ratio=SIZES[size] / len(near.data.polygons)), size)
np.savez(f'{OUT}/{who}.npz', **result); say('finished')

"""The light on the ground of the miniature city: public/city/streets-light.webp.
   blender -b -P scripts/living/streets-light.py -- OUT.npy      then: python scripts/living/streets-light.py OUT.npy public/city
Red: how much of the sky each spot of ground sees between the houses and under the trees. Green: the street lamps."""
import json, math, sys
import numpy as np
X, Z = 58., 78.; SIZE = (3072, 4131)
if '--' not in sys.argv:
    import os; from PIL import Image
    a = np.load(sys.argv[1]).astype('f4'); lamp = a[..., 1]; lamp = 1 - np.exp(-lamp * 1.1 / max(1e-6, np.percentile(lamp, 97))); rgb = np.stack([np.clip(a[..., 0], 0, 1), np.clip(lamp, 0, 1), np.zeros_like(lamp)], -1)
    Image.fromarray((rgb * 255 + .5).astype('u1')).resize((2048, 2754), Image.LANCZOS).save(f'{sys.argv[2]}/streets-light.webp', quality=80, method=6); print(os.path.getsize(f'{sys.argv[2]}/streets-light.webp') // 1024, 'KB', a[..., 0].min(), a[..., 0].max()); sys.exit()
import bpy, bmesh
OUT = sys.argv[sys.argv.index('--') + 1]; d = json.load(open('public/streets.json')); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
near = lambda x, z: abs(x) < X + 4 and abs(z) < Z + 4
def solid(name, outlines, hidden=False):
    v, f = [], []
    for pts, lo, hi in outlines:
        o, n = len(v), len(pts); v += [(x, -z, lo) for x, z in pts] + [(x, -z, hi) for x, z in pts]; f += [[o + i, o + (i + 1) % n, o + n + (i + 1) % n, o + n + i] for i in range(n)] + [[o + n + i for i in range(n)]]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=[q for q in bm.faces if len(q.verts) > 4]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); ob.visible_camera = not hidden; return ob
pairs = lambda l: [(l[i] / 100, l[i + 1] / 100) for i in range(0, len(l), 2)]
ground = solid('land', [([(-X - 6, -Z - 6), (X + 6, -Z - 6), (X + 6, Z + 6), (-X - 6, Z + 6)], -.2, 0)]); blocks = solid('blocks', [(pairs(b), 0, .07) for b in d['blocks']])
H, i, houses = d['houses'], 0, []
while i < len(H): n = H[i + 4]; p = list(zip(np.cumsum(H[i + 5:i + 5 + n * 2:2]) / 100, np.cumsum(H[i + 6:i + 5 + n * 2:2]) / 100)); i += 5 + n * 2; houses.append((p, 0, H[i - n * 2 - 2] / 100)) if near(*p[0]) else None
walls = solid('houses', houses, True)
crown = bpy.data.meshes.new('crown'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); bm.to_mesh(crown); bm.free(); T = d['trees']
for i in range(0, len(T), 3):
    x, z, r = T[i] / 100, T[i + 1] / 100, T[i + 2] / 100
    if near(x, z): ob = bpy.data.objects.new('t', crown); ob.location = (x, -z, .07 + r * 1.15); ob.scale = (r, r, r * .8); ob.visible_camera = False; sc.collection.objects.link(ob)
def paint(v): m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes; b.clear(); a, o = b.new('ShaderNodeBsdfDiffuse'), b.new('ShaderNodeOutputMaterial'); a.inputs[0].default_value = (v, v, v, 1); m.node_tree.links.new(a.outputs[0], o.inputs[0]); return m
white, wall = paint(1.), paint(.35)
for o in sc.collection.objects: o.data.materials.append(white if o.visible_camera else wall) if not o.data.materials else None
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 1, 1, 1)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2 * Z; cam.location = (0, 0, 60); sc.collection.objects.link(cam); sc.camera = cam
sc.render.engine = 'CYCLES'; pref = bpy.context.preferences.addons['cycles'].preferences; pref.compute_device_type = 'OPTIX'; pref.get_devices(); [setattr(x, 'use', x.type == 'OPTIX') for x in pref.devices]; sc.cycles.device = 'GPU'; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3
sc.render.resolution_x, sc.render.resolution_y = SIZE; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.view_settings.view_transform = 'Raw'; out = []
def shoot(name, samples, size=100): sc.render.resolution_percentage = size; sc.cycles.samples = samples; sc.render.filepath = OUT + name + '.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath); w, h = im.size; px = np.empty(w * h * 4, 'f4'); im.pixels.foreach_get(px); a = px.reshape(h, w, 4)[::-1, :, 0]; out.append(a[np.arange(SIZE[1]) * h // SIZE[1]][:, np.arange(SIZE[0]) * w // SIZE[0]])
bg.inputs[1].default_value = 1.; shoot('sky', 96); bg.inputs[1].default_value = 0.; L = d['lamps']; light = bpy.data.lights.new('l', 'SPOT'); light.energy = 6.; light.spot_size = math.radians(155); light.spot_blend = .9; light.shadow_soft_size = .05
for i in range(0, len(L), 2):
    if near(L[i] / 100, L[i + 1] / 100): ob = bpy.data.objects.new('l', light); ob.location = (L[i] / 100, -L[i + 1] / 100, .3); sc.collection.objects.link(ob)
shoot('lamps', 40, 40); np.save(OUT, np.stack(out, -1).astype('f2')); print('lit', len(sc.collection.objects))

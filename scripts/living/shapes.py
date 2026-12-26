"""What ride.py and people.py build with: lofted parts that carry their own colours, and a rounded outline."""
import math
import bpy, bmesh
import numpy as np
from mathutils import Vector
PLAIN, TINT, LAMP, TAIL = 1., .75, .5, .25

class Shape:
    """A pile of lofted parts with one colour each."""
    def __init__(s): s.v, s.f, s.c = [], [], []
    def add(s, v, f, color, kind=PLAIN):
        o = len(s.v); s.v += [tuple(p) for p in v]; s.f += [[i + o for i in q] for q in f]; s.c += [(*color, kind)] * len(f)
    def rings(s, rings, color, kind=PLAIN, caps=(True, True)):
        n = len(rings[0]); v = [p for r in rings for p in r]; f = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(rings) - 1) for j in range(n)]
        if caps[0]: f.append(list(range(n))[::-1])
        if caps[1]: f.append([len(v) - n + j for j in range(n)])
        s.add(v, f, color, kind)
    def tube(s, pts, radii, color, kind=PLAIN, n=8, ends=True, steps=3):
        """A limb: a round tube through the points, bent smoothly, with round ends."""
        P = [Vector(p) for p in pts]; path, rad = [], []
        for i in range(len(P) - 1):
            a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
            for t in np.linspace(0, 1, steps, endpoint=False): path.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); rad.append(radii[i] + (radii[i + 1] - radii[i]) * t)
        path.append(P[-1]); rad.append(radii[-1])
        if ends:
            a, b = (path[0] - path[1]).normalized(), (path[-1] - path[-2]).normalized(); r0, r1 = rad[0], rad[-1]
            path = [path[0] + a * r0 * .95, path[0] + a * r0 * .7] + path + [path[-1] + b * r1 * .7, path[-1] + b * r1 * .95]; rad = [r0 * .3, r0 * .72] + rad + [r1 * .72, r1 * .3]
        rings, side = [], None
        for i, p in enumerate(path):
            d = (path[min(len(path) - 1, i + 1)] - path[max(0, i - 1)]).normalized(); side = (Vector((1, 0, 0)) if side is None and abs(d.x) < .9 else side if side is not None else Vector((0, 1, 0))); side = (side - d * side.dot(d)).normalized(); up = d.cross(side)
            rings.append([p + (side * math.cos(a) + up * math.sin(a)) * rad[i] for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
        s.rings(rings, color, kind)
    def ball(s, at, size, color, kind=PLAIN, n=12, m=8, warp=None):
        rings = []
        for i in range(m + 1):
            t = math.pi * (i + .02) / (m + .04); ring = []
            for a in np.linspace(0, 2 * math.pi, n, endpoint=False):
                p = np.array([math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), -math.cos(t)]); p = warp(p) if warp else p; ring.append(tuple(np.array(at) + p * np.array(size)))
            rings.append(ring)
        s.rings(rings, color, kind)
    def make(s, name, smooth=35, cut=None):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
        col = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        for poly, c in zip(me.polygons, s.c):
            for l in poly.loop_indices: col.data[l].color = c
        bpy.context.view_layer.objects.active = ob; ob.select_set(True)
        if cut:
            mod = ob.modifiers.new('cut', 'BOOLEAN'); mod.object = cut; mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'; bpy.ops.object.modifier_apply(modifier='cut')
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth)); ob.select_set(False); return ob

def outline(a, b, z, n=44, e=3.4, y=0.):
    """A rounded rectangle (superellipse), half length a along y and half width b along x."""
    t = np.linspace(0, 2 * math.pi, 1441); c, s_ = np.cos(t), np.sin(t); px, py = b * np.sign(c) * np.abs(c) ** (2 / e), a * np.sign(s_) * np.abs(s_) ** (2 / e)
    dx, dy = np.diff(px), np.diff(py); long = np.hypot(dx, dy); way = np.unwrap(np.arctan2(dy, dx)); bend = np.abs(np.diff(way, append=way[0] + 2 * math.pi)); pace = np.concatenate([[0], np.cumsum(long / long.sum() * .5 + bend / bend.sum() * .5)]); at = np.interp(np.arange(n) / n, pace, np.arange(1441))
    out = [(float(np.interp(k, np.arange(1441), px)), float(y + np.interp(k, np.arange(1441), py)), z) for k in at]      # half by distance, half by how much the line turns: straight sides stay straight
    return out

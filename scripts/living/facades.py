"""Tel Aviv facades, street fronts and roofs for the miniature city, modelled and lit in Blender.
   blender -b -P scripts/living/facades.py -- OUT [layer ...]      then: python scripts/living/facades-pack.py OUT public/city
Each layer is a repeating piece of wall, four bays by four storeys (3.4 m by 3.6 m each), or 12 m of roof. Four
pictures of each: the colour in even daylight, the direction of the surface, which parts are glass, and the light of
its windows at night. All drawn: they show what the city's buildings look like, not any one of them."""
import math, random, sys
import bpy
import numpy as np
args = sys.argv[sys.argv.index('--') + 1:]; OUT, ONLY = args[0], [int(x) for x in args[1:]]
B, H, N = 3.4, 3.6, 4; W = B * N
PLASTER, SHADE, GLASS, FRAME, METAL, WOOD, GREEN, DARK = (.86, .85, .82), (.7, .69, .66), (.10, .145, .17), (.62, .63, .62), (.5, .52, .53), (.33, .2, .11), (.12, .24, .07), (.06, .065, .07)

class Kit:
    def __init__(s): s.v, s.f, s.c, s.g, s.e = [], [], [], [], []          # vertices, faces, colour, glass, light
    def quad(s, pts, color, glass=0., glow=(0, 0, 0)): o = len(s.v); s.v += [tuple(map(float, p)) for p in pts]; s.f.append(list(range(o, o + len(pts)))); s.c.append(color); s.g.append(glass); s.e.append(glow)
    def box(s, x0, x1, z0, z1, y0, y1, color, glass=0., glow=(0, 0, 0)):
        """y0 is the side towards the street (negative)."""
        p = lambda x, y, z: (x, y, z)
        s.quad([p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)], color, glass, glow); s.quad([p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], color); s.quad([p(x0, y1, z0), p(x1, y1, z0), p(x1, y0, z0), p(x0, y0, z0)], color)
        s.quad([p(x0, y1, z0), p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1)], color); s.quad([p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)], color); s.quad([p(x1, y1, z0), p(x0, y1, z0), p(x0, y1, z1), p(x1, y1, z1)], color)
WARM = [(1, .58, .26), (1, .66, .36), (1, .74, .46), (1, .82, .62), (.82, .9, 1)]
def opening(k, x0, x1, z0, z1, wall, cell, arch=False, depth=.28, power=1., shop=False):
    """The wall of one cell with a window set back into it. cell = (x, z, width, height)."""
    x, z, w, h = cell; k.box(x, x0, z, z + h, 0, .4, wall); k.box(x1, x + w, z, z + h, 0, .4, wall); k.box(x0, x1, z, z0, 0, .4, wall)
    if arch:
        m, r = (x0 + x1) / 2, (x1 - x0) / 2; t = np.linspace(math.pi, 0, 13)
        for a, b in zip(t, t[1:]):
            q = [(m + math.cos(a) * r, z1 - r + math.sin(a) * r), (m + math.cos(b) * r, z1 - r + math.sin(b) * r)]
            k.quad([(q[0][0], 0, q[0][1]), (q[1][0], 0, q[1][1]), (q[1][0], 0, z + h), (q[0][0], 0, z + h)], wall); k.quad([(q[0][0], 0, q[0][1]), (q[0][0], depth, q[0][1]), (q[1][0], depth, q[1][1]), (q[1][0], 0, q[1][1])], wall)
    else: k.box(x0, x1, z1, z + h, 0, .4, wall)
    glow = np.array(random.choice(WARM)) * power * random.uniform(.55, 1.1); m = (x0 + x1) / 2
    k.quad([(x0, depth, z0), (x1, depth, z0), (x1, depth, z1), (x0, depth, z1)], GLASS, 1., tuple(glow))
    if not shop:      # curtains and things that stand in the light
        for a, b in ((x0, x0 + (x1 - x0) * random.uniform(.08, .34)), (x1 - (x1 - x0) * random.uniform(.05, .3), x1)): k.quad([(a, depth - .012, z0), (b, depth - .012, z0), (b, depth - .012, z1), (a, depth - .012, z1)], (.26, .27, .27), .6, tuple(glow * np.array((.5, .42, .34))))
        if random.random() < .5: a = random.uniform(x0, m); k.quad([(a, depth - .016, z0), (a + .5, depth - .016, z0), (a + .5, depth - .016, z0 + (z1 - z0) * .42), (a, depth - .016, z0 + (z1 - z0) * .42)], (.09, .1, .1), .8, tuple(glow * .22))
def frame(k, x0, x1, z0, z1, depth=.28, bars=1, color=FRAME, t=.055):
    y = depth - .07
    for a, b, c, d in ((x0, x1, z0, z0 + t), (x0, x1, z1 - t, z1), (x0, x0 + t, z0, z1), (x1 - t, x1, z0, z1)): k.box(a, b, c, d, y, depth, color)
    for i in range(1, bars + 1): x = x0 + (x1 - x0) * i / (bars + 1); k.box(x - t / 2, x + t / 2, z0, z1, y, depth, color)
def conditioner(k, x, z):
    k.box(x, x + .86, z, z + .58, -.36, -.02, (.74, .75, .74)); k.box(x + .06, x + .56, z + .05, z + .53, -.375, -.36, (.25, .26, .27))
    for i in range(5): k.box(x + .08, x + .54, z + .09 + i * .09, z + .115 + i * .09, -.39, -.37, (.6, .61, .6))
def slats(k, x0, x1, z0, z1, y=-.03, color=(.72, .73, .71)):
    n = max(2, int((z1 - z0) / .13)); [k.box(x0, x1, z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + .72) / n, y, y + .05, color) for i in range(n)]
def plants(k, x0, x1, z, y, color=GREEN):
    for _ in range(int((x1 - x0) * 11)): x, r = random.uniform(x0, x1), random.uniform(.07, .17); c = tuple(q * random.uniform(.7, 1.5) for q in color); a, b = y + random.uniform(-.12, .12), z + random.uniform(-.1, .22); k.box(x - r, x + r, b - r, b + r, a - r, a + r, c)
def cells(): return [(i, j, i * B, j * H) for j in range(N) for i in range(N)]

def bauhaus(k):
    for i, j, x, z in cells():
        ribbon = i < 3; opening(k, x + (.25 if ribbon else .8), x + B - (.25 if ribbon else .8), z + (.35 if ribbon else 1.15), z + (2.75 if ribbon else 2.6), PLASTER, (x, z, B, H)); frame(k, x + (.25 if ribbon else .8), x + B - (.25 if ribbon else .8), z + (.35 if ribbon else 1.15), z + (2.75 if ribbon else 2.6), bars=3 if ribbon else 1)
        if i == 3: k.box(x + .7, x + B - .7, z + 2.72, z + 2.84, -.42, 0, PLASTER); (conditioner(k, x + 1.2, z + .3) if j % 2 else None)
    for j in range(N):
        z = j * H; a, b = .12, 3 * B - .15; k.box(a, b, z + .05, z + .27, -1.35, 0, PLASTER); k.box(a, b, z + .27, z + .98, -1.35, -1.2, PLASTER); k.box(a, a + .15, z + .27, z + .98, -1.2, 0, PLASTER); k.box(b - .15, b, z + .27, z + .98, -1.2, 0, PLASTER); k.box(a, b, z + 1.12, z + 1.17, -1.32, -1.26, METAL)
        for x in np.arange(a + .2, b, 1.6): k.box(x, x + .04, z + .98, z + 1.12, -1.31, -1.27, METAL)
        if j % 2: s = random.uniform(.6, 6); plants(k, s, s + 2.2, z + 1.02, -1.28)
        s = random.uniform(1, 7); k.box(s, s + .7, z + .27, z + .75, -.75, -.3, WOOD)
def stucco(k):
    for i, j, x, z in cells():
        deep = i in (1, 2); a, b, c, d = (x + .3, x + B - .3, z + .3, z + 2.75) if deep else (x + .85, x + B - .85, z + 1.05, z + 2.6); opening(k, a, b, c, d, PLASTER, (x, z, B, H)); frame(k, a, b, c, d)
        shut = random.random()
        if not deep:
            k.box(a - .08, b + .08, c - .1, c, -.12, 0, SHADE)
            if shut < .7: slats(k, a + .02, b - .02, d - (d - c) * random.choice([.35, .6, 1.]), d)
            if random.random() < .75: conditioner(k, x + (.05 if i else B - .95), z + random.choice([.25, 1.5]))
    for j in range(N):
        z = j * H; a, b = B + .08, 3 * B - .08; k.box(a, b, z + .02, z + .22, -1.25, 0, SHADE); closed = j in (1, 2); m = 2 * B
        k.box(a, b, z + .22, z + 1.05, -1.25, -1.13, PLASTER); [k.box(x, x + .12, z + .22, z + H, -1.25, 0, PLASTER) for x in (a, m - .06, b - .12)]
        if closed:       # a balcony somebody has closed with sliding shutters
            s, e = (a + .12, m - .06) if j == 1 else (m + .06, b - .12); slats(k, s, e, z + 1.05, z + 3.35, -1.2, (.78, .78, .75))
        else: plants(k, a + .3, a + 1.8, z + 1.1, -1.2); [k.box(x, x + .5, z + .75, z + 1.3, -1.29, -1.26, c) for x, c in zip(np.arange(m + .5, m + 2.6, .62), [(.6, .2, .16), (.75, .74, .7), (.16, .3, .45), (.75, .6, .25)])]
def eclectic(k):
    trim = (.93, .92, .88)
    for i, j, x, z in cells():
        a, b, c, d = x + .95, x + B - .95, z + .35, z + 3.05; opening(k, a, b, c, d, PLASTER, (x, z, B, H), arch=True, depth=.34); frame(k, a, b, c, d - .75, .34, 1, (.45, .33, .22))
        for s in (-1, 1): e = a - .14 if s < 0 else b + .14; k.box(e - .1, e + .1, c, d - .65, -.09, 0, trim)
        m, r = (a + b) / 2, (b - a) / 2 + .14; t = np.linspace(math.pi, 0, 13); [k.box(m + math.cos(q) * r - .12, m + math.cos(q) * r + .12, d - (b - a) / 2 + math.sin(q) * r - .1, d - (b - a) / 2 + math.sin(q) * r + .1, -.09, 0, trim) for q in t]
        for s, e in ((a - .62, a - .06), (b + .06, b + .62)): slats(k, s, e, c + .05, d - .7, -.08, (.23, .36, .31))
        if (i + j) % 2 == 0:
            k.box(a - .5, b + .5, z + .12, z + .28, -.95, 0, trim); k.box(a - .5, b + .5, z + 1.28, z + 1.34, -.95, -.89, DARK); [k.box(q, q + .035, z + .28, z + 1.3, -.94, -.9, DARK) for q in np.arange(a - .46, b + .5, .15)]
            if random.random() < .7: plants(k, a - .3, b + .3, z + 1.35, -.9)
    for j in range(N): k.box(0, W, j * H - .1, j * H + .06, -.14, 0, trim)
def modern(k):
    for i, j, x, z in cells(): opening(k, x + .08, x + B - .08, z + .2, z + 3.1, SHADE, (x, z, B, H), depth=.3); frame(k, x + .08, x + B - .08, z + .2, z + 3.1, .3, 2, DARK, .05)
    for j in range(N):
        z = j * H; k.box(0, W, z - .05, z + .2, -1.7, 0, PLASTER); o = (j % 2) * B
        for i in range(N):
            x = i * B; k.box(x + .05, x + B - .05, z + .25, z + 1.25, -1.66, -1.62, (.36, .45, .48), .55); k.box(x, x + B, z + 1.25, z + 1.3, -1.67, -1.61, METAL)
            if (i + j) % 4 == 0: k.box(x - .1, x + .1, z + .2, z + H - .05, -1.7, 0, PLASTER)
            if (i * 3 + j) % 5 == 1: plants(k, x + .3, x + 2, z + .75, -1.4)
            if (i + 2 * j) % 5 == 2: slats(k, x + .1, x + 1.7, z + .22, z + H - .08, -1.45, (.46, .34, .23))
def tower(k):
    for j in range(N * 1):
        for i in range(N * 2):
            x, z = i * B / 2, j * H; g = np.array(random.choice([(1, .86, .68), (.9, .95, 1), (1, .78, .52)])) * random.uniform(.35, .9); tone = random.uniform(.8, 1.25); k.quad([(x, .1, z + .75), (x + B / 2, .1, z + .75), (x + B / 2, .1, z + H), (x, .1, z + H)], tuple(q * tone * 1.25 for q in GLASS), 1., tuple(g)); k.quad([(x, .09, z), (x + B / 2, .09, z), (x + B / 2, .09, z + .75), (x, .09, z + .75)], (.2, .26, .29), .8)
            k.box(x - .045, x + .045, z, z + H, -.12, .1, (.66, .69, .7))
        k.box(0, W, j * H + .7, j * H + .8, -.06, .1, (.66, .69, .7)); k.box(0, W, j * H - .05, j * H + .05, -.06, .1, (.66, .69, .7))
def hotel(k):
    for i, j, x, z in cells():
        opening(k, x + .3, x + B - .3, z + .28, z + 3.1, SHADE, (x, z, B, H), depth=.3); frame(k, x + .3, x + B - .3, z + .28, z + 3.1, .3, 1, DARK); k.box(x - .13, x + .13, z, z + H, -1.5, 0, PLASTER); k.box(x, x + B, z - .11, z + .14, -1.5, 0, PLASTER); k.box(x + .13, x + B - .13, z + .14, z + .62, -1.45, -1.33, PLASTER); k.box(x + .13, x + B - .13, z + 1.16, z + 1.21, -1.42, -1.36, METAL)
        if (i * 7 + j * 3) % 4 == 0: k.box(x + .8, x + 1.4, z + .14, z + .9, -1., -.5, (.75, .75, .72))
def street(k):
    """Four kinds of ground floor, one above the other: shops with awnings, a house on columns, a front garden, a lobby."""
    signs = [(.75, .16, .13), (.1, .36, .5), (.85, .55, .12), (.12, .4, .3), (.8, .8, .77), (.3, .16, .4)]
    for i in range(N):
        x, z = i * B, 0.; opening(k, x + .15, x + B - .15, z + .25, z + 2.55, SHADE, (x, z, B, H), depth=.18, power=2.1, shop=True); frame(k, x + .15, x + B - .15, z + .25, z + 2.55, .18, 2, DARK); c = random.choice(signs); k.box(x + .2, x + B - .2, z + 2.68, z + 3.2, -.14, 0, c, 0, tuple(np.array(c) * 1.5)); c2 = random.choice(signs)
        for s in range(8): a = x + .1 + s * .4; tone = c2 if s % 2 else (.88, .86, .82); k.quad([(a, -1.25, z + 2.2), (a + .4, -1.25, z + 2.2), (a + .4, -.02, z + 2.66), (a, -.02, z + 2.66)], tone); k.quad([(a, -1.25, z + 2.02), (a + .4, -1.25, z + 2.02), (a + .4, -1.25, z + 2.2), (a, -1.25, z + 2.2)], tone)
        for q in range(3): a = x + random.uniform(.4, 2.6); k.box(a, a + .45, z, z + .75, -1.0, -.6, random.choice([WOOD, METAL, (.7, .69, .65)]))
        z = H; k.quad([(x, 2.6, z), (x + B, 2.6, z), (x + B, 2.6, z + H), (x, 2.6, z + H)], (.55, .54, .51)); k.quad([(x, 0, z + .02), (x + B, 0, z + .02), (x + B, 2.6, z + .02), (x, 2.6, z + .02)], (.5, .49, .46)); k.box(x + 1.5, x + 1.85, z, z + H - .3, .1, .45, PLASTER); k.box(x, x + B, z + H - .35, z + H, 0, .5, PLASTER)
        if i == 1: k.quad([(x + .4, 2.55, z + .1), (x + 2.6, 2.55, z + .1), (x + 2.6, 2.55, z + 2.6), (x + .4, 2.55, z + 2.6)], GLASS, 1., (1.3, .9, .5))
        else: plants(k, x + .2, x + B - .2, z + .35, -.1)
        z = 2 * H; opening(k, x + 1, x + B - .9, z + 1.25, z + 2.7, PLASTER, (x, z, B, H)); frame(k, x + 1, x + B - .9, z + 1.25, z + 2.7); [k.box(q, q + .06, z + 1.25, z + 2.7, -.05, -.01, METAL) for q in np.arange(x + 1.1, x + B - .9, .2)]; k.box(x, x + B, z, z + .75, -1.3, -1.12, (.72, .66, .55)); plants(k, x, x + B, z + .85, -1.0, (.11, .25, .07)); plants(k, x, x + B, z + .6, -.8, (.15, .28, .08))
        z = 3 * H; g = (.85, .66, .42); k.quad([(x, .5, z), (x + B, .5, z), (x + B, .5, z + 3.1), (x, .5, z + 3.1)], tuple(q * 1.3 for q in GLASS), 1., g); [k.box(x + q - .04, x + q + .04, z, z + 3.1, .35, .5, METAL) for q in (0, B / 2)]; k.box(x, x + B, z + 3.1, z + H, -.2, .5, PLASTER)
R = 12.
def roofs(kind):
    """Seen from above: y is up the picture, z towards the viewer (kept as -y in the shared frame)."""
    def build(k):
        flat = lambda x0, x1, z0, z1, y0, y1, c, g=0., e=(0, 0, 0): k.box(x0, x1, z0, z1, y0, y1, c, g, e)
        if kind == 3:            # tiles
            for j in range(30):
                for i in range(40): x, z = i * R / 40, j * R / 30; c = np.array((.5, .19, .1)) * random.uniform(.75, 1.25); k.quad([(x + .02, -.06, z), (x + R / 40 - .02, -.06, z), (x + R / 40 - .02, 0, z + R / 30), (x + .02, 0, z + R / 30)], tuple(c)); k.quad([(x + .06, -.1, z), (x + R / 40 - .06, -.1, z), (x + R / 40 - .06, -.03, z + R / 30), (x + .06, -.03, z + R / 30)], tuple(c * 1.08))
            return
        base = [(.8, .79, .76), (.62, .63, .63), (.55, .51, .45)][kind]; flat(0, R, 0, R, 0, .3, base)
        if kind == 0: [flat(x, x + .06, 0, R, -.012, 0, (.7, .69, .66)) for x in np.arange(0, R, 1.0)]
        if kind == 1: [flat(x, x + .09, 0, R, -.03, 0, (.5, .51, .52)) for x in np.arange(0, R, 1.0)]
        if kind == 2:
            for _ in range(9000): x, z, r = random.uniform(0, R), random.uniform(0, R), random.uniform(.02, .06); flat(x - r, x + r, z - r, z + r, -r, 0, tuple(np.array(base) * random.uniform(.6, 1.35)))
        for z, x0, x1 in ((2.6, 0, 7.5), (8.9, 3.2, R)): flat(x0, x1, z, z + .07, -.16, -.09, (.55, .56, .56)); [flat(x, x + .12, z - .06, z + .13, -.09, 0, (.4, .4, .4)) for x in np.arange(x0, x1, 1.4)]
        for x, z0, z1 in ((7.5, 2.6, 6.8),): flat(x, x + .07, z0, z1, -.16, -.09, (.55, .56, .56))
    return build
LAYERS = [bauhaus, stucco, eclectic, modern, tower, hotel, street, roofs(0), roofs(1), roofs(2), roofs(3)]

def weathered(name, mode, wall=True):
    """mode: colour | normal | glass | night"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; n = t.nodes; n.clear(); out = n.new('ShaderNodeOutputMaterial'); link = t.links.new
    at = lambda a: (lambda q: (setattr(q, 'attribute_name', a), q)[1])(n.new('ShaderNodeAttribute')); tone, glass, glow = at('Tone'), at('Glass'), at('Glow')
    if mode in ('colour', 'night'):
        d = n.new('ShaderNodeBsdfDiffuse'); co = n.new('ShaderNodeTexCoord'); last = tone.outputs['Color']
        # Rain streaks, patches of old paint and grain, all repeating with the tile.
        for scale, low, high, stretch in ((.9, .86, 1.06, (1, 1, 1)), (2.2, .84, 1.04, (3.2, 1, .22) if wall else (.7, 1, .7)), (14, .93, 1.05, (1, 1, 1))):
            mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = scale; no.inputs['Detail'].default_value = 5; r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .35; r.inputs['From Max'].default_value = .65; r.inputs['To Min'].default_value = low; r.inputs['To Max'].default_value = high
            link(co.outputs['Object'], mp.inputs[0]); link(mp.outputs[0], no.inputs['Vector']); link(no.outputs[0], r.inputs['Value']); mu = n.new('ShaderNodeVectorMath'); mu.operation = 'SCALE'; link(last, mu.inputs[0]); link(r.outputs[0], mu.inputs['Scale']); last = mu.outputs[0]
        link(last, d.inputs['Color'])
        if mode == 'colour': link(d.outputs[0], out.inputs[0])
        else: e = n.new('ShaderNodeEmission'); e.inputs['Strength'].default_value = 1.; link(glow.outputs['Color'], e.inputs['Color']); a = n.new('ShaderNodeAddShader'); link(d.outputs[0], a.inputs[0]); link(e.outputs[0], a.inputs[1]); link(a.outputs[0], out.inputs[0])
    else:
        e = n.new('ShaderNodeEmission')
        if mode == 'normal': g = n.new('ShaderNodeNewGeometry'); a = n.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); link(g.outputs['Normal'], a.inputs[0]); link(a.outputs[0], e.inputs['Color'])
        else: link(glass.outputs['Fac'], e.inputs['Color'])
        link(e.outputs[0], out.inputs[0])
    return m
for index, make in enumerate(LAYERS):
    if ONLY and index not in ONLY: continue
    random.seed(31 + index); bpy.ops.wm.read_factory_settings(use_empty=True); k = Kit(); make(k); wide, high = (W, H * N) if index < 7 else (R, R)
    me = bpy.data.meshes.new('m'); me.from_pydata(k.v, [], k.f)
    me.attributes.new('Tone', 'FLOAT_COLOR', 'FACE').data.foreach_set('color', np.array([(*c, 1.) for c in k.c], 'f4').ravel()); me.attributes.new('Glow', 'FLOAT_COLOR', 'FACE').data.foreach_set('color', np.array([(*c, 1.) for c in k.e], 'f4').ravel()); me.attributes.new('Glass', 'FLOAT', 'FACE').data.foreach_set('value', np.array(k.g, 'f4'))
    sc = bpy.context.scene; rows = (0,) if index == 6 else (-1, 0, 1)
    for a in (-1, 0, 1):
        for b in rows: ob = bpy.data.objects.new('o', me); ob.location = (a * wide, 0, b * high); sc.collection.objects.link(ob)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(wide, high); cam.location = (wide / 2, -30, high / 2); cam.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(cam); sc.camera = cam
    sc.render.engine = 'CYCLES'; pref = bpy.context.preferences.addons['cycles'].preferences; pref.compute_device_type = 'OPTIX'; pref.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pref.devices]; sc.cycles.device = 'GPU'
    sc.render.resolution_x, sc.render.resolution_y = (967, 1024) if index < 7 else (1024, 1024); sc.render.resolution_percentage = 100; sc.render.image_settings.file_format = 'PNG'; sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']
    for mode in ('colour', 'normal', 'glass', 'night'):
        if mode == 'night' and index > 6: continue
        plain = mode in ('normal', 'glass'); sc.view_settings.view_transform = 'Raw' if plain else 'Standard'; sc.cycles.samples = 32 if plain else 160; sc.cycles.use_denoising = not plain; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.12 if mode == 'colour' else 0.; me.materials.clear(); me.materials.append(weathered(mode, mode, index < 7)); sc.render.filepath = f'{OUT}/{index:02d}-{mode}.png'; bpy.ops.render.render(write_still=True)
    print('layer', index, len(k.f), 'faces')

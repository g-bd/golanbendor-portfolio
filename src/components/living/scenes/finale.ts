// The last scene: the logo as a road. While the section is still scrolling in, the car that
// followed the page leaves its rail by a slip road, joins the G and drives to the pin; scrolling
// back turns it round on the logo and it drives home, nose first.
// The slip road starts exactly at the end of the page's rail (same texture, same scale, same angle)
// and is laid again on every frame, because the rail is fixed and this scene moves with the page.
// The page hides its own car while this one drives (html[data-handoff]). On phones the car leaves
// along the header line and comes in from the same edge. signal.progress 0…1; raising
// signal.action sends the car round the whole logo again.
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CubicBezierCurve3, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, Quaternion, RepeatWrapping, RingGeometry, Scene, ShadowMaterial, Shape, SphereGeometry, SpotLight, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3 } from 'three';
import type { StageScene } from './stage';
import { buildCar, CAR_VIEW, RAIL_SCALE } from './car';
import { clamp, free, ground, lerp, lights, orbit, palette, smooth } from './kit';

// Traced from public/sig-logo-v2.png: centre line and width of the road, in logo pixels.
const TRACE = [[188, 200, 32], [225, 200, 32], [258, 206, 36], [276, 228, 44], [270, 258, 52], [244, 285, 56], [204, 299, 54], [160, 301, 52], [114, 291, 56], [76, 264, 62], [55, 226, 67], [57, 184, 67], [79, 146, 64], [110, 123, 54], [139, 112, 44], [160, 112, 34]];
const LEAF = [[220, 88], [292, 88], [243, 137], [226, 144], [180, 144], [148, 153], [126, 178], [122, 204], [131, 232], [152, 251], [180, 259], [216, 255], [186, 266], [156, 265], [124, 247], [106, 219], [105, 184], [118, 154], [146, 133], [186, 126], [203, 116]];
const S = .55, X = (x: number) => (x - 163) * S, Z = (y: number) => (y - 205) * S, THICK = 3.2, AZIMUTH = -14, SIZE = 4.7, PLAZA = 15.5;
/** Scroll progress at which the car leaves the rail, joins the logo, and reaches the pin. */
const WHEN = { page: { leave: .215, join: .45, arrive: .84 }, phone: { leave: .3, join: .47, arrive: .88 } };
/** The merging lane: its length along the logo, and the stretch in which it may begin. */
const LANE = { long: .135, ltr: [.33, .47], rtl: [.515, .485] }, WIDE = 17;
/** Lets a strip be cut where another road crosses it (aCut.x < 0) and painted as a dashed line (aCut.y counts the dashes, 0 = solid). */
const cuttable = <T extends MeshStandardMaterial>(material: T) => {
    material.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCut; varying vec2 vCut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = aCut;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCut;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCut.x < 0.0 || (vCut.y > 0.0 && fract(vCut.y) > 0.41)) discard;');
    };
    return material;
};
/** The camera of the finished scene. */
const view = (phone: boolean, rtl: boolean, aspect: number) => ({ x: 2, z: phone ? 4 : -2, y: 6, azimuth: AZIMUTH, polar: CAR_VIEW, distance: phone ? 340 : 392, aspect, fit: phone ? .84 : 1.6, sx: phone ? 0 : (rtl ? -1 : 1) * (aspect < 1.5 ? .2 : .165), sy: phone ? .06 : .02 });
const texture = async (name: string, colour = true) => { const t = await new TextureLoader().loadAsync(`/city/${name}.webp`); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = SRGBColorSpace; return t; };

export async function finaleScene({ environment }: { environment: () => Texture }): Promise<StageScene> {
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 2000), rig = lights(scene, 105, [-80, 140, 30]);
    const [it, asphalt, relief, laneDark, laneLight] = await Promise.all([buildCar(environment()), texture('asphalt'), texture('asphalt', false), texture('road-dark'), texture('road-light')]);
    const curve = new CatmullRomCurve3(TRACE.map(([x, y]) => new Vector3(X(x), THICK, Z(y))), false, 'centripetal'); curve.arcLengthDivisions = 600;
    const width = (u: number) => { const k = curve.getUtoTmapping(u, 0) * (TRACE.length - 1), i = Math.min(TRACE.length - 2, Math.floor(k)); return lerp(TRACE[i][2], TRACE[i + 1][2], k - i) * S; };
    const side = (u: number) => { const d = curve.getTangentAt(u); return new Vector3(-d.z, 0, d.x); };
    // The road as a solid strip: top and both sides.
    const tintAt = (u: number, out: Color) => out.copy(near).lerp(far, smooth(.2, .62, u));
    const N = 260, near = new Color('#4cc3e0'), far = new Color('#2b84b4'), vertices: number[] = [], colors: number[] = [], uvs: number[] = [], index: number[] = [], tint = new Color();
    for (let i = 0; i <= N; i++) {
        const u = i / N, p = curve.getPointAt(u), n = side(u).multiplyScalar(width(u) / 2); tintAt(u, tint);
        for (const [s, y] of [[-1, 0], [-1, THICK], [-1, THICK], [1, THICK], [1, THICK], [1, 0]]) { vertices.push(p.x + n.x * s, y, p.z + n.z * s); const shade = y ? 1 : .4; colors.push(tint.r * shade, tint.g * shade, tint.b * shade); uvs.push((p.x + n.x * s) / 34, (p.z + n.z * s) / 34 + y / 34); }
        if (i < N) for (const k of [0, 2, 4]) { const a = i * 6 + k, b = a + 6; index.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const strip = new BufferGeometry(); strip.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3)); strip.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3)); strip.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2)); strip.setIndex(index); strip.computeVertexNormals();
    const surface = new MeshStandardMaterial({ vertexColors: true, map: asphalt, bumpMap: relief, bumpScale: 1.6, roughness: .82, side: 2, toneMapped: false }), road = new Mesh(strip, surface);
    const disc = (r: number, h: number, colour: Color) => {
        const g = new CylinderGeometry(r, r, h, 64), at = g.getAttribute('position'), n = g.getAttribute('normal'), c: number[] = [], uv: number[] = [];
        for (let i = 0; i < at.count; i++) { const shade = n.getY(i) > .5 ? 1 : .4; c.push(colour.r * shade, colour.g * shade, colour.b * shade); uv.push(at.getX(i) / 34, at.getZ(i) / 34 + at.getY(i) / 34); }
        g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); return new Mesh(g, surface);
    };
    const pale = new MeshStandardMaterial({ color: '#4cc3e0', roughness: .5, toneMapped: false }), leafMaterial = pale.clone(), start = curve.getPointAt(0), cap = disc(16 * S, THICK - .04, near); cap.position.set(start.x, THICK / 2 - .02, start.z);
    // Where the road ends: a round place of the same asphalt that joins the road, the leaf and the pin.
    const plaza = disc(PLAZA, THICK - .16, far); plaza.position.set(X(183), THICK / 2 - .08, Z(110));
    const leafPoints = LEAF.map(([x, y]) => new Vector2(X(x), -Z(y))), outline = new Shape(leafPoints.slice(0, 4)); outline.splineThru(leafPoints.slice(4, 12)); outline.splineThru(leafPoints.slice(12)); outline.closePath();
    const leaf = new Mesh(new ExtrudeGeometry(outline, { curveSegments: 40, depth: THICK - .3, bevelEnabled: true, bevelSize: .3, bevelThickness: .3, bevelSegments: 2 }), leafMaterial); leafMaterial.transparent = true; leaf.rotation.x = -Math.PI / 2;
    [road, cap, plaza, leaf].forEach(o => { o.castShadow = o.receiveShadow = true; scene.add(o); });
    const m = new Matrix4(), q = new Quaternion(), at = new Vector3(), size = new Vector3(), look = new Vector3(), faces = new Vector3(0, 0, 1);
    const paintMaterial = new MeshStandardMaterial({ color: '#ffffff', roughness: .6, toneMapped: false }), dashes = new InstancedMesh(new BoxGeometry(1, .2, 1), paintMaterial, 17);
    for (let i = 0; i < 17; i++) { const u = .06 + i * .054; q.setFromUnitVectors(faces, curve.getTangentAt(u)); dashes.setMatrixAt(i, m.compose(at.copy(curve.getPointAt(u)).setY(THICK + .1), q, size.set(1.7, 1, 8.4))); }
    dashes.receiveShadow = true; dashes.frustumCulled = false; scene.add(dashes);
    // Kerbs, edge lines and the paths tyres have polished: strips that follow the road's edge. `profile` is [distance out from the edge, height].
    const follow = (profile: [number, number][], material: MeshStandardMaterial, way: number) => {
        const v: number[] = [], ix: number[] = [], rows = profile.length - 1;
        for (let i = 0; i <= N; i++) {
            const u = i / N, c = curve.getPointAt(u), n = side(u), w = width(u) / 2;
            for (let k = 0; k < rows; k++) for (const [out, y] of [profile[k], profile[k + 1]]) { const o = (out < -4 ? w * out / 14 : w + out) * way; v.push(c.x + n.x * o, y, c.z + n.z * o); }
            if (i < N) for (let k = 0; k < rows; k++) { const a = i * rows * 2 + k * 2, b = a + rows * 2; ix.push(a, a + 1, b, b, a + 1, b + 1); }
        }
        const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3)); g.setIndex(ix); g.computeVertexNormals();
        const cut = new BufferAttribute(new Float32Array(v.length / 3 * 2).map((_, i) => i % 2 ? 0 : 99), 2); g.setAttribute('aCut', cut);
        const mesh = new Mesh(g, material); mesh.receiveShadow = true; scene.add(mesh); return { g, mesh, cut, perRow: rows * 2, faces: rows * 6 };
    };
    const kerbMaterial = cuttable(new MeshStandardMaterial({ roughness: .7, side: 2, toneMapped: false })), edgeMaterial = cuttable(new MeshStandardMaterial({ color: '#ffffff', roughness: .7, transparent: true, opacity: .8, side: 2, toneMapped: false }));
    const wearMaterial = new MeshStandardMaterial({ color: '#04202e', roughness: .45, transparent: true, opacity: .16, depthWrite: false, side: 2, toneMapped: false });
    const KERB: [number, number][] = [[-1.25, THICK - .1], [-1.15, THICK + .95], [.1, THICK + .95], [.35, THICK + .5], [.35, 0]], EDGE: [number, number][] = [[-3, THICK + .07], [-2.35, THICK + .07]];
    const kerbs = [1, -1].map(way => follow(KERB, kerbMaterial, way)), edges = [1, -1].map(way => follow(EDGE, edgeMaterial, way));
    // The kerb and the edge line go round the road's closed end, and a painted circle marks the place under the pin.
    const first = curve.getTangentAt(0), round = [[KERB, kerbMaterial], [EDGE, edgeMaterial]].map(([profile, material]) => {
        const g = new LatheGeometry((profile as [number, number][]).map(([out, y]) => new Vector2(width(0) / 2 + out, y)), 32, Math.PI, Math.PI), n = g.getAttribute('position').count;
        g.setAttribute('aCut', new BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2 ? 0 : 99), 2));
        const mesh = new Mesh(g, material as MeshStandardMaterial); mesh.position.set(start.x, 0, start.z); mesh.rotation.y = Math.atan2(-first.z, first.x); mesh.receiveShadow = true; scene.add(mesh); return mesh;
    });
    const circle = new Mesh(new RingGeometry(PLAZA * .8, PLAZA * .845, 72), new MeshStandardMaterial({ color: '#ffffff', roughness: .7, transparent: true, opacity: .7, depthWrite: false, toneMapped: false })); circle.rotation.x = -Math.PI / 2; circle.position.set(plaza.position.x, THICK - .1, plaza.position.z); circle.receiveShadow = true; scene.add(circle);
    // Across the mouth of the slip road the edge line goes on as dashes, as it does where a real ramp joins.
    const merges = [1, -1].map(way => follow(EDGE, edgeMaterial, way));
    const strips = [...kerbs, ...edges, ...merges, ...[1, -1].map(way => follow([[-7.6, THICK + .05], [-5, THICK + .05]], wearMaterial, way))];
    // Reflectors on both kerbs.
    const LAMPS = 72, lampMaterial = new MeshBasicMaterial({ toneMapped: false }), lamps = new InstancedMesh(new SphereGeometry(.4, 8, 6), lampMaterial, LAMPS); lamps.frustumCulled = false; scene.add(lamps);
    // The pin.
    const pin = new Group(), red = new MeshPhysicalMaterial({ roughness: .22, clearcoat: 1, clearcoatRoughness: .08, envMap: environment(), envMapIntensity: .55, toneMapped: false });
    const profile = Array.from({ length: 41 }, (_, i) => { const k = i / 40; if (k < .5) { const v = k * 2; return new Vector2(Math.max(.01, 13.1 * v ** 1.12), v * 27); } const a = -.27 + (k - .5) * 2 * (Math.PI / 2 + .27); return new Vector2(Math.max(.01, 13.6 * Math.cos(a)), 30.6 + 13.6 * Math.sin(a)); });
    const drop = new Mesh(new LatheGeometry(profile, 56), red), eye = new Mesh(new SphereGeometry(6.4, 32, 20), paintMaterial); drop.castShadow = true; eye.position.set(0, 30.6 + 12.3 * .72, 12.3 * .69); eye.rotation.x = -.8; eye.scale.set(1.08, 1.08, .3); pin.rotation.y = -14 * Math.PI / 180; pin.add(drop, eye); scene.add(pin);
    const ringMaterial = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), rings = [0, 1].map(() => { const r = new Mesh(new RingGeometry(.93, 1, 64), ringMaterial.clone()); r.rotation.x = -Math.PI / 2; scene.add(r); return r; });
    const goal = new Vector3(X(183), 0, Z(110)); rings.forEach(r => r.position.set(goal.x, THICK + .12, goal.z));
    scene.add(it.car); it.beam.visible = false;
    // The slip road. It leaves the page as the rail's own flat texture and turns, on the way, into the
    // logo's kind of road: solid, climbing, with raised kerbs, the same asphalt and the logo's colour.
    // Where the two meet the kerbs and edge lines of both are cut open, so the surfaces run into each other.
    const M = 170, buffer = (perRow: number, size: number) => new BufferAttribute(new Float32Array((M + 1) * perRow * size), size), bandIndex = (perRow: number) => { const ix: number[] = []; for (let i = 0; i < M; i++) for (let k = 0; k < perRow; k += 2) { const a = i * perRow + k, b = a + perRow; ix.push(a, a + 1, b, b, a + 1, b + 1); } return ix; };
    const band = (perRow: number, material: MeshStandardMaterial | MeshBasicMaterial, more: Record<string, number> = {}) => {
        const g = new BufferGeometry(), at = buffer(perRow, 3), extra = Object.fromEntries(Object.entries(more).map(([name, size]) => { const x = buffer(perRow, size); g.setAttribute(name, x); return [name, x]; }));
        g.setAttribute('position', at); g.setIndex(bandIndex(perRow)); const mesh = new Mesh(g, material); mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh); return { g, at, extra, mesh, faces: perRow * 3 };
    };
    const flatMaterial = new MeshBasicMaterial({ map: laneDark, vertexColors: true, transparent: true, depthWrite: false, side: 2, toneMapped: false }), dashMaterial = cuttable(new MeshStandardMaterial({ color: '#ffffff', roughness: .6, side: 2, toneMapped: false }));
    const bed = band(6, surface, { color: 3, uv: 2 }), ramps = [1, -1].map(() => band(8, kerbMaterial, { aCut: 2 })), lines = [1, -1].map(() => band(2, edgeMaterial, { aCut: 2 })), centre = band(2, dashMaterial, { aCut: 2 }), flat = band(2, flatMaterial, { color: 4, uv: 2 });
    flat.mesh.renderOrder = .5; bed.mesh.castShadow = true; const slips = [bed, ...ramps, ...lines, centre, flat], studs = new InstancedMesh(new SphereGeometry(.4, 8, 6), lampMaterial, 40); studs.frustumCulled = false; scene.add(studs);
    const page = document.documentElement;
    let ramp: CatmullRomCurve3 | null = null, drive: CatmullRomCurve3 | null = null, room = 1, rampKey = '', laneShape = '', laneFrom = .5, rampLength = 1, join = .3, size0 = SIZE, rail = false, home = true, host: Element | null = null, rise = 60, mouth: { x: number; z: number; r: number }[] = [];
    const loop = curve.getLength(), gate = new Vector3(), above = new Vector3(), beside = new Vector3(), down = new Vector3(), rowAt = new Vector3(), rowWay = new Vector3(), grey = new Color(), mixed = new Color();
    // How far a point is from the logo's edge (negative on the road), and the height of the slip road that far out.
    const samples = Array.from({ length: 180 }, (_, i) => ({ c: curve.getPointAt(i / 179), r: width(i / 179) / 2, u: i / 179 }));
    let nearest = 0, dark = true;
    const beyond = (x: number, z: number) => { let least = 1e6; for (const { c, r, u } of samples) { const g = Math.sqrt((x - c.x) ** 2 + (z - c.z) ** 2) - r; if (g < least) { least = g; nearest = u; } } return least; };
    const climb = (gap: number) => THICK * smooth(rise, 11, gap);
    const outside = (x: number, z: number) => { let least = 1e6; for (const p of mouth) least = Math.min(least, Math.sqrt((x - p.x) ** 2 + (z - p.z) ** 2) - p.r); return least; };
    // Opens the logo's kerb and edge line where the slip road comes in.
    const open = () => {
        const cut = (list: typeof kerbs, value: (gap: number) => number, dash = 0) => list.forEach(({ g, cut: attribute, perRow }) => {
            const at = g.getAttribute('position');
            for (let i = 0; i <= N; i++) for (let k = 0; k < perRow; k++) { const j = i * perRow + k; attribute.setXY(j, Math.abs(i / N - join) < .3 ? value(outside(at.getX(j), at.getZ(j))) : value(99), dash && 1 + i / N * loop / dash); }
            attribute.needsUpdate = true;
        });
        cut(kerbs, gap => gap + .3); cut(edges, gap => gap + 2.35); cut(merges, gap => -gap - 2.6, 5.4);
    };
    // A point beside the logo's middle line, `off` outwards.
    const edge = (u: number, off: number) => { const n = side(u), c = curve.getPointAt(u).setY(0); return c.addScaledVector(n, n.x * c.x + n.z * c.z > 0 ? off : -off); };
    // Out of the rail straight down the screen, round to the logo's outer edge, along that edge as a lane of its
    // own, and in: the lane narrows into the road the way a motorway entry does.
    const route = (gate: Vector3, down: Vector3, from: number, rtl: boolean) => {
        const way = rtl ? -1 : 1, to = from + way * LANE.long, offset = (k: number) => width(lerp(from, to, k)) / 2 + lerp(WIDE / 2 + 5, -WIDE / 2 - 1.6, smooth(0, 1, k));
        const first = edge(from, offset(0)), ahead = edge(from + way * .012, offset(.012 / LANE.long)).sub(first).normalize(), reach = gate.distanceTo(first);
        const path = new CubicBezierCurve3(gate.clone(), gate.clone().addScaledVector(down, reach * .4), first.clone().addScaledVector(ahead, -reach * .4), first).getPoints(14);
        for (let i = 1; i <= 14; i++) path.push(edge(lerp(from, to, i / 14), offset(i / 14)));
        return { path, to };
    };
    // Where the lane begins depends on the window: the place that gives the calmest line in the final view, clear of the logo. Chosen once per size, so it never jumps.
    const still = new PerspectiveCamera(30, 1, 5, 2000), choose = (x: number, y: number, up: number, rtl: boolean) => {
        const phone = innerWidth <= 900, a = new Vector3(), b = new Vector3(), d1 = new Vector3(), d2 = new Vector3(); let best = LANE[rtl ? 'rtl' : 'ltr'][0], least = Infinity;
        orbit(still, view(phone, rtl, camera.aspect)); still.updateMatrixWorld();
        if (!rail || !ground(still, x, y, a) || !ground(still, x, up, b)) return best;
        const start = b.copy(a).sub(b).normalize(), [from, until] = LANE[rtl ? 'rtl' : 'ltr'];
        for (let i = 0; i <= 28; i++) {
            const u = lerp(from, until, i / 28), { path } = route(a, start, u, rtl); let cost = 0;
            for (let k = 1; k < path.length - 1; k++) {
                d1.copy(path[k]).sub(path[k - 1]).normalize(); d2.copy(path[k + 1]).sub(path[k]).normalize(); const turn = Math.acos(clamp(d1.dot(d2), -1, 1)); cost += turn + turn * turn * 2;
                if (k < 13) cost += Math.max(0, WIDE / 2 + 3 - beyond(path[k].x, path[k].z)) * .1;
            }
            if (cost < least) { least = cost; best = u; }
        }
        return best;
    };
    const lay = (rtl: boolean) => {
        host ??= document.querySelector('.finale .scene');
        // The rail rises with the scene when the footer comes in; set here too, so both are measured in the same frame.
        if (host) document.querySelector<HTMLElement>('.road-nav')?.style.setProperty('--rail-lift', `${Math.min(0, Math.max(-innerHeight, host.getBoundingClientRect().bottom - innerHeight)).toFixed(1)}px`);
        const lane = document.querySelector('.road-line')?.getBoundingClientRect(), car = document.querySelector('.road-car')?.getBoundingClientRect(), box = host?.getBoundingClientRect();
        if (!box) return;
        rail = !!lane && lane.width > 0 && !!car; home = !rail || Math.abs(car!.top + car!.height / 2 - lane!.bottom) < 7;
        const x = rail ? (lane!.left + lane!.width / 2 - box.left) / box.width * 2 - 1 : rtl ? -1.25 : 1.25, y = rail ? 1 - (lane!.bottom - box.top) / box.height * 2 : rtl ? -.62 : -.5;
        // The scene is cut at its section's top. 1 = the rail's end is well inside it, 0 = about to be cut.
        room = rail ? clamp((.86 - y) / .45) : 1;
        const span = rail ? lane!.width : 40, paint = span * 2.2;   // the lane's width and the length of one tile of its texture, in px
        const key = [dark, x.toFixed(4), y.toFixed(4), camera.position.x.toFixed(2), camera.aspect.toFixed(3), box.height, rtl].join();
        if (key === rampKey || !ground(camera, x, y, gate) || !ground(camera, x, y + 60 / box.height, above) || !ground(camera, x + span / box.width, y, beside)) return;
        rampKey = key;
        if (rail) down.copy(gate).sub(above).normalize(); else { const inward = rtl ? 1 : -1; down.set(inward * Math.cos(AZIMUTH * Math.PI / 180), 0, -inward * Math.sin(AZIMUTH * Math.PI / 180)); }
        const perPixel = gate.distanceTo(above) / 30, shape = [camera.aspect.toFixed(3), box.height, rtl, rail].join();
        if (shape !== laneShape) { laneShape = shape; laneFrom = choose(x, y, y + 60 / box.height, rtl); }
        const { path, to } = route(gate, down, laneFrom, rtl), way = rtl ? -1 : 1, end = to + (rtl ? .09 : .055); join = end;
        ramp = new CatmullRomCurve3(path, false, 'centripetal'); ramp.arcLengthDivisions = 240; rampLength = ramp.getLength();
        // The car follows the lane and then takes the middle of the road. Where the logo's traffic runs the other way it swings round first.
        const line = path.slice(0, way > 0 ? -2 : -4).map(v => v.clone());
        if (way > 0) line.push(edge(lerp(to, end, .45), width(to) * .1), edge(end, 0));
        else { const turn = to + .035; for (const [du, off] of [[-.022, .19], [-.036, 0], [-.022, -.19], [.012, -.2]]) line.push(edge(turn + du, width(turn) * off)); line.push(edge(end, 0)); }
        drive = new CatmullRomCurve3(line, false, 'centripetal'); drive.arcLengthDivisions = 240;
        const scale = box.height / (2 * camera.position.distanceTo(gate) * Math.tan(Math.PI / 12)); size0 = rail ? RAIL_SCALE / scale : SIZE;
        // It overlaps the rounded end of the rail by 24 px, with the paint in step.
        const w0 = rail ? gate.distanceTo(beside) * 1.97 : 14, tile = rail ? paint * perPixel : 31, back = rail ? 24 * perPixel : 0, phase = rail ? lane!.height / paint : 0, total = back + rampLength; mouth = [];
        rise = clamp(beyond(gate.x, gate.z) * .85, 20, 90); grey.set(dark ? '#4a5a66' : '#93a6b3');
        for (let i = 0; i <= M; i++) {
            const along = i / M * total - back, k = clamp(along / rampLength), w = lerp(w0, Math.max(w0, WIDE), smooth(.1, .8, k)) / 2, solid = rail ? smooth(.06, .34, k) : 1, fine = lerp(rail ? w0 / 18 : 1, 1, smooth(.1, .6, k));
            ramp.getPointAt(k, rowAt); ramp.getTangentAt(k, rowWay); if (along < 0) rowAt.addScaledVector(down, along);
            const n = Math.hypot(rowWay.x, rowWay.z) || 1, nx = -rowWay.z / n, nz = rowWay.x / n, gap = beyond(rowAt.x, rowAt.z), y = climb(gap) - .02, run = 1 + (phase * 88 + along / tile * 88) / 22; tintAt(nearest, tint); mixed.copy(grey).lerp(tint, Math.max(smooth(.3, .85, k), smooth(70, w + 4, gap)));
            if (k > .35 && i % 2 === 0) mouth.push({ x: rowAt.x, z: rowAt.z, r: w });
            [[-1, 0], [-1, 1], [-1, 1], [1, 1], [1, 1], [1, 0]].forEach(([s, top], j) => { const x = rowAt.x + nx * w * s, z = rowAt.z + nz * w * s, shade = top ? 1 : .4; bed.at.setXYZ(i * 6 + j, x, top ? y : Math.min(0, y), z); bed.extra.color.setXYZ(i * 6 + j, mixed.r * shade, mixed.g * shade, mixed.b * shade); bed.extra.uv.setXY(i * 6 + j, x / 34, z / 34 + (top ? THICK / 34 : 0)); });
            [1, -1].forEach((way, side) => {
                const put = ({ at, extra }: ReturnType<typeof band>, j: number, out: number, height: number, slack: number) => { const x = rowAt.x + nx * (w + out * fine * (out > 0 ? solid : 1)) * way, z = rowAt.z + nz * (w + out * fine * (out > 0 ? solid : 1)) * way; at.setXYZ(j, x, height, z); extra.aCut.setXY(j, k < .3 ? 99 : beyond(x, z) + slack, 0); };
                let j = i * 8; for (let q = 0; q < 4; q++) for (const [out, h] of [KERB[q], KERB[q + 1]]) put(ramps[side], j++, out, h === 0 ? Math.min(0, y) : y + (h - THICK) * solid, .3);
                EDGE.forEach(([out], q) => put(lines[side], i * 2 + q, out, y + .09, 2.35));
                const o = .55 * fine * way; centre.at.setXYZ(i * 2 + side, rowAt.x + nx * o, y + .1, rowAt.z + nz * o); centre.extra.aCut.setXY(i * 2 + side, gap - 3, run);
                flat.at.setXYZ(i * 2 + side, rowAt.x + nx * w * way, y + .14, rowAt.z + nz * w * way); flat.extra.uv.setXY(i * 2 + side, side, 1 - phase - along / tile); flat.extra.color.setXYZW(i * 2 + side, 1, 1, 1, rail ? 1 - smooth(.05, .36, k) : 0);
            });
        }
        slips.forEach(({ g, at, extra }) => { at.needsUpdate = true; Object.values(extra).forEach(x => { x.needsUpdate = true; }); g.computeVertexNormals(); });
        for (let i = 0; i < 40; i++) {
            const row = Math.round(M * (.3 + Math.floor(i / 2) / 20 * .7)), j = row * 8 + 3, { at, extra } = ramps[i % 2]; m.makeTranslation(at.getX(j), extra.aCut.getX(j) > .6 ? at.getY(j) + .15 : -900, at.getZ(j)); studs.setMatrixAt(i, m);
        }
        studs.instanceMatrix.needsUpdate = true; open();
    };
    const heading = new Vector3(0, 0, 1), beam = new SpotLight('#dff6ff', 0, 120, .5, .7, .6); beam.target = new Mesh(); scene.add(beam, beam.target);
    let shown = -1, lap = -1, asked = 0, swing = 0, reach = 0;
    // Where the car is: 0 on the rail, 0…1 along the slip road, 1…2 along the logo. `face` is 0 forwards and π once it has turned round.
    let travel = 0, face = 0, returning = false, yaw = 0, before: Vector3 | null = null;
    const hand = (state: '' | 'leaving' | 'gone') => {
        if (state === (page.dataset.handoff ?? '')) return;
        if (state) page.dataset.handoff = state; else { delete page.dataset.handoff; window.dispatchEvent(new Event('road:release')); }
    };
    const p = new Vector3(), d = new Vector3();
    return {
        scene, camera, film: true,
        rest() { shown = 0; reach = 0; travel = 0; face = 0; lap = -1; returning = false; before = null; room = 1; hand(''); page.removeAttribute('data-slip'); },
        update(f) {
            shown = shown < 0 || !f.motion ? f.signal.progress : lerp(shown, f.signal.progress, 1 - Math.exp(-f.dt * 5));
            if (f.signal.action !== asked) { asked = f.signal.action; lap = 0; }
            if (lap >= 0) { lap += f.dt / 6; if (lap >= 1 || shown < .75) lap = -1; }
            const phone = innerWidth <= 900, when = phone ? WHEN.phone : WHEN.page, come = 1 - smooth(.02, when.leave, shown), landed = smooth(when.join + .05, when.arrive, shown); swing = f.motion ? Math.sin(f.t * .25) * 4 * landed : 0;
            const base = view(phone, f.rtl, f.aspect); orbit(camera, { ...base, azimuth: AZIMUTH - come * 30 + swing + f.signal.spin * landed + (f.over ? f.px * 4 * landed : 0), polar: CAR_VIEW + come * 18 });
            if (f.motion) lay(f.rtl);
            // The road draws itself, and the slip road reaches from the rail to meet it.
            const drawn = smooth(.03, when.join - .06, shown), extend = smooth(when.leave - .15, when.leave - .03, f.signal.progress);
            reach = travel > 0 ? 1 : f.motion ? reach + clamp(extend - reach, -f.dt * 4, f.dt * 4) : extend;
            // Scrolling back fast: the car and its road are home before the section's top passes the end of the rail.
            travel = Math.min(travel, room * 2); reach = Math.min(reach, Math.max(room * 1.6, travel));
            const settled = smooth(.95, 1, drawn); [cap, ...round].forEach(o => { o.visible = drawn > 0; }); plaza.visible = circle.visible = settled > .01; plaza.scale.set(settled, 1, settled); circle.scale.setScalar(settled || .001);
            strip.setDrawRange(0, Math.floor(N * drawn) * 18); strips.forEach(({ g, faces: n }) => g.setDrawRange(0, Math.floor(N * drawn) * n)); dashes.count = Math.floor(17.99 * drawn); leafMaterial.opacity = smooth(.22, .38, shown); leaf.visible = leafMaterial.opacity > .01; leaf.castShadow = leafMaterial.opacity > .6;
            const there = f.motion && reach > 0 && !!ramp; slips.forEach(({ g, mesh, faces: n }) => { mesh.visible = there; g.setDrawRange(0, Math.floor(M * reach) * n); }); studs.visible = there && reach > .99; page.toggleAttribute('data-slip', there && rail && reach > .25); merges.forEach(({ mesh }) => { mesh.visible = there; });
            // The scroll says where the car should be; it drives there, and slows while it turns round.
            const k1 = clamp((f.signal.progress - when.leave) / (when.join - when.leave)), k2 = clamp((f.signal.progress - when.join) / (when.arrive - when.join));
            // It waits for the slip road to be there before it leaves the rail.
            const aim = travel === 0 && (!home || reach < .995) ? 0 : k1 ** 1.35 + 1 - (1 - k2) ** 1.5;
            if (travel === 0) { face = 0; returning = false; }
            if (Math.abs(aim - travel) > .012) returning = aim < travel;
            const turned = returning && lap < 0 ? Math.PI : 0, turning = f.motion ? (turned - face) * (1 - Math.exp(-f.dt * 6)) : turned - face; face += turning;
            const grip = 1 - .85 * Math.sin(clamp(Math.abs(turned - face), 0, Math.PI) / 2);
            const step = Math.max(Math.abs(aim - travel) * (1 - Math.exp(-f.dt * 4.8 * grip)), f.dt * .22 * grip);
            travel = !f.motion || Math.abs(aim - travel) < step ? aim : travel + Math.sign(aim - travel) * step;
            travel = Math.min(travel, room * 2); if (aim === 0 && travel < .006 || f.signal.progress <= 0) travel = 0;
            const main = (.945 - join) * loop, onRamp = lap < 0 && travel < 1 && drive !== null; let size = SIZE, u = 0;
            if (lap >= 0) u = .03 + smooth(0, 1, lap) * .915; else u = join + (travel - 1) * main / loop;
            if (onRamp && drive) { drive.getPointAt(clamp(travel), p); drive.getTangentAt(clamp(travel), d); size = lerp(size0, SIZE, smooth(0, .9, travel)); p.y = climb(beyond(p.x, p.z)); }
            else { curve.getPointAt(clamp(u, 0, .945), p); curve.getTangentAt(clamp(u, 0, .945), d); }
            hand(travel === 0 ? '' : onRamp && rail ? 'leaving' : 'gone'); it.car.visible = travel > 0 || lap >= 0;
            // A turn swings out across the lane rather than spinning on the spot.
            const lean = Math.sin(face); p.x += -d.z * lean * size * .55; p.z += d.x * lean * size * .55;
            const want = Math.atan2(d.x, d.z), off = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)), bend = f.motion && before && Math.abs(off) < 1.2 ? off * (1 - Math.exp(-f.dt * 22)) : off; yaw += bend;
            const moved = before ? p.distanceTo(before) : 0; before = (before ?? new Vector3()).copy(p);
            const way = yaw + face; heading.set(Math.sin(way), d.y * Math.cos(face) * .6, Math.cos(way)).normalize();
            it.car.scale.setScalar(size); it.car.position.copy(p).setY(p.y + .12); it.car.lookAt(look.copy(it.car.position).add(heading));
            const wheel = bend * (returning ? -1 : 1) + turning * .6;
            it.body.rotation.z = clamp(-wheel * .8, -.06, .06); it.steer(clamp(wheel * 6, -.5, .5)); if (moved < 40) it.roll(moved / size); it.brake(clamp(smooth(.86, .93, u) * +(moved > .02) + +(Math.abs(turning) > .02))); it.lights(1, onRamp ? 1 - smooth(.55, .95, travel) : 0);
            const lit = onRamp ? smooth(.35, .95, travel) : 1;
            beam.position.copy(p).setY(p.y + 7); beam.target.position.copy(p).addScaledVector(heading, 34); beam.target.updateMatrixWorld(); beam.intensity = dark && it.car.visible ? 700 * lit : 0;
            const here = lap < 0 ? smooth(1.9, 1.985, travel) : smooth(.9, 1, lap), hop = f.motion ? Math.abs(Math.sin(f.t * 2.1)) * 3.2 * here : 0, fall = smooth(.3, .43, shown);
            pin.position.set(goal.x, THICK + 1.5 + hop + (1 - fall) * 60, goal.z); pin.scale.setScalar(.001 + smooth(.3, .38, shown));
            rings.forEach((r, i) => { const k = f.motion ? (f.t * .45 + i * .5) % 1 : .6; r.scale.setScalar(2 + k * (PLAZA * .8 - 2)); (r.material as MeshBasicMaterial).opacity = here * (1 - k) * .8; });
            for (let i = 0; i < LAMPS; i++) {
                const way = i % 2 ? 1 : -1, v = (Math.floor(i / 2) + .5) / (LAMPS / 2), w = width(v) / 2 - .5; at.copy(curve.getPointAt(v)).addScaledVector(side(v), w * way).setY(v < drawn ? THICK + 1.1 : -900);
                if (mouth.length && Math.abs(v - join) < .3 && outside(at.x, at.z) < .6) at.y = -900;
                lamps.setMatrixAt(i, m.makeTranslation(at.x, at.y, at.z));
            }
            lamps.instanceMatrix.needsUpdate = true;
        },
        theme(isDark) {
            // On a black page the ground's shadow is only a stain, so it is drawn on light pages alone.
            dark = isDark; const c = palette(dark); scene.traverse(o => { const m = (o as Mesh).material; if (m instanceof ShadowMaterial) o.visible = !dark; }); it.theme(dark); rig.theme(dark); red.color.set('#ff0f52'); red.emissive = new Color('#ff0f52'); red.emissiveIntensity = dark ? .28 : .05;
            surface.color.set(dark ? '#7fa9b8' : '#ffffff'); pale.color.set(dark ? '#2c8ea6' : '#4cc3e0'); leafMaterial.color.copy(pale.color); flatMaterial.map = dark ? laneDark : laneLight; kerbMaterial.color.set(dark ? '#5b93a6' : '#e3f1f5'); edgeMaterial.opacity = dark ? .55 : .85; lampMaterial.color.set(dark ? '#d8f8ff' : '#15809d'); rings.forEach(r => (r.material as MeshBasicMaterial).color.set(c.hot));
        },
        dispose() { hand(''); page.removeAttribute('data-slip'); it.dispose(); [asphalt, relief, laneDark, laneLight].forEach(t => t.dispose()); free(scene); },
    };
}

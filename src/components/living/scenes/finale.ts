// The last scene: the logo as a road. It draws itself while the section arrives; then the car
// that followed the scroll leaves its rail by a slip road, joins the G and drives to the pin.
// The slip road starts exactly where the page's rail car stands (same angle, same size), and the
// page hides that car while this one drives (html[data-handoff]). On phones the car leaves along
// the header line instead and comes in from the same edge. signal.progress 0…1; raising
// signal.action sends the car round the whole logo again.
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CubicBezierCurve3, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, Quaternion, RingGeometry, Scene, Shape, SphereGeometry, SpotLight, Texture, Vector2, Vector3 } from 'three';
import type { StageScene } from './stage';
import { buildCar, CAR_VIEW, RAIL_SCALE } from './car';
import { clamp, free, ground, lerp, lights, noise, orbit, palette, smooth } from './kit';

// Traced from public/sig-logo-v2.png: centre line and width of the road, in logo pixels.
const TRACE = [[188, 200, 32], [225, 200, 32], [258, 206, 36], [276, 228, 44], [270, 258, 52], [244, 285, 56], [204, 299, 54], [160, 301, 52], [114, 291, 56], [76, 264, 62], [55, 226, 67], [57, 184, 67], [79, 146, 64], [110, 123, 54], [139, 112, 44], [160, 112, 34]];
const LEAF = [[220, 88], [292, 88], [243, 137], [226, 144], [180, 144], [148, 153], [126, 178], [122, 204], [131, 232], [152, 251], [180, 259], [216, 255], [186, 266], [156, 265], [124, 247], [106, 219], [105, 184], [118, 154], [146, 133], [186, 126], [203, 116]];
const S = .55, X = (x: number) => (x - 163) * S, Z = (y: number) => (y - 205) * S, THICK = 3.2, AZIMUTH = -14, LEAVE = .45, ARRIVE = .93, SIZE = 4.7;

export async function finaleScene({ environment }: { environment: () => Texture }): Promise<StageScene> {
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 2000), rig = lights(scene, 105, [-80, 140, 30]), it = await buildCar(environment());
    const curve = new CatmullRomCurve3(TRACE.map(([x, y]) => new Vector3(X(x), THICK, Z(y))), false, 'centripetal'); curve.arcLengthDivisions = 600;
    const width = (u: number) => { const k = curve.getUtoTmapping(u, 0) * (TRACE.length - 1), i = Math.min(TRACE.length - 2, Math.floor(k)); return lerp(TRACE[i][2], TRACE[i + 1][2], k - i) * S; };
    const side = (u: number) => { const d = curve.getTangentAt(u); return new Vector3(-d.z, 0, d.x); };
    // The road as a solid strip: top and both sides.
    const N = 260, vertices: number[] = [], colors: number[] = [], index: number[] = [], near = new Color('#4cc3e0'), far = new Color('#2b84b4'), tint = new Color();
    for (let i = 0; i <= N; i++) {
        const u = i / N, p = curve.getPointAt(u), n = side(u).multiplyScalar(width(u) / 2); tint.copy(near).lerp(far, smooth(.2, .62, u));
        for (const [s, y] of [[-1, 0], [-1, THICK], [-1, THICK], [1, THICK], [1, THICK], [1, 0]]) { vertices.push(p.x + n.x * s, y, p.z + n.z * s); colors.push(tint.r, tint.g, tint.b); }
        if (i < N) for (const k of [0, 2, 4]) { const a = i * 6 + k, b = a + 6; index.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const strip = new BufferGeometry(); strip.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3)); strip.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3)); strip.setIndex(index); strip.computeVertexNormals();
    const surface = new MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .05, side: 2, toneMapped: false }), road = new Mesh(strip, surface);
    const pale = new MeshStandardMaterial({ color: '#4cc3e0', roughness: .5, toneMapped: false }), leafMaterial = pale.clone(), start = curve.getPointAt(0), cap = new Mesh(new CylinderGeometry(16 * S, 16 * S, THICK - .04, 40), pale); cap.position.set(start.x, THICK / 2, start.z);
    const leafPoints = LEAF.map(([x, y]) => new Vector2(X(x), -Z(y))), outline = new Shape(leafPoints.slice(0, 4)); outline.splineThru(leafPoints.slice(4, 12)); outline.splineThru(leafPoints.slice(12)); outline.closePath();
    const leaf = new Mesh(new ExtrudeGeometry(outline, { curveSegments: 40, depth: THICK - .3, bevelEnabled: true, bevelSize: .3, bevelThickness: .3, bevelSegments: 2 }), leafMaterial); leafMaterial.transparent = true; leaf.rotation.x = -Math.PI / 2;
    [road, cap, leaf].forEach(o => { o.castShadow = o.receiveShadow = true; scene.add(o); });
    const m = new Matrix4(), q = new Quaternion(), at = new Vector3(), size = new Vector3(), look = new Vector3(), faces = new Vector3(0, 0, 1);
    const paintMaterial = new MeshStandardMaterial({ color: '#ffffff', roughness: .6, toneMapped: false }), dashes = new InstancedMesh(new BoxGeometry(1, .2, 1), paintMaterial, 17);
    for (let i = 0; i < 17; i++) { const u = .06 + i * .054; q.setFromUnitVectors(faces, curve.getTangentAt(u)); dashes.setMatrixAt(i, m.compose(at.copy(curve.getPointAt(u)).setY(THICK + .1), q, size.set(1.7, 1, 8.4))); }
    dashes.receiveShadow = true; dashes.frustumCulled = false; scene.add(dashes);
    // Lights running along both kerbs.
    const LAMPS = 90, lampMaterial = new MeshBasicMaterial({ toneMapped: false }), lamps = new InstancedMesh(new SphereGeometry(.52, 8, 6), lampMaterial, LAMPS); lamps.frustumCulled = false; scene.add(lamps);
    // The pin.
    const pin = new Group(), red = new MeshPhysicalMaterial({ roughness: .22, clearcoat: 1, clearcoatRoughness: .08, envMap: environment(), envMapIntensity: .55, toneMapped: false });
    const profile = Array.from({ length: 41 }, (_, i) => { const k = i / 40; if (k < .5) { const v = k * 2; return new Vector2(Math.max(.01, 13.1 * v ** 1.12), v * 27); } const a = -.27 + (k - .5) * 2 * (Math.PI / 2 + .27); return new Vector2(Math.max(.01, 13.6 * Math.cos(a)), 30.6 + 13.6 * Math.sin(a)); });
    const drop = new Mesh(new LatheGeometry(profile, 56), red), eye = new Mesh(new SphereGeometry(6.4, 32, 20), paintMaterial); drop.castShadow = true; eye.position.set(0, 30.6 + 12.3 * .72, 12.3 * .69); eye.rotation.x = -.8; eye.scale.set(1.08, 1.08, .3); pin.rotation.y = -14 * Math.PI / 180; pin.add(drop, eye); scene.add(pin);
    const ringMaterial = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), rings = [0, 1].map(() => { const r = new Mesh(new RingGeometry(.93, 1, 64), ringMaterial.clone()); r.rotation.x = -Math.PI / 2; scene.add(r); return r; });
    const goal = new Vector3(X(183), 0, Z(108)); rings.forEach(r => r.position.set(goal.x, THICK + .3, goal.z + 3));
    scene.add(it.car); it.beam.visible = false;
    // The slip road, rebuilt whenever the rail or the frame moves.
    const M = 90, slipShape = new BufferGeometry(), slipPoints = new BufferAttribute(new Float32Array((M + 1) * 6), 3), slipIndex: number[] = [];
    for (let i = 0; i < M; i++) slipIndex.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    slipShape.setAttribute('position', slipPoints); slipShape.setAttribute('normal', new BufferAttribute(new Float32Array(Array.from({ length: (M + 1) * 2 }, () => [0, 1, 0]).flat()), 3)); slipShape.setIndex(slipIndex);
    const slipMaterial = new MeshBasicMaterial({ transparent: true, side: 2, toneMapped: false }), slip = new Mesh(slipShape, slipMaterial); slip.frustumCulled = false; scene.add(slip);
    let ramp: CubicBezierCurve3 | null = null, rampKey = '', rampLength = 1, join = .3, size0 = SIZE, rail = false;
    const loop = curve.getLength(), gate = new Vector3(), toward = new Vector3(Math.sin(AZIMUTH * Math.PI / 180), 0, Math.cos(AZIMUTH * Math.PI / 180)), across = new Vector3(toward.z, 0, -toward.x);
    const lay = (rtl: boolean, height: number) => {
        const car = document.querySelector('.road-car')?.getBoundingClientRect(); rail = !!car && car.width > 0;
        const x = rail && car ? (car.left + car.width / 2) / innerWidth * 2 - 1 : rtl ? -1.25 : 1.25, y = rail && car ? 1 - (car.top + car.height / 2) / innerHeight * 2 : rtl ? -.62 : -.5, key = [x.toFixed(3), y.toFixed(3), camera.aspect.toFixed(3), height, rtl].join();
        if (key === rampKey || !ground(camera, x, y, gate)) return;
        rampKey = key; join = rtl ? .6 : .49;
        // One sweep: out of the rail in its own direction, into the logo in the logo's direction.
        const to = curve.getPointAt(join), way = curve.getTangentAt(join), reach = gate.distanceTo(to), inward = rtl ? 1 : -1;
        if (ground(camera, x, y - .08, toward)) toward.sub(gate).normalize();   // straight down on the screen, at this edge of the view
        const leave = gate.clone().addScaledVector(rail ? toward : across, rail ? Math.min(34, reach * .5) : inward * reach * .45);
        ramp = new CubicBezierCurve3(gate.clone(), leave, to.clone().addScaledVector(way, -reach * (rtl ? .55 : .6)).setY(THICK * .6), to.clone()); ramp.arcLengthDivisions = 200; rampLength = ramp.getLength();
        const depth = camera.position.distanceTo(gate), scale = height / (2 * depth * Math.tan(Math.PI / 12)); size0 = rail ? RAIL_SCALE / scale : SIZE;
        const w0 = rail ? 40 / scale : 17, w1 = w0 * (rail ? 1.5 : 1);
        for (let k = 0; k <= M; k++) { const p = ramp.getPointAt(k / M), d = ramp.getTangentAt(k / M), w = lerp(w0, w1, smooth(0, 1, k / M)) / 2; p.y -= .12; slipPoints.setXYZ(k * 2, p.x - d.z * w, p.y, p.z + d.x * w); slipPoints.setXYZ(k * 2 + 1, p.x + d.z * w, p.y, p.z - d.x * w); }
        slipPoints.needsUpdate = true;
    };
    const beam = new SpotLight('#dff6ff', 0, 120, .5, .7, .6); beam.target = new Mesh(); scene.add(beam, beam.target);
    let shown = -1, lap = -1, asked = 0, before = 0, heading = new Vector3(0, 0, 1), dark = true, swing = 0, handed = '', framed = '';
    const hand = (state: '' | 'leaving' | 'gone') => { if (state === handed) return; handed = state; if (state) document.documentElement.dataset.handoff = state; else delete document.documentElement.dataset.handoff; };
    const p = new Vector3(), d = new Vector3();
    return {
        scene, camera, film: true,
        update(f) {
            shown = shown < 0 || !f.motion ? f.signal.progress : lerp(shown, f.signal.progress, 1 - Math.exp(-f.dt * 5));
            if (f.signal.action !== asked) { asked = f.signal.action; lap = 0; }
            if (lap >= 0) { lap += f.dt / 6; if (lap >= 1 || shown < .8) lap = -1; }
            // The camera settles before the car leaves the rail, so the two views agree.
            const phone = innerWidth <= 900, come = 1 - smooth(.02, .4, shown), landed = smooth(LEAVE + .14, ARRIVE, shown); swing = f.motion ? Math.sin(f.t * .25) * 4 * landed : 0;
            const look0 = (come: number, landed: number) => orbit(camera, { x: 2, z: phone ? 4 : -2, y: 6, azimuth: AZIMUTH - come * 44 + swing + f.signal.spin * landed + (f.over ? f.px * 4 * landed : 0), polar: CAR_VIEW + come * 24, distance: phone ? 340 : 392, aspect: f.aspect, fit: phone ? .84 : 1.6, sx: phone ? 0 : (f.rtl ? -1 : 1) * (f.aspect < 1.5 ? .2 : .165), sy: phone ? .06 : .02 });
            // The slip road is always laid out from the settled view, even when a fast scroll skips past it.
            const frame = `${f.aspect.toFixed(3)},${innerWidth},${f.rtl}`;
            if (!ramp || frame !== framed || (landed === 0 && come === 0)) { framed = frame; look0(0, 0); lay(f.rtl, phone ? document.querySelector('.finale .scene')?.clientHeight ?? 500 : innerHeight); }
            look0(come, landed);
            // The road draws itself, then the slip road reaches out to the rail.
            const drawn = smooth(.04, .38, shown), open = smooth(.4, LEAVE + .01, shown) * (1 - smooth(LEAVE + .2, LEAVE + .3, shown));
            strip.setDrawRange(0, Math.floor(N * drawn) * 18); dashes.count = Math.floor(17.99 * drawn); leafMaterial.opacity = smooth(.22, .38, shown); leaf.visible = leafMaterial.opacity > .01; leaf.castShadow = leafMaterial.opacity > .6;
            slip.visible = open > .01 && !!ramp; slipMaterial.opacity = open; slipShape.setDrawRange(0, Math.floor(M * smooth(.4, LEAVE + .02, shown)) * 6);
            // Where the car is: on the slip road, on the logo, or on an extra lap.
            const main = (.945 - join) * loop, go = (rampLength + main) * smooth(0, 1, (shown - LEAVE) / (ARRIVE - LEAVE));
            let size = SIZE, u = 0; const onRamp = lap < 0 && ramp !== null && go < rampLength;
            if (lap >= 0) { u = .03 + smooth(0, 1, lap) * .915; p.copy(curve.getPointAt(u)); d.copy(curve.getTangentAt(u)); }
            else if (onRamp && ramp) { const k = go / rampLength; p.copy(ramp.getPointAt(k)); d.copy(ramp.getTangentAt(k)); size = lerp(size0, SIZE, smooth(0, .9, k)); u = join - (1 - k) * rampLength / loop; }
            else { u = join + (go - rampLength) / loop; p.copy(curve.getPointAt(Math.min(.945, u))); d.copy(curve.getTangentAt(Math.min(.945, u))); }
            const away = shown > LEAVE; hand(!away ? '' : onRamp && rail ? 'leaving' : 'gone'); it.car.visible = away && ramp !== null || lap >= 0 || !f.motion;
            const moved = (u - before) * loop; before = u; heading = f.motion && Math.abs(moved) < 30 ? heading.lerp(d, .35).setY(d.y * .5).normalize() : heading.copy(d);
            const bend = heading.x * d.z - heading.z * d.x;
            it.car.scale.setScalar(size); it.car.position.copy(p).setY(p.y + .12); it.car.lookAt(look.copy(it.car.position).add(heading));
            it.body.rotation.z = clamp(bend * .5, -.06, .06); it.steer(clamp(-bend * 2.4, -.5, .5)); it.roll(moved / size); it.brake(smooth(.86, .93, u) * +(Math.abs(moved) > .005)); it.lights(1);
            beam.position.copy(p).setY(p.y + 7); beam.target.position.copy(p).addScaledVector(heading, 34); beam.target.updateMatrixWorld(); beam.intensity = dark && it.car.visible ? 700 * size / SIZE : 0;
            const here = lap < 0 ? smooth(ARRIVE - .05, ARRIVE + .03, shown) : smooth(.9, 1, lap), hop = f.motion ? Math.abs(Math.sin(f.t * 2.1)) * 3.2 * here : 0, fall = smooth(.3, .43, shown);
            pin.position.set(goal.x, THICK + 1.5 + hop + (1 - fall) * 60, goal.z); pin.scale.setScalar(.001 + smooth(.3, .38, shown));
            rings.forEach((r, i) => { const k = f.motion ? (f.t * .45 + i * .5) % 1 : .6; r.scale.setScalar(6 + k * 24); (r.material as MeshBasicMaterial).opacity = here * (1 - k) * .8; });
            for (let i = 0; i < LAMPS; i++) {
                const way = i % 2 ? 1 : -1, v = (noise(i) + (f.motion ? f.t * .022 * (i % 2 ? 1 : 1.35) : 0)) % 1, w = width(v) / 2 - 1.1; at.copy(curve.getPointAt(v)).addScaledVector(side(v), w * way).setY(v < drawn ? THICK + .5 : -900);
                lamps.setMatrixAt(i, m.makeTranslation(at.x, at.y, at.z));
            }
            lamps.instanceMatrix.needsUpdate = true;
        },
        theme(isDark) {
            dark = isDark; const c = palette(dark); it.theme(dark); rig.theme(dark); red.color.set('#ff0f52'); red.emissive = new Color('#ff0f52'); red.emissiveIntensity = dark ? .28 : .05;
            surface.color.set(dark ? '#7fa9b8' : '#ffffff'); pale.color.set(dark ? '#2c8ea6' : '#4cc3e0'); leafMaterial.color.copy(pale.color); slipMaterial.color.set(dark ? '#1d2930' : '#ccd8dd'); lampMaterial.color.set(dark ? '#d8f8ff' : '#ffffff'); rings.forEach(r => (r.material as MeshBasicMaterial).color.set(c.hot));
        },
        dispose() { hand(''); it.dispose(); free(scene); },
    };
}

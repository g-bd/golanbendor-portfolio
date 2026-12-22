// The last scene: the logo as a road. The car that followed the scroll drives it to the pin,
// while the camera climbs until the road reads as the G. signal.progress 0…1 is the drive;
// raising signal.action sends the car round again.
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, Quaternion, RingGeometry, Scene, Shape, SphereGeometry, SpotLight, Texture, Vector2, Vector3 } from 'three';
import type { StageScene } from './stage';
import { buildCar } from './car';
import { clamp, free, lerp, lights, noise, orbit, palette, smooth } from './kit';

// Traced from public/sig-logo-v2.png: centre line and width of the road, in logo pixels.
const TRACE = [[188, 200, 32], [225, 200, 32], [258, 206, 36], [276, 228, 44], [270, 258, 52], [244, 285, 56], [204, 299, 54], [160, 301, 52], [114, 291, 56], [76, 264, 62], [55, 226, 67], [57, 184, 67], [79, 146, 64], [110, 123, 54], [139, 112, 44], [160, 112, 34]];
const LEAF = [[220, 88], [292, 88], [243, 137], [226, 144], [180, 144], [148, 153], [126, 178], [122, 204], [131, 232], [152, 251], [180, 259], [216, 255], [186, 266], [156, 265], [124, 247], [106, 219], [105, 184], [118, 154], [146, 133], [186, 126], [203, 116]];
const S = .55, X = (x: number) => (x - 163) * S, Z = (y: number) => (y - 205) * S, THICK = 3.2, UP = new Vector3(0, 1, 0);

export async function finaleScene({ environment }: { environment: () => Texture }): Promise<StageScene> {
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 1, 2000), rig = lights(scene, 105, [-80, 140, 30]), it = await buildCar(environment());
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
    const surface = new MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .05, side: 2 }), road = new Mesh(strip, surface);
    const pale = new MeshStandardMaterial({ color: '#4cc3e0', roughness: .5 }), start = curve.getPointAt(0), cap = new Mesh(new CylinderGeometry(16 * S, 16 * S, THICK - .04, 40), pale); cap.position.set(start.x, THICK / 2, start.z);
    const leafPoints = LEAF.map(([x, y]) => new Vector2(X(x), -Z(y))), outline = new Shape(leafPoints.slice(0, 4)); outline.splineThru(leafPoints.slice(4, 12)); outline.splineThru(leafPoints.slice(12)); outline.closePath();
    const leaf = new Mesh(new ExtrudeGeometry(outline, { curveSegments: 40, depth: THICK - .3, bevelEnabled: true, bevelSize: .3, bevelThickness: .3, bevelSegments: 2 }), pale); leaf.rotation.x = -Math.PI / 2;
    [road, cap, leaf].forEach(o => { o.castShadow = o.receiveShadow = true; scene.add(o); });
    const m = new Matrix4(), q = new Quaternion(), at = new Vector3(), size = new Vector3(), look = new Vector3(), faces = new Vector3(0, 0, 1);
    const paintMaterial = new MeshStandardMaterial({ color: '#ffffff', roughness: .6 }), dashes = new InstancedMesh(new BoxGeometry(1, .2, 1), paintMaterial, 17);
    for (let i = 0; i < 17; i++) { const u = .06 + i * .054; q.setFromUnitVectors(faces, curve.getTangentAt(u)); dashes.setMatrixAt(i, m.compose(at.copy(curve.getPointAt(u)).setY(THICK + .1), q, size.set(1.7, 1, 8.4))); }
    dashes.receiveShadow = true; dashes.frustumCulled = false; scene.add(dashes);
    // Lights running along both kerbs.
    const LAMPS = 90, lampMaterial = new MeshBasicMaterial(), lamps = new InstancedMesh(new SphereGeometry(.52, 8, 6), lampMaterial, LAMPS); lamps.frustumCulled = false; scene.add(lamps);
    // The pin.
    const pin = new Group(), red = new MeshPhysicalMaterial({ roughness: .22, clearcoat: 1, clearcoatRoughness: .08, envMap: environment() });
    const profile = Array.from({ length: 41 }, (_, i) => { const k = i / 40; if (k < .5) { const v = k * 2; return new Vector2(Math.max(.01, 13.1 * v ** 1.12), v * 27); } const a = -.27 + (k - .5) * 2 * (Math.PI / 2 + .27); return new Vector2(Math.max(.01, 13.6 * Math.cos(a)), 30.6 + 13.6 * Math.sin(a)); });
    const drop = new Mesh(new LatheGeometry(profile, 56), red), eye = new Mesh(new SphereGeometry(6.4, 32, 20), paintMaterial); drop.castShadow = true; eye.position.set(0, 30.6 + 12.3 * .72, 12.3 * .69); eye.rotation.x = -.8; eye.scale.set(1.08, 1.08, .3); pin.rotation.y = -14 * Math.PI / 180; pin.add(drop, eye); scene.add(pin);
    const ringMaterial = new MeshBasicMaterial({ transparent: true, depthWrite: false }), rings = [0, 1].map(() => { const r = new Mesh(new RingGeometry(.93, 1, 64), ringMaterial.clone()); r.rotation.x = -Math.PI / 2; scene.add(r); return r; });
    const goal = new Vector3(X(183), 0, Z(108)); rings.forEach(r => r.position.set(goal.x, THICK + .3, goal.z + 3));
    it.car.scale.setScalar(4.4); scene.add(it.car);
    const beam = new SpotLight('#dff6ff', 0, 120, .5, .7, .6); beam.target = new Mesh(); scene.add(beam, beam.target);
    let shown = -1, lap = -1, asked = 0, before = 0, heading = new Vector3(0, 0, 1), dark = true;
    const cam = new Vector3(), aim = new Vector3(), chase = new Vector3();
    return {
        scene, camera,
        update(f) {
            shown = shown < 0 || !f.motion ? f.signal.progress : lerp(shown, f.signal.progress, 1 - Math.exp(-f.dt * 5));
            if (f.signal.action !== asked) { asked = f.signal.action; lap = 0; }
            if (lap >= 0) { lap += f.dt / 5.5; if (lap >= 1) lap = -1; }
            const ride = lap >= 0 ? smooth(0, 1, lap) : clamp(shown / .82), u = .03 + ride * .915, p = curve.getPointAt(u), d = curve.getTangentAt(u);
            heading = f.motion ? heading.lerp(d, .25).normalize() : heading.copy(d);
            it.car.position.set(p.x, THICK + .1, p.z); it.car.lookAt(look.copy(it.car.position).add(heading));
            const cross = heading.x * d.z - heading.z * d.x; it.body.rotation.z = clamp(cross * 2.5, -.12, .12); it.roll((u - before) * 160); before = u;
            beam.position.set(p.x, THICK + 6, p.z); beam.target.position.copy(p).addScaledVector(heading, 34); beam.target.updateMatrixWorld(); beam.intensity = dark ? 900 : 0;
            const here = lap < 0 ? smooth(.78, .9, shown) : smooth(.9, 1, lap), hop = f.motion ? Math.abs(Math.sin(f.t * 2.1)) * 3.2 * here : 0;
            pin.position.set(goal.x, THICK + 1.5 + hop + (1 - smooth(.24, .5, shown)) * 60, goal.z); pin.scale.setScalar(.001 + smooth(.24, .4, shown));
            rings.forEach((r, i) => { const k = f.motion ? (f.t * .45 + i * .5) % 1 : .6; r.scale.setScalar(6 + k * 24); (r.material as MeshBasicMaterial).opacity = here * (1 - k) * .8; });
            for (let i = 0; i < LAMPS; i++) {
                const way = i % 2 ? 1 : -1, v = (noise(i) + (f.motion ? f.t * .022 * (i % 2 ? 1 : 1.35) : 0)) % 1, w = width(v) / 2 - 1.1; at.copy(curve.getPointAt(v)).addScaledVector(side(v), w * way).setY(THICK + .5);
                lamps.setMatrixAt(i, m.makeTranslation(at.x, at.y, at.z));
            }
            lamps.instanceMatrix.needsUpdate = true;
            // Chase the car, then climb until the road becomes the logo.
            const rise = smooth(.06, .5, shown), tall = window.innerWidth <= 900, swing = f.motion ? Math.sin(f.t * .25) * 5 : 0;
            orbit(camera, { x: tall ? 0 : 2, z: -2, y: 8, azimuth: -14 + swing * rise + f.signal.spin + (f.over ? f.px * 5 : 0), polar: 44, distance: tall ? 330 : 345, aspect: f.aspect, fit: tall ? .8 : 1.62, sx: tall ? 0 : (f.rtl ? -1 : 1) * (f.aspect < 1.5 ? .22 : .18), sy: tall ? .06 : .03 });
            if (rise < 1) {
                cam.copy(camera.position); chase.copy(p).addScaledVector(heading, -46).add(at.set(0, 25, 0)).addScaledVector(side(u), 10);
                camera.position.copy(chase).lerp(cam, rise); aim.copy(p).addScaledVector(heading, 14).setY(5).lerp(look.set(tall ? 0 : 2, 8, -2), rise); camera.up.copy(UP); camera.lookAt(aim); camera.updateMatrixWorld();
            }
        },
        theme(isDark) {
            dark = isDark; const c = palette(dark); it.theme(dark); rig.theme(dark); red.color.set('#ff0f52'); red.emissive = new Color('#ff0f52'); red.emissiveIntensity = dark ? .28 : .05;
            surface.color.set(dark ? '#7fa9b8' : '#ffffff'); pale.color.set(dark ? '#2c8ea6' : '#4cc3e0'); lampMaterial.color.set(dark ? '#d8f8ff' : '#ffffff'); rings.forEach(r => (r.material as MeshBasicMaterial).color.set(c.hot));
        },
        dispose() { free(scene); },
    };
}

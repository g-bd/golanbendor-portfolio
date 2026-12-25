// A shared fleet for the Tel Aviv metropolitan area, told as one camera move: four people in one car, then the
// streets around them, then the whole metropolis (scripts/living/build-shared.py). The vehicles are those of three
// archived MATSim runs: today's private cars, 100,000 shared cars to the door, 75,000 between stops. Each one
// drives the links it really drove in the run, with the passengers it really had. One vehicle stands for ten.
// signal.focus is the step (0…4) and signal.progress (0…5) moves the camera. One unit is 25 m, as in the ride.
import { BufferAttribute, BufferGeometry, CapsuleGeometry, Color, DynamicDrawUsage, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LineBasicMaterial, LineLoop, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, CustomBlending, MaxEquation, NormalBlending, OneFactor, PerspectiveCamera, Quaternion, Scene, ShaderMaterial, Shape, SphereGeometry, Texture, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { StageScene } from './stage';
import { clamp, display, free, lerp, lights, noise, orbit, palette, smooth } from './kit';
import { buildRide, follow, RIDER_TINTS } from './ride';

interface Run { n: number; start: string; at: string; len: string; path: string; on?: string; evAt?: string; ev?: string }
interface Shared { from: number; to: number; nodes: string; a: string; b: string; area: string; today: Run; door: Run }
const SPEED = 18, UNIT = 50, MAP = 10;   // seconds of the morning per second here; 5 m steps per map unit (250 m); scene units per map unit
/** The run each step shows: today's cars (0), shared to the door (1), shared between stops (2). */
const RUNS = [1, 1, 1, 0, 2];
const get = <T,>(url: string) => fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.json() as Promise<T>; });
const bytes = (text: string) => { const raw = atob(text), out = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out.buffer; };

// From far away a vehicle is a light with a tail, always a few pixels wide.
const LIGHT = /* glsl */`
attribute vec4 aPose; attribute vec2 aLoad; uniform float uShow; uniform float uPixel; uniform float uFade; varying vec2 vAt; varying float vLoad; varying float vFront;
void main() {
    float start = clamp((aPose.y + 160.0) / 330.0, 0.0, 1.0) * 0.62 + aLoad.y * 0.1, rise = smoothstep(start, start + 0.2, uShow);   // a change sweeps from north to south
    vLoad = aLoad.x; vAt = position.xz; vFront = rise * uFade * smoothstep(0.1, 0.7, aLoad.x);
    float flash = 1.0 + 1.6 * rise * (1.0 - smoothstep(start + 0.2, start + 0.42, uShow)), w = uPixel * flash;
    vec2 side = vec2(-aPose.w, aPose.z), p = aPose.xy + side * (position.x * w * 5.0 + uPixel * 0.55) + aPose.zw * (0.12 - position.z) * w * 13.0;
    gl_Position = vFront < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(p.x, 0.02, p.y, 1.0);
}`;
const LIGHT_FRAGMENT = /* glsl */`
uniform vec3 uLow; uniform vec3 uHigh; uniform float uHalo; uniform float uGlow; varying vec2 vAt; varying float vLoad; varying float vFront;
void main() {
    float across = abs(vAt.x) * 5.0, back = vAt.y - 0.12, tail = 1.0 - smoothstep(0.0, 0.88, back), nose = smoothstep(-0.05, 0.0, back);
    float core = (1.0 - smoothstep(0.32, 0.62, across)) * nose * tail * tail, near = length(vec2(across, back * 13.0)), halo = exp(-near * near * 0.42) * uHalo;
    float head = 1.0 - smoothstep(0.35, 1.0, near);
    vec3 c = mix(uLow, uHigh, clamp(head * 0.45 + (vLoad - 1.0) / 9.0, 0.0, 0.8));
    float a = vFront * clamp(max(core * 0.7, head) + halo, 0.0, 1.0) * (0.45 + 0.55 * smoothstep(0.3, 1.0, vLoad));
    gl_FragColor = vec4(c * mix(1.0, a, uGlow), a);
}`;
const ROADS = /* glsl */`attribute float aFlow; varying float vFlow; void main() { vFlow = aFlow; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const ROADS_FRAGMENT = /* glsl */`uniform vec3 uDim; uniform vec3 uMid; uniform float uBase; varying float vFlow; void main() { gl_FragColor = vec4(mix(uDim, uMid, vFlow), uBase + (0.9 - uBase) * vFlow); }`;

/** A small car seen from above: a rounded body with a glass cabin, 4.4 m long, facing +z. */
export function smallCar() {
    const part = (points: [number, number][], width: number) => { const side = new Shape(); points.forEach(([x, y], i) => i ? side.lineTo(x, y) : side.moveTo(x, y)); return new ExtrudeGeometry(side, { depth: width - .2, bevelSize: .1, bevelThickness: .1, bevelSegments: 2 }).translate(0, 0, -width / 2 + .1).rotateY(-Math.PI / 2); };
    return mergeGeometries([part([[-2.1, .3], [-2.1, .82], [-1.7, .95], [1.1, .95], [2.05, .74], [2.1, .3]], 1.8), part([[-1.6, .95], [-1.1, 1.36], [.35, 1.36], [1.05, .95]], 1.56)].map(g => { g.clearGroups(); return g; }), true);
}

export async function fleetScene({ environment }: { environment: () => Texture }): Promise<StageScene> {
    const [data, ride] = await Promise.all([get<Shared>('/shared.json'), buildRide(environment)]), nodes = new Int16Array(bytes(data.nodes)), A = new Uint16Array(bytes(data.a)), B = new Uint16Array(bytes(data.b)), WINDOW = data.to - data.from - 20;
    const X = (n: number) => nodes[n * 2] / UNIT, Z = (n: number) => nodes[n * 2 + 1] / UNIT;
    // Links leaving each junction, in the order the file counts them.
    const first = new Int32Array(nodes.length / 2 + 1); A.forEach(a => first[a + 1]++); for (let i = 1; i < first.length; i++) first[i] += first[i - 1];
    const leave = new Int32Array(A.length), fill = first.slice(); A.forEach((a, i) => { leave[fill[a]++] = i; });

    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 3000), rig = lights(scene, 46, [-40, 70, 26]), map = new Group();
    map.scale.setScalar(MAP); map.position.set(-ride.at[0] * MAP, 0, -ride.at[1] * MAP); scene.add(map, ride.group);
    const pixel = { value: 1 }, fade = { value: 1 }, halo = { value: .3 }, strip = new BufferGeometry();
    strip.setAttribute('position', new BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, -.5, 0, 1, .5, 0, 1]), 3)); strip.setIndex([0, 2, 1, 1, 2, 3]);
    const flow = new Float32Array(A.length);

    function build(run: Run, shared: boolean) {
        const n = run.n, start = new Uint16Array(bytes(run.start)), at = new Int16Array(bytes(run.at)), len = new Uint16Array(bytes(run.len)), path = new Uint8Array(bytes(run.path)), room = path.length / 2 + n;
        const from = new Int32Array(n + 1), t0 = new Float32Array(room), t1 = new Float32Array(room), t2 = new Float32Array(room), link = new Uint16Array(room);
        let s = 0, p = 0;
        for (let v = 0; v < n; v++) {
            from[v] = s; let t = at[v] * 2, l = start[v]; const end = p + len[v]; let head = true;
            while (p < end) { const code = path[p++], go = path[p++] * 2, rest = code & 128 ? path[p++] * 8 : 0; if (!head) l = leave[first[B[l]] + (code & 31)]; head = false; link[s] = l; if (!shared) flow[l]++; t0[s] = t; t1[s] = t += go; t2[s] = t += rest; s++; }
        }
        from[n] = s;
        const evAt = shared ? new Uint16Array(bytes(run.evAt!)) : null, ev = shared ? new Uint16Array(bytes(run.ev!)) : null, base = shared ? new Uint8Array(bytes(run.on!)) : null, evFrom = new Int32Array(n + 1);
        if (evAt) { evAt.forEach(v => evFrom[v + 1]++); for (let i = 1; i <= n; i++) evFrom[i] += evFrom[i - 1]; }
        const pose = new InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(DynamicDrawUsage), load = new InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(DynamicDrawUsage);
        for (let v = 0; v < n; v++) { const x = Math.sin(v * 91.7) * 43758.5; load.array[v * 2 + 1] = x - Math.floor(x); }
        const show = { value: 0 }, uniforms = { uShow: show, uPixel: pixel, uFade: fade, uHalo: halo, uGlow: { value: 1 }, uLow: { value: display('#000') }, uHigh: { value: display('#000') } }, g = new InstancedBufferGeometry();
        g.index = strip.index; g.setAttribute('position', strip.getAttribute('position')); g.setAttribute('aPose', pose); g.setAttribute('aLoad', load); g.instanceCount = n;
        const mesh = new Mesh(g, new ShaderMaterial({ vertexShader: LIGHT, fragmentShader: LIGHT_FRAGMENT, uniforms, transparent: true, depthWrite: false, depthTest: false })); mesh.frustumCulled = false; mesh.renderOrder = 2; map.add(mesh);
        const step = new Int32Array(n), event = new Int32Array(n), P = pose.array, L = load.array; let last = 1e9, half = 0;
        return {
            n, show, uniforms, mesh, pose: P, load: L,
            move(t: number, ease: number, whole: boolean) {
                mesh.visible = show.value > 0 && fade.value > 0; if (!show.value) return;
                if (t < last) for (let v = 0; v < n; v++) { step[v] = from[v]; event[v] = evFrom[v]; }
                // Half of the vehicles move on each frame: at this scale nobody can tell, and phones stay smooth.
                const all = whole || ease >= 1 || t < last; last = t; half ^= 1;
                for (let v = all ? 0 : half; v < n; v += all ? 1 : 2) {
                    const end = from[v + 1] - 1; let i = step[v]; while (i < end && t >= t2[i]) i++; step[v] = i;
                    const a = A[link[i]], b = B[link[i]], ax = X(a), az = Z(a), dx = X(b) - ax, dz = Z(b) - az, l = Math.hypot(dx, dz) || 1, k = clamp((t - t0[i]) / Math.max(1, t1[i] - t0[i]));
                    P[v * 4] = ax + dx * k; P[v * 4 + 1] = az + dz * k; P[v * 4 + 2] = dx / l; P[v * 4 + 3] = dz / l;
                    let want: number;
                    if (ev && base) { let e = event[v]; const stop = evFrom[v + 1]; while (e < stop && (ev[e] & 4095) * 2 <= t) e++; event[v] = e; want = Math.max(t > t0[i] && t < t1[i] ? .34 : 0, e > evFrom[v] ? ev[e - 1] >> 12 : base[v]); }
                    else want = t < t0[from[v]] || (i === end && t >= t1[i]) ? 0 : 1;
                    L[v * 2] += (want - L[v * 2]) * ease;
                }
                pose.needsUpdate = load.needsUpdate = true;
            },
        };
    }
    type Moving = ReturnType<typeof build>;
    const pause = () => new Promise(done => setTimeout(done)); await pause();
    const runs: (Moving | null)[] = [build(data.today, false), null, null]; await pause(); runs[1] = build(data.door, true); await pause();
    let dark = true, asked = false;
    const tint = (run: Moving, i: number) => {
        const u = run.uniforms; u.uLow.value.copy(display(i ? (dark ? '#19a5c6' : '#0e7f9e') : palette(dark).hot)); u.uHigh.value.copy(display(i ? (dark ? '#f2fdff' : '#04303f') : (dark ? '#ffd9d4' : '#7d0a28')));
        // On the dark map the brightest light wins instead of adding up, so a crowded road keeps its colour.
        const mat = run.mesh.material; mat.blending = dark ? CustomBlending : NormalBlending; mat.blendEquation = MaxEquation; mat.blendSrc = mat.blendDst = OneFactor; u.uGlow.value = +dark; mat.needsUpdate = true;
    };
    const fetchStops = () => { if (asked) return; asked = true; get<Run>('/shared-stops.json').then(run => { runs[2] = build(run, true); tint(runs[2], 2); }).catch(() => { asked = false; }); };

    // The land as a thin plate in the sea, and the road network, brighter where today's cars drive most.
    const edge = new Int16Array(bytes(data.area)), land = new Shape(), shore = new Float32Array(edge.length / 2 * 3);
    for (let i = 0; i < edge.length / 2; i++) { const x = edge[i * 2] / UNIT, z = edge[i * 2 + 1] / UNIT; if (i) land.lineTo(x, -z); else land.moveTo(x, -z); shore.set([x, -.08, z], i * 3); }
    const plate = new Mesh(new ExtrudeGeometry(land, { depth: 2.4, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -2.5, 0), [new MeshBasicMaterial({ toneMapped: false }), new MeshBasicMaterial({ toneMapped: false })]);
    const rim = new LineLoop(new BufferGeometry().setAttribute('position', new BufferAttribute(shore, 3)), new LineBasicMaterial({ transparent: true, toneMapped: false }));
    const both = new Map<number, [number, number]>(); A.forEach((a, i) => { const b = B[i], key = Math.min(a, b) * 65536 + Math.max(a, b), old = both.get(key); if (old) old[1] += flow[i]; else both.set(key, [i, flow[i]]); });
    const road: number[] = [], busy: number[] = []; both.forEach(([i, count]) => { road.push(X(A[i]), -.05, Z(A[i]), X(B[i]), -.05, Z(B[i])); const v = Math.min(1, Math.sqrt(count / 90)); busy.push(v, v); });
    const roads = { uDim: { value: display('#000') }, uMid: { value: display('#000') }, uBase: { value: .4 } };
    const network = new LineSegments(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(road), 3)).setAttribute('aFlow', new BufferAttribute(new Float32Array(busy), 1)), new ShaderMaterial({ vertexShader: ROADS, fragmentShader: ROADS_FRAGMENT, uniforms: roads, transparent: true, depthWrite: false }));
    [plate, rim, network].forEach((o, i) => { o.frustumCulled = false; o.renderOrder = i - 3; map.add(o); });

    // Close to the ground, the shared cars around the ride are real little cars with their passengers on the roof.
    const CAP = innerWidth < 900 ? 90 : 170, paint = new MeshStandardMaterial({ roughness: .4 }), glass = new MeshStandardMaterial({ roughness: .25 }), skin = new MeshStandardMaterial({ roughness: .4 });
    const cars = new InstancedMesh(smallCar(), [paint, glass], CAP), people = new InstancedMesh(mergeGeometries([new CapsuleGeometry(.52, 1.25, 3, 10).translate(0, 1.15, 0), new SphereGeometry(.56, 12, 8).translate(0, 2.75, 0)]), skin, CAP * 4);
    [cars, people].forEach(o => { o.frustumCulled = false; o.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(o); }); people.setColorAt(0, new Color());
    const facing = new Float32Array(runs[1]!.n), tints = [new Color(), new Color(), new Color(), new Color()], m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), at = new Vector3(), size = new Vector3();
    const drive = (scale: number, dt: number) => {
        const { pose, load, n } = runs[1]!; let c = 0, p = 0;
        if (scale > .02) for (let v = 0; v < n && c < CAP; v++) {
            const x = pose[v * 4] * MAP + map.position.x, z = pose[v * 4 + 1] * MAP + map.position.z; if (load[v * 2] < .9 || Math.abs(x) > 130 || Math.abs(z) > 130) continue;
            let turn = Math.atan2(pose[v * 4 + 2], pose[v * 4 + 3]) - facing[v]; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2; facing[v] += turn * Math.min(1, dt * 9 + +!dt);
            const s = Math.sin(facing[v]), k = Math.cos(facing[v]), cx = x - k * .7, cz = z + s * .7; q.setFromAxisAngle(up, facing[v]);
            cars.setMatrixAt(c++, m.compose(at.set(cx, .02, cz), q, size.setScalar(scale)));
            for (let i = 0; i < Math.round(load[v * 2]); i++) { const a = (i % 2 ? .42 : -.42) * scale, b = (i < 2 ? .1 : -1.05) * scale; people.setMatrixAt(p, m.compose(at.set(cx + a * k + b * s, 1.3 * scale, cz - a * s + b * k), q, size.setScalar(scale * .52))); people.setColorAt(p++, tints[Math.floor(noise(v * 3.1 + i) * 4)]); }
        }
        cars.count = c; people.count = p; cars.visible = people.visible = c > 0; cars.instanceMatrix.needsUpdate = people.instanceMatrix.needsUpdate = true; people.instanceColor!.needsUpdate = true;
    };

    // Names on the map, in map units; the last one is the sea.
    const NAMES: [number, number][] = [[-14, 0], [12, -114], [-6, 80], [-66, 124], [-62, 8]], aim = new Vector3();
    let clock = 0, see = 0, started = false;
    return {
        scene, camera, film: true,
        update(f) {
            const step = clamp(Math.round(f.signal.focus ?? 0), 0, 4), want = clamp(f.signal.progress, 0, 5), narrow = f.aspect < 1, mode = RUNS[step];
            if (step > 1) fetchStops();
            see = started && f.motion ? lerp(see, want, 1 - Math.exp(-f.dt * 3.5)) : want;
            const streets = smooth(.7, 1.3, see), city = smooth(1.65, 2.5, see), grow = 1 + city * 3;
            clock = f.motion ? (clock + f.dt * SPEED) % WINDOW : WINDOW * .45; const seam = f.motion ? smooth(0, 14, clock) * smooth(WINDOW, WINDOW - 14, clock) : 1;
            fade.value = seam * smooth(.12, .5, city);
            // Leaving vehicles go first; the next run follows behind them.
            const shown = runs[mode] ? mode : 1;
            runs.forEach((run, i) => { if (run) run.show.value = f.motion && city > .3 ? clamp(run.show.value + f.dt * (i === shown ? .42 : -.7)) : +(i === shown); });
            const near = streets * (1 - smooth(.12, .34, city)), whole = near > 0 && city < .4; runs.forEach(run => run?.move(clock, f.motion ? Math.min(1, f.dt * (whole ? 6 : 11) + (seam < .02 ? 1 : 0)) : 1, whole));
            drive(1.5 * grow * near * seam, f.motion ? f.dt : 0);
            ride.group.visible = city < .42; if (ride.group.visible) ride.step(f, lerp(1, .95, streets) * grow * (1 - smooth(.18, .4, city)), 1 - smooth(.12, .4, city));
            if (!started || !f.motion) aim.copy(ride.look); else aim.lerp(ride.look, 1 - Math.exp(-f.dt * 7)); started = true; follow(rig.key, ride.look);
            // One move: the distance grows evenly to the eye, and the aim slides to the middle of the map only as fast as the view widens.
            const far = narrow ? 3500 : 4050 - 500 * smooth(3.9, 4.8, see) * +!f.rtl, d = Math.exp(lerp(lerp(Math.log(narrow ? 72 : 66), Math.log(250), streets), Math.log(far), city)), wide = clamp((d - 250) / (far - 250)), slide = clamp((d - 66) / 184) * .85;
            camera.near = d * .12; camera.far = d * 5;
            orbit(camera, {
                azimuth: lerp(lerp(24, 6, streets), narrow ? -12 : -17, city) + Math.max(0, see - 2.5) * 4 + f.signal.spin + (f.motion ? Math.sin(f.t * .12) * lerp(12, 2.5, city) : 0), polar: lerp(lerp(52, 46, streets), narrow ? 26 : 33, city), distance: d,
                x: lerp(aim.x * (1 - slide), map.position.x - 2 * MAP, wide), z: lerp(aim.z * (1 - slide), map.position.z + (narrow ? 14 : 8) * MAP, wide), aspect: f.aspect, fit: narrow ? .92 : 1.5, sx: narrow ? 0 : (f.rtl ? -lerp(.17, .22, city) : lerp(.25, .21, city)), sy: narrow ? -.2 : 0,
            });
            pixel.value = d / MAP * Math.max(1, (narrow ? .92 : 1.5) / f.aspect) * .536 * (narrow ? .0014 : .0021);
            // A name never lands on the text beside the map (or, on phones, below it).
            NAMES.forEach(([x, z], i) => { at.set(x * MAP + map.position.x, 0, z * MAP + map.position.z).project(camera); const clear = narrow ? at.y > .12 && Math.abs(at.x) < .86 : (f.rtl ? -at.x : at.x) > -.05 && Math.abs(at.y) < .92; f.signal.place?.(i, (at.x + 1) / 2, (1 - at.y) / 2, clear && at.y < .82 ? smooth(.7, .95, city) : 0); });
        },
        rest: ride.reset,
        theme(isDark) {
            dark = isDark; const [top, side] = plate.material as MeshBasicMaterial[]; top.color.set(dark ? '#090f14' : '#dde7eb'); side.color.set(dark ? '#10313c' : '#b4c8d0');
            rig.theme(dark); ride.theme(dark); rim.material.color.set(dark ? '#2b7f93' : '#7fa5b3'); rim.material.opacity = .8; halo.value = dark ? .2 : .06;
            roads.uDim.value.copy(display(dark ? '#1d3641' : '#b9cad2')); roads.uMid.value.copy(display(dark ? '#3d7f92' : '#7f9fac')); roads.uBase.value = dark ? .45 : .5;
            paint.color.set(dark ? '#bfe6ef' : '#f4f8f9'); glass.color.set(dark ? '#12323c' : '#33505c'); RIDER_TINTS[dark ? 'dark' : 'light'].forEach((tone, i) => tints[i].set(tone)); skin.emissive.set('#ffffff'); skin.emissiveIntensity = dark ? .06 : 0;
            runs.forEach((run, i) => run && tint(run, i));
        },
        dispose() { ride.dispose(); free(scene); strip.dispose(); },
    };
}

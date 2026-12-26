// A shared fleet for the Tel Aviv metropolitan area, told as one camera move: four people in one car, then the
// streets around them, then the whole metropolis (scripts/living/build-shared.py). The vehicles are those of three
// archived MATSim runs: today's private cars, 100,000 shared cars to the door, 75,000 between stops. Each one
// drives the links it really drove in the run, with the passengers it really had. One vehicle stands for ten.
// signal.focus is the step (0…4) and signal.progress (0…5) moves the camera. One unit is 25 m, as in the ride.
import { json } from '../files';
import { AmbientLight, DirectionalLight, BufferAttribute, BufferGeometry, Color, CustomBlending, DynamicDrawUsage, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedBufferGeometry, LineBasicMaterial, LineLoop, LineSegments, MaxEquation, Mesh, MeshBasicMaterial, NormalBlending, OneFactor, PerspectiveCamera, Scene, ShaderMaterial, ShadowMaterial, Shape, Texture, Vector3 } from 'three';
import { city as page } from '../cityStore';
import { APPROACH_SCALE, buildApproach } from './approach';
import type { Shade } from './shade';
import type { StageScene } from './stage';
import { clamp, display, free, lerp, lights, noise, orbit, palette, smooth } from './kit';
import { buildCast } from './models';
import { buildRide, follow, RIDER_TINTS } from './ride';
import { buildCity } from './city';
import { buildStreets } from './streets';
import { buildLife } from './life';

interface Run { n: number; start: string; at: string; len: string; path: string; on?: string; evAt?: string; ev?: string }
interface Shared { from: number; to: number; nodes: string; a: string; b: string; area: string; door: Run }
/** On the way from the streets to the metropolis the view rests over the whole city: how far along that is, and where it looks. */
const PAUSE = .62, TOWN = [62, -62];
const SPEED = 18, UNIT = 50, MAP = 10;   // seconds of the morning per second here; 5 m steps per map unit (250 m); scene units per map unit
/** The run each step shows: today's cars (0), shared to the door (1), shared between stops (2). */
const RUNS = [1, 1, 1, 0, 2];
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

export async function fleetScene({ environment }: { environment: () => Texture }): Promise<StageScene> {
    const CAP = innerWidth < 900 ? 36 : 110, casting = buildCast(environment(), { cars: CAP + 1, far: CAP, standing: 4, calm: 4, passers: innerWidth < 900 ? [6, 60] : [40, 240], bikes: 40 }), [cast, data, ride, streets3d, town3d] = await Promise.all([casting, json<Shared>('/shared.json'), casting.then(buildRide), buildStreets(), buildCity()]), nodes = new Int16Array(bytes(data.nodes)), A = new Uint16Array(bytes(data.a)), B = new Uint16Array(bytes(data.b)), WINDOW = data.to - data.from - 20;
    const X = (n: number) => nodes[n * 2] / UNIT, Z = (n: number) => nodes[n * 2 + 1] / UNIT;
    // Links leaving each junction, in the order the file counts them.
    const first = new Int32Array(nodes.length / 2 + 1); A.forEach(a => first[a + 1]++); for (let i = 1; i < first.length; i++) first[i] += first[i - 1];
    const leave = new Int32Array(A.length), fill = first.slice(); A.forEach((a, i) => { leave[fill[a]++] = i; });

    const life = buildLife(streets3d.blocks, streets3d.planted, ride.streets, ride.route), approach = await buildApproach(ride.at), scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 3000), rig = lights(scene, 46, [-34, 50, 62]), map = new Group();
    map.scale.setScalar(MAP); map.position.set(-ride.at[0] * MAP, 0, -ride.at[1] * MAP); map.add(approach.group); scene.add(map, town3d.group, streets3d.group, ride.group, cast.group); scene.traverse(o => { if ((o as Mesh).material instanceof ShadowMaterial) o.visible = false; });   // the streets take the shadows themselves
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
    const runs: (Moving | null)[] = [null, build(data.door, true), null]; await pause();
    let dark = true, asked = false;
    const tint = (run: Moving, i: number) => {
        const u = run.uniforms; u.uLow.value.copy(display(i ? (dark ? '#19a5c6' : '#0e7f9e') : palette(dark).hot)); u.uHigh.value.copy(display(i ? (dark ? '#f2fdff' : '#04303f') : (dark ? '#ffd9d4' : '#7d0a28')));
        // On the dark map the brightest light wins instead of adding up, so a crowded road keeps its colour.
        const mat = run.mesh.material; mat.blending = dark ? CustomBlending : NormalBlending; mat.blendEquation = MaxEquation; mat.blendSrc = mat.blendDst = OneFactor; u.uGlow.value = +dark; mat.needsUpdate = true;
    };
    const fetchStops = () => { if (asked) return; asked = true; json<Run>('/shared-stops.json').then(run => { runs[2] = build(run, true); tint(runs[2], 2); }).catch(() => { asked = false; }); };

    // The land as a thin plate in the sea, and the road network, brighter where today's cars drive most.
    const edge = new Int16Array(bytes(data.area)), land = new Shape(), shore = new Float32Array(edge.length / 2 * 3);
    for (let i = 0; i < edge.length / 2; i++) { const x = edge[i * 2] / UNIT, z = edge[i * 2 + 1] / UNIT; if (i) land.lineTo(x, -z); else land.moveTo(x, -z); shore.set([x, -.08, z], i * 3); }
    const plate = new Mesh(new ExtrudeGeometry(land, { depth: 2.4, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -2.5, 0), [new MeshBasicMaterial({ toneMapped: false, transparent: true }), new MeshBasicMaterial({ toneMapped: false, transparent: true })]);
    const rim = new LineLoop(new BufferGeometry().setAttribute('position', new BufferAttribute(shore, 3)), new LineBasicMaterial({ transparent: true, toneMapped: false }));
    const both = new Map<number, number[]>(); A.forEach((a, i) => { const b = B[i], key = Math.min(a, b) * 65536 + Math.max(a, b), old = both.get(key); if (old) old.push(i); else both.set(key, [i]); });
    const road: number[] = []; both.forEach(([i]) => { road.push(X(A[i]), -.05, Z(A[i]), X(B[i]), -.05, Z(B[i])); });
    const busy = new BufferAttribute(new Float32Array(both.size * 2), 1);
    const roads = { uDim: { value: display('#000') }, uMid: { value: display('#000') }, uBase: { value: .4 } };
    const network = new LineSegments(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(road), 3)).setAttribute('aFlow', busy), new ShaderMaterial({ vertexShader: ROADS, fragmentShader: ROADS_FRAGMENT, uniforms: roads, transparent: true, depthWrite: false }));
    /** Today's cars, which also say how busy each road is. Nobody sees them before the view is high above the city. */
    const fetchToday = () => json<Run>('/shared-today.json').then(run => { runs[0] = build(run, false); tint(runs[0], 0); let k = 0; both.forEach(links => { const v = Math.min(1, Math.sqrt(links.reduce((sum, i) => sum + flow[i], 0) / 90)); busy.array[k++] = v; busy.array[k++] = v; }); busy.needsUpdate = true; });
    /** What the chapter can open without. A drawing that stands still has to have it all at once. */
    const refine = async () => { for (const part of [cast.refine, fetchToday, town3d.refine]) await part().catch(() => {}); };
    [plate, rim, network].forEach((o, i) => { o.frustumCulled = false; o.renderOrder = i ? i - 3 : -9; map.add(o); });

    // Close to the ground, the shared cars around the ride are real little cars with their passengers inside.
    const facing = new Float32Array(runs[1]!.n), tints = [new Color(), new Color(), new Color(), new Color()], hull = new Color(), at = new Vector3();
    const drive = (scale: number, dt: number) => {
        const { pose, load, n } = runs[1]!; let c = 0; if (scale < .02) return;
        for (let v = 0; v < n && c < CAP; v++) {
            const x = pose[v * 4] * MAP + map.position.x, z = pose[v * 4 + 1] * MAP + map.position.z; if (load[v * 2] < .9 || Math.abs(x) > 46 || Math.abs(z) > 58) continue;
            let turn = Math.atan2(pose[v * 4 + 2], pose[v * 4 + 3]) - facing[v]; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2; facing[v] += turn * Math.min(1, dt * 9 + +!dt);
            cast.car(x - Math.cos(facing[v]) * .17, .005, z + Math.sin(facing[v]) * .17, facing[v], scale, hull, 0, true); c++;
            for (let i = 0; i < Math.min(4, Math.round(load[v * 2])); i++) cast.seat(i, Math.floor(noise(v * 7.7 + i) * 4), tints[Math.floor(noise(v * 3.1 + i) * 4)]);
        }
    };

    // Names on the map, in map units; the last one is the sea.
    const NAMES: [number, number][] = [[-14, 0], [12, -114], [-6, 80], [-66, 124], [-62, 8]], aim = new Vector3();
    const whole = matchMedia('(prefers-reduced-motion: reduce)').matches; if (whole) await refine();
    let drawn = whole ? 9 : 0;
    let clock = 0, see = 0, started = false; const air = { glow: 0, ring: 0, x: 0, z: 0 }, shade: Shade = { radius: .3, power: 1.2, air };
    return {
        scene, camera, film: true, shade,
        update(f) {
            const step = clamp(Math.round(f.signal.focus ?? 0), 0, 4), want = clamp(f.signal.progress, -1, 5), narrow = f.aspect < 1, mode = RUNS[step];
            if (step > 1) fetchStops();
            if (++drawn === 3) void refine();   // the first is drawn before the chapter is in view
            // If it gets ready only when the visitor is already on the way in, it still starts from the map they are looking at.
            see = started && f.motion ? lerp(see, want, 1 - Math.exp(-f.dt * 3.5)) : f.motion && want < 0 ? -1 : want;
            const streets = smooth(.7, 1.3, see), city = PAUSE * smooth(1.12, 1.84, see) + (1 - PAUSE) * smooth(1.97, 2.55, see), grow = 1 + city * 3;
            clock = f.motion ? (clock + f.dt * SPEED) % WINDOW : WINDOW * .45; const seam = f.motion ? smooth(0, 14, clock) * smooth(WINDOW, WINDOW - 14, clock) : 1;
            fade.value = seam * smooth(.1, .34, city);
            // Leaving vehicles go first; the next run follows behind them.
            const shown = runs[mode] ? mode : 1;
            runs.forEach((run, i) => { if (run) run.show.value = f.motion && city > .3 ? clamp(run.show.value + f.dt * (i === shown ? .42 : -.7)) : +(i === shown); });
            cast.begin(f.motion ? f.t : 0); const near = streets * (1 - smooth(.12, .34, city)), whole = near > 0 && city < .4; runs.forEach(run => run?.move(clock, f.motion ? Math.min(1, f.dt * (whole ? 6 : 11) + (seam < .02 ? 1 : 0)) : 1, whole));
            drive(.42 * grow * near * seam, f.motion ? f.dt : 0);
            // The way in: 0 is the map of the chapter before, 1 is beside the car. The town grows out of the map on the way down.
            const into = f.motion ? clamp(see + 1) : 1, fall = smooth(.06, 1, into), town = smooth(.34, .62, into), rise = smooth(.4, .84, into); f.signal.arrive?.(smooth(0, .05, into), smooth(.6, .92, into)); f.signal.over = into > .001 ? 1 : 0;
            const high = camera.position.y * 1.3 / (narrow ? 1.7 : 1), detail = 1 - smooth(75, 150, high), ground = (1 - smooth(PAUSE + .02, PAUSE + .17, city)) * town; town3d.update(f.t, ground, detail, rise); streets3d.update(ground * detail, rise, ride.at3, smooth(.7, 1, into) * (1 - streets), camera.position.y * 1.3, camera.position); (plate.material as MeshBasicMaterial[]).forEach(m => { m.opacity = smooth(.12, .4, into); }); plate.visible = into > .12; rim.material.opacity = .8 * (1 - ground); rim.visible = ground < .99 && into > .5; network.visible = into > .5; ride.group.visible = city < .42 && into > .3; if (ride.group.visible) ride.step(f, lerp(1, 2.1, streets) * grow * (1 - smooth(.18, .4, city)), 1 - smooth(.12, .4, city));
            // People out in the streets, once the town stands and until the view is too wide to see them.
            life.step(cast, f.motion ? f.dt : 0, ride.look, ride.at3, ride.heading(), lerp(8.5, narrow ? 24 : 34, streets), smooth(.86, 1, into) * (1 - smooth(.06, .26, city)) * +(ride.group.visible), 1 + streets * .35);
            cast.end(); f.signal.tell?.(ride.state);
            if (!started || !f.motion) aim.copy(ride.look); else aim.lerp(ride.look, 1 - Math.exp(-f.dt * 16)); started = true; follow(rig.key, city > .4 ? ride.look : aim, lerp(6.5, 40, streets));
            // One move: the distance grows evenly to the eye, and the aim slides to the middle of the map only as fast as the view widens.
            const far = narrow ? 3500 : 4050 - 500 * smooth(3.9, 4.8, see) * +!f.rtl, d = Math.exp(lerp(lerp(Math.log(narrow ? 7.8 : 7), Math.log(narrow ? 40 : 42), streets), Math.log(far), city)), rest = Math.exp(lerp(Math.log(42), Math.log(far), PAUSE)), over = clamp((d - 42) / (rest - 42)), wide = clamp((d - rest) / (far - rest)), slide = clamp((d - 8) / 34) * .6;
            const goal = {
                azimuth: lerp(lerp(28, 8, streets), narrow ? -12 : -17, city) + Math.max(0, see - 2.5) * 4 + f.signal.spin + (f.motion ? Math.sin(f.t * .12) * lerp(12, 2.5, city) : 0), polar: lerp(lerp(37, 42, streets), narrow ? 26 : 33, city), distance: d,
                x: lerp(lerp(aim.x * (1 - slide), TOWN[0], over), map.position.x - 2 * MAP, wide), z: lerp(lerp(aim.z * (1 - slide), TOWN[1], over), map.position.z + (narrow ? 14 : 8) * MAP, wide), aspect: f.aspect, fit: narrow ? .92 : 1.5, sx: narrow ? 0 : (f.rtl ? -lerp(.17, .22, city) : lerp(.25, .21, city)), sy: narrow ? -.17 : .05 * (1 - city),
            };
            let near2 = d; air.glow = (dark ? .8 : .1) * smooth(.62, .92, into) * (1 - smooth(.02, .2, city));   // the lamps, windows and lines of the ride light the air around them
            if (into < 1) {
                // Start exactly where the page's own camera stands, and let the target slide to the car only as fast as the view narrows.
                const v = narrow || !page.view ? { azimuth: f.rtl && !narrow ? 14 : -14, polar: narrow ? 40 : 48, distance: narrow ? 880 : 520, tx: 0, tz: 6, sx: narrow ? 0 : f.rtl ? -.19 : .19, sy: narrow ? -.16 : 0, height: 2.5 } : page.view, s = APPROACH_SCALE * MAP;
                const start = v.distance * s, end = d * Math.max(1, goal.fit / f.aspect); near2 = Math.exp(lerp(Math.log(start), Math.log(end), fall)); const wide2 = clamp((near2 - end) / (start - end)), turn = smooth(.1, 1, into), [hx, hz] = approach.flat(v.tx, v.tz);
                Object.assign(goal, { azimuth: lerp(v.azimuth, goal.azimuth, turn), polar: lerp(v.polar, goal.polar, turn), distance: near2, fit: .01, x: lerp(goal.x, hx * MAP + map.position.x, wide2), z: lerp(goal.z, hz * MAP + map.position.z, wide2), sx: lerp(v.sx, goal.sx, fall), sy: lerp(v.sy, goal.sy, fall) });
                approach.update(page.view?.clockTime ?? f.t, smooth(.14, .56, into), 1 - smooth(.5, .74, into), f.height * f.aspect, f.height, Math.min(devicePixelRatio, 2), near2, v.height);
            } else approach.group.visible = false;
            shade.radius = into < .5 ? 0 : .3 * (1 - smooth(60, 130, near2)); camera.near = near2 * .12; camera.far = near2 * 5; orbit(camera, goal);
            pixel.value = d / MAP * Math.max(1, (narrow ? .92 : 1.5) / f.aspect) * .536 * (narrow ? .0014 : .0021) * (1 + .5 * ground);
            // A name never lands on the text beside the map (or, on phones, below it).
            NAMES.forEach(([x, z], i) => { at.set(x * MAP + map.position.x, 0, z * MAP + map.position.z).project(camera); const clear = narrow ? at.y > .12 && Math.abs(at.x) < .86 : (f.rtl ? -at.x : at.x) > -.05 && Math.abs(at.y) < .92; f.signal.place?.(i, (at.x + 1) / 2, (1 - at.y) / 2, clear && at.y < .82 ? smooth(.7, .95, city) : 0); });
        },
        rest: ride.reset,
        theme(isDark) {
            dark = isDark; const [top, side] = plate.material as MeshBasicMaterial[]; top.color.set(dark ? '#090f14' : '#dde7eb'); side.color.set(dark ? '#10313c' : '#b4c8d0');
            rig.theme(dark); scene.traverse(o => { if (o instanceof DirectionalLight && o !== rig.key) { o.color.set(dark ? '#8d6f86' : '#bcd4ee'); o.intensity = dark ? .3 : .45; } if (o instanceof AmbientLight) { o.color.set(dark ? '#5f76b0' : '#c9d8ee'); o.intensity = dark ? .42 : 1.05; } }); rig.key.color.set(dark ? '#a3bdf0' : '#ffd6a0'); rig.key.intensity = dark ? 1.05 : 3.4;
            ride.theme(dark); streets3d.theme(dark); town3d.theme(dark); approach.theme(dark); cast.theme(dark); life.theme(dark); hull.set(dark ? '#dcebf0' : '#ffffff'); rim.material.color.set(dark ? '#2b7f93' : '#7fa5b3'); halo.value = dark ? .2 : .06;
            roads.uDim.value.copy(display(dark ? '#1d3641' : '#b9cad2')); roads.uMid.value.copy(display(dark ? '#3d7f92' : '#7f9fac')); roads.uBase.value = dark ? .45 : .5;
            RIDER_TINTS[dark ? 'dark' : 'light'].forEach((tone, i) => tints[i].set(tone));
            runs.forEach((run, i) => run && tint(run, i));
        },
        dispose() { free(scene); strip.dispose(); streets3d.dispose(); town3d.dispose(); },
    };
}

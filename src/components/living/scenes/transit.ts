// Two public-transport surveys, from the data of two public viewers (scripts/living/build-transit.mjs).
//   rail  a column per surveyed station: boardings counted there on its own survey date
//   bus   beads stacked on every street in the Tel Aviv area: passengers counted on board, over all surveyed trips
// One bead is not one passenger: the height of a stack is the count. The trains and the moving dots are not data.
import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Points, Quaternion, Scene, ShaderMaterial, Vector3 } from 'three';
import type { Frame, StageScene } from './stage';
import { display, free, ground, lerp, lights, noise, orbit, palette, smooth } from './kit';

type Station = [x: number, z: number, boardings: number, en: string, he: string, year: string];
interface Transit { rail: { links: number[]; stations: Station[] }; bus: { peak: number; links: number[] } }
let data: Promise<Transit> | null = null;
const transit = () => (data ??= fetch('/transit.json').then(r => { if (!r.ok) throw new Error('transit'); return r.json() as Promise<Transit>; }).catch(error => { data = null; throw error; }));
const screen = new Vector3();
const say = (f: Frame, camera: PerspectiveCamera, text: string, x: number, y: number, z: number) => { screen.set(x, y, z).project(camera); f.signal.label?.(text, (screen.x + 1) / 2, (1 - screen.y) / 2); };

export async function railScene(): Promise<StageScene> {
    const { rail } = await transit(), stations = rail.stations.map(([x, z, n, en, he, year]) => ({ x: x / 10, z: z / 10, n, en, he, year }));
    const top = Math.max(...stations.map(s => s.n)), counted = stations.filter(s => s.n).sort((a, b) => b.n - a.n), tall = counted.map(s => 3 + 40 * s.n / top);
    const links = Array.from({ length: rail.links.length / 2 }, (_, i) => [rail.links[i * 2], rail.links[i * 2 + 1]]), next = stations.map((): number[] => []); links.forEach(([a, b]) => { next[a].push(b); next[b].push(a); });
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 2000), rig = lights(scene, 120, [-80, 120, 40]);
    const steel = new MeshStandardMaterial({ roughness: .6 }), column = new MeshStandardMaterial({ roughness: .35 }), glow = new MeshBasicMaterial(), plain = new MeshStandardMaterial({ roughness: .7 });
    const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), at = new Vector3(), size = new Vector3(), hit = new Vector3();
    // Two rails per link, and a disc for every station.
    const track = new InstancedMesh(new BoxGeometry(1, .35, .28), steel, links.length * 2), discs = new InstancedMesh(new CylinderGeometry(1.15, 1.15, .7, 20), plain, stations.length);
    links.forEach(([a, b], i) => { const p = stations[a], r = stations[b], dx = r.x - p.x, dz = r.z - p.z, l = Math.hypot(dx, dz); q.setFromAxisAngle(up, -Math.atan2(dz, dx)); [-.42, .42].forEach((o, k) => track.setMatrixAt(i * 2 + k, m.compose(at.set((p.x + r.x) / 2 - dz / l * o, .3, (p.z + r.z) / 2 + dx / l * o), q, size.set(l, 1, 1)))); });
    q.identity(); stations.forEach((s, i) => discs.setMatrixAt(i, m.compose(at.set(s.x, .35, s.z), q, size.set(1, 1, 1))));
    const columns = new InstancedMesh(new CylinderGeometry(1.7, 1.7, 1, 24), column, counted.length), caps = new InstancedMesh(new CylinderGeometry(1.7, 1.7, .5, 24), glow, counted.length);
    const TRAINS = 13, CARS = 3, cars = new InstancedMesh(new BoxGeometry(2.5, 1, 1.15), glow, TRAINS * CARS);
    const trains = Array.from({ length: TRAINS }, (_, i) => { const [a, b] = links[Math.floor(noise(i + 3) * links.length)]; return { a, b, before: -1, d: noise(i) * 4, speed: 5 + noise(i + 9) * 3, seed: i }; });
    [track, discs, columns, caps, cars].forEach(o => { o.frustumCulled = false; scene.add(o); }); columns.castShadow = true; columns.receiveShadow = true;
    let intro = 0, tour = 0, chosen = 0, light = counted.map(() => 0), turn = 0;
    return {
        scene, camera,
        update(f) {
            intro = f.motion ? Math.min(1, intro + f.dt / 2.4) : 1; tour += f.dt;
            const narrow = f.aspect < .85, wide = f.aspect > 1.25;
            turn = lerp(turn, f.over ? f.px * 7 : 0, .06);
            orbit(camera, { azimuth: (wide ? 58 : 27) + (f.signal.progress - .5) * (wide ? 30 : 46) + f.signal.spin + turn + (f.motion ? Math.sin(f.t * .17) * 4 : 0), polar: 47, distance: narrow ? 330 : wide ? 300 : 322, aspect: f.aspect, fit: .98, x: 2, z: 4, y: wide ? 4 : 5 });
            // The pointer picks a station; otherwise the busiest ones introduce themselves in turn.
            let best = -1;
            if (f.over && ground(camera, f.px, f.py, hit)) { let d = 1e9; counted.forEach((s, i) => { screen.set(s.x, tall[i] * .5, s.z).project(camera); const e = Math.hypot((screen.x - f.px) * f.aspect, (screen.y - f.py) * .6); if (e < d) { d = e; best = i; } }); if (d > .22) best = -1; }
            if (best >= 0) { chosen = best; tour = 0; } else if (tour > 3.2) { tour = 0; chosen = (chosen + 1) % 8; }
            counted.forEach((s, i) => {
                const h = Math.max(.02, tall[i] * smooth(0, 1, intro * 1.7 - (s.z + 100) / 200 * .7)); light[i] = lerp(light[i], +(i === chosen), .12);
                const wide = 1 + light[i] * .35; m.compose(at.set(s.x, h / 2 + .4, s.z), q, size.set(wide, h, wide)); columns.setMatrixAt(i, m); m.compose(at.set(s.x, h + .6, s.z), q, size.set(wide * 1.02, 1 + light[i] * 1.6, wide * 1.02)); caps.setMatrixAt(i, m);
            });
            columns.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
            trains.forEach((t, i) => {
                let p = stations[t.a], r = stations[t.b], l = Math.hypot(r.x - p.x, r.z - p.z); t.d += f.dt * t.speed;
                if (t.d > l) { const ways = next[t.b].filter(n => n !== t.a), to = ways.length ? ways[Math.floor(noise(++t.seed + i * 17) * ways.length)] : t.a; t.before = t.a; t.a = t.b; t.b = to; t.d -= l; p = stations[t.a]; r = stations[t.b]; l = Math.hypot(r.x - p.x, r.z - p.z); }
                const dx = (r.x - p.x) / l, dz = (r.z - p.z) / l;
                for (let c = 0; c < CARS; c++) {
                    let d = t.d - c * 2.8, x = p.x + dx * d, z = p.z + dz * d, ax = dx, az = dz;
                    // The last cars are still on the previous stretch.
                    if (d < 0 && t.before >= 0) { const o = stations[t.before], k = Math.hypot(p.x - o.x, p.z - o.z); ax = (p.x - o.x) / k; az = (p.z - o.z) / k; x = p.x + ax * d; z = p.z + az * d; } else if (d < 0) d = 0;
                    q.setFromAxisAngle(up, -Math.atan2(az, ax)); cars.setMatrixAt(i * CARS + c, m.compose(at.set(x, 1.15, z), q, size.setScalar(intro)));
                }
            });
            q.identity(); cars.instanceMatrix.needsUpdate = true;
            const s = counted[chosen]; if (intro > .8) say(f, camera, `${f.rtl ? s.he : s.en}|${s.n.toLocaleString('en-US')}|${s.year}`, s.x, tall[chosen] + 3, s.z);
        },
        rest() { intro = 0; light = counted.map(() => 0); },
        theme(dark) {
            const c = palette(dark); rig.theme(dark); steel.color.set(dark ? '#4c7484' : '#7f9aa6'); plain.color.set(dark ? '#7fa3b1' : '#5d7d8b'); column.color.set(dark ? '#1f8fa8' : c.cyan); column.emissive.set(dark ? '#0b3a46' : '#000'); glow.color.set(dark ? '#d8f7fc' : '#0b1f2b');
        },
        dispose() { free(scene); },
    };
}

const WALLS = /* glsl */`
attribute vec4 aLine; attribute float aLoad; uniform float uIntro; uniform vec3 uLens; uniform vec3 uDim; uniform vec3 uMid; uniform vec3 uCyan; uniform vec3 uWhite;
varying vec3 vColor; varying float vUp; varying float vShade; varying float vTop;
void main() {
    vec2 a = aLine.xy, b = aLine.zw, m = (a + b) * 0.5, d = normalize(b - a + 0.0001), n = vec2(-d.y, d.x);
    float lens = uLens.z * exp(-dot(m - uLens.xy, m - uLens.xy) / 90.0), rise = smoothstep(0.0, 0.5, uIntro * 1.5 - (m.y + 100.0) / 200.0);
    float h = 0.18 + 0.4 * rise;
    vColor = mix(mix(uDim, uMid, smoothstep(0.04, 0.28, aLoad)), uCyan, smoothstep(0.24, 0.6, aLoad)); vColor = mix(vColor, uWhite, 0.75 * smoothstep(0.62, 1.0, aLoad) + lens * 0.35);
    float w = 0.34 + 0.75 * aLoad; vec2 p = mix(a - d * w * 0.5, b + d * w * 0.5, position.x) + n * position.z * w;
    vUp = position.y; vTop = abs(position.z) > 0.0 ? 1.0 : 0.0; vShade = 0.62 + 0.38 * abs(dot(n, vec2(0.83, 0.55)));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, position.y * h, p.y, 1.0);
}`;
const WALLS_FRAGMENT = /* glsl */`
uniform vec3 uBg; uniform float uLight; varying vec3 vColor; varying float vUp; varying float vShade; varying float vTop;
void main() {
    vec3 side = mix(mix(uBg, vColor, 0.12 + 0.66 * pow(vUp, 1.3)), mix(vColor, vec3(1.0), 0.18) * (0.78 + 0.22 * vUp), uLight) * mix(vShade, 1.0, 0.25);
    gl_FragColor = vec4(mix(side, vColor, vTop), 1.0);
}`;
const BEADS = /* glsl */`
attribute vec4 aBead; uniform float uIntro; uniform float uTime; uniform float uSize; uniform vec3 uLens; varying float vTone; varying float vGlow; varying float vOn;
void main() {
    float lens = uLens.z * exp(-dot(aBead.xz - uLens.xy, aBead.xz - uLens.xy) / 60.0), t = clamp(uIntro * 2.0 - (aBead.z + 100.0) / 200.0 * 0.62 - aBead.y / 30.0 * 0.5 - aBead.w * 0.08, 0.0, 1.0) / 0.3;
    // Every bead falls onto its stack, and settles with one small bounce.
    float fall = t < 1.0 ? (1.0 - t * t) * 34.0 : abs(sin((t - 1.0) * 5.0)) * 1.6 * exp(-(t - 1.0) * 4.0);
    vec3 p = vec3(aBead.x, 0.62 + aBead.y * (1.0 + lens * 0.55) + max(0.0, fall) + lens * 0.7 * sin(uTime * 4.0 + aBead.w * 6.28 + aBead.y), aBead.z); vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view; gl_PointSize = uSize * 1.32 / -view.z; vTone = clamp(aBead.y / 26.0, 0.0, 1.0); vGlow = lens; vOn = step(0.001, t);
}`;
const BEADS_FRAGMENT = /* glsl */`
uniform vec3 uLow; uniform vec3 uHigh; uniform vec3 uTop; uniform float uLight; varying float vTone; varying float vGlow; varying float vOn;
void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0 || vOn < 0.5) discard;
    vec3 n = vec3(p.x, -p.y, sqrt(1.0 - r)), c = mix(mix(uLow, uHigh, smoothstep(0.0, 0.3, vTone)), uTop, smoothstep(0.35, 0.95, vTone));
    float lit = max(0.0, dot(n, normalize(vec3(-0.45, 0.75, 0.5)))), rim = pow(max(0.0, dot(n, normalize(vec3(-0.3, 0.6, 0.75)))), 26.0);
    gl_FragColor = vec4(c * mix(0.34 + 0.8 * lit, 0.62 + 0.46 * lit, uLight) + rim * 0.4 + vGlow * 0.16, 1.0);
}`;
const RIDERS = /* glsl */`
attribute vec4 aLine; attribute vec3 aSeed; uniform float uIntro; uniform float uTime; uniform float uSize; varying float vAlpha;
void main() {
    float along = fract(aSeed.x + uTime * (0.5 + 0.5 * aSeed.y) * 5.0 / max(3.0, distance(aLine.xy, aLine.zw))), rise = smoothstep(0.0, 0.5, uIntro * 1.5 - (aLine.y + 100.0) / 200.0);
    vec2 p = mix(aLine.xy, aLine.zw, along); vec4 view = modelViewMatrix * vec4(p.x, 1.6 + 30.0 * aSeed.z * aSeed.z * rise, p.y, 1.0);
    gl_Position = projectionMatrix * view; gl_PointSize = uSize * 0.5 / -view.z; vAlpha = rise * smoothstep(0.0, 0.15, along) * smoothstep(1.0, 0.85, along);
}`;
const RIDERS_FRAGMENT = /* glsl */`uniform vec3 uWhite; varying float vAlpha; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uWhite, vAlpha * (1.0 - smoothstep(0.6, 1.0, d))); }`;

export async function busScene(): Promise<StageScene> {
    const { bus: { links, peak } } = await transit(), count = links.length / 5, line = new Float32Array(count * 4), load = new Float32Array(count);
    for (let i = 0; i < count; i++) { for (let k = 0; k < 4; k++) line[i * 4 + k] = links[i * 5 + k] / 10; load[i] = links[i * 5 + 4] / 99; }
    const uniforms = { uIntro: { value: 0 }, uTime: { value: 0 }, uSize: { value: 1 }, uLight: { value: 0 }, uLens: { value: new Vector3() }, uDim: { value: display('#000') }, uMid: { value: display('#000') }, uCyan: { value: display('#000') }, uWhite: { value: display('#000') }, uBg: { value: display('#000') }, uLow: { value: display('#000') }, uHigh: { value: display('#000') }, uTop: { value: display('#000') } };
    const shape = new InstancedBufferGeometry(); shape.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, -.5, 1, 1, -.5, 0, 1, .5, 1, 1, .5]), 3)); shape.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]);
    shape.setAttribute('aLine', new InstancedBufferAttribute(line, 4)); shape.setAttribute('aLoad', new InstancedBufferAttribute(load, 1)); shape.instanceCount = count;
    const walls = new Mesh(shape, new ShaderMaterial({ vertexShader: WALLS, fragmentShader: WALLS_FRAGMENT, side: DoubleSide, uniforms }));
    const DOTS = innerWidth < 900 ? 900 : 1700, reach: number[] = []; let run = 0; for (let i = 0; i < count; i++) { run += Math.hypot(line[i * 4 + 2] - line[i * 4], line[i * 4 + 3] - line[i * 4 + 1]) * load[i] ** 2; reach.push(run); }
    const road = new Float32Array(DOTS * 4), seed = new Float32Array(DOTS * 3);
    for (let i = 0; i < DOTS; i++) { const pick = noise(i + .31) * run; let lo = 0, hi = count - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (reach[mid] < pick) lo = mid + 1; else hi = mid; } const back = noise(i + .9) > .5; for (let k = 0; k < 4; k++) road[i * 4 + k] = line[lo * 4 + (back ? (k + 2) % 4 : k)]; seed.set([noise(i + .5), noise(i + .7), load[lo]], i * 3); }
    const crowd = new BufferGeometry(); crowd.setAttribute('position', new BufferAttribute(new Float32Array(DOTS * 3), 3)); crowd.setAttribute('aLine', new BufferAttribute(road, 4)); crowd.setAttribute('aSeed', new BufferAttribute(seed, 3));
    const riders = new Points(crowd, new ShaderMaterial({ vertexShader: RIDERS, fragmentShader: RIDERS_FRAGMENT, transparent: true, depthWrite: false, uniforms }));
    // A stack every bead's width along a street, as high as its passengers. The two directions of a street share one row.
    const beads: number[] = [], step = innerWidth < 900 ? 1.7 : 1.15, taken = new Map<string, number>(); let left = 0;
    for (let i = 0; i < count; i++) { const [x1, z1, x2, z2] = line.subarray(i * 4, i * 4 + 4), l = Math.hypot(x2 - x1, z2 - z1), tall = 30 * load[i] ** 2; if (tall < .7) continue; for (; left < l; left += step) { const x = lerp(x1, x2, left / l), z = lerp(z1, z2, left / l), key = `${Math.round(x / step)},${Math.round(z / step)}`, from = taken.get(key) ?? 0, to = Math.floor(tall); if (to <= from) continue; for (let y = from; y < to; y++) beads.push(x, y * .98, z, noise(beads.length)); taken.set(key, to); } left -= l; }
    const heap = new BufferGeometry(); heap.setAttribute('position', new BufferAttribute(new Float32Array(beads.length / 4 * 3), 3)); heap.setAttribute('aBead', new BufferAttribute(new Float32Array(beads), 4)); const stacks = new Points(heap, new ShaderMaterial({ vertexShader: BEADS, fragmentShader: BEADS_FRAGMENT, uniforms }));
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 2000), hit = new Vector3(); [walls, stacks, riders].forEach(o => { o.frustumCulled = false; scene.add(o); });
    let intro = 0, lens = 0, wasOver = false;
    return {
        scene, camera,
        update(f) {
            intro = f.motion ? Math.min(1, intro + f.dt / 3) : 1; uniforms.uIntro.value = intro; uniforms.uTime.value = f.t; uniforms.uSize.value = f.height / (2 * Math.tan(Math.PI / 12)); riders.visible = f.motion;
            orbit(camera, { azimuth: -26 + (f.signal.progress - .5) * 40 + f.signal.spin + (f.motion ? Math.sin(f.t * .19) * 4 : 0), polar: 47, distance: 404, aspect: f.aspect, fit: 1, x: 12, z: 6, y: -4 });
            const found = f.over && ground(camera, f.px, f.py, hit); lens = lerp(lens, found ? 1 : 0, .14); if (found) uniforms.uLens.value.set(hit.x, hit.z, lens); else uniforms.uLens.value.z = lens;
            if (found) {
                // The busiest street within reach of the pointer.
                let best = -1, score = 0; for (let i = 0; i < count; i++) { const x = (line[i * 4] + line[i * 4 + 2]) / 2 - hit.x, z = (line[i * 4 + 1] + line[i * 4 + 3]) / 2 - hit.z, d = x * x + z * z; if (d < 40) { const v = load[i] * (1 - d / 50); if (v > score) { score = v; best = i; } } }
                if (best >= 0) { const n = peak * load[best] ** 2, step = n > 1000 ? 100 : 10; say(f, camera, `|${(Math.max(step, Math.round(n / step) * step)).toLocaleString('en-US')}|`, (line[best * 4] + line[best * 4 + 2]) / 2, 2 + 30 * load[best] ** 2, (line[best * 4 + 1] + line[best * 4 + 3]) / 2); } else f.signal.label?.(null, 0, 0);
            } else if (wasOver) f.signal.label?.(null, 0, 0);
            wasOver = !!found;
        },
        rest() { intro = 0; },
        theme(dark) { const c = palette(dark); (['Dim', 'Mid', 'Cyan', 'White', 'Bg'] as const).forEach(k => uniforms[`u${k}`].value.copy(display(c[k.toLowerCase() as 'dim']))); uniforms.uLight.value = +!dark; uniforms.uCyan.value.copy(display(dark ? '#8a6a2c' : '#b98b3a')); uniforms.uLow.value.copy(display(dark ? '#8d5a12' : '#c98a1e')); uniforms.uHigh.value.copy(display(dark ? '#ffb521' : '#f2a71b')); uniforms.uTop.value.copy(display(dark ? '#ff5a4d' : '#c8203f')); },
        dispose() { free(scene); },
    };
}

// Three versions of one morning in Sioux Falls, the standard test network of transport research,
// with the doubled population of the 2018 paper (scripts/living/build-lanes.py):
//   0  no bus lanes    buses share the road with the cars
//   1  added           a new lane beside the road, for buses
//   2  converted       one of the existing lanes becomes the bus lane
// Every bus is where it was in that run. The number of cars on each road and their speed are the
// run's too; which car is where along the road is drawn. Roads and vehicles are enlarged.
import { BoxGeometry, BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial } from 'three';
import type { StageScene } from './stage';
import { clamp, display, free, lerp, noise, orbit, palette, smooth } from './kit';

interface Lanes { from: number; to: number; step: number; links: [number, number, number, number, number, number][]; runs: { full: string[]; speed: string[]; rides: number[][] }[] }
const SPEED = 55, W = 1.16, GAP = 1.9;   // seconds per second; lane width; road length one car takes up when traffic stands still
/** The busiest part of the network, where the camera looks. */
const AT = [-12, 42];
const ROAD = /* glsl */`
attribute vec4 aLine; attribute vec2 aRoad; uniform vec2 uState; uniform float uBusLane; varying vec2 vAt; varying float vLanes; varying float vLength; varying float vShow;
void main() {
    vec2 d = normalize(aLine.zw - aLine.xy), n = vec2(-d.y, d.x); float extra = uState.x, taken = uState.y;
    float from = uBusLane > 0.5 ? aRoad.x - taken : 0.0, wide = uBusLane > 0.5 ? 1.0 : aRoad.x - taken * aRoad.y;
    vShow = uBusLane > 0.5 ? aRoad.y * max(extra, taken) : 1.0; wide *= uBusLane > 0.5 ? vShow : 1.0;
    vLanes = wide; vLength = distance(aLine.xy, aLine.zw); vAt = vec2(position.x * vLength, (position.z + 0.5) * wide);
    vec2 p = mix(aLine.xy, aLine.zw, position.x) + d * (position.x - 0.5) * 0.9 + n * (0.18 + (from + (position.z + 0.5) * wide) * ${W.toFixed(2)});
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, uBusLane * 0.03, p.y, 1.0);
}`;
const ROAD_FRAGMENT = /* glsl */`
uniform vec3 uTar; uniform vec3 uPaint; uniform float uBusLane; varying vec2 vAt; varying float vLanes; varying float vLength; varying float vShow;
void main() {
    if (vShow < 0.02) discard;
    float across = fract(vAt.y), near = min(across, 1.0 - across), inner = step(0.5, vAt.y) * step(0.5, vLanes - vAt.y);
    float line = (1.0 - smoothstep(0.03, 0.03 + fwidth(vAt.y) * 1.2, near)) * inner * step(0.5, fract(vAt.x * 0.55)) * (1.0 - uBusLane);
    gl_FragColor = vec4(mix(uTar, uPaint, uBusLane > 0.5 ? 0.62 : line * 0.4), 1.0);
}`;
const BODY = /* glsl */`
attribute vec4 aPose; attribute vec3 aLook; uniform vec3 uSize; varying float vShade; varying float vHeat; varying float vRoof;
void main() {
    vec2 s = vec2(-aPose.w, aPose.z), p = aPose.xy + aPose.zw * position.z * uSize.z * aLook.x + s * position.x * uSize.x;
    vShade = normal.y > 0.5 ? 1.0 : 0.5 + 0.28 * abs(normal.x); vHeat = aLook.y; vRoof = normal.y > 0.5 ? 1.0 : 0.0;
    gl_Position = aLook.x < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(p.x, 0.05 + (position.y + 0.5) * uSize.y * aLook.x, p.y, 1.0);
}`;
const BODY_FRAGMENT = /* glsl */`uniform vec3 uFree; uniform vec3 uStuck; varying float vShade; varying float vHeat; varying float vRoof; void main() { gl_FragColor = vec4(mix(uFree, uStuck, vHeat) * vShade, 1.0); }`;

export async function lanesScene(): Promise<StageScene> {
    const data = await fetch('/lanes.json').then(r => { if (!r.ok) throw new Error('lanes'); return r.json() as Promise<Lanes>; }), links = data.links, n = links.length, WINDOW = data.to - data.from, BINS = WINDOW / data.step;
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 2000);
    const dir = links.map(([x, z, x2, z2]) => { const l = Math.hypot(x2 - x, z2 - z); return { l, dx: (x2 - x) / l, dz: (z2 - z) / l }; });
    const tables = data.runs.map(run => ({ full: run.full.map(s => [...s].map(c => (c.charCodeAt(0) - 48) / 40)), speed: run.speed.map(s => [...s].map(c => (c.charCodeAt(0) - 48) / 40)) }));
    const state = { value: { x: 0, y: 0 } }, tar = { value: display('#000') }, paint = { value: display('#000') };
    const lines = new InstancedBufferAttribute(new Float32Array(links.flatMap(l => l.slice(0, 4))), 4), roads = new InstancedBufferAttribute(new Float32Array(links.flatMap(l => [l[4], l[5]])), 2), plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(.5, 0, 0);
    for (const bus of [0, 1]) {
        const g = new InstancedBufferGeometry(); g.index = plane.index; g.setAttribute('position', plane.getAttribute('position')); g.setAttribute('aLine', lines); g.setAttribute('aRoad', roads); g.instanceCount = n;
        const m = new Mesh(g, new ShaderMaterial({ vertexShader: ROAD, fragmentShader: ROAD_FRAGMENT, side: 2, polygonOffset: true, polygonOffsetFactor: -bus, uniforms: { uState: state, uBusLane: { value: bus }, uTar: tar, uPaint: paint } })); m.frustumCulled = false; m.renderOrder = bus; scene.add(m);
    }
    const box = new BoxGeometry(1, 1, 1), fleet = (count: number, size: [number, number, number]) => {
        const g = new InstancedBufferGeometry(), pose = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage), looks = new InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage), free_ = { value: display('#000') }, stuck = { value: display('#000') };
        g.index = box.index; g.setAttribute('position', box.getAttribute('position')); g.setAttribute('normal', box.getAttribute('normal')); g.setAttribute('aPose', pose); g.setAttribute('aLook', looks); g.instanceCount = count;
        const m = new Mesh(g, new ShaderMaterial({ vertexShader: BODY, fragmentShader: BODY_FRAGMENT, uniforms: { uSize: { value: size }, uFree: free_, uStuck: stuck } })); m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return { pose, looks, free: free_, stuck };
    };
    // A place for every car a road can hold; how many of them are filled comes from the run.
    const slots: { link: number; lane: number; at: number; rank: number }[] = [];
    links.forEach(([, , , , lanes], link) => { const each = Math.floor(dir[link].l / GAP); for (let lane = 0; lane < lanes; lane++) for (let i = 0; i < each; i++) slots.push({ link, lane, at: (i + noise(slots.length) * .25) / each, rank: noise(slots.length * 1.7 + 5) }); });
    const cars = fleet(slots.length, [.72, .56, 1.42]), buses = fleet(Math.max(...data.runs.map(r => r.rides.length)), [.98, 1.3, 5]), phase = new Float32Array(n);
    let clock = 900, shown = 0, scale = 1, extra = 0, taken = 0, started = false;
    return {
        scene, camera,
        update(f) {
            const want = clamp(Math.round(f.signal.focus ?? 0), 0, 2);
            if (!started || !f.motion) { shown = want; scale = 1; } else if (want !== shown) { scale -= f.dt * 3.2; if (scale <= 0) { scale = 0; shown = want; } } else scale = Math.min(1, scale + f.dt * 1.6);
            const ease = started && f.motion ? 1 - Math.exp(-f.dt * 4) : 1; started = true;
            extra = lerp(extra, +(want === 1), ease); taken = lerp(taken, +(want === 2), ease); state.value.x = extra; state.value.y = taken;
            clock = f.motion ? (clock + f.dt * SPEED) % WINDOW : 2700;
            const seam = f.motion ? smooth(0, 60, clock) * smooth(WINDOW, WINDOW - 60, clock) : 1, table = tables[shown], bin = clamp(clock / data.step - .5, 0, BINS - 1.001), b0 = Math.floor(bin), k = bin - b0, size = smooth(0, 1, scale) * seam;
            for (let i = 0; i < n; i++) phase[i] = (phase[i] + f.dt * 9 * Math.max(.05, lerp(table.speed[i][b0], table.speed[i][b0 + 1], k)) / dir[i].l) % 1;
            const P = cars.pose.array, L = cars.looks.array;
            slots.forEach((slot, i) => {
                const [x, z, , , lanes, bus] = links[slot.link], d = dir[slot.link], gone = shown === 2 && bus && slot.lane === lanes - 1, fill = lerp(table.full[slot.link][b0], table.full[slot.link][b0 + 1], k), at = (slot.at + phase[slot.link]) % 1, side = .18 + (slot.lane + .5) * W;
                P[i * 4] = x + d.dx * d.l * at - d.dz * side; P[i * 4 + 1] = z + d.dz * d.l * at + d.dx * side; P[i * 4 + 2] = d.dx; P[i * 4 + 3] = d.dz;
                L[i * 3] = gone ? 0 : clamp((fill * 1.02 - slot.rank) * 9) * size * smooth(0, .05, at) * smooth(1, .95, at); L[i * 3 + 1] = lerp(L[i * 3 + 1], 1 - smooth(.3, .8, lerp(table.speed[slot.link][b0], table.speed[slot.link][b0 + 1], k)), f.motion ? .1 : 1);
            });
            const rides = data.runs[shown].rides, BP = buses.pose.array, BL = buses.looks.array;
            for (let i = 0; i < BL.length / 3; i++) {
                const ride = rides[i]; BL[i * 3] = 0; if (!ride || clock < ride[2] || clock > ride[1]) continue;
                let s = 2; while (s + 2 < ride.length && ride[s + 2] <= clock) s += 2;
                const link = ride[s + 1], [x, z, , , lanes, bus] = links[link], d = dir[link], at = clamp((clock - ride[s]) / Math.max(1, (s + 2 < ride.length ? ride[s + 2] : ride[1]) - ride[s])), lane = bus && shown === 1 ? lanes + .5 : lanes - .5, side = .18 + lane * W;
                // Eased between roads, so a bus swings round a corner instead of jumping.
                const px = x + d.dx * d.l * at - d.dz * side, pz = z + d.dz * d.l * at + d.dx * side, jump = Math.hypot(px - BP[i * 4], pz - BP[i * 4 + 1]) > 14 || !f.motion, e = jump ? 1 : 1 - Math.exp(-f.dt * 14);
                BP[i * 4] = lerp(BP[i * 4], px, e); BP[i * 4 + 1] = lerp(BP[i * 4 + 1], pz, e); const hx = lerp(BP[i * 4 + 2], d.dx, jump ? 1 : e * .7), hz = lerp(BP[i * 4 + 3], d.dz, jump ? 1 : e * .7), l = Math.hypot(hx, hz) || 1; BP[i * 4 + 2] = hx / l; BP[i * 4 + 3] = hz / l;
                BL[i * 3] = size * smooth(ride[2], ride[2] + 12, clock) * smooth(ride[1], ride[1] - 8, clock);
            }
            [cars, buses].forEach(v => { v.pose.needsUpdate = v.looks.needsUpdate = true; });
            orbit(camera, { azimuth: -52 + f.signal.spin + (f.motion ? Math.sin(f.t * .12) * 9 : 0), polar: 46, distance: 128, x: AT[0], z: AT[1], aspect: f.aspect, fit: 1.3 });
        },
        theme(dark) {
            const c = palette(dark); tar.value.copy(display(dark ? '#263239' : '#b9c8cf')); paint.value.copy(display(dark ? '#1fb6d4' : '#2d9bb8')); cars.free.value.copy(display(dark ? '#9fb8c1' : '#5b7683')); cars.stuck.value.copy(display(c.hot)); buses.free.value.copy(display(dark ? '#ffd166' : '#e08a00')); buses.stuck.value.copy(buses.free.value);
        },
        dispose() { free(scene); box.dispose(); plane.dispose(); },
    };
}

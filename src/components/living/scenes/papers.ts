// Three papers on one city: the links of the Jerusalem model, rearranged to show what each paper is about.
//   0  policy       a charge ring rises around the centre, and traffic inside it falls
//   1  parallel     the network comes apart into clusters that run side by side, and closes again
//   2  downscaling  everyone is simulated, then a quarter, then a tenth, each standing for more people
// signal.progress is the paper in view (0…2). The network and its 08:00 traffic are the published
// model's; the changes are drawn to explain the method and are labelled as an illustration.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial, NormalBlending, PerspectiveCamera, Points, RingGeometry, Scene, ShaderMaterial } from 'three';
import type { StageScene } from './stage';
import { clamp, display, free, lerp, noise, orbit, palette, smooth } from './kit';

const RING = 27, GROUPS = 9;
const COMMON = /* glsl */`
uniform vec3 uShow; uniform float uCharge; uniform float uApart; uniform float uShare; uniform float uTime;
uniform vec3 uDim; uniform vec3 uMid; uniform vec3 uCyan; uniform vec3 uHot; uniform vec3 uWhite;
vec3 groupTint(float g) { float k = mod(g, 3.0); return k < 0.5 ? uCyan : k < 1.5 ? uMid : mix(uCyan, uWhite, 0.55); }
vec3 apart(vec2 core, float g) { return vec3(core.x * 0.34, 5.0 * fract(g * 0.37), core.y * 0.34) * uShow.y * uApart; }
`;
const WALLS = /* glsl */`
${COMMON}
attribute vec4 aLine; attribute vec4 aData; attribute vec2 aCore;
varying vec3 vColor; varying float vUp; varying float vShade; varying float vTop;
void main() {
    float flow = aData.x, g = aData.y, seed = aData.z, inside = aData.w;
    vec2 a = aLine.xy, b = aLine.zw, d = normalize(b - a + 0.0001), n = vec2(-d.y, d.x);
    float priced = flow * (1.0 - 0.38 * inside * uCharge), beat = 0.5 + 0.5 * sin(uTime * 2.2 - g * 1.9);
    float h = 0.25 + dot(uShow, vec3(30.0 * pow(priced, 2.15), (9.0 + 9.0 * beat * uApart) * pow(flow, 1.4), 0.0));
    vec3 heat = mix(mix(uDim, uMid, smoothstep(0.05, 0.3, priced)), uCyan, smoothstep(0.3, 0.55, priced)); heat = mix(heat, mix(uCyan, uWhite, 0.6), smoothstep(0.55, 0.9, priced));
    vColor = heat * uShow.x + mix(uDim, groupTint(g), 0.45 + 0.55 * smoothstep(0.0, 0.4, flow)) * uShow.y + uDim * uShow.z;
    // Both directions of a street share one line, so each keeps to its own side; on one plane the two walls would flicker through each other.
    vec2 p = mix(a - d * 0.25, b + d * 0.25, position.x) + n * (0.14 + 0.5 * flow + 0.12 * seed + position.z * 0.4);
    vUp = position.y; vTop = abs(position.z) > 0.0 ? 1.0 : 0.0; vShade = 0.62 + 0.38 * abs(dot(n, vec2(0.83, 0.55)));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vec3(p.x, position.y * h, p.y) + apart(aCore, g), 1.0);
}`;
const WALLS_FRAGMENT = /* glsl */`
uniform vec3 uBg; uniform float uLight; varying vec3 vColor; varying float vUp; varying float vShade; varying float vTop;
void main() {
    vec3 side = mix(mix(uBg, vColor, 0.14 + 0.72 * pow(vUp, 1.3)), mix(vColor, vec3(1.0), 0.18) * (0.78 + 0.22 * vUp), uLight) * mix(vShade, 1.0, 0.25);
    gl_FragColor = vec4(mix(side, vColor, vTop), 1.0);
}`;
const PEOPLE = /* glsl */`
${COMMON}
attribute vec4 aLine; attribute vec2 aSeed; uniform float uSize; varying vec3 vColor; varying float vAlpha;
void main() {
    float along = fract(aSeed.y + uTime * (0.05 + 0.08 * fract(aSeed.x * 7.3)));
    float kept = 1.0 - smoothstep(uShare, uShare * 1.12 + 0.004, aSeed.x), one = aSeed.x < 0.1 ? 1.0 : 0.0;
    vec2 p = mix(aLine.xy, aLine.zw, along);
    vec4 view = modelViewMatrix * vec4(p.x, 1.2 + (1.0 - kept) * 16.0, p.y, 1.0);
    gl_Position = projectionMatrix * view;
    // The dot\'s area grows as the share falls: each person simulated stands for more of the city.
    gl_PointSize = uSize * 0.8 * pow(1.0 / uShare, 0.4) / -view.z;
    vColor = mix(uCyan, uHot, one * smoothstep(0.24, 0.1, uShare)); vAlpha = kept * uShow.z * smoothstep(0.0, 0.12, along) * smoothstep(1.0, 0.88, along);
}`;
const PEOPLE_FRAGMENT = /* glsl */`varying vec3 vColor; varying float vAlpha; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vColor, vAlpha * (1.0 - smoothstep(0.7, 1.0, d))); }`;

export async function papersScene(): Promise<StageScene> {
    const replay = await fetch('/jerusalem-replay.json').then(r => { if (!r.ok) throw new Error('replay'); return r.json() as Promise<{ peak: number; links: { a: number[]; b: number[]; bins: number[] }[] }>; });
    const count = replay.links.length, line = new Float32Array(count * 4), info = new Float32Array(count * 4), core = new Float32Array(count * 2);
    // Centred on the busiest part of the city.
    let cx = 0, cz = 0, sum = 0; replay.links.forEach(({ a, b, bins }) => { const v = bins[32]; cx += (a[0] + b[0]) / 2 * v; cz += (a[1] + b[1]) / 2 * v; sum += v; }); cx /= sum; cz /= sum;
    const mid = replay.links.map(({ a, b }) => [(a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cz]), load = replay.links.map(({ bins }) => Math.sqrt(bins[32] / replay.peak));
    // Clusters of nearby links, weighted by their traffic (k-means).
    let seeds = Array.from({ length: GROUPS }, (_, i) => { const r = i ? 48 : 0, t = i / (GROUPS - 1) * Math.PI * 2; return [r * Math.cos(t), r * Math.sin(t) * 1.2]; }); const group = new Uint8Array(count);
    for (let round = 0; round < 12; round++) {
        const total = seeds.map(() => [0, 0, 1e-6]);
        mid.forEach(([x, z], i) => { let best = 1e9; seeds.forEach(([sx, sz], g) => { const d = (x - sx) ** 2 + (z - sz) ** 2; if (d < best) { best = d; group[i] = g; } }); const w = .2 + load[i], t = total[group[i]]; t[0] += x * w; t[1] += z * w; t[2] += w; });
        seeds = total.map(([x, z, w]) => [x / w, z / w]);
    }
    replay.links.forEach(({ a, b }, i) => { line.set([a[0] - cx, a[1] - cz, b[0] - cx, b[1] - cz], i * 4); info.set([load[i], group[i], noise(i), 1 - smooth(RING - 2, RING + 1, Math.hypot(mid[i][0], mid[i][1]))], i * 4); core.set(seeds[group[i]], i * 2); });
    const uniforms = { uShow: { value: { x: 1, y: 0, z: 0 } }, uCharge: { value: 0 }, uApart: { value: 0 }, uShare: { value: 1 }, uTime: { value: 0 }, uSize: { value: 1 }, uLight: { value: 0 }, ...Object.fromEntries(['Dim', 'Mid', 'Cyan', 'Hot', 'White', 'Bg'].map(k => [`u${k}`, { value: display('#000') }])) } as Record<string, { value: unknown }>;
    const shape = new InstancedBufferGeometry(); shape.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, -.5, 1, 1, -.5, 0, 1, .5, 1, 1, .5]), 3)); shape.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]);
    shape.setAttribute('aLine', new InstancedBufferAttribute(line, 4)); shape.setAttribute('aData', new InstancedBufferAttribute(info, 4)); shape.setAttribute('aCore', new InstancedBufferAttribute(core, 2)); shape.instanceCount = count;
    const walls = new Mesh(shape, new ShaderMaterial({ vertexShader: WALLS, fragmentShader: WALLS_FRAGMENT, side: DoubleSide, uniforms }));
    // People, spread over the links by traffic and length.
    const PEOPLE_COUNT = innerWidth < 900 ? 5200 : 9000, reach: number[] = []; let run = 0; replay.links.forEach(({ a, b }, i) => { run += Math.hypot(a[0] - b[0], a[1] - b[1]) * (.05 + load[i] ** 1.5); reach.push(run); });
    const road = new Float32Array(PEOPLE_COUNT * 4), seed = new Float32Array(PEOPLE_COUNT * 2);
    for (let i = 0; i < PEOPLE_COUNT; i++) { const pick = noise(i + .31) * run; let lo = 0, hi = count - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (reach[m] < pick) lo = m + 1; else hi = m; } road.set(line.subarray(lo * 4, lo * 4 + 4), i * 4); seed.set([(i + .5) / PEOPLE_COUNT, noise(i + .77)], i * 2); }
    const crowd = new BufferGeometry(); crowd.setAttribute('position', new BufferAttribute(new Float32Array(PEOPLE_COUNT * 3), 3)); crowd.setAttribute('aLine', new BufferAttribute(road, 4)); crowd.setAttribute('aSeed', new BufferAttribute(seed, 2));
    const people = new Points(crowd, new ShaderMaterial({ vertexShader: PEOPLE, fragmentShader: PEOPLE_FRAGMENT, transparent: true, depthWrite: false, uniforms }));
    // The charge ring: a curtain of light, brightest at the ground.
    const curtain = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uHot: uniforms.uHot, uOn: { value: 0 } }, vertexShader: 'varying float vUp; void main() { vUp = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uHot; uniform float uOn; varying float vUp; void main() { gl_FragColor = vec4(uHot, uOn * (0.2 + 0.4 * pow(1.0 - vUp, 1.4) + 0.5 * smoothstep(0.95, 1.0, vUp))); }' });
    const ring = new Mesh(new CylinderGeometry(RING, RING, 1, 120, 1, true).translate(0, .5, 0), curtain), foot = new Mesh(new RingGeometry(RING - .5, RING + .5, 120).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })); foot.position.y = .4;
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 90, 1100); [walls, people, ring, foot].forEach(o => { o.frustumCulled = false; scene.add(o); });
    let shown = -1, clock = 0, last = -1;
    return {
        scene, camera,
        update(f) {
            shown = shown < 0 || !f.motion ? f.signal.progress : lerp(shown, f.signal.progress, 1 - Math.exp(-f.dt * 4.5));
            // Each paper's story starts from its beginning when it comes into view.
            const now = Math.round(f.signal.progress); if (now !== last) { last = now; clock = 0; } clock += f.dt; if (!f.motion) clock = 5;
            const show = uniforms.uShow.value as { x: number; y: number; z: number }; [show.x, show.y, show.z] = [0, 1, 2].map(i => { const k = clamp(1 - Math.abs(shown - i)); return k * k * (3 - 2 * k); }); const all = show.x + show.y + show.z || 1; show.x /= all; show.y /= all; show.z /= all;
            const t = clock % 11, charge = smooth(1, 3, t) - smooth(9.4, 10.8, t), apart = smooth(.5, 2.4, t) - smooth(8.4, 10.6, t), share = Math.exp(lerp(0, Math.log(.25), smooth(1.6, 3, t)) + lerp(0, Math.log(.4), smooth(4.8, 6.2, t)) - Math.log(.1) * smooth(9.4, 10.8, t));
            uniforms.uCharge.value = charge; uniforms.uApart.value = apart; uniforms.uShare.value = f.signal.everyone ? 1 : clamp(share, .1, 1); uniforms.uTime.value = f.t; uniforms.uSize.value = f.height * 1.9;
            const on = show.x * smooth(.2, 1.6, t + (charge > .5 ? 9 : 0)) * (1 - smooth(9.8, 10.9, t)); ring.scale.set(1, .01 + 21 * charge * show.x, 1); curtain.uniforms.uOn.value = on; (foot.material as MeshBasicMaterial).opacity = on * .9; ring.visible = foot.visible = on > .01;
            const wide = f.aspect > 1.2; // The network's long western tail needs room on a wide picture.
            orbit(camera, { azimuth: -24 + shown * 22 + f.signal.spin + (f.motion ? Math.sin(f.t * .2) * 6 : 0) + (f.over ? f.px * 5 : 0), polar: 50 - show.z * 12, distance: (330 + show.y * 34 + show.z * 14) * (wide ? 1.07 : 1), aspect: f.aspect, fit: 1.12, x: -2, z: 12, y: 2, sx: wide ? .055 : 0, sy: wide ? -.04 * show.x : 0 });
        },
        theme(dark) {
            const c = palette(dark); for (const k of ['dim', 'mid', 'cyan', 'hot', 'white', 'bg'] as const) (uniforms[`u${k[0].toUpperCase()}${k.slice(1)}`].value as ReturnType<typeof display>).copy(display(c[k])); uniforms.uLight.value = +!dark;
            (foot.material as MeshBasicMaterial).color.set(c.hot); curtain.blending = dark ? AdditiveBlending : NormalBlending; curtain.needsUpdate = true;
        },
        dispose() { free(scene); },
    };
}

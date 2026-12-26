// The road-basemap and count-sampling scenes: two real networks, one shader.
// The basemap check stands its streets up as it passes over them; the count survey carries every road on posts, as high
// as the number of shortest routes that need it. Pointing at the ground lifts the streets around the pointer.
import { BoxGeometry, BufferAttribute, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { StageScene } from './stage';
import { display, free, ground, lerp, orbit, palette, sceneData, smooth } from './kit';

const VERTEX = /* glsl */`
attribute vec4 aLine; attribute float aValue; attribute vec2 aEnds;
uniform float uCounts; uniform float uScan; uniform float uIntro; uniform vec3 uLens; uniform float uWidth;
uniform vec3 uDim; uniform vec3 uMid; uniform vec3 uCyan; uniform vec3 uHot; uniform vec3 uWhite;
varying vec3 vColor; varying float vUp; varying float vShade; varying float vTop;
void main() {
    vec2 a = aLine.xy, b = aLine.zw, m = (a + b) * 0.5, d = normalize(b - a + 0.0001), n = vec2(-d.y, d.x);
    float lens = uLens.z * exp(-dot(m - uLens.xy, m - uLens.xy) / 130.0), h;
    if (uCounts > 0.5) {
        float chosen = step(99.5, aValue), c = mod(aValue, 100.0) / 99.0;
        float rise = smoothstep(0.0, 0.45, uIntro * 1.45 - length(m) / 150.0);
        h = 0.35 + 21.0 * mix(aEnds.x, aEnds.y, position.x) * rise + lens * 5.0;
        vColor = mix(mix(uDim, uMid, smoothstep(0.35, 0.85, c)), uCyan, max(chosen, smoothstep(0.88, 1.0, c) * 0.55));
        vColor = mix(vColor, uWhite, lens * 0.35);
    } else {
        float gone = uScan - (m.x - m.y * 0.12), done = smoothstep(0.0, 5.0, gone), front = exp(-gone * gone / 26.0), good = step(0.5, aValue);
        h = 0.2 + good * (done * 1.1 + front * 8.0) + (1.0 - good) * (done * 5.5 + front * 7.0) + lens * 5.0;
        vColor = mix(uDim, mix(uHot, uCyan, good), done);
        vColor = mix(vColor, uWhite, max(front * 0.85, lens * 0.35));
    }
    vec2 p = mix(a - d * uWidth * 0.5, b + d * uWidth * 0.5, position.x) + n * position.z * uWidth * (uCounts > 0.5 ? 0.8 + 1.5 * mix(aEnds.x, aEnds.y, position.x) : 1.0);
    vUp = position.y; vTop = abs(position.z) > 0.0 ? 1.0 : 0.0;
    vShade = 0.62 + 0.38 * abs(dot(n, vec2(0.83, 0.55)));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, uCounts > 0.5 ? h - (1.0 - position.y) * 0.5 : position.y * h, p.y, 1.0);
}`;
const FRAGMENT = /* glsl */`
uniform vec3 uBg; uniform float uLight; varying vec3 vColor; varying float vUp; varying float vShade; varying float vTop;
void main() {
    vec3 side = mix(mix(uBg, vColor, 0.14 + 0.7 * pow(vUp, 1.3)), mix(vColor, vec3(1.0), 0.18) * (0.78 + 0.22 * vUp), uLight) * mix(vShade, 1.0, 0.25);
    gl_FragColor = vec4(mix(side, vColor, vTop), 1.0);
}`;

async function network(kind: 'google' | 'counts', dark: boolean): Promise<StageScene> {
    const flat = (await sceneData())[kind], count = flat.length / 5, counts = kind === 'counts';
    const line = new Float32Array(count * 4), value = new Float32Array(count), posts: [number, number, number][] = [];
    let previous = false;
    for (let i = 0; i < count; i++) {
        const [x1, y1, x2, y2, v] = flat.slice(i * 5, i * 5 + 5); line.set([x1 / 10, y1 / 10, x2 / 10, y2 / 10], i * 4); value[i] = v;
        const chosen = counts && v >= 100, c = (v % 100) / 99;
        if (chosen && !previous) posts.push([(x1 + x2) / 20, .35 + 21 * Math.max(0, (c - .35) / .65) ** 2.4, (y1 + y2) / 20]);
        previous = chosen;
    }
    // Where roads meet they meet at one height, so a road rises and falls like a ramp.
    const ends = new Float32Array(count * 2), meet = new Map<string, [number, number]>(), legs: [number, number, number][] = [], name = (i: number, k: number) => `${Math.round(line[i * 4 + k] * 5)},${Math.round(line[i * 4 + k + 1] * 5)}`;
    if (counts) {
        const lift = (v: number) => Math.max(0, ((v % 100) / 99 - .35) / .65) ** 2.4;
        for (let i = 0; i < count; i++) for (const k of [0, 2]) { const at = meet.get(name(i, k)) ?? [0, 0]; at[0] += lift(value[i]); at[1]++; meet.set(name(i, k), at); }
        for (let i = 0; i < count; i++) for (const k of [0, 2]) { const [sum, n] = meet.get(name(i, k))!; ends[i * 2 + k / 2] = sum / n; }
        const stood = new Set<string>(); for (let i = 0; i < count; i++) for (const k of [0, 2]) { const x = line[i * 4 + k], z = line[i * 4 + k + 1], h = ends[i * 2 + k / 2], key = `${Math.round(x / 2.6)},${Math.round(z / 2.6)}`; if (h > .05 && !stood.has(key)) { stood.add(key); legs.push([x, h, z]); } }
    }
    const shape = new InstancedBufferGeometry();
    // A standing wall, and a thin roof along its top edge.
    shape.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, -.5, 1, 1, -.5, 0, 1, .5, 1, 1, .5]), 3)); shape.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]);
    shape.setAttribute('aLine', new InstancedBufferAttribute(line, 4)); shape.setAttribute('aValue', new InstancedBufferAttribute(value, 1)); shape.setAttribute('aEnds', new InstancedBufferAttribute(ends, 2)); shape.instanceCount = count;
    const material = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: DoubleSide, uniforms: {
        uCounts: { value: +counts }, uScan: { value: 0 }, uIntro: { value: 0 }, uLens: { value: new Vector3() }, uWidth: { value: counts ? .62 : .58 }, uLight: { value: 0 },
        ...Object.fromEntries(['Dim', 'Mid', 'Cyan', 'Hot', 'White', 'Bg'].map(k => [`u${k}`, { value: display('#000') }])),
    } });
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 2000), walls = new Mesh(shape, material);
    walls.frustumCulled = false; scene.add(walls);
    const white = new MeshBasicMaterial(), pole = new InstancedMesh(new BoxGeometry(.32, 1, .32), white, posts.length), head = new InstancedMesh(new SphereGeometry(1, 14, 10), white, posts.length);
    pole.frustumCulled = head.frustumCulled = false; if (counts) scene.add(pole, head);
    const m = new Matrix4(), q = new Quaternion(), at = new Vector3(), size = new Vector3(), hit = new Vector3();
    const leg = new MeshBasicMaterial({ transparent: true, opacity: .55 }), stands = new InstancedMesh(new BoxGeometry(.17, 1, .17), leg, Math.max(1, legs.length)), ghost = new MeshBasicMaterial({ transparent: true, depthWrite: false }), shade = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ghost, counts ? count : 1); stands.frustumCulled = shade.frustumCulled = false;
    if (counts) { scene.add(shade, stands); const up = new Vector3(0, 1, 0); for (let i = 0; i < count; i++) { const [a, b, c, d] = line.subarray(i * 4, i * 4 + 4); shade.setMatrixAt(i, m.compose(at.set((a + c) / 2 + 1.2, 0, (b + d) / 2 + .8), q.setFromAxisAngle(up, -Math.atan2(d - b, c - a)), size.set(Math.hypot(c - a, d - b), 1, .7))); } q.identity(); }
    let stood = -1;
    let intro = 0, scan = -110, lens = 0, clock = 1.4;
    return {
        scene, camera,
        update(f) {
            intro = f.motion ? Math.min(1, intro + f.dt / 2.6) : 1;
            const u = material.uniforms, turn = f.signal.spin + (f.motion ? Math.sin(f.t * .22) * 7 : 0);
            orbit(camera, counts ? { azimuth: -28 + turn, polar: 52, distance: 252, aspect: f.aspect, z: 4 } : { azimuth: -20 + turn, polar: 47, distance: 238, aspect: f.aspect, x: -2 });
            const found = f.over && f.motion && ground(camera, f.px, f.py, hit);
            lens = lerp(lens, found ? 1 : 0, .12); if (found) u.uLens.value.set(hit.x, hit.z, lens); else u.uLens.value.z = lens;
            // The check sweeps across by itself; holding the pointer over the map takes hold of it.
            clock += f.dt; const cycle = clock % 14, auto = lerp(-110, 118, smooth(0, 5, cycle) - smooth(12, 14, cycle));
            scan = !f.motion ? 118 : lerp(scan, found ? hit.x - hit.z * .12 : auto, found ? .1 : .16);
            u.uScan.value = scan; u.uIntro.value = intro;
            if (counts && stood !== intro) { stood = intro; legs.forEach(([x, h, z], i) => { const y = Math.max(.01, 21 * h * smooth(0, .45, intro * 1.45 - Math.hypot(x, z) / 150)); stands.setMatrixAt(i, m.compose(at.set(x, y / 2, z), q.identity(), size.set(1, y, 1))); }); stands.instanceMatrix.needsUpdate = true; }
            if (counts) {
                posts.forEach(([x, h, z], i) => {
                    const grow = smooth(0, .3, intro * 1.5 - .35 - Math.hypot(x, z) / 210), y = h * grow;
                    m.compose(at.set(x, y + 2.6 * grow, z), q, size.set(1, 5.2 * grow + .001, 1)); pole.setMatrixAt(i, m);
                    m.compose(at.set(x, y + 5.6 * grow, z), q, size.setScalar(grow * (.85 + (f.motion ? .18 * Math.sin(f.t * 2.4 + i * 1.7) : 0)) + .001)); head.setMatrixAt(i, m);
                });
                pole.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = true;
            }
        },
        theme(isDark) {
            const c = palette(isDark), u = material.uniforms; dark = isDark;
            u.uDim.value.copy(display(c.dim)); u.uMid.value.copy(display(c.mid)); u.uCyan.value.copy(display(c.cyan)); u.uHot.value.copy(display(c.hot)); u.uWhite.value.copy(display(c.white)); u.uBg.value.copy(display(c.bg)); u.uLight.value = +!dark;
            white.color.set(counts ? dark ? '#ff3d66' : '#c00f3e' : c.white); leg.color.set(dark ? '#4f8796' : '#7e9aa5'); ghost.color.set(dark ? '#000000' : '#8fa6b0'); ghost.opacity = dark ? .5 : .35;
        },
        dispose() { free(scene); },
    };
}
export const googleScene = ({ dark }: { dark: boolean }) => network('google', dark);
export const countsScene = ({ dark }: { dark: boolean }) => network('counts', dark);

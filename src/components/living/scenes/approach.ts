// The way into the shared ride. The Tel Aviv road network of the chapter before is drawn once more, in the place and
// with the light it had there, so the page can hand its map over unnoticed; then its light fades into the streets while
// the camera falls towards one car. Drawn in units of 250 m, on the metropolitan map of fleet.ts.
import { AdditiveBlending, BufferAttribute, Color, DoubleSide, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, ShaderMaterial, Vector2, Vector4 } from 'three';
import { WAVE, type Morphs } from '../cityEngine';
import { display } from './kit';

/** From the chapter's map to this one, fitted between the two road networks (median distance 29 m), and the size both share. */
const TO = [.88592, -.00281, .40118, .00285, .85618, 26.74731];
export const APPROACH_SCALE = .871;
export const toMap = (x: number, z: number): [number, number] => [TO[0] * x + TO[1] * z + TO[2], TO[3] * x + TO[4] * z + TO[5]];

const PLACE = /* glsl */`
${WAVE}attribute vec4 aReal; attribute vec4 aFlat; attribute float aFlow; attribute float aSeed; uniform float uTrue; uniform float uTime; uniform vec4 uHome; varying float vFlow; varying float vLit;
void ends(out vec3 a, out vec3 b) { vec4 p = mix(aFlat, aReal, uTrue); vec2 along = p.zw - p.xy; float len = length(along); vec2 lane = len > 0.001 ? vec2(-along.y, along.x) / len * 0.174 : vec2(0.0); a = vec3(p.x + lane.x, 0.0, p.y + lane.y); b = vec3(p.z + lane.x, 0.0, p.w + lane.y); vFlow = aFlow; vLit = wave((mix(aFlat.xy, aFlat.zw, position.x) - uHome.xy) / uHome.w + vec2(-24.29, -30.50), uTime); }`;
const RAMP = /* glsl */`uniform vec3 uRamp[3]; vec3 ramp(float f) { return mix(mix(uRamp[0], uRamp[1], smoothstep(0.02, 0.36, f)), uRamp[2], smoothstep(0.36, 0.60, f)); }`;
const RIBBON = /* glsl */`${PLACE}
uniform vec2 uSize; uniform float uPixel; uniform float uGlow; varying float vSide; varying float vAlong; varying float vSeed;
void main() {
    vec3 a, b; ends(a, b); vec4 ca = projectionMatrix * modelViewMatrix * vec4(a, 1.0), cb = projectionMatrix * modelViewMatrix * vec4(b, 1.0);
    if (min(ca.w, cb.w) < 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec2 d = (cb.xy / cb.w - ca.xy / ca.w) * uSize; float l = length(d); d = l > 0.001 ? d / l : vec2(1.0, 0.0); vec2 n = vec2(-d.y, d.x);
    float w = (uGlow > 0.5 ? 5.0 + 15.0 * aFlow : 1.0 + 4.6 * aFlow) * uPixel; vec4 c = position.x < 0.5 ? ca : cb;
    c.xy += (n * position.y * w * 0.5 + d * (position.x - 0.5) * min(w, 2.0 * uPixel)) / uSize * 2.0 * c.w; c.z -= 0.00016 * c.w; gl_Position = c;
    vSide = position.y; vAlong = position.x * distance(a, b) / ${APPROACH_SCALE}; vSeed = aSeed;
}`;
const RIBBON_FRAGMENT = /* glsl */`${RAMP}
uniform float uGlow; uniform float uLight; uniform float uShow; uniform vec3 uComet; varying float vLit; varying float vFlow; varying float vSide; varying float vAlong; varying float vSeed; out vec4 color;
void main() {
    vec3 c = ramp(vFlow);
    if (uGlow > 0.5) { color = vec4(mix(c, uComet, vLit), (exp(-vSide * vSide * 5.0) * smoothstep(0.25, 0.9, vFlow) * (uLight > 0.5 ? 0.10 : 0.20) * (1.0 + vLit * 1.6) + exp(-vSide * vSide * 6.0) * vLit * smoothstep(0.1, 0.5, vFlow) * (uLight > 0.5 ? 0.12 : 0.22)) * uShow); return; }
    float edge = 1.0 - smoothstep(0.65, 1.0, abs(vSide)), a = mix(0.42, 0.95, smoothstep(0.05, 0.6, vFlow)) * edge;
    color = vec4(mix(c, uComet, smoothstep(0.22, 0.62, vLit)), max(a, vLit * edge) * uShow);
}`;
const WALL = /* glsl */`${PLACE}
uniform float uHeight; uniform float uDistance; varying float vUp; varying float vTall; varying float vShade; varying float vFar;
void main() {
    vec3 a, b; ends(a, b); float h = uHeight * aFlow * (0.2 + 5.0 * vLit); vec3 p = position.x < 0.5 ? a : b; p.y += position.y * h; vUp = position.y; vTall = h;
    vec2 n = normalize(vec2(a.z - b.z, b.x - a.x) + 0.0001); vShade = 0.66 + 0.34 * abs(dot(n, vec2(0.83, 0.55)));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); vFar = smoothstep(uDistance * 0.85, uDistance * 1.55, gl_Position.w);
}`;
const WALL_FRAGMENT = /* glsl */`${RAMP}
uniform float uLight; uniform vec3 uBg; uniform vec3 uComet; varying float vLit; varying float vFlow; varying float vUp; varying float vTall; varying float vShade; varying float vFar; out vec4 color;
void main() {
    if (vTall < 0.02) discard;
    float rim = smoothstep(1.0 - fwidth(vUp) * 1.6, 1.0, vUp); vec3 c = mix(ramp(vFlow), uComet, smoothstep(0.22, 0.62, vLit));
    vec3 dark = mix(uBg, c, min(1.0, (0.10 + 0.84 * pow(vUp, 1.35)) * vShade + vLit * 0.35 * vUp)), light = mix(c, vec3(1.0), 0.34 * (1.0 - vFlow)) * (0.74 + 0.26 * vUp) * (0.62 + 0.38 * vShade), body = mix(dark, light, uLight);
    color = vec4(mix(mix(body, uLight > 0.5 ? c * 0.86 : c * 1.08, rim * 0.9), uBg, vFar * 0.72), 1.0);
}`;

/** `at`: the point both maps agree on, on this map (the ride). */
export async function buildApproach(at: [number, number]) {
    const { telaviv: { xy, level } } = await fetch('/city-morphs.json').then(r => { if (!r.ok) throw new Error('morphs'); return r.json() as Promise<Morphs>; }), n = level.length, group = new Group();
    const det = TO[0] * TO[4] - TO[1] * TO[3], u = at[0] - TO[2], v = at[1] - TO[5], home: [number, number] = [(u * TO[4] - TO[1] * v) / det, (TO[0] * v - TO[3] * u) / det];
    /** The chapter's map without its slight stretch, so its picture and this one are the same. */
    const flat = (x: number, z: number): [number, number] => [at[0] + (x - home[0]) * APPROACH_SCALE, at[1] + (z - home[1]) * APPROACH_SCALE];
    const real = new Float32Array(n * 4), plain = new Float32Array(n * 4), flow = new Float32Array(n), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { for (const k of [0, 2]) { const x = xy[i * 4 + k] / 10, z = xy[i * 4 + k + 1] / 10; real.set(toMap(x, z), i * 4 + k); plain.set(flat(x, z), i * 4 + k); } flow[i] = level[i] / 9 * .68; const s = Math.sin(i * 12.9898) * 43758.5453; seed[i] = s - Math.floor(s); }
    const shared = { uTrue: { value: 0 }, uHome: { value: new Vector4(at[0], at[1], 0, APPROACH_SCALE) }, uSize: { value: new Vector2(1, 1) }, uPixel: { value: 1 }, uTime: { value: 0 }, uShow: { value: 1 }, uHeight: { value: 0 }, uDistance: { value: 1 }, uLight: { value: 0 }, uBg: { value: new Color() }, uComet: { value: new Color() }, uRamp: { value: [new Color(), new Color(), new Color()] } };
    const add = (corners: number[], vertexShader: string, fragmentShader: string, order: number, glow = 0) => {
        const g = new InstancedBufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(corners), 3)) as InstancedBufferGeometry; g.setIndex([0, 1, 2, 2, 1, 3]); g.instanceCount = n;
        g.setAttribute('aReal', new InstancedBufferAttribute(real, 4)); g.setAttribute('aFlat', new InstancedBufferAttribute(plain, 4)); g.setAttribute('aFlow', new InstancedBufferAttribute(flow, 1)); g.setAttribute('aSeed', new InstancedBufferAttribute(seed, 1));
        const mesh = new Mesh(g, new ShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, uniforms: { ...shared, uGlow: { value: glow } }, transparent: true, depthWrite: false, side: DoubleSide })); mesh.frustumCulled = false; mesh.renderOrder = order; group.add(mesh); return mesh;
    };
    const line = [0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], walls = add([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], WALL, WALL_FRAGMENT, 9), glow = add(line, RIBBON, RIBBON_FRAGMENT, 10, 1); add(line, RIBBON, RIBBON_FRAGMENT, 11);
    walls.material.transparent = false; walls.material.depthWrite = true;
    return {
        group, flat,
        /** `sunk` 0…1: from the chapter's standing walls to nothing but the streets. `height` is the drawing's, in pixels, and `distance` the camera's, in the scene. */
        update(t: number, sunk: number, show: number, width: number, height: number, pixel: number, distance: number, tall: number) {
            group.visible = show > .004; shared.uTrue.value = sunk; shared.uShow.value = show; shared.uTime.value = t; shared.uSize.value.set(width, height); shared.uPixel.value = pixel; shared.uDistance.value = distance; shared.uHeight.value = tall * APPROACH_SCALE * (1 - sunk); walls.visible = sunk < .995;
        },
        theme(dark: boolean) {
            (dark ? ['#16323d', '#1b7f95', '#6fe3f2'] : ['#b3c6ce', '#6fa6b8', '#1c7f9c']).forEach((c, i) => shared.uRamp.value[i].copy(display(c))); shared.uBg.value.copy(display(dark ? '#06090c' : '#e8eef0')); shared.uLight.value = +!dark; shared.uComet.value.copy(display(dark ? '#ffae4a' : '#c00f3e'));
            glow.material.blending = dark ? AdditiveBlending : NormalBlending; glow.material.needsUpdate = true;
        },
    };
}

// The living city: 5,137 road links drawn as ribbons of light with a wall standing on each
// one, its height the simulated car entries in the current quarter hour. The same instances
// re-form into the national survey and the Tel Aviv network (three positions per instance).
// Each place has its own look: Jerusalem stands up in walls, the survey is a field of needles that ring where people
// are counted, and Tel Aviv lies flat, with traffic running through it as light.
// Loaded on demand from CityWorld; nothing here touches React.
import {
    AdditiveBlending, BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, GLSL3, InstancedBufferAttribute,
    InstancedBufferGeometry, LineSegments, Mesh, NearestFilter, NormalBlending, PerspectiveCamera, Points, RedFormat, Scene, ShaderMaterial, UnsignedByteType,
    Vector2, Vector3, WebGLRenderer,
} from 'three';

export interface Replay { peak: number; links: { a: number[]; b: number[]; bins: number[] }[] }
export interface Morphs { national: { xy: number[]; level: number[] }; telaviv: { xy: number[]; level: number[] }; pins: number[] }
/** 0 = Jerusalem, 1 = national survey, 2 = Tel Aviv. */
export type Place = 0 | 1 | 2;
export interface View {
    from: Place; to: Place; mix: number;
    /** Orbit around the target: azimuth and polar angle in degrees (0 = straight down). */
    azimuth: number; polar: number; distance: number; tx: number; tz: number;
    /** Screen shift of the subject, as a fraction of the viewport. */
    sx: number; sy: number;
    height: number; bin: number; clockTime: number;
}

const THEMES = {
    dark: { bg: '#06090c', ramp: ['#16323d', '#1b7f95', '#6fe3f2', '#ff9a62', '#ff2a58'], pin: '#eef4f2', count: '#ff3d66', stream: '#ffae4a', additive: true },
    light: { bg: '#e8eef0', ramp: ['#b3c6ce', '#6fa6b8', '#1c7f9c', '#e2704f', '#c00f3e'], pin: '#0b1f2b', count: '#c00f3e', stream: '#c00f3e', additive: false },
};
const TEX = 1024;
/** These shaders write display values directly, so colours skip the linear conversion. */
const display = (hex: string) => new Color(hex).convertLinearToSRGB();

/** Light that runs out over the Tel Aviv streets from the place where the next chapter lands (scenes/ride.ts, on this map), with a tail behind it. Shared with scenes/approach.ts. */
export const WAVE = /* glsl */`
float wave(vec2 at, float t) { vec2 d = at - vec2(-24.29, -30.50); float q = fract(t * 0.17 - length(d) / 74.0 + 0.05 * sin(at.x * 0.11 + 1.7 * sin(at.y * 0.07))); return exp(-q * 5.5) * smoothstep(0.0, 0.035, q); }
`;
const COMMON = /* glsl */`${WAVE}
attribute vec4 aJ; attribute vec4 aN; attribute vec4 aT; attribute vec2 aLevel; attribute float aId;
uniform vec3 uFrom; uniform vec3 uTo; uniform float uMix; uniform float uBin; uniform float uHover;
uniform highp sampler2D uFlow;
float flowAt(float b) { int i = int(aId) * 96 + int(mod(b, 96.0)); return texelFetch(uFlow, ivec2(i % ${TEX}, i / ${TEX}), 0).r; }
void place(out vec3 a, out vec3 b, out float flow, out float seed) {
    seed = fract(sin(aId * 12.9898) * 43758.5453);
    vec4 p0 = aJ * uFrom.x + aN * uFrom.y + aT * uFrom.z;
    vec4 p1 = aJ * uTo.x + aN * uTo.y + aT * uTo.z;
    float start = clamp((p0.y + 115.0) / 230.0, 0.0, 1.0) * 0.38 + seed * 0.14;   // north leaves first
    float m = smoothstep(start, start + 0.48, uMix);
    float now = mix(flowAt(floor(uBin)), flowAt(floor(uBin) + 1.0), fract(uBin));
    vec3 levels = vec3(now, aLevel);
    vec4 p = mix(p0, p1, m);
    float lift = sin(3.14159 * m) * (5.0 + 30.0 * seed);
    vec2 along = p.zw - p.xy; float len = length(along);
    vec2 lane = len > 0.001 ? vec2(-along.y, along.x) / len * 0.2 : vec2(0.0);   // each direction keeps to its own side
    a = vec3(p.x + lane.x, lift, p.y + lane.y); b = vec3(p.z + lane.x, lift, p.w + lane.y);
    flow = mix(dot(uFrom, levels), dot(uTo, levels), m);
}
`;
const RAMP = /* glsl */`
uniform vec3 uRamp[5];
vec3 ramp(float f) {
    vec3 c = mix(uRamp[0], uRamp[1], smoothstep(0.02, 0.36, f));
    c = mix(c, uRamp[2], smoothstep(0.36, 0.60, f));
    c = mix(c, uRamp[3], smoothstep(0.645, 0.69, f));
    return mix(c, uRamp[4], smoothstep(0.76, 0.93, f));
}
`;
const RIBBON_VERTEX = /* glsl */`
${COMMON}
uniform vec2 uSize; uniform float uPixel; uniform float uGlow; uniform float uStream;
varying float vFlow; varying float vSide; varying float vAlong; varying float vSeed; varying float vHot; varying vec2 vGround;
void main() {
    vec3 a, b; float flow, seed; place(a, b, flow, seed);
    vec4 ca = projectionMatrix * modelViewMatrix * vec4(a, 1.0);
    vec4 cb = projectionMatrix * modelViewMatrix * vec4(b, 1.0);
    vHot = 1.0 - step(0.5, abs(uHover - aId));
    if (min(ca.w, cb.w) < 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec2 d = (cb.xy / cb.w - ca.xy / ca.w) * uSize;
    float l = length(d); d = l > 0.001 ? d / l : vec2(1.0, 0.0);
    vec2 n = vec2(-d.y, d.x);
    float w = uGlow > 0.5 ? 5.0 + 15.0 * flow : mix(0.9 + 2.3 * flow * flow, 1.0 + 4.6 * flow, uStream) + vHot * 3.0;
    w *= uPixel;
    vec4 c = position.x < 0.5 ? ca : cb;
    vec2 off = n * position.y * w * 0.5 + d * (position.x - 0.5) * min(w, 2.0 * uPixel);
    c.xy += off / uSize * 2.0 * c.w; c.z -= 0.00016 * c.w;
    gl_Position = c;
    vFlow = flow; vSide = position.y; vAlong = position.x * distance(a, b); vSeed = seed; vGround = mix(a.xz, b.xz, position.x);
}
`;
const RIBBON_FRAGMENT = /* glsl */`
${RAMP}${WAVE}
uniform float uGlow; uniform float uTime; uniform float uLight; uniform vec3 uPin; uniform float uStream; uniform vec3 uComet;
varying float vFlow; varying float vSide; varying float vAlong; varying float vSeed; varying float vHot; varying vec2 vGround;
out vec4 color;
void main() {
    vec3 c = ramp(vFlow); float lit = uStream > 0.0 ? wave(vGround, uTime) * uStream : 0.0;
    if (uGlow > 0.5) {
        float g = exp(-vSide * vSide * 5.0) * smoothstep(0.25, 0.9, vFlow) * (uLight > 0.5 ? 0.10 : 0.20);
        color = vec4(mix(c, uComet, lit), g * (1.0 + lit * 1.6) + exp(-vSide * vSide * 6.0) * lit * smoothstep(0.1, 0.5, vFlow) * (uLight > 0.5 ? 0.12 : 0.22)); return;
    }
    // Pulses: spacing tightens as the link gets busier. They show intensity, not single cars.
    float gap = mix(15.0, 4.2, vFlow);
    float p = fract(vAlong / gap - uTime * mix(0.22, 0.5, vSeed) + vSeed * 7.0);
    float pulse = smoothstep(0.80, 0.985, p) * smoothstep(1.0, 0.985, p) * smoothstep(0.10, 0.30, vFlow);
    float edge = 1.0 - smoothstep(0.65, 1.0, abs(vSide));
    float a = mix(0.42, 0.95, smoothstep(0.05, 0.6, vFlow)) * edge;
    c = mix(c, uLight > 0.5 ? c * 0.45 : vec3(1.0), pulse * 0.85 * (1.0 - uStream));
    // Tel Aviv: the wave warms every street that it passes.
    c = mix(c, uComet, smoothstep(0.22, 0.62, lit));
    c = mix(c, uPin, vHot);
    color = vec4(c, max(max(max(a, pulse * edge), lit * edge), vHot));
}
`;
const WALL_VERTEX = /* glsl */`
${COMMON}
uniform float uHeight; uniform float uDistance; uniform float uStream; uniform float uTime;
varying float vFlow; varying float vUp; varying float vTall; varying float vHot; varying float vShade; varying float vFar; varying float vLit;
void main() {
    vec3 a, b; float flow, seed; place(a, b, flow, seed);
    vec3 p = position.x < 0.5 ? a : b;
    vLit = uStream > 0.0 ? wave(p.xz, uTime) * uStream : 0.0;
    float h = uHeight * mix(pow(flow, 2.15), flow * (0.2 + 5.0 * vLit), uStream);
    p.y += position.y * h;
    vFlow = flow; vUp = position.y; vTall = h; vHot = 1.0 - step(0.5, abs(uHover - aId));
    vec2 n = normalize(vec2(a.z - b.z, b.x - a.x) + 0.0001);
    vShade = 0.66 + 0.34 * abs(dot(n, vec2(0.83, 0.55)));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vFar = smoothstep(uDistance * 0.85, uDistance * 1.55, gl_Position.w);
}
`;
const WALL_FRAGMENT = /* glsl */`
${RAMP}
uniform float uLight; uniform vec3 uPin; uniform vec3 uBg;
varying float vFlow; varying float vUp; varying float vTall; varying float vHot; varying float vShade; varying float vFar; varying float vLit; uniform vec3 uComet;
out vec4 color;
void main() {
    if (vTall < 0.06) discard;
    float rim = smoothstep(1.0 - fwidth(vUp) * 1.6, 1.0, vUp);
    vec3 c = mix(mix(ramp(vFlow), uComet, smoothstep(0.22, 0.62, vLit)), uPin, vHot * 0.8);
    vec3 dark = mix(uBg, c, min(1.0, (0.10 + 0.84 * pow(vUp, 1.35)) * vShade + vLit * 0.35 * vUp));
    vec3 light = mix(c, vec3(1.0), 0.34 * (1.0 - vFlow)) * (0.74 + 0.26 * vUp) * (0.62 + 0.38 * vShade);
    vec3 body = mix(dark, light, uLight);
    body = mix(body, uLight > 0.5 ? c * 0.86 : c * 1.08, rim * 0.9);
    color = vec4(mix(body, uBg, vFar * 0.72), 1.0);
}
`;
const PIN_VERTEX = /* glsl */`
attribute float aOrder; uniform float uPins; uniform float uPixel;
varying float vOn;
void main() {
    vOn = smoothstep(aOrder * 0.6, aOrder * 0.6 + 0.4, uPins);
    vec4 mv = modelViewMatrix * vec4(position.x, position.y * vOn + (position.y > 0.0 ? (1.0 - vOn) * 40.0 : 0.0), position.z, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = 8.5 * uPixel;
}
`;
/** Where people are counted, a ring runs out over the ground. */
const RING_VERTEX = /* glsl */`
attribute vec2 aAt; attribute float aOrder; uniform float uPins; varying vec2 vAt; varying float vOn; varying float vSeed;
void main() { vOn = smoothstep(aOrder * 0.6 + 0.2, aOrder * 0.6 + 0.4, uPins); vSeed = fract(aOrder * 47.31 + aAt.x * 0.37); vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(aAt.x + position.x * 6.4, 0.05, aAt.y + position.z * 6.4, 1.0); }
`;
const RING_FRAGMENT = /* glsl */`
uniform vec3 uCount; uniform float uTime; uniform float uLight; varying vec2 vAt; varying float vOn; varying float vSeed; out vec4 color;
void main() {
    float r = length(vAt), t = fract(uTime * 0.34 + vSeed), line = 1.0 - smoothstep(0.03, 0.03 + fwidth(r) * 1.6, abs(r - t * 0.92)), spot = exp(-r * r * 26.0);
    color = vec4(uCount, vOn * (line * (1.0 - t) * 0.75 + spot * (uLight > 0.5 ? 0.22 : 0.34)));
}
`;
const PIN_FRAGMENT = /* glsl */`
uniform vec3 uCount; uniform vec3 uBg; varying float vOn; out vec4 color;
void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float disc = 1.0 - smoothstep(0.52, 0.66, d);
    color = vec4(mix(uBg, uCount, disc), (1.0 - smoothstep(0.86, 1.0, d)) * vOn);
}
`;

export function createCity(canvas: HTMLCanvasElement, replay: Replay, morphs: Morphs) {
    const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    const scene = new Scene();
    const camera = new PerspectiveCamera(30, 1, 5, 2400);
    const count = replay.links.length;

    const flow = new Uint8Array(TEX * Math.ceil((count * 96) / TEX));
    const ids = new Float32Array(count), jerusalem = new Float32Array(count * 4), levels = new Float32Array(count * 2);
    replay.links.forEach(({ a, b, bins }, i) => {
        ids[i] = i;
        jerusalem.set([a[0] - 80, a[1] - 115, b[0] - 80, b[1] - 115], i * 4);
        levels.set([morphs.national.level[i] / 9, morphs.telaviv.level[i] / 9 * 0.68], i * 2);
        for (let k = 0; k < 96; k++) flow[i * 96 + k] = Math.round(255 * Math.sqrt(bins[k] / replay.peak));
    });
    const texture = new DataTexture(flow, TEX, flow.length / TEX, RedFormat, UnsignedByteType);
    texture.minFilter = texture.magFilter = NearestFilter; texture.unpackAlignment = 1; texture.needsUpdate = true;

    const instanced = (corners: number[]) => {
        const g = new InstancedBufferGeometry();
        g.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
        g.setAttribute('aJ', new InstancedBufferAttribute(jerusalem, 4));
        g.setAttribute('aN', new InstancedBufferAttribute(Float32Array.from(morphs.national.xy, n => n / 10), 4));
        g.setAttribute('aT', new InstancedBufferAttribute(Float32Array.from(morphs.telaviv.xy, n => n / 10), 4));
        g.setAttribute('aLevel', new InstancedBufferAttribute(levels, 2));
        g.setAttribute('aId', new InstancedBufferAttribute(ids, 1));
        g.instanceCount = count;
        return g;
    };
    const shared = {
        uFlow: { value: texture }, uFrom: { value: new Vector3(1, 0, 0) }, uTo: { value: new Vector3(1, 0, 0) }, uMix: { value: 0 }, uBin: { value: 0 },
        uHover: { value: -1 }, uTime: { value: 0 }, uHeight: { value: 0 }, uDistance: { value: 1 }, uSize: { value: new Vector2(1, 1) }, uPixel: { value: 1 }, uLight: { value: 0 },
        uRamp: { value: THEMES.dark.ramp.map(c => new Color(c)) }, uPin: { value: new Color() }, uBg: { value: new Color() }, uPins: { value: 0 }, uStream: { value: 0 }, uComet: { value: new Color() }, uCount: { value: new Color() },
    };
    const material = (vertexShader: string, fragmentShader: string, extra: Record<string, { value: number }> = {}) => new ShaderMaterial({
        glslVersion: GLSL3, vertexShader, fragmentShader, uniforms: { ...shared, ...extra }, transparent: true, depthWrite: false, depthTest: true, side: DoubleSide,
    });
    const ribbonShape = instanced([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), wallShape = instanced([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]);
    const glow = new Mesh(ribbonShape, material(RIBBON_VERTEX, RIBBON_FRAGMENT, { uGlow: { value: 1 } }));
    const walls = new Mesh(wallShape, material(WALL_VERTEX, WALL_FRAGMENT));
    walls.material.transparent = false; walls.material.depthWrite = true;   // solid, so near roads hide far ones
    const roads = new Mesh(ribbonShape, material(RIBBON_VERTEX, RIBBON_FRAGMENT, { uGlow: { value: 0 } }));
    const pinShape = new BufferGeometry(), pinCount = morphs.pins.length / 2;
    pinShape.setAttribute('position', new BufferAttribute(Float32Array.from({ length: pinCount * 3 }, (_, i) => i % 3 === 1 ? 15 : morphs.pins[Math.floor(i / 3) * 2 + (i % 3 ? 1 : 0)] / 10), 3));
    pinShape.setAttribute('aOrder', new BufferAttribute(Float32Array.from({ length: pinCount }, (_, i) => (morphs.pins[i * 2 + 1] / 10 + 115) / 230), 1));
    const pins = new Points(pinShape, material(PIN_VERTEX, PIN_FRAGMENT));
    // Every count station stands on a thin pole over the road it is planned for.
    const poleShape = new BufferGeometry(), top = pinShape.getAttribute('position'), order = pinShape.getAttribute('aOrder');
    poleShape.setAttribute('position', new BufferAttribute(Float32Array.from({ length: pinCount * 6 }, (_, i) => { const n = Math.floor(i / 6), k = i % 6; return k === 4 ? 0 : top.array[n * 3 + k % 3]; }), 3));
    poleShape.setAttribute('aOrder', new BufferAttribute(Float32Array.from({ length: pinCount * 2 }, (_, i) => order.array[Math.floor(i / 2)]), 1));
    const poles = new LineSegments(poleShape, material(PIN_VERTEX, 'uniform vec3 uCount; varying float vOn; out vec4 color; void main() { color = vec4(uCount, 0.7 * vOn); }'));
    const ringShape = new InstancedBufferGeometry(); ringShape.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), 3)); ringShape.setIndex([0, 2, 1, 1, 2, 3]); ringShape.instanceCount = pinCount;
    ringShape.setAttribute('aAt', new InstancedBufferAttribute(Float32Array.from(morphs.pins, n => n / 10), 2)); ringShape.setAttribute('aOrder', new InstancedBufferAttribute(order.array as Float32Array, 1));
    const rings = new Mesh(ringShape, material(RING_VERTEX, RING_FRAGMENT));
    [walls, glow, roads, rings, poles, pins].forEach((object, i) => { object.frustumCulled = false; object.renderOrder = i; scene.add(object); });

    let width = 1, height = 1, ratio = 1;
    const target = new Vector3(), ray = new Vector3();

    return {
        /** Resolves when the first picture can be drawn without holding up the page. */
        ready: () => renderer.compileAsync(scene, camera).then(() => {}, () => {}),
        resize(w: number, h: number, pixelRatio: number) {
            width = w; height = h; ratio = pixelRatio;
            renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
            shared.uSize.value.set(w * ratio, h * ratio); shared.uPixel.value = ratio;
            camera.aspect = w / h;
        },
        setTheme(theme: 'dark' | 'light') {
            const t = THEMES[theme];
            renderer.setClearColor(new Color(t.bg), 1);
            t.ramp.forEach((c, i) => shared.uRamp.value[i].copy(display(c)));
            shared.uPin.value.copy(display(t.pin)); shared.uCount.value.copy(display(t.count)); shared.uComet.value.copy(display(t.stream)); shared.uBg.value.copy(display(t.bg)); shared.uLight.value = t.additive ? 0 : 1;
            glow.material.blending = t.additive ? AdditiveBlending : NormalBlending; glow.material.needsUpdate = true;
        },
        render(v: View) {
            const az = v.azimuth * Math.PI / 180, polar = Math.max(0.5, v.polar) * Math.PI / 180;
            target.set(v.tx, 0, v.tz);
            camera.position.set(v.tx + v.distance * Math.sin(polar) * Math.sin(az), v.distance * Math.cos(polar), v.tz + v.distance * Math.sin(polar) * Math.cos(az));
            camera.lookAt(target);
            camera.setViewOffset(width, height, -v.sx * width, -v.sy * height, width, height);
            camera.updateMatrixWorld();
            shared.uFrom.value.set(+(v.from === 0), +(v.from === 1), +(v.from === 2)); shared.uTo.value.set(+(v.to === 0), +(v.to === 1), +(v.to === 2));
            shared.uMix.value = v.mix; shared.uBin.value = v.bin; shared.uTime.value = v.clockTime; shared.uHeight.value = v.height; shared.uDistance.value = v.distance;
            const survey = (v.to === 1 ? v.mix : 0) + (v.from === 1 ? 1 - v.mix : 0);
            shared.uPins.value = Math.max(0, (survey - 0.72) / 0.28); shared.uStream.value = (v.to === 2 ? v.mix : 0) + (v.from === 2 ? 1 - v.mix : 0); pins.visible = poles.visible = rings.visible = shared.uPins.value > 0;
            renderer.render(scene, camera);
        },
        /** Nearest Jerusalem road under the pointer, or -1. Highlights it on the next frame. */
        pick(x: number, y: number, active: boolean) {
            let best = -1;
            if (active) {
                ray.set((x / width) * 2 - 1, 1 - (y / height) * 2, 0.5).unproject(camera).sub(camera.position);
                const k = -camera.position.y / ray.y;
                if (ray.y < 0) {
                    const px = camera.position.x + ray.x * k, pz = camera.position.z + ray.z * k;
                    let nearest = 9;
                    for (let i = 0; i < count; i++) {
                        const ax = jerusalem[i * 4], az = jerusalem[i * 4 + 1], dx = jerusalem[i * 4 + 2] - ax, dz = jerusalem[i * 4 + 3] - az;
                        const u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
                        const d = (px - ax - u * dx) ** 2 + (pz - az - u * dz) ** 2;
                        if (d < nearest) { nearest = d; best = i; }
                    }
                }
            }
            shared.uHover.value = best;
            return best;
        },
        dispose() {
            [glow, walls, roads, rings, poles, pins].forEach(object => { object.geometry.dispose(); object.material.dispose(); });
            texture.dispose(); renderer.dispose();
        },
    };
}

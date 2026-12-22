// The portrait assembled from the Jerusalem road network. progress 0 = the city at his feet,
// 1 = every point is a pixel of the photograph, which the page then fades in over it unaltered.
import { BufferAttribute, BufferGeometry, NormalBlending, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3 } from 'three';
import type { StageScene } from './stage';
import { display, free, noise, palette } from './kit';

/** The canvas is this much larger than the photograph on every side combined. */
export const PORTRAIT_PAD = 1.5;
const COLUMNS = 150, H = 100;
const VERTEX = /* glsl */`
attribute vec3 aRoad; attribute vec3 aPixel; attribute float aSeed; attribute float aFlow;
uniform float uP; uniform float uTime; uniform float uSize; uniform vec3 uCyan; uniform vec3 uDim; uniform vec2 uPointer;
varying vec3 vColor; varying float vAlpha;
void main() {
    float up = (position.y + 50.0) / 100.0, start = up * 0.42 + aSeed * 0.16, k = smoothstep(start, start + 0.42, uP);
    vec3 p = mix(aRoad, position, k); float fly = sin(3.14159 * k);
    p.x += fly * sin(aSeed * 40.0 + uTime * 0.6) * 9.0; p.z += fly * (12.0 + aSeed * 26.0); p.y += fly * 7.0;
    vec2 away = p.xy - uPointer; float push = exp(-dot(away, away) / 60.0) * k * (1.0 - smoothstep(0.9, 1.0, uP));
    p.z += push * 14.0; p.xy += away * push * 0.25;
    vec4 view = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * view;
    gl_PointSize = uSize * mix(0.55, 1.42, k) * 186.6 / -view.z;
    vColor = mix(mix(uDim, uCyan, aFlow), aPixel, smoothstep(0.35, 1.0, k)); vAlpha = mix(0.35 + 0.65 * aFlow, 1.0, k);
}`;
const FRAGMENT = /* glsl */`
varying vec3 vColor; varying float vAlpha;
void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vColor, vAlpha * (1.0 - smoothstep(0.86, 1.0, d))); }`;

export async function portraitScene(): Promise<StageScene> {
    const image = new Image(); image.src = '/golan-portrait-mobile.webp';
    const [replay] = await Promise.all([fetch('/jerusalem-replay.json').then(r => r.json()) as Promise<{ peak: number; links: { a: number[]; b: number[]; bins: number[] }[] }>, image.decode()]);
    const rows = Math.round(COLUMNS * image.naturalHeight / image.naturalWidth), c = document.createElement('canvas'); c.width = COLUMNS; c.height = rows;
    const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(image, 0, 0, COLUMNS, rows);
    const px = g.getImageData(0, 0, COLUMNS, rows).data, W = H * image.naturalWidth / image.naturalHeight, step = H / rows;
    const lengths: number[] = []; let run = 0; replay.links.forEach(({ a, b }) => { run += Math.hypot(b[0] - a[0], b[1] - a[1]); lengths.push(run); });
    const position: number[] = [], road: number[] = [], pixel: number[] = [], seed: number[] = [], flow: number[] = [];
    for (let y = 0, n = 0; y < rows; y++) for (let x = 0; x < COLUMNS; x++) {
        const i = (y * COLUMNS + x) * 4; if (px[i + 3] < 128) continue;
        position.push((x + .5) * step - W / 2, H / 2 - (y + .5) * step, 0); pixel.push(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
        const pick = noise(++n) * run; let lo = 0, hi = lengths.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (lengths[mid] < pick) lo = mid + 1; else hi = mid; }
        const { a, b, bins } = replay.links[lo], u = noise(n + .5), level = Math.sqrt(bins[31] / replay.peak);
        road.push(((a[0] + (b[0] - a[0]) * u) - 86) * .62, -46 + noise(n + .8) * level ** 3 * 26, ((a[1] + (b[1] - a[1]) * u) - 115) * .62); seed.push(noise(n + .2)); flow.push(level);
    }
    const shape = new BufferGeometry(); ([['position', position, 3], ['aRoad', road, 3], ['aPixel', pixel, 3], ['aSeed', seed, 1], ['aFlow', flow, 1]] as const).forEach(([name, values, size]) => shape.setAttribute(name, new BufferAttribute(new Float32Array(values), size)));
    const material = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: NormalBlending, uniforms: { uP: { value: 0 }, uTime: { value: 0 }, uSize: { value: 1 }, uCyan: { value: display('#fff') }, uDim: { value: display('#fff') }, uPointer: { value: new Vector3() } } });
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 1000), points = new Points(shape, material); points.frustumCulled = false; scene.add(points);
    let shown = -1;
    return {
        scene, camera, awake: f => !(shown > .999 && f.signal.progress > .999),
        update(f) {
            shown = shown < 0 || !f.motion ? f.signal.progress : shown + (f.signal.progress - shown) * (1 - Math.exp(-f.dt * 7)); if (Math.abs(shown - f.signal.progress) < .0008) shown = f.signal.progress;
            const u = material.uniforms, z = H * PORTRAIT_PAD / 2 / Math.tan(Math.PI / 12), away = 1 - shown;
            camera.aspect = f.aspect; camera.position.set(Math.sin(f.t * .3) * 10 * away, 46 * away, z); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
            u.uP.value = shown; u.uTime.value = f.t; u.uSize.value = step * f.height / (H * PORTRAIT_PAD) * 186.6 / 186.6 * (z / 186.6);
            u.uPointer.value.set(f.over ? f.px * H * PORTRAIT_PAD / 2 * f.aspect : 999, f.over ? f.py * H * PORTRAIT_PAD / 2 : 999, 0);
        },
        theme(dark) { const p = palette(dark); material.uniforms.uCyan.value.copy(display(p.cyan)); material.uniforms.uDim.value.copy(display(p.dim)); },
        dispose() { free(scene); },
    };
}

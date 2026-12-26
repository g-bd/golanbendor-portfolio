// Ambient occlusion: the soft shade where things meet, under a car, in a doorway, between two houses. A scene is drawn
// once with its depth; the shade is worked out from the depth at half size, smoothed, and laid over the picture.
import { Camera, DepthTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NearestFilter, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, UnsignedIntType, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';

/** `radius` is how far the shade reaches, in the scene's own units; `power` is how dark it gets. */
export interface Shade { radius: number; power: number; air?: Air }
/** `glow`: how much bright things light the air around them. `ring`: only what is nearer than this to `x`, `z` is drawn yet, with a line of light at its edge; 0 for everything. */
export interface Air { glow: number; ring: number; x: number; z: number }

const FULL = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const PLACE = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uBack; uniform vec2 uUsed;
float deep(vec2 uv) { return textureLod(tDepth, uv * uUsed, 0.0).r; }
vec3 place(vec2 uv, float d) { vec4 p = uBack * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
vec3 place(vec2 uv) { return place(uv, deep(uv)); }`;
const SHADE = /* glsl */`${PLACE}
uniform vec2 uStep; uniform float uRadius; uniform float uScale;
void main() {
    float d = deep(vUv); if (d > 0.99999) { gl_FragColor = vec4(1.0); return; }
    vec3 p = place(vUv, d), l = p - place(vUv - vec2(uStep.x, 0.0)), r = place(vUv + vec2(uStep.x, 0.0)) - p, b = p - place(vUv - vec2(0.0, uStep.y)), t = place(vUv + vec2(0.0, uStep.y)) - p;
    vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
    float reach = uRadius * uScale / -p.z, sum = 0.0; if (reach < 1.5) { gl_FragColor = vec4(1.0); return; }
    reach = min(reach, 90.0); float turn = mod(mod(gl_FragCoord.x - 0.5, 4.0) * 5.0 + mod(gl_FragCoord.y - 0.5, 4.0) * 4.0, 16.0) / 16.0 * 6.2832;
    for (int i = 0; i < 14; i++) {
        float k = (float(i) + 0.5) / 14.0, a = turn + float(i) * 2.39996; vec2 uv = vUv + vec2(cos(a), sin(a)) * sqrt(k) * reach * uStep; if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) continue;
        vec3 v = place(uv) - p; float far = dot(v, v) / (uRadius * uRadius); sum += max(0.0, dot(v, n) / sqrt(dot(v, v) + 1e-9) - 0.12) * max(0.0, 1.0 - far);
    }
    gl_FragColor = vec4(vec3(clamp(1.0 - sum / 14.0 * 2.6, 0.0, 1.0)), 1.0);
}`;
const BRIGHT = /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tPicture; uniform vec2 uUsed; uniform vec2 uStep;
void main() { vec3 sum = vec3(0.0); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { vec4 c = texture2D(tPicture, clamp(vUv + (vec2(float(x), float(y)) - 1.5) * uStep, vec2(0.0), vec2(0.999)) * uUsed); float top = max(c.r, max(c.g, c.b)), warm = c.r - c.b; sum += c.rgb * c.rgb * smoothstep(0.66, 1.0, top + max(0.0, warm) * 0.35); } gl_FragColor = vec4(sum / 16.0, 1.0); }`;
const LAY = /* glsl */`${PLACE}
uniform sampler2D tGlow; uniform mat4 uCamera; uniform float uGlow; uniform vec3 uRing;
vec3 spread(vec2 uv) { vec3 g = vec3(0.0); for (int i = 1; i < 6; i++) { float l = float(i); vec2 o = exp2(l) * 0.5 / vec2(textureSize(tGlow, 0)); g += (textureLod(tGlow, uv + o, l).rgb + textureLod(tGlow, uv - o, l).rgb + textureLod(tGlow, uv + vec2(o.x, -o.y), l).rgb + textureLod(tGlow, uv + vec2(-o.x, o.y), l).rgb) * 0.25 * (1.1 - l * 0.12); } return g; }
/** The glow, and the ring that the scene has reached so far. */
vec4 aired(vec4 c, float d) {
    if (uGlow > 0.004) c.rgb = min(c.rgb + spread(vUv) * uGlow * (1.0 - c.rgb * 0.7) * c.a, vec3(c.a));
    if (uRing.z > 0.004) { vec2 w = (uCamera * vec4(place(vUv, min(d, 0.99999)), 1.0)).xz - uRing.xy; float r = length(w) / uRing.z, wide = 0.05 + 0.1 / (0.5 + uRing.z); c = (c + vec4(0.1, 0.6, 0.74, 0.0) * exp(-pow((1.0 - r) / wide, 2.0)) * c.a) * (1.0 - smoothstep(0.97, 1.0, r)); }
    return c;
}
uniform sampler2D tPicture; uniform sampler2D tShade; uniform vec2 uStep; uniform float uPower; uniform float uRadius;
void main() {
    vec4 c = texture2D(tPicture, vUv * uUsed); float d = deep(vUv); if (d > 0.99999 || c.a < 0.004) { gl_FragColor = aired(c, d); return; }
    float z = place(vUv, d).z, sum = 0.0, all = 0.0;
    for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 uv = vUv + (vec2(float(x), float(y)) + 0.5) * uStep; float w = exp(-abs(place(uv).z - z) / uRadius * 3.0) + 0.001; sum += textureLod(tShade, uv * uUsed, 0.0).r * w; all += w; }
    // What shines by itself, a lit window or a lamp, stays bright.
    float shade = pow(sum / all, uPower), shine = smoothstep(0.62, 0.95, max(c.r, c.g) / max(c.a, 0.01)) * smoothstep(0.12, 0.4, (max(c.r, c.g) - c.b) / max(c.a, 0.01));
    gl_FragColor = aired(vec4(c.rgb * mix(shade, 1.0, shine), c.a), d);
}`;

export function createShade(renderer: WebGLRenderer) {
    const picture = new WebGLRenderTarget(4, 4, { samples: 4, depthTexture: new DepthTexture(4, 4, UnsignedIntType), generateMipmaps: false }), half = new WebGLRenderTarget(2, 2, { depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter }), bright = new WebGLRenderTarget(384, 216, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
    // Marked like a headset's own target, so that three.js writes the same display colours here as on a canvas.
    (picture as WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true; picture.texture.colorSpace = SRGBColorSpace; picture.texture.internalFormat = 'RGBA8';
    const shared = { tDepth: { value: picture.depthTexture }, uBack: { value: new Matrix4() }, uUsed: { value: new Vector2(1, 1) }, uRadius: { value: 1 } }, step = new Vector2(), fine = new Vector2();
    const material = (fragmentShader: string, extra: Record<string, { value: unknown }>) => new ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms: { ...shared, ...extra }, blending: NoBlending, depthTest: false, depthWrite: false, toneMapped: false });
    const scale = { value: 1 }, power = { value: 1 }, one = material(SHADE, { uStep: { value: step }, uScale: scale }), two = material(LAY, { tPicture: { value: picture.texture }, tShade: { value: half.texture }, uStep: { value: fine }, uPower: power, tGlow: { value: bright.texture }, uCamera: { value: new Matrix4() }, uGlow: { value: 0 }, uRing: { value: new Vector3() } }), pick = material(BRIGHT, { tPicture: { value: picture.texture }, uStep: { value: new Vector2() } });
    const sheet = new Mesh(new PlaneGeometry(2, 2), one), stage = new Scene(), eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1); sheet.frustumCulled = false; stage.add(sheet);
    const fit = (w: number, h: number) => { if (picture.width < w || picture.height < h) { const W = Math.max(w, picture.width), H = Math.max(h, picture.height); picture.setSize(W, H); half.setSize(Math.ceil(W / 2), Math.ceil(H / 2)); } };
    return {
        /** Makes room for a w × h picture and has the two programs made, before they are needed. */
        async ready(w: number, h: number) { fit(w, h); renderer.initRenderTarget(picture); renderer.initRenderTarget(half); sheet.material = one; renderer.setRenderTarget(half); const a = renderer.compileAsync(stage, eye); renderer.setRenderTarget(null); sheet.material = pick; renderer.setRenderTarget(bright); const b = renderer.compileAsync(stage, eye); renderer.setRenderTarget(null); sheet.material = two; await Promise.all([a, b, renderer.compileAsync(stage, eye)]).catch(() => {}); },
        /** Draws `scene` into the lower left w × h of the renderer's canvas. */
        render(scene: Scene, camera: Camera, w: number, h: number, { radius, power: dark, air }: Shade) {
            fit(w, h);
            const auto = renderer.shadowMap.autoUpdate; picture.viewport.set(0, 0, w, h); picture.scissor.set(0, 0, w, h); picture.scissorTest = true;
            renderer.setRenderTarget(picture); renderer.render(scene, camera);
            shared.uBack.value.copy(camera.projectionMatrixInverse); shared.uUsed.value.set(w / picture.width, h / picture.height); shared.uRadius.value = radius; power.value = dark;
            const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); step.set(1 / hw, 1 / hh); fine.set(2 / w, 2 / h); scale.value = camera.projectionMatrix.elements[5] * hh / 2;
            renderer.shadowMap.autoUpdate = false; half.viewport.set(0, 0, hw, hh); half.scissor.set(0, 0, hw, hh); half.scissorTest = true; sheet.material = one; renderer.setRenderTarget(half); renderer.render(stage, eye);
            const u = two.uniforms; u.uGlow.value = air?.glow ?? 0; u.uRing.value.set(air?.x ?? 0, air?.z ?? 0, air?.ring ?? 0); u.uCamera.value.copy(camera.matrixWorld);
            if (air && air.glow > .004) { pick.uniforms.uStep.value.set(1 / 384 / 4, 1 / 216 / 4); sheet.material = pick; renderer.setRenderTarget(bright); renderer.render(stage, eye); }
            sheet.material = two; renderer.setRenderTarget(null); renderer.render(stage, eye); renderer.shadowMap.autoUpdate = auto;
        },
    };
}

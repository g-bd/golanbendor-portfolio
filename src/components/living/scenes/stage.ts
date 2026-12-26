// One WebGL context for every small 3D scene on the page. Each visible scene is rendered in
// turn on a shared offscreen canvas and copied into its own 2D canvas, so scenes scroll
// perfectly with the page and phones never hold more than two contexts (this and the city).
import { ACESFilmicToneMapping, BackSide, BoxGeometry, Camera, Color, Mesh, MeshBasicMaterial, NoToneMapping, PCFShadowMap, PMREMGenerator, Scene, ShaderChunk, SphereGeometry, Texture, WebGLRenderer } from 'three';
import { createShade, type Shade } from './shade';

/** Shared between React and a scene: scroll progress, drag rotation, and a counter that triggers its action. */
export interface Signal {
    progress: number; spin: number; action: number;
    /** Something the reader picked outside the canvas (a city in the talks list), or -1. */
    focus?: number;
    /** Behind another scene in the same place: stop drawing. */
    asleep?: boolean;
    /** The papers scene: keep the whole population instead of thinning it out. */
    everyone?: boolean;
    /** A caption for one thing in the scene, at a position in the canvas (0…1), or null to hide it. */
    label?: (text: string | null, x: number, y: number) => void;
    /** Where a named point is now, for labels that live in the page. */
    /** The four passengers of the shared ride: 0 waiting, 1 on board, 2 arrived. */
    tell?: (states: number[]) => void;
    /** How far the scene has taken over from the page behind it (0…1), and how near it has come. */
    arrive?: (over: number, near: number) => void;
    over?: number;
    place?: (index: number, x: number, y: number, seen: number) => void;
}
export const signal = (): Signal => ({ progress: 0, spin: 0, action: 0 });
export interface Frame { t: number; dt: number; aspect: number; height: number; px: number; py: number; over: boolean; motion: boolean; rtl: boolean; signal: Signal }
export interface StageScene {
    scene: Scene; camera: Camera;
    update(frame: Frame): void;
    theme(dark: boolean): void;
    dispose(): void;
    /** Render through a film curve, for scenes with real reflections. */
    film?: boolean;
    /** Soft shade where things meet (scenes/shade.ts). A radius of 0 leaves it out. */
    shade?: Shade;
    /** Return false to skip frames while nothing moves. */
    awake?(frame: Frame): boolean;
    /** Called when the scene has left the screen: forget where it was, so nothing old shows when it returns. */
    rest?(): void;
}
export type SceneFactory = (options: { dark: boolean; environment: () => Texture }) => Promise<StageScene> | StageScene;

interface Entry { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; scene: StageScene; frame: Frame; visible: boolean; dirty: boolean; started: number; pinned: boolean }
const entries = new Set<Entry>();
let renderer: WebGLRenderer | null = null, environment: Texture | null = null, loop = 0, last = 0, quality = 1, slow = 0, width = 1, height = 1, shader: ReturnType<typeof createShade> | null = null, shading = true;

/** three.js softens shadows with five samples turned at random per pixel, which looks like grain. These are enough, always in the same places, to need no turning; where the first four agree there is no edge. */
function softShadows() {
    const taps = innerWidth < 900 ? 12 : 19;
    ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment.replace(/float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;\s*shadow = \([\s\S]*?\) \* 0\.2;/, `
        float first = 0.0; for (int i = 0; i < 4; i ++) first += texture( shadowMap, vec3( shadowCoord.xy + vec2( i < 2 ? -1.0 : 1.0, i % 2 == 0 ? -1.0 : 1.0 ) * radius * 0.72, shadowCoord.z ) );
        first += texture( shadowMap, vec3( shadowCoord.xy, shadowCoord.z ) );
        if ( first < 0.001 || first > 4.999 ) shadow = first * 0.2;
        else { shadow = 0.0; for (int i = 0; i < ${taps}; i ++) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, ${taps}, 0.0 ) * radius, shadowCoord.z ) ); shadow /= ${taps}.0; }`);
}
function gl() {
    if (!renderer) {
        softShadows();
        renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
        renderer.setClearColor(0, 0);
    }
    return renderer;
}
/** A car photographer's studio: dark walls, one long softbox overhead, strips at the sides. */
function room() {
    if (!environment) {
        const studio = new Scene(), pmrem = new PMREMGenerator(gl()), light = (w: number, h: number, d: number, x: number, y: number, z: number, power: number, tint = '#ffffff') => {
            const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power) })); m.position.set(x, y, z); studio.add(m);
        };
        studio.add(new Mesh(new SphereGeometry(30, 24, 16), new MeshBasicMaterial({ color: '#39454d', side: BackSide })));
        light(60, .5, 60, 0, -9, 0, .05);
        light(1.5, .2, 13, -2.2, 10, 1, 4.5); light(.3, 1.6, 17, -12, 5, 0, 5, '#e6f4ff'); light(.3, 1.2, 17, 12, 4, 0, 4, '#fff1e2'); light(12, 2, .3, 0, 4.5, 14, 2.4); light(12, 1.4, .3, 0, 5, -14, 2);
        environment = pmrem.fromScene(studio, .015).texture; pmrem.dispose(); studio.traverse(o => { const m = o as Mesh<BoxGeometry, MeshBasicMaterial>; m.geometry?.dispose(); m.material?.dispose(); });
    }
    return environment;
}
function draw(entry: Entry) {
    const r = gl(), { canvas, context, scene, frame } = entry;
    const w = canvas.width, h = canvas.height;
    if (w < 2 || h < 2) return;
    if (w > width || h > height) { width = Math.max(w, width); height = Math.max(h, height); r.setPixelRatio(1); r.setSize(width, height, false); }
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true);
    scene.update(frame);
    r.toneMapping = scene.film ? ACESFilmicToneMapping : NoToneMapping;
    if (shading && scene.shade && scene.shade.radius > 0) (shader ??= createShade(r)).render(scene.scene, scene.camera, w, h, scene.shade); else r.render(scene.scene, scene.camera);
    context.clearRect(0, 0, w, h);
    // A canvas fixed to the screen draws the scene where its section is now, so it can never lag behind other fixed parts of the page.
    const drop = entry.pinned ? Math.round((canvas.parentElement!.getBoundingClientRect().top - canvas.getBoundingClientRect().top) * h / canvas.clientHeight) : 0;
    context.drawImage(r.domElement, 0, height - h, w, h, 0, drop, w, h);
}
function tick(now: number) {
    loop = 0;
    const raw = last ? now - last : 16, dt = Math.min(.05, raw / 1000); last = now;
    let live = false;
    for (const entry of entries) {
        if (!entry.visible || entry.frame.signal.asleep) continue;
        const { frame, scene } = entry;
        if (frame.motion) { live = true; frame.dt = dt; frame.t += dt; }
        if (!entry.dirty && (!frame.motion || scene.awake?.(frame) === false)) continue;
        entry.dirty = false; draw(entry);
    }
    if (live && raw < 200) {
        slow = slow * .96 + raw * .04;   // trade resolution for smoothness on slower graphics hardware
        if (slow > 26 && shading && [...entries].some(e => e.visible && e.scene.shade)) { shading = false; slow = 16; }
        else if (slow > 26 && quality > .55) { quality -= .15; slow = 16; entries.forEach(size); }
    }
    if (live && !document.hidden) loop = requestAnimationFrame(tick);
}
function wake() { if (!loop && !document.hidden) { last = 0; loop = requestAnimationFrame(tick); } }
function size(entry: Entry) {
    const { canvas, frame } = entry, w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    entry.pinned = getComputedStyle(canvas).position === 'fixed';
    // Ordinary screens get extra detail in the smaller scenes, or their thin lines shimmer as they turn.
    const ratio = Math.min(devicePixelRatio * (devicePixelRatio < 1.5 && w * h < 700000 ? 1.6 : 1), innerWidth < 900 ? 1.75 : 2) * (w * h < 50000 ? 1.5 : quality);
    const x = Math.round(w * ratio), y = Math.round(h * ratio); frame.aspect = w / h; frame.height = y; entry.dirty = true;
    if (canvas.width === x && canvas.height === y) return;
    // Resizing empties a canvas, so it is drawn again before the browser can show it blank.
    canvas.width = x; canvas.height = y; frame.dt = 0; draw(entry);
}

/** Runs a scene in `canvas`. Throws when WebGL is unavailable, so the caller can keep its still image. */
export async function mount(canvas: HTMLCanvasElement, factory: SceneFactory, options: { dark: boolean; motion: boolean; rtl: boolean; signal: Signal; onReady: () => void }) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2d');
    gl();
    const scene = await factory({ dark: options.dark, environment: room });
    scene.theme(options.dark);
    const entry: Entry = { canvas, context, scene, visible: false, dirty: true, started: 0, pinned: false, frame: { t: options.motion ? 0 : 60, dt: 0, aspect: 1, height: 1, px: 0, py: 0, over: false, motion: options.motion, rtl: options.rtl, signal: options.signal } };
    // Compile first, off the main thread where possible, so the page does not stall on the first frame.
    gl().toneMapping = scene.film ? ACESFilmicToneMapping : NoToneMapping;
    await gl().compileAsync(scene.scene, scene.camera).catch(() => {});
    entries.add(entry); size(entry); draw(entry); options.onReady();
    // After a busy moment the browser reports several changes at once; only the last one is still true.
    const seen = new IntersectionObserver(changes => { const e = changes[changes.length - 1]; entry.visible = e.isIntersecting; if (e.isIntersecting) { entry.dirty = true; wake(); } else { scene.rest?.(); if (entry.pinned) context.clearRect(0, 0, canvas.width, canvas.height); } }, { rootMargin: '60px' });
    const resized = new ResizeObserver(() => { size(entry); wake(); });
    seen.observe(canvas.parentElement ?? canvas); resized.observe(canvas); document.addEventListener('visibilitychange', wake);
    return {
        frame: entry.frame,
        redraw: () => { entry.dirty = true; wake(); },
        theme: (dark: boolean) => { scene.theme(dark); entry.dirty = true; wake(); },
        remove: () => { seen.disconnect(); resized.disconnect(); document.removeEventListener('visibilitychange', wake); entries.delete(entry); scene.dispose(); },
    };
}

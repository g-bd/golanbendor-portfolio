// One WebGL context for every small 3D scene on the page. Each visible scene is rendered in
// turn on a shared offscreen canvas and copied into its own 2D canvas, so scenes scroll
// perfectly with the page and phones never hold more than two contexts (this and the city).
import { ACESFilmicToneMapping, BackSide, BoxGeometry, Camera, Color, Mesh, MeshBasicMaterial, NoToneMapping, PCFShadowMap, Scene, ShaderChunk, SphereGeometry, Texture, WebGLRenderer } from 'three';
import { createShade, type Shade } from './shade';
import { keepPictures, reflections, warm } from './warm';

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
    /** May return a promise, when the scene has to fetch something for the theme first. */
    theme(dark: boolean): void | Promise<void>;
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

/** How much of the full resolution a scene is drawn with: all of it, unless the graphics hardware falls behind. It is given back as soon as there is time for it. */
interface Pace { share: number; late: number; calm: number; limit: number; until: number }
interface Entry { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; scene: StageScene; frame: Frame; visible: boolean; dirty: boolean; started: number; pinned: boolean; pace: Pace }
const entries = new Set<Entry>();
let renderer: WebGLRenderer | null = null, environment: Texture | null = null, loop = 0, last = 0, width = 1, height = 1, shader: ReturnType<typeof createShade> | null = null;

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
        // Asking every program for its errors makes the page wait for the graphics hardware.
        renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
        keepPictures(renderer.domElement, () => { entries.forEach(e => { e.dirty = true; }); wake(); });
    }
    return renderer;
}
/** A car photographer's studio: dark walls, one long softbox overhead, strips at the sides. */
const room = () => environment!;
async function furnish() {
    const studio = new Scene(), light = (w: number, h: number, d: number, x: number, y: number, z: number, power: number, tint = '#ffffff') => {
        const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power) })); m.position.set(x, y, z); studio.add(m);
    };
    studio.add(new Mesh(new SphereGeometry(30, 24, 16), new MeshBasicMaterial({ color: '#39454d', side: BackSide })));
    light(60, .5, 60, 0, -9, 0, .05);
    light(1.5, .2, 13, -2.2, 10, 1, 4.5); light(.3, 1.6, 17, -12, 5, 0, 5, '#e6f4ff'); light(.3, 1.2, 17, 12, 4, 0, 4, '#fff1e2'); light(12, 2, .3, 0, 4.5, 14, 2.4); light(12, 1.4, .3, 0, 5, -14, 2);
    environment = await reflections(gl(), studio, .015); studio.traverse(o => { const m = o as Mesh<BoxGeometry, MeshBasicMaterial>; m.geometry?.dispose(); m.material?.dispose(); });
}
let furnished: Promise<void> | null = null;
/** The shared canvas is as large as the largest scene so far. */
function fit(w: number, h: number) { if (w > width || h > height) { width = Math.max(w, width); height = Math.max(h, height); gl().setPixelRatio(1); gl().setSize(width, height, false); } }
function draw(entry: Entry) {
    const r = gl(), { canvas, context, scene, frame } = entry;
    const W = canvas.width, H = canvas.height, w = Math.round(W * entry.pace.share), h = Math.round(H * entry.pace.share);
    if (W < 2 || H < 2) return;
    frame.height = h;
    fit(w, h);
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true);
    scene.update(frame);
    r.toneMapping = scene.film ? ACESFilmicToneMapping : NoToneMapping;
    if (scene.shade && scene.shade.radius > 0) (shader ??= createShade(r)).render(scene.scene, scene.camera, w, h, scene.shade); else r.render(scene.scene, scene.camera);
    context.clearRect(0, 0, W, H);
    // A canvas fixed to the screen draws the scene where its section is now, so it can never lag behind other fixed parts of the page.
    const drop = entry.pinned ? Math.round((canvas.parentElement!.getBoundingClientRect().top - canvas.getBoundingClientRect().top) * H / canvas.clientHeight) : 0;
    context.drawImage(r.domElement, 0, height - h, w, h, 0, drop, W, H);
}
/** Called for every frame of a scene that moves. `took`: milliseconds since the one before. */
function keepPace(pace: Pace, took: number, now: number) {
    if (took > 200) return;   // the page was asleep
    if (took > 22) { pace.late += took > 40 ? 2 : 1; pace.calm = 0; } else { pace.calm++; if (pace.calm % 8 === 0) pace.late = 0; }
    if (pace.late > 2 && pace.share > .5) { pace.limit = pace.share * .94; pace.until = now + 5000; pace.share = Math.max(.5, pace.share * (took > 40 ? .62 : .86)); pace.late = 0; }
    else if (pace.calm > 24 && pace.share < 1) { const most = now < pace.until ? pace.limit : 1; if (pace.share < most) pace.share = Math.min(most, pace.share * 1.1); pace.calm = 0; }
}
function tick(now: number) {
    loop = 0;
    const raw = last ? now - last : 16, dt = Math.min(.05, raw / 1000); last = now;
    let live = false, largest: Entry | null = null;
    for (const e of entries) if (e.visible && !e.frame.signal.asleep && (!largest || e.canvas.width * e.canvas.height > largest.canvas.width * largest.canvas.height)) largest = e;   // it is the one that takes the time
    for (const entry of entries) {
        if (!entry.visible || entry.frame.signal.asleep) continue;
        const { frame, scene } = entry;
        if (frame.motion) { live = true; frame.dt = dt; frame.t += dt; }
        if (!entry.dirty && (!frame.motion || scene.awake?.(frame) === false)) continue;
        entry.dirty = false; if (frame.motion && raw !== 16 && entry === largest) keepPace(entry.pace, raw, now); draw(entry);
    }
    if (live && !document.hidden) loop = requestAnimationFrame(tick);
}
function wake() { if (!loop && !document.hidden) { last = 0; loop = requestAnimationFrame(tick); } }
/** The size of the drawing for this canvas, in pixels. */
function pixels(canvas: HTMLCanvasElement) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    // Ordinary screens get extra detail in the smaller scenes, or their thin lines shimmer as they turn.
    const ratio = Math.min(devicePixelRatio * (devicePixelRatio < 1.5 && w * h < 700000 ? 1.6 : 1), innerWidth < 900 ? 1.75 : 2) * (w * h < 50000 ? 1.5 : 1);
    return [Math.round(w * ratio), Math.round(h * ratio)];
}
function size(entry: Entry) {
    const { canvas, frame } = entry, w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    entry.pinned = getComputedStyle(canvas).position === 'fixed';
    const [x, y] = pixels(canvas); frame.aspect = w / h; entry.dirty = true;
    if (canvas.width === x && canvas.height === y) return;
    // Resizing empties a canvas, so it is drawn again before the browser can show it blank.
    canvas.width = x; canvas.height = y; frame.dt = 0; draw(entry); entry.dirty = false;
}

/** Runs a scene in `canvas`. Throws when WebGL is unavailable, so the caller can keep its still image. */
export async function mount(canvas: HTMLCanvasElement, factory: SceneFactory, options: { dark: boolean; motion: boolean; rtl: boolean; signal: Signal; onReady: () => void }) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2d');
    gl();
    if (factory.length) await (furnished ??= furnish());   // only for a scene that asks for something
    const scene = await factory({ dark: options.dark, environment: room });
    await scene.theme(options.dark);
    const entry: Entry = { canvas, context, scene, visible: false, dirty: true, started: 0, pinned: false, pace: { share: 1, late: 0, calm: 0, limit: 1, until: 0 }, frame: { t: options.motion ? 0 : 60, dt: 0, aspect: 1, height: 1, px: 0, py: 0, over: false, motion: options.motion, rtl: options.rtl, signal: options.signal } };
    // Get everything ready first, off the main thread where possible, so the page does not stall on the first frame.
    const [w, h] = pixels(canvas); if (w && h) fit(w, h);
    if (scene.shade) await (shader ??= createShade(gl())).ready(w, h);
    await warm(gl(), scene.scene, scene.camera, () => { gl().toneMapping = scene.film ? ACESFilmicToneMapping : NoToneMapping; }).catch(() => {});
    entries.add(entry); size(entry); if (entry.dirty) draw(entry); options.onReady();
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

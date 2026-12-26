// Everything a scene needs from the graphics hardware, asked for before it comes on screen: its programs, its pictures and
// its shapes, a little in each frame. Drawing it for the first time then costs no more than drawing it again.
import { BackSide, Camera, DirectionalLight, DoubleSide, FrontSide, InstancedMesh, Light, Line, Mesh, MeshDepthMaterial, MeshStandardMaterial, NoToneMapping, Object3D, PMREMGenerator, Points, Scene, SRGBColorSpace, Texture, TextureLoader, WebGLRenderer, WebGLRenderTarget } from 'three';

const pending = new Set<Texture>(), kept = new Map<Texture, () => Promise<ImageBitmap>>();
/** The next moment after a frame has been shown. */
const turn = () => new Promise<void>(done => { if (document.hidden) setTimeout(done); else requestAnimationFrame(() => setTimeout(done)); });

/** For long work: `await rest()` between its parts lets the page go on whenever `most` milliseconds have passed. */
export function breather(most = 5) { let since = performance.now(); return async () => { if (performance.now() - since > most) { await new Promise(done => setTimeout(done)); since = performance.now(); } }; }

/** Have this texture sent to the graphics hardware with the next scene that gets ready. */
export function soon<T extends Texture>(texture: T) { pending.add(texture); texture.addEventListener('dispose', () => { pending.delete(texture); kept.delete(texture); }); return texture; }

/** A picture that is unpacked away from the page's own thread. `flip`: its bottom row first, as three.js has it by default. */
export async function picture(url: string, flip = true): Promise<Texture> {
    const blob = await fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.blob(); });
    const unpack = () => createImageBitmap(blob, { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    let image: ImageBitmap; try { image = await unpack(); } catch { const t = await new TextureLoader().loadAsync(url); t.flipY = flip; return soon(t); }   // an older browser
    const t = new Texture(image); t.flipY = false; t.needsUpdate = true; kept.set(t, unpack);
    // Once it has been sent, the unpacked copy is only weight.
    t.onUpdate = () => { (t.image as ImageBitmap | null)?.close?.(); };
    return soon(t);
}
/** A phone may take the graphics hardware away from a page in the background. The pictures are then unpacked once more. */
export function keepPictures(canvas: HTMLCanvasElement, again: () => void) {
    canvas.addEventListener('webglcontextlost', () => kept.forEach((_, t) => { t.image = null; }));
    canvas.addEventListener('webglcontextrestored', () => kept.forEach((unpack, t) => { unpack().then(image => { t.image = image; t.needsUpdate = true; again(); }).catch(() => {}); }));
}

/** The light of a room, as reflections. A first run only notes what will be drawn, so that its programs can be made while the page goes on. */
export async function reflections(renderer: WebGLRenderer, room: Scene, blur: number) {
    const noted = new Scene(), dry = new PMREMGenerator(Object.create(renderer, { setRenderTarget: { value: () => {} }, render: { value: (o: Object3D) => { const m = o as Mesh; if (m.isMesh) noted.add(new Mesh(m.geometry, m.material)); } } }) as WebGLRenderer), real = new PMREMGenerator(renderer), eye = new Camera(), linear = new WebGLRenderTarget(4, 4);
    dry.fromScene(room, blur).dispose(); renderer.setRenderTarget(linear); renderer.toneMapping = NoToneMapping; const wait = [renderer.compileAsync(room, eye), renderer.compileAsync(noted, eye)]; renderer.setRenderTarget(null);
    // While they are made, the pictures go up, as many at a time as fit into a frame.
    let sent = 9e9; for (const t of [...pending]) { const { width = 1, height = 1 } = (t.image ?? {}) as ImageBitmap; sent += width * height; if (sent > 1.6e6) { await turn(); sent = width * height; } if (pending.delete(t) && t.image) renderer.initTexture(t); }
    await Promise.all(wait).catch(() => {}); await turn();
    const { texture } = real.fromScene(room, blur); real.dispose(); dry.dispose(); linear.dispose(); return texture;
}

const depths = new Map<string, MeshDepthMaterial>(), TURNED = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide };
/** Stand-ins for the shadows, which three.js draws with programs of its own. */
function shadows(scene: Scene) {
    const stand = new Scene(), seen = new Set<string>();
    scene.traverse(o => {
        const mesh = o as InstancedMesh; if (!mesh.isMesh || !mesh.castShadow || Array.isArray(mesh.material)) return;
        const side = mesh.material.shadowSide ?? TURNED[mesh.material.side]; let depth = mesh.customDepthMaterial as MeshDepthMaterial | undefined;
        if (depth) depth.side = side; else {
            // As three.js does: a picture with holes in it leaves the same holes in its shadow.
            const { map, alphaMap, alphaTest } = mesh.material as MeshStandardMaterial, kind = `${side} ${!!map} ${!!alphaMap} ${alphaTest > 0}`; depth = depths.get(kind); if (!depth) depths.set(kind, depth = new MeshDepthMaterial({ side, alphaTest }));
            depth.map = map; depth.alphaMap = alphaMap;
        }
        const key = `${depth.uuid} ${!!mesh.isInstancedMesh} ${!!mesh.instanceColor} ${Object.keys(mesh.geometry.attributes)}`; if (seen.has(key)) return; seen.add(key);
        const copy = mesh.isInstancedMesh ? new InstancedMesh(mesh.geometry, depth, 1) : new Mesh(mesh.geometry, depth); if (mesh.instanceColor) (copy as unknown as InstancedMesh).instanceColor = mesh.instanceColor; stand.add(copy);
    });
    return stand;
}

let tiny: WebGLRenderTarget | null = null, flat: WebGLRenderTarget | null = null;
/** `ready` sets the renderer up as it will be for this scene; it may have drawn another one in between. */
export async function warm(renderer: WebGLRenderer, scene: Scene, camera: Camera, ready: () => void) {
    if (!tiny) { tiny = new WebGLRenderTarget(4, 4); (tiny as WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true; tiny.texture.colorSpace = SRGBColorSpace; tiny.texture.internalFormat = 'RGBA8'; }   // see shade.ts
    // Writing a program takes a moment too, so they are asked for one by one.
    const parts: Object3D[] = [], known = new Set<string>(), wait: Promise<unknown>[] = [], rest = breather(); scene.traverse(o => {
        const m = o as InstancedMesh; if (!m.material) return;
        const key = `${[m.material].flat().map(x => x.uuid)} ${m.isInstancedMesh} ${!!m.instanceColor} ${m.receiveShadow} ${Object.keys(m.geometry?.attributes ?? {})}`; if (!known.has(key)) { known.add(key); parts.push(o); }
    });
    for (const part of parts) { await rest(); ready(); renderer.setRenderTarget(null); wait.push(renderer.compileAsync(part, camera, scene)); }
    await rest();
    // A shadow is not a picture for the screen, and is drawn under the scene's own lights.
    renderer.setRenderTarget(flat ??= new WebGLRenderTarget(4, 4)); wait.push(renderer.compileAsync(shadows(scene), camera, scene)); renderer.setRenderTarget(null);
    await Promise.all(wait).catch(() => {});

    // Then every shape is drawn once on a few pixels, whether it is in view or not.
    const undo: (() => void)[] = [], drawn: { o: Object3D; mask: number; weight: number }[] = [];
    const lit = new Set<Object3D>(); scene.traverseVisible(o => { if ((o as Light).isLight) lit.add(o); });
    scene.traverse(o => {
        const { visible, frustumCulled } = o, light = (o as Light).isLight; if (light ? !lit.has(o) === visible : !visible) { o.visible = !light; undo.push(() => { o.visible = visible; }); }
        const m = o as InstancedMesh; if (!m.isMesh && !(o as unknown as Points).isPoints && !(o as unknown as Line).isLine) return;
        const mask = o.layers.mask, count = m.count; o.frustumCulled = false; if (m.isInstancedMesh && !count && m.instanceMatrix.count) m.count = 1; undo.push(() => { o.frustumCulled = frustumCulled; o.layers.mask = mask; if (m.isInstancedMesh) m.count = count; });
        drawn.push({ o, mask, weight: Object.values(m.geometry.attributes).reduce((sum, a) => sum + a.array.byteLength, 0) + (m.isInstancedMesh ? m.instanceMatrix.array.byteLength : 0) + 30000 }); o.layers.mask = 0;
    });
    try {
        for (let i = 0; i < drawn.length;) {
            const from = i; let load = 0; while (i < drawn.length && (i === from || load + drawn[i].weight < 3e6)) { load += drawn[i].weight; drawn[i].o.layers.mask = drawn[i].mask; i++; }
            await turn(); ready(); renderer.setRenderTarget(tiny); renderer.render(scene, camera); renderer.setRenderTarget(null);
            for (let k = from; k < i; k++) drawn[k].o.layers.mask = 0;
        }
    } finally { undo.forEach(f => f()); scene.traverse(o => { const l = o as DirectionalLight; if (l.isLight && l.shadow) l.shadow.needsUpdate = true; }); }
}

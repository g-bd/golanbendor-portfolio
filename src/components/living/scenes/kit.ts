import { AmbientLight, BufferGeometry, Color, DirectionalLight, Material, Mesh, Object3D, PerspectiveCamera, Plane, Raycaster, Scene, ShadowMaterial, PlaneGeometry, Vector2, Vector3 } from 'three';

export const PALETTE = {
    dark: { bg: '#06090c', dim: '#2a4c59', mid: '#1b7f95', cyan: '#6fe3f2', hot: '#ff3d66', white: '#eef4f2', paper: '#a9bcc4' },
    light: { bg: '#e8eef0', dim: '#a9bec7', mid: '#6fa6b8', cyan: '#15809d', hot: '#c00f3e', white: '#0b1f2b', paper: '#ffffff' },
};
export const palette = (dark: boolean) => PALETTE[dark ? 'dark' : 'light'];
/** A colour for raw shaders, which write display values directly. */
export const display = (hex: string) => new Color(hex).convertLinearToSRGB();
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const noise = (n: number) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };

let data: Promise<SceneData> | null = null;
export interface SceneData { google: number[]; counts: number[]; tables: string[]; docs: number[] }
export const sceneData = () => (data ??= fetch('/scenes.json').then(r => { if (!r.ok) throw new Error('scenes'); return r.json() as Promise<SceneData>; }).catch(error => { data = null; throw error; }));

/** Orbit camera that backs away on narrow canvases so the subject always fits. `fit` is the aspect it was framed for. */
export function orbit(camera: PerspectiveCamera, v: { x?: number; y?: number; z?: number; azimuth: number; polar: number; distance: number; aspect: number; fit?: number; sx?: number; sy?: number }) {
    const a = v.azimuth * Math.PI / 180, p = v.polar * Math.PI / 180, d = v.distance * Math.max(1, (v.fit ?? 1.6) / v.aspect), x = v.x ?? 0, y = v.y ?? 0, z = v.z ?? 0;
    camera.position.set(x + d * Math.sin(p) * Math.sin(a), y + d * Math.cos(p), z + d * Math.sin(p) * Math.cos(a));
    camera.aspect = v.aspect; camera.lookAt(x, y, z);
    if (v.sx || v.sy) camera.setViewOffset(1000 * v.aspect, 1000, -(v.sx ?? 0) * 1000 * v.aspect, -(v.sy ?? 0) * 1000, 1000 * v.aspect, 1000); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
const caster = new Raycaster(), floor = new Plane(new Vector3(0, 1, 0), 0), point = new Vector2();
/** Where the pointer (‑1…1) meets the ground. */
export function ground(camera: PerspectiveCamera, px: number, py: number, out: Vector3) { caster.setFromCamera(point.set(px, py), camera); return caster.ray.intersectPlane(floor, out); }

/** Key light with a soft shadow, a fill, and a ground that only shows the shadow. */
export function lights(scene: Scene, reach: number, position: [number, number, number], live = true) {
    const ambient = new AmbientLight('#ffffff', 1), key = new DirectionalLight('#ffffff', 2), fill = new DirectionalLight('#ffffff', .5);
    key.position.set(...position); fill.position.set(-position[0], position[1] * .5, position[2]);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .12;
    Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 6 });
    key.shadow.autoUpdate = live; key.shadow.needsUpdate = true;
    const catcher = new Mesh(new PlaneGeometry(reach * 8, reach * 8), new ShadowMaterial({ opacity: .2, depthWrite: false })); catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true;
    scene.add(ambient, key, fill, catcher);
    return { key, theme(dark: boolean) {
        ambient.color.set(dark ? '#6f9db0' : '#dfeaf0'); ambient.intensity = dark ? .55 : 1.5;
        key.color.set(dark ? '#c4ecff' : '#fff6ea'); key.intensity = dark ? 2.1 : 2.3;
        fill.color.set(dark ? '#ff6f86' : '#cfe6f2'); fill.intensity = dark ? .55 : .5;
        catcher.material.opacity = dark ? .5 : .2; key.shadow.needsUpdate = true;
    } };
}
export function free(root: Object3D) {
    root.traverse(o => { const m = o as Partial<Mesh<BufferGeometry, Material | Material[]>>; m.geometry?.dispose(); [m.material].flat().forEach(x => x?.dispose()); });
}

/** The bytes of a file that was packed with gzip on the way here (or was not). */
export async function unpack(response: Response | Blob): Promise<ArrayBuffer> {
    const raw = await response.arrayBuffer(), head = new Uint8Array(raw, 0, 2); if (head[0] !== 31 || head[1] !== 139) return raw;
    return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

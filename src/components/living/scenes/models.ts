// Everything modelled in Blender for the shared-fleet and bus-lane scenes (scripts/living/ride.py), and the
// instanced "cast" that draws any number of them. Colours live in the vertices; their alpha says which parts
// take the instance's own colour (paint, a passenger's jacket) and which are lamps.
import { AdditiveBlending, Box3, BufferAttribute, BufferGeometry, Color, DataTexture, DynamicDrawUsage, Group, HalfFloatType, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Material, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, RGBAFormat, ShaderMaterial, ShadowMaterial, SRGBColorSpace, Texture, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { carParts } from './car';
import { bicycle } from './life';
import { open } from './pack';
import { breather, picture } from './warm';

/** The people's skeletons at every moment of what they do. */
type Moves = { wide: number; rows: number; frames: Record<string, number>; stride: number[] };
const bytes = (text: string) => { const raw = atob(text), out = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out.buffer; };
type Shapes = Record<string, BufferGeometry>;
/** The shapes of one file (scripts/living/slim.mjs), each with what its points have. */
const shapesOf = async (file: string) => {
    const { lists } = await open(file), out: Shapes = {}, KINDS: Record<string, [name: string, wide: number, whole: boolean]> = { n: ['normal', 3, true], c: ['aCol', 4, true], u: ['uv', 2, true], b: ['aBone', 4, false], w: ['aHold', 4, true] };
    const pause = breather(4); for (const key of Object.keys(lists)) { await pause(); const list = lists[key], dot = key.lastIndexOf('.'), g = out[key.slice(0, dot)] ??= new BufferGeometry(), kind = key.slice(dot + 1); if (kind === 'i') g.setIndex(new BufferAttribute(list, 1)); else if (kind === 'p') g.setAttribute('position', new BufferAttribute(new Float32Array(list).map(v => v / 2000), 3)); else { const [name, wide, whole] = KINDS[kind]; g.setAttribute(name, new BufferAttribute(list, wide, whole)); } }
    return out;
};
let store: Promise<{ shapes: Shapes; dress: Texture[]; moves: Moves; skeletons: DataTexture }> | null = null, buses: Promise<Shapes> | null = null;
const wear = (name: string) => picture(`/${name}.webp`).then(t => { t.anisotropy = 4; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; return t; });
let finer: Promise<Shapes> | null = null, sharper: Promise<Texture[]> | null = null;
/** For somebody close by: more points, and on large screens sharper clothes. A scene opens without them and takes them on as they come. */
const closer = () => (finer ??= shapesOf('near').catch(error => { finer = null; throw error; })), sharp = () => (sharper ??= Promise.all([wear('ride-people'), wear('ride-people-n')]).catch(error => { sharper = null; throw error; }));
/** The vehicles, the people, and the two pictures the people wear (scripts/living/people.py): colour with the light in its folds, and relief. */
const basics = () => (store ??= (async () => {
        const [cars, people, { head: moves, lists }, ...dress] = await Promise.all([shapesOf('cars'), shapesOf('people'), open<Moves>('moves'), wear('ride-people-sm'), wear('ride-people-n-sm')]);
    // Each number was packed through all its moments, which is smaller; here a row is one moment again.
    const { turned } = lists, { rows } = moves, across = turned.length / rows, data = new Uint16Array(turned.length); for (let y = 0; y < rows; y++) for (let x = 0; x < across; x++) data[y * across + x] = turned[x * rows + y];
    const skeletons = new DataTexture(data, moves.wide, rows, RGBAFormat, HalfFloatType); skeletons.minFilter = skeletons.magFilter = LinearFilter; skeletons.needsUpdate = true;
    return { shapes: { ...cars, ...people }, dress, moves, skeletons };
})().catch(error => { store = null; throw error; }));
/** Only the bus lane has buses. */
async function models(bus: boolean) { const [all, more] = await Promise.all([basics(), bus ? buses ??= shapesOf('buses').catch(error => { buses = null; throw error; }) : null]); return { ...all, shapes: { ...all.shapes, ...more } }; }

/** A street scene whose light was calculated in Blender (scripts/living/diorama.py): geometry, and one picture of the light by day and one by night. */
export async function diorama(name: string) {
    const data = await fetch(`/city/${name}.json`).then(r => { if (!r.ok) throw new Error(name); return r.json() as Promise<Record<string, { p: string; u: string; i: string; wide: boolean }>>; });
    const lit = new MeshBasicMaterial({ toneMapped: false }), dim = new ShadowMaterial({ depthWrite: false }), maps: Record<string, Texture> = {}, parts: Group[] = [], pause = breather(); let wanted = '';
    for (const d of Object.values(data)) {
        await pause();
        const p = new Int16Array(bytes(d.p)), xyz = new Float32Array(p.length); for (let i = 0; i < p.length; i++) xyz[i] = p[i] / 200;
        const g = new BufferGeometry().setAttribute('position', new BufferAttribute(xyz, 3)).setAttribute('uv', new BufferAttribute(new Uint16Array(bytes(d.u)), 2, true)); g.setIndex(new BufferAttribute(d.wide ? new Uint32Array(bytes(d.i)) : new Uint16Array(bytes(d.i)), 1)); g.computeVertexNormals();
        // The same shape again only catches the shadows of what moves; its own are in the picture.
        const part = new Group(), shade = new Mesh(g, dim); shade.receiveShadow = true; shade.renderOrder = 1; part.add(new Mesh(g, lit), shade); parts.push(part);
    }
    return {
        parts, dim,
        async theme(dark: boolean) {
            const when = dark ? 'night' : 'day'; wanted = when; dim.opacity = dark ? .5 : .34;
            maps[when] ??= await picture(`/city/${name}-${when}${innerWidth < 900 ? '-sm' : ''}.webp`, false).then(t => { t.colorSpace = SRGBColorSpace; t.anisotropy = 8; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; return t; });
            if (wanted === when && lit.map !== maps[when]) { lit.map = maps[when]; lit.needsUpdate = true; }
        },
        dispose() { Object.values(maps).forEach(t => t.dispose()); },
    };
}

export interface Glow { lamp: { value: number }; tail: { value: number }; self: { value: number } }
/** Nothing is drawn beyond this distance from the middle, the edge of a model street. */
const clip = (material: Material, edge: Vector2, first?: Material['onBeforeCompile'], key = 'plain') => {
    const bound = { value: edge }; material.customProgramCacheKey = () => `clip ${key}`;
    material.onBeforeCompile = (shader, renderer) => {
        first?.(shader, renderer); shader.uniforms.uEdge = bound;
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = (instanceMatrix * vec4(transformed, 1.0)).xz;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlace; uniform vec2 uEdge;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (abs(vPlace.x) > uEdge.x || abs(vPlace.y) > uEdge.y) discard;');
    };
    return material;
};
/** How people move: every point follows up to four bones of its skeleton. uMoves holds the skeletons, a row for each moment; the last row of a movement is its first again.
    aMove: where in the walk they are (0…1), how much of it they walk, a number of the person's own, and whose skeleton with what it does while it waits (4 × who + 0 stands, 1 hails, 2 sits, 3 cycles, where the first number is the turn of the cranks).
    aCoat.w: how far they have sat down. uLife is the time, which moves those who only wait. */
const STRIDE = (m: Moves) => { const f = Object.values(m.frames), rows = f.reduce((a, b) => a + b + 1, 0), from = f.map((_, i) => f.slice(0, i).reduce((a, b) => a + b + 1, 0)); return /* glsl */`
attribute vec4 aMove; attribute vec4 aBone; attribute vec4 aHold; uniform float uLife; uniform highp sampler2D uMoves;
void bones(inout mat4 sum, float row, float much) {
    if (much < 0.003) return; row = (row + 0.5) / ${m.rows.toFixed(1)};
    for (int i = 0; i < 4; i++) { float h = aHold[i] * much, x = aBone[i] * 3.0; if (h > 0.0) sum += h * mat4(texture2D(uMoves, vec2((x + 0.5) / ${m.wide.toFixed(1)}, row)), texture2D(uMoves, vec2((x + 1.5) / ${m.wide.toFixed(1)}, row)), texture2D(uMoves, vec2((x + 2.5) / ${m.wide.toFixed(1)}, row)), vec4(0.0)); }
}
void stride(inout vec3 p, inout vec3 n) {
    float whose = floor(aMove.w / 4.0), what = aMove.w - whose * 4.0, first = whose * ${rows.toFixed(1)}, own = fract(aMove.z * 0.377), pace = aMove.y, sat = what > 1.5 ? 0.0 : aCoat.w; mat4 all = mat4(0.0);
    if (what > 2.5) bones(all, first + ${from[4]}.0 + aMove.x * ${f[4]}.0, 1.0);
    else {
    vec2 wait = what < 0.5 ? vec2(${from[1]}.0, ${f[1]}.0) : what < 1.5 ? vec2(${from[2]}.0, ${f[2]}.0) : vec2(${from[3]}.0, ${f[3]}.0);
    bones(all, first + wait.x + fract(uLife / (what > 0.5 && what < 1.5 ? 4.6 : 8.0 + own * 3.0) + own) * wait.y, (1.0 - pace) * (1.0 - sat));
    bones(all, first + aMove.x * ${f[0]}.0, pace * (1.0 - sat)); bones(all, first + ${from[3]}.0 + own * ${f[3]}.0, sat);
    }
    p = (vec4(p, 1.0) * all).xyz; n = normalize((vec4(n, 0.0) * all).xyz);
}`; };
/** Teaches a standard material to read the vertex colours and the instance's own colour. */
function coated(material: MeshStandardMaterial, glow: Glow, edge: Vector2) {
    clip(material, edge, shader => {
        Object.assign(shader.uniforms, { uLamp: glow.lamp, uTail: glow.tail, uSelf: glow.self });
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol; attribute vec4 aCoat; varying vec4 vCol; varying vec4 vCoat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCol = aCol; vCoat = aCoat;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamp; uniform float uTail; uniform float uSelf; varying vec4 vCol; varying vec4 vCoat;')
            .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 own = pow(vCol.rgb, vec3(2.2)); float tinted = step(0.62, vCol.a) * step(vCol.a, 0.87), lamp = step(0.37, vCol.a) * step(vCol.a, 0.62), tail = step(vCol.a, 0.37);\ndiffuseColor.rgb = mix(own, own * 1.15 * vCoat.rgb, tinted);')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lamp * vec3(1.0, 0.95, 0.86) * uLamp + tail * vec3(1.0, 0.03, 0.05) * uTail * (1.0 + vCoat.a * 1.2) + (1.0 - lamp) * (1.0 - tail) * diffuseColor.rgb * uSelf;')
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n// Paint and black trim shine; seats and floors do not.\nfloat bright = dot(own, vec3(0.3, 0.6, 0.1)); roughnessFactor = tinted > 0.5 ? 0.24 : bright < 0.02 ? 0.3 : bright > 0.6 ? 0.34 : 0.78;');
    }, 'coated');
    return material;
}
type Walk = { code: string; uniforms: { uLife: { value: number }; uMoves: { value: Texture } } };
/** The same for people: they wear a picture, its relief catches the light, and they walk. */
function dressed(material: MeshStandardMaterial, worn: { value: Texture }[], self: { value: number }, walk: Walk, rim: { value: Color }, edge: Vector2) {
    clip(material, edge, shader => {
        Object.assign(shader.uniforms, walk.uniforms, { uRim: rim, uTone: worn[0], uRelief: worn[1], uSelf: self });
        shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aCoat; varying vec3 vCoat; varying vec2 vWorn;${walk.code}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 strode = position; stride(strode, objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoat = aCoat.rgb; vWorn = uv; transformed = strode;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uTone; uniform sampler2D uRelief; uniform float uSelf; uniform vec3 uRim; varying vec3 vCoat; varying vec2 vWorn;')
            .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 worn = texture2D(uRelief, vWorn).rgb, own = pow(texture2D(uTone, vWorn).rgb, vec3(2.2)); float coat = smoothstep(0.58, 0.95, worn.b), flesh = smoothstep(0.28, 0.45, worn.b) * smoothstep(0.72, 0.58, worn.b); diffuseColor.rgb = mix(own, own * 1.15 * vCoat, coat);')
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.46, flesh);')
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
    vec2 r = (worn.xy * 2.0 - 1.0) * mix(0.85, 1.1, flesh), s = dFdx(vWorn), t = dFdy(vWorn); vec3 px = cross(dFdy(-vViewPosition), normal), py = cross(normal, dFdx(-vViewPosition)), T = px * s.x + py * t.x, B = px * s.y + py * t.y; float most = max(dot(T, T), dot(B, B)); r *= most > 0.0 ? inversesqrt(most) : 0.0;
    normal = normalize(T * r.x + B * r.y + normal * max(0.25, sqrt(max(0.0, 1.0 - dot(worn.xy * 2.0 - 1.0, worn.xy * 2.0 - 1.0)))));
}`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
// A light from behind draws the outline: strongest where the surface turns away from us and upwards.
float brim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0) * smoothstep(-0.5, 0.7, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).y * normal.y);
totalEmissiveRadiance += diffuseColor.rgb * uSelf + (diffuseColor.rgb + 0.06) * uRim * brim;`)
            .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{
    // Light wanders through skin before it comes out again, red the furthest: it reaches past the edge of the shadow.
    float nl = dot(normal, directionalLights[0].direction); vec3 far = vec3(0.5, 0.2, 0.12), soft = clamp((vec3(nl) + far) / (1.0 + far), 0.0, 1.0); soft *= soft;
    reflectedLight.directDiffuse += flesh * max(vec3(0.0), soft - max(nl, 0.0) * 0.8) * directionalLights[0].color * diffuseColor.rgb * RECIPROCAL_PI * 0.75;
}
#endif`);
    }, 'dressed');
    return material;
}

/** Their shadows walk with them. */
const shadowOf = (walk: Walk) => { const depth = new MeshDepthMaterial(); depth.customProgramCacheKey = () => 'striding'; depth.onBeforeCompile = shader => { Object.assign(shader.uniforms, walk.uniforms); shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aCoat;${walk.code}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 out_ = vec3(0.0, 1.0, 0.0); stride(transformed, out_);'); }; return depth; };

/** People's own cars: the car that drives beside the page (scripts/living/car.py), in three bodies. The skin keeps its painted detail; mirrors and wheels go with the plain parts. */
const BODIES: ((x: number, y: number, z: number) => [number, number, number])[] = [
    (x, y, z) => [x, y, z],
    // A small off-roader: taller, with a roof that runs on to the tail.
    (x, y, z) => { const up = Math.max(0, y - .3), back = Math.min(1, Math.max(0, (-z - .2) / 1.5)), roof = Math.min(1, Math.max(0, (y - .86) / .3)); return [x * 1.02, y + up * .2 + roof * back * back * .3, z * .96]; },
    // A hatchback: short behind, a little upright.
    (x, y, z) => { const up = Math.max(0, y - .4), tail = Math.max(0, -z - 1.43); return [x * .97, y + up * .09 + Math.min(1, Math.max(0, (y - .86) / .25)) * Math.min(1, Math.max(0, (-z - .3) / 1.3)) * .2, z + tail * .45]; },
];
async function privateCars(environment: Texture, edge: Vector2, glow: Glow) {
    const { model, map, orm } = await carParts(), skins: BufferGeometry[] = [], plain: BufferGeometry[] = [], round: BufferGeometry[] = [], TONES: Record<string, [string, number]> = { paint: ['#ffffff', 191], black: ['#17191b', 255], tyre: ['#1d1f21', 255], rim: ['#c9ced2', 255], disc: ['#6d7276', 255] };
    model.updateMatrixWorld(true);
    model.traverse(o => {
        const mesh = o as Mesh<BufferGeometry, MeshStandardMaterial>; if (!mesh.isMesh) return;
        const name = mesh.material.name; let wheel = false; for (let up: typeof mesh.parent = mesh; up; up = up.parent) wheel ||= up.name.startsWith('wheel');
        const g = (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()).applyMatrix4(mesh.matrixWorld); if (name === 'skin') { skins.push(g); return; }
        const n = g.getAttribute('position').count, [tone, kind] = TONES[name] ?? TONES.black, c = new Color(tone).convertLinearToSRGB(), col = new Uint8Array(n * 4); for (let i = 0; i < n; i++) col.set([c.r * 255, c.g * 255, c.b * 255, kind], i * 4);
        Object.keys(g.attributes).forEach(k => { if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); }); g.setAttribute('aCol', new BufferAttribute(col, 4, true)); (wheel ? round : plain).push(g);
    });
    const wheel = mergeGeometries(round)!, middle = new Box3().setFromBufferAttribute(wheel.getAttribute('position') as BufferAttribute).getCenter(new Vector3()); wheel.translate(0, -middle.y, -middle.z);
    const shape = (g: BufferGeometry, body: typeof BODIES[0]) => { const out = g.clone(), p = out.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setXYZ(i, ...body(p.getX(i), p.getY(i), p.getZ(i))); return out; };
    const paint = new MeshPhysicalMaterial({ map, metalnessMap: orm, roughnessMap: orm, metalness: .62, roughness: 1, clearcoat: 1, clearcoatRoughness: .04, envMap: environment, envMapIntensity: 1.1, alphaTest: .5 });
    clip(paint, edge, shader => {
        Object.assign(shader.uniforms, { uLamp: glow.lamp, uTail: glow.tail });
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCoat; varying vec4 vCoat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoat = aCoat;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamp; uniform float uTail; varying vec4 vCoat;')
            .replace('#include <map_fragment>', '#include <map_fragment>\nvec4 carMask = texture2D(metalnessMap, vMetalnessMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, vCoat.rgb, carMask.b);')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += carMask.r * diffuseColor.rgb * (diffuseColor.g < 0.4 ? uTail * (0.8 + vCoat.a * 4.0) : uLamp);');
    }, 'private');
    return { paint, wheel, skins: BODIES.map(b => shape(mergeGeometries(skins)!, b)), plain: BODIES.map(b => shape(mergeGeometries(plain)!, b)) };
}

/** Where each of the four seats is in the shared car, in metres, and which way it faces. The first two face the road ahead. */
export const SEATS: [number, number, number][] = [[-.36, -.92, 0], [.36, -.92, 0], [.36, .92, Math.PI], [-.36, .92, Math.PI]];
/** In the bus: its axles, the middles of its door leaves with the way each one slides, and the places people take, seated or standing. */
const AXLES = [3.3, -2.95], LEAVES: [z: number, wide: number, way: number][] = [[5.005, .797, 1], [4.455, .797, -1], [.7, 1.014, 1], [0, 1.014, -1]], FLOOR = .43;
export const PLACES: [x: number, z: number, seated: boolean][] = [[-.86, 3.3, true], [.86, 2.4, true], [-.86, -2.1, true], [.86, -3, true], [-.43, -3.9, true], [.43, 1.5, true], [-.12, -1.5, false], [.86, -4.8, true], [-.86, 2.4, true], [.05, 2.9, false], [.43, -1.2, true], [-.86, -3.9, true], [0, -2.6, false], [.86, 3.3, true], [-.43, 2.4, true], [.05, 1.9, false], [.43, -3.9, true], [-.43, -1.2, true], [.12, -3.4, false], [.43, -3, true]];
/** The bus doors, seen from inside: where someone steps in, front and middle. */
export const DOORS = [4.73, .35];
const WHEELS: [number, number][] = [[.83, 1.3], [-.83, 1.3], [.83, -1.3], [-.83, -1.3]];
export type Cast = Awaited<ReturnType<typeof buildCast>>;

/** How many radians of the step somebody has turned after walking so many metres. */
export const steps = (metres: number) => metres * Math.PI / .72;
/** Draws the shared cars and the people of a scene. Each frame: begin(), add what is there, end(). */
export async function buildCast(environment: Texture, room: { cars: number; far?: number; standing: number; calm?: number; low?: boolean; plain?: boolean; passers?: [near: number, far: number]; bikes?: number; private?: number; buses?: number; edge?: [number, number] }) {
    const edge = new Vector2(...(room.edge ?? [1e6, 1e6]));
    const { shapes, dress, moves, skeletons } = await models(!!room.buses), group = new Group(), glow: Glow = { lamp: { value: 1 }, tail: { value: 1 }, self: { value: 0 } }, inner = { value: 0 }, clothes = dress.map(value => ({ value })), waiting: [name: string, mesh: InstancedMesh][] = [], life = { value: 0 }, rim = { value: new Color() }, walking: Walk = { code: STRIDE(moves), uniforms: { uLife: life, uMoves: { value: skeletons } } }, striding = shadowOf(walking);
    const shell = coated(new MeshPhysicalMaterial({ roughness: .34, clearcoat: .7, clearcoatRoughness: .08, envMap: environment, envMapIntensity: .6 }), glow, edge), cloth = dressed(new MeshStandardMaterial({ roughness: .78, envMap: environment, envMapIntensity: .3 }), clothes, inner, walking, rim, edge);
    const glass = new MeshPhysicalMaterial({ color: '#9fd4e2', roughness: .04, metalness: 0, envMap: environment, envMapIntensity: 1.1, transparent: true, opacity: .16, depthWrite: false }); clip(glass, edge);
    // The pool of light in front of a vehicle at night.
    const beam = new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uEdge: { value: edge } }, vertexShader: 'varying vec2 vAt; varying vec2 vPlace; void main() { vAt = vec2(position.x, position.z); vec4 w = instanceMatrix * vec4(position, 1.0); vPlace = w.xz; gl_Position = projectionMatrix * modelViewMatrix * w; }', fragmentShader: 'uniform vec2 uEdge; varying vec2 vAt; varying vec2 vPlace; void main() { if (abs(vPlace.x) > uEdge.x || abs(vPlace.y) > uEdge.y) discard; float far = vAt.y + 0.5, wide = 0.1 + far * 0.3, a = (vAt.x - 0.12 * (1.0 + far)) / wide, b = (vAt.x + 0.12 * (1.0 + far)) / wide; float v = (exp(-a * a * 3.0) + exp(-b * b * 3.0)) * pow(1.0 - far, 1.6) * smoothstep(0.0, 0.05, far) * smoothstep(0.5, 0.36, abs(vAt.x)); gl_FragColor = vec4(0.86, 0.94, 1.0, v * 0.42); }' });
    const part = (name: string | BufferGeometry, count: number, material: Material, casts = true, whose = 0) => {
        const g = (name === 'beam' ? new PlaneGeometry(1, 1).rotateX(-Math.PI / 2) : typeof name === 'string' ? shapes[name.replace('near', 'crowd')] : name).clone(), coat = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage), move = material === cloth ? new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage) : null; g.setAttribute('aCoat', coat); if (move) g.setAttribute('aMove', move);
        const mesh = new InstancedMesh(g, material, count); mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.frustumCulled = false; mesh.castShadow = casts; mesh.receiveShadow = casts; mesh.renderOrder = 5; mesh.count = 0; if (move) mesh.customDepthMaterial = striding; if (typeof name === 'string' && name.startsWith('near')) waiting.push([name, mesh]); group.add(mesh); return { mesh, coat, move, whose };
    };
    type Part = ReturnType<typeof part>;
    const rest = () => new Promise(done => setTimeout(done, 60)), crowd = room.low || room.plain ? innerWidth < 900 ? 'far' : 'crowd' : 'near', body = part('car', room.cars - (room.far ?? 0), shell), wheel = part('wheel', room.cars * 4, shell, !room.far), roof = part('glass', room.cars, glass, false), four = (does: 'stand' | 'hail' | 'sit' | 'bike', name: 'near' | 'crowd' | 'far', count: number) => ['a', 'b', 'c', 'd'].map((k, i) => part(`${name}-${k}`, count, cloth, name !== 'far' || does !== 'sit', i * 4 + { stand: 0, hail: 1, sit: 2, bike: 3 }[does])), distant = room.far ? part('car-far', room.far, shell) : null, sit = four('sit', room.low || room.plain ? 'far' : 'near', (room.cars - (room.far ?? 0)) * 4), back = room.far ? four('sit', 'far', room.far * 2) : sit, up = four(room.low ? 'stand' : 'hail', crowd, room.standing); roof.mesh.renderOrder = 8;
    const panes = ['a', 'b'].map(k => part(`car-pane-${k}`, room.cars, glass, false)), doors = ['a', 'b'].map(k => part(`car-door-${k}`, room.cars, shell)), kept = room.private ? await privateCars(environment, edge, glow) : null, own = kept ? [...kept.skins.map(g => part(g, room.private!, kept.paint)), ...kept.plain.map(g => part(g, room.private!, shell)), part(kept.wheel, room.private! * 4, shell)] : [];
    const buses = room.buses ?? 0, bus = buses ? [part('bus', buses, shell), part('bus-glass', buses, glass, false), part('bus-leaf', buses * 4, shell), part('bus-pane', buses * 4, glass, false), part('bus-wheel', buses * 4, shell)] : [], onBus = buses ? four('sit', 'far', buses * 14) : []; [bus[1], bus[3], ...panes].forEach(p => { if (p) p.mesh.renderOrder = 8; });
    const calm = room.calm ? four('stand', crowd, room.calm) : up; let away = false;
    // Those who only pass by, on foot and on bicycles: a lighter figure near, the lightest further away.
    const pass = room.passers ? [four('stand', innerWidth < 900 ? 'far' : 'crowd', room.passers[0]), four('stand', 'far', room.passers[1])] : [], wheels = room.bikes ? bicycle() : null, bikes = wheels ? [part(wheels.frame, room.bikes!, shell), part(wheels.cranks, room.bikes!, shell, false)] : [], cyclists = room.bikes ? [four('bike', innerWidth < 900 ? 'far' : 'crowd', room.bikes), four('bike', 'far', room.bikes)] : [];
    const beams = part('beam', room.cars + (room.private ?? 0) + (room.buses ?? 0), beam, false); beams.mesh.renderOrder = 3; let lit = true;
    const pool = (long: number, nose: number) => { if (lit) add(beams, m.compose(at.set(0, .03, nose + long / 2), q.identity(), size.set(long * .75, 1, long)).premultiply(base), plain); };
    const all = [body, ...(distant ? [distant, ...back] : []), wheel, roof, ...panes, ...doors, ...onBus, ...sit, ...up, ...(calm === up ? [] : calm), ...own, ...bus, ...pass.flat(), ...bikes, ...cyclists.flat(), beams], m = new Matrix4(), base = new Matrix4(), q = new Quaternion(), roll = new Quaternion(), at = new Vector3(), size = new Vector3(), Y = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1), plain = new Color(1, 1, 1);
    // Everybody's own step is a little longer or shorter.
    const round = (phase: number, kind: number) => { const k = phase * .72 / Math.PI / moves.stride[kind & 3]; return k - Math.floor(k); };
    const add = (p: Part, matrix: Matrix4, coat: Color, extra = 0, phase = 0, stride = 0, who = 0) => { const i = p.mesh.count; if (i >= p.mesh.instanceMatrix.count) return; p.mesh.setMatrixAt(i, matrix); p.coat.setXYZW(i, coat.r, coat.g, coat.b, extra); p.move?.setXYZW(i, phase, stride, who, p.whose); p.mesh.count = i + 1; };
    const still = roll.clone(), local = (p: Part, x: number, y: number, z: number, coat: Color, sx = 1, sz = 1) => add(p, m.compose(at.set(x, y, z), still, size.set(sx, 1, sz)).premultiply(base), coat);
    const spin = (p: Part, x: number, y: number, z: number, radius: number, metres: number) => add(p, m.compose(at.set(x, y, z), roll.setFromAxisAngle(X, x > 0 ? metres / radius : -metres / radius).premultiply(q.setFromAxisAngle(Y, x > 0 ? 0 : Math.PI)), size.setScalar(1)).premultiply(base), plain);
    return {
        group, glow, shell, cloth,
        /** Once the scene is running: the finer people, one kind after the other so that no frame has much to send. */
        async refine() {
            if (waiting.length) { const fine = await closer(); for (const [name, mesh] of waiting.splice(0)) { await rest(); const old = mesh.geometry, g = fine[name].clone(); for (const key of ['aCoat', 'aMove']) if (old.hasAttribute(key)) g.setAttribute(key, old.getAttribute(key)); mesh.geometry = g; old.dispose(); } }
            if (innerWidth >= 900) { const dress = await sharp(); for (let i = 0; i < 2; i++) { await rest(); clothes[i].value = dress[i]; } }
        },
        /** `time` keeps those who wait alive: they breathe, look about and wave. */
        begin(time = 0) { life.value = time; all.forEach(p => { p.mesh.count = 0; }); },
        /** A car; `turned` is how far its wheels have rolled, in metres, and `far` picks the lighter model. Seats are then filled with `seat`, which refers to the last car. */
        car(x: number, y: number, z: number, heading: number, scale: number, coat: Color, turned = 0, far = false, open = 0, brake = 0) {
            away = far && !!distant;
            base.compose(at.set(x, y, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)); add(away ? distant! : body, base, coat, brake); add(roof, base, plain); [1, -1].forEach((way, i) => { const out = Math.min(1, open * 5) * .075, along = open * .6 * way; if (!away) local(doors[i], -out, 0, along, coat); local(panes[i], -out, 0, along, plain); }); pool(6, 1.95);
            for (const [a, b] of WHEELS) add(wheel, m.compose(at.set(a, .335, b), roll.setFromAxisAngle(X, a > 0 ? turned / .335 : -turned / .335).premultiply(q.setFromAxisAngle(Y, a > 0 ? 0 : Math.PI)), size.setScalar(1)).premultiply(base), plain);
        },
        /** Somebody's own car: `kind` picks the body, `turned` is how far it has driven, and `brake` (0…1) lights its rear lamps. */
        own(kind: number, x: number, z: number, heading: number, scale: number, coat: Color, turned = 0, brake = 0) { const k = kind % 3; base.compose(at.set(x, .01, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)); add(own[k], base, coat, brake); add(own[3 + k], base, coat); for (const a of [.8, -.8]) for (const b of k === 1 ? [1.373, -1.373] : [1.43, -1.43]) spin(own[6], a, .35, b, .35, turned); pool(6.5, 2); },
        /** A bus; `open` 0…1 slides its doors. */
        bus(x: number, z: number, heading: number, scale: number, coat: Color, turned = 0, open = 0, brake = 0) {
            base.compose(at.set(x, .01, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)); add(bus[0], base, coat, brake); add(bus[1], base, plain);
            for (const [z, wide, way] of LEAVES) { const px = -1.255 - Math.min(1, open * 4) * .1, pz = z + open * .56 * wide * way; local(bus[2], px, 0, pz, plain, 1, wide); local(bus[3], px, 0, pz, plain, 1, wide); }
            for (const b of AXLES) for (const a of [1.08, -1.08]) spin(bus[4], a, .485, b, .485, turned); add(onBus[2], m.compose(at.set(.55, FLOOR - .02, 4.75), still, size.setScalar(1)).premultiply(base), plain); pool(8, 5.7);
        },
        /** Someone in the bus just added, in place `i` of PLACES. */
        rider(i: number, kind: number, coat: Color) { const [x, z, seated] = PLACES[i % PLACES.length]; add((seated ? onBus : calm)[kind & 3], m.compose(at.set(x, FLOOR, z), q.setFromAxisAngle(Y, seated ? 0 : (kind % 2 ? 1 : -1) * 1.2), size.setScalar(1)).premultiply(base), coat, 0, 0, 0, i * 1.7); },
        seat(i: number, kind: number, coat: Color, grown = 1) { if (grown < .02) return; const [x, z, turn] = SEATS[i]; add((away ? back : sit)[kind & 3], m.compose(at.set(x, .1 - (1 - grown) * .1, z), q.setFromAxisAngle(Y, turn), size.setScalar(grown)).premultiply(base), coat, 0, 0, 0, i * 1.7 + kind); },
        /** Somebody on foot. `phase` and `pace` (0…1) make them walk, see `steps`; `sat` (0…1) sits them down. */
        stand(x: number, y: number, z: number, heading: number, scale: number, kind: number, coat: Color, phase = 0, pace = 0, sat = 0) { if (scale < .005) return; add(up[kind & 3], m.compose(at.set(x, y, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)), coat, sat, round(phase, kind), pace, kind * 1.9 + coat.b * 5); },
        /** Somebody who is only passing by, with both arms down. */
        walk(x: number, y: number, z: number, heading: number, scale: number, kind: number, coat: Color, phase = 0, pace = 0, sat = 0) { if (scale < .005) return; add(calm[kind & 3], m.compose(at.set(x, y, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)), coat, sat, round(phase, kind), pace, kind * 1.9 + coat.b * 5); },
        /** Somebody in the street, further than the passengers of the scene: `off` picks the lightest figure. */
        passer(x: number, y: number, z: number, heading: number, scale: number, kind: number, coat: Color, phase: number, off: boolean) { if (scale < .005) return; add(pass[+off][kind & 3], m.compose(at.set(x, y, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)), coat, 0, round(phase, kind), 1, kind * 1.9 + coat.b * 5); },
        /** Somebody on a bicycle that has gone so many `metres`, leaning into the bend. */
        bike(x: number, y: number, z: number, heading: number, scale: number, kind: number, coat: Color, paint: Color, metres: number, lean: number, off: boolean) {
            if (scale < .005) return; base.compose(at.set(x, y, z), q.setFromAxisAngle(Y, heading).multiply(roll.setFromAxisAngle(Z, lean)), size.setScalar(scale)); const turn = metres / 4.6, k = turn - Math.floor(turn);
            add(bikes[0], base, paint); add(bikes[1], m.compose(at.set(0, .29, -.02), roll.setFromAxisAngle(X, k * Math.PI * 2), size.setScalar(1)).premultiply(base), plain); add(cyclists[+off][kind & 3], base, coat, 0, k, 1, kind);
        },
        end() { all.forEach(p => { p.mesh.visible = p.mesh.count > 0; p.mesh.instanceMatrix.needsUpdate = p.coat.needsUpdate = true; if (p.move) p.move.needsUpdate = true; }); },
        theme(dark: boolean) { lit = dark; glow.lamp.value = dark ? 3.2 : 1; glow.tail.value = dark ? 2.2 : .8; glow.self.value = dark ? .05 : 0; inner.value = dark ? .24 : .02; rim.value.set(dark ? '#8fe6ff' : '#fff1dc').multiplyScalar(dark ? 1.5 : .9); cloth.envMapIntensity = dark ? .4 : .35; glass.opacity = dark ? .1 : .11; glass.color.set(dark ? '#8fd6e8' : '#bfe4ee'); shell.envMapIntensity = dark ? .55 : .7; if (kept) kept.paint.envMapIntensity = dark ? .8 : 1.15; },
    };
}

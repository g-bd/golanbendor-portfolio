// Everything modelled in Blender for the shared-fleet and bus-lane scenes (scripts/living/ride.py), and the
// instanced "cast" that draws any number of them. Colours live in the vertices; their alpha says which parts
// take the instance's own colour (paint, a passenger's jacket) and which are lamps.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Material, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, ShadowMaterial, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3 } from 'three';

type Packed = { p: string; n: string; c: string; i: string };
const bytes = (text: string) => { const raw = atob(text), out = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out.buffer; };
let store: Promise<Record<string, BufferGeometry>> | null = null;
export const models = () => (store ??= fetch('/ride-models.json').then(r => { if (!r.ok) throw new Error('models'); return r.json() as Promise<Record<string, Packed>>; }).then(all => Object.fromEntries(Object.entries(all).map(([name, m]) => {
    const g = new BufferGeometry(), p = new Int16Array(bytes(m.p)), xyz = new Float32Array(p.length); for (let i = 0; i < p.length; i++) xyz[i] = p[i] / 2000;
    g.setAttribute('position', new BufferAttribute(xyz, 3)).setAttribute('normal', new BufferAttribute(new Int8Array(bytes(m.n)), 3, true)).setAttribute('aCol', new BufferAttribute(new Uint8Array(bytes(m.c)), 4, true)); g.setIndex(new BufferAttribute(new Uint16Array(bytes(m.i)), 1)); return [name, g];
}))).catch(error => { store = null; throw error; }));

/** A street scene whose light was calculated in Blender (scripts/living/diorama.py): geometry, and one picture of the light by day and one by night. */
export async function diorama(name: string) {
    const data = await fetch(`/city/${name}.json`).then(r => { if (!r.ok) throw new Error(name); return r.json() as Promise<Record<string, { p: string; u: string; i: string; wide: boolean }>>; });
    const lit = new MeshBasicMaterial({ toneMapped: false }), dim = new ShadowMaterial({ depthWrite: false }), loader = new TextureLoader(), maps: Record<string, Texture> = {}; let wanted = '';
    const parts = Object.values(data).map(d => {
        const p = new Int16Array(bytes(d.p)), xyz = new Float32Array(p.length); for (let i = 0; i < p.length; i++) xyz[i] = p[i] / 200;
        const g = new BufferGeometry().setAttribute('position', new BufferAttribute(xyz, 3)).setAttribute('uv', new BufferAttribute(new Uint16Array(bytes(d.u)), 2, true)); g.setIndex(new BufferAttribute(d.wide ? new Uint32Array(bytes(d.i)) : new Uint16Array(bytes(d.i)), 1)); g.computeVertexNormals();
        // The same shape again only catches the shadows of what moves; its own are in the picture.
        const part = new Group(), shade = new Mesh(g, dim); shade.receiveShadow = true; shade.renderOrder = 1; part.add(new Mesh(g, lit), shade); return part;
    });
    return {
        parts, dim,
        async theme(dark: boolean) {
            const when = dark ? 'night' : 'day'; wanted = when; dim.opacity = dark ? .5 : .34;
            maps[when] ??= await loader.loadAsync(`/city/${name}-${when}${innerWidth < 900 ? '-sm' : ''}.webp`).then(t => { t.flipY = false; t.colorSpace = SRGBColorSpace; t.anisotropy = 8; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; return t; });
            if (wanted === when) { lit.map = maps[when]; lit.needsUpdate = true; }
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
/** Teaches a standard material to read the vertex colours and the instance's own colour. */
function coated(material: MeshStandardMaterial, glow: Glow, edge: Vector2) {
    clip(material, edge, shader => {
        Object.assign(shader.uniforms, { uLamp: glow.lamp, uTail: glow.tail, uSelf: glow.self });
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol; attribute vec3 aCoat; varying vec4 vCol; varying vec3 vCoat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCol = aCol; vCoat = aCoat;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamp; uniform float uTail; uniform float uSelf; varying vec4 vCol; varying vec3 vCoat;')
            .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 own = pow(vCol.rgb, vec3(2.2)); float tinted = step(0.62, vCol.a) * step(vCol.a, 0.87), lamp = step(0.37, vCol.a) * step(vCol.a, 0.62), tail = step(vCol.a, 0.37);\ndiffuseColor.rgb = mix(own, own * 1.15 * vCoat, tinted);')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lamp * vec3(1.0, 0.95, 0.86) * uLamp + tail * vec3(1.0, 0.03, 0.05) * uTail + (1.0 - lamp) * (1.0 - tail) * diffuseColor.rgb * uSelf;');
    }, 'coated');
    return material;
}

/** Where each of the four seats is in the shared car, in metres, and which way it faces. The first two face the road ahead. */
const SEATS: [number, number, number][] = [[-.36, -.92, 0], [.36, -.92, 0], [.36, .92, Math.PI], [-.36, .92, Math.PI]];
const WHEELS: [number, number][] = [[.83, 1.3], [-.83, 1.3], [.83, -1.3], [-.83, -1.3]];
export type Cast = Awaited<ReturnType<typeof buildCast>>;

/** Draws the shared cars and the people of a scene. Each frame: begin(), add what is there, end(). */
export async function buildCast(environment: Texture, room: { cars: number; far?: number; standing: number; calm?: number; low?: boolean; private?: number; buses?: number; edge?: [number, number] }) {
    const edge = new Vector2(...(room.edge ?? [1e6, 1e6]));
    const shapes = await models(), group = new Group(), glow: Glow = { lamp: { value: 1 }, tail: { value: 1 }, self: { value: 0 } }, inner: Glow = { lamp: glow.lamp, tail: glow.tail, self: { value: 0 } };
    const shell = coated(new MeshPhysicalMaterial({ roughness: .34, clearcoat: .7, clearcoatRoughness: .08, envMap: environment, envMapIntensity: .6 }), glow, edge), cloth = coated(new MeshStandardMaterial({ roughness: .78 }), inner, edge);
    const glass = new MeshPhysicalMaterial({ color: '#9fd4e2', roughness: .04, metalness: 0, envMap: environment, envMapIntensity: 1.1, transparent: true, opacity: .16, depthWrite: false }); clip(glass, edge);
    // The pool of light in front of a vehicle at night.
    const beam = new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uEdge: { value: edge } }, vertexShader: 'varying vec2 vAt; varying vec2 vPlace; void main() { vAt = vec2(position.x, position.z); vec4 w = instanceMatrix * vec4(position, 1.0); vPlace = w.xz; gl_Position = projectionMatrix * modelViewMatrix * w; }', fragmentShader: 'uniform vec2 uEdge; varying vec2 vAt; varying vec2 vPlace; void main() { if (abs(vPlace.x) > uEdge.x || abs(vPlace.y) > uEdge.y) discard; float far = vAt.y + 0.5, wide = 0.1 + far * 0.3, a = (vAt.x - 0.12 * (1.0 + far)) / wide, b = (vAt.x + 0.12 * (1.0 + far)) / wide; float v = (exp(-a * a * 3.0) + exp(-b * b * 3.0)) * pow(1.0 - far, 1.6) * smoothstep(0.0, 0.05, far) * smoothstep(0.5, 0.36, abs(vAt.x)); gl_FragColor = vec4(0.86, 0.94, 1.0, v * 0.42); }' });
    const part = (name: string, count: number, material: Material, casts = true) => {
        const g = (name === 'beam' ? new PlaneGeometry(1, 1).rotateX(-Math.PI / 2) : shapes[name]).clone(), coat = new InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage); g.setAttribute('aCoat', coat);
        const mesh = new InstancedMesh(g, material, count); mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.frustumCulled = false; mesh.castShadow = casts; mesh.receiveShadow = casts; mesh.renderOrder = 5; mesh.count = 0; group.add(mesh); return { mesh, coat };
    };
    type Part = ReturnType<typeof part>;
    const stand = room.low ? 'stand' : 'call', body = part('car', room.cars - (room.far ?? 0), shell), wheel = part('wheel', room.cars * 4, shell, !room.far), roof = part('glass', room.cars, glass, false), four = (name: string, count: number) => ['a', 'b', 'c', 'd'].map(k => part(`${name}-${k}`, count, cloth, name !== 'ride')), distant = room.far ? part('car-far', room.far, shell) : null, sit = four('sit', (room.cars - (room.far ?? 0)) * 4), back = room.far ? four('ride', room.far * 2) : sit, up = four(stand, room.standing); roof.mesh.renderOrder = 8;
    const own = room.private ? [part('sedan', room.private, shell), part('hatch', room.private, shell)] : [], bus = room.buses ? [part('bus', room.buses, shell), part('bus-glass', room.buses, glass, false)] : []; if (bus[1]) bus[1].mesh.renderOrder = 8;
    const calm = room.calm ? four('stand', room.calm) : up; let away = false;
    const beams = part('beam', room.cars + (room.private ?? 0) + (room.buses ?? 0), beam, false); beams.mesh.renderOrder = 3; let lit = true;
    const pool = (long: number, nose: number) => { if (lit) add(beams, m.compose(at.set(0, .03, nose + long / 2), q.identity(), size.set(long * .75, 1, long)).premultiply(base), plain); };
    const all = [body, ...(distant ? [distant, ...back] : []), wheel, roof, ...sit, ...up, ...(calm === up ? [] : calm), ...own, ...bus, beams], m = new Matrix4(), base = new Matrix4(), q = new Quaternion(), roll = new Quaternion(), at = new Vector3(), size = new Vector3(), Y = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), plain = new Color(1, 1, 1);
    const add = (p: Part, matrix: Matrix4, coat: Color) => { const i = p.mesh.count; if (i >= p.mesh.instanceMatrix.count) return; p.mesh.setMatrixAt(i, matrix); p.coat.setXYZ(i, coat.r, coat.g, coat.b); p.mesh.count = i + 1; };
    return {
        group, glow, shell, cloth,
        begin() { all.forEach(p => { p.mesh.count = 0; }); },
        /** A car; `turned` is how far its wheels have rolled, in metres, and `far` picks the lighter model. Seats are then filled with `seat`, which refers to the last car. */
        car(x: number, y: number, z: number, heading: number, scale: number, coat: Color, turned = 0, far = false) {
            away = far && !!distant;
            base.compose(at.set(x, y, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)); add(away ? distant! : body, base, coat); add(roof, base, plain); pool(6, 1.95);
            for (const [a, b] of WHEELS) add(wheel, m.compose(at.set(a, .335, b), roll.setFromAxisAngle(X, a > 0 ? turned / .335 : -turned / .335).premultiply(q.setFromAxisAngle(Y, a > 0 ? 0 : Math.PI)), size.setScalar(1)).premultiply(base), plain);
        },
        /** Somebody's own car, or a bus. */
        own(kind: number, x: number, z: number, heading: number, scale: number, coat: Color) { base.compose(at.set(x, .01, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)); add(own[kind & 1], base, coat); pool(6.5, 2); },
        bus(x: number, z: number, heading: number, scale: number, coat: Color) { base.compose(at.set(x, .01, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)); add(bus[0], base, coat); add(bus[1], base, plain); pool(8, 5.7); },
        /** A passenger of the bus just added, on seat `i` of up to twenty. */
        rider(i: number, coat: Color) { const row = i >> 1; add(up[(i * 7 + row) & 3], m.compose(at.set(i & 1 ? .62 : -.62, .62, 3.2 - row * .86), q.identity(), size.set(1, .82, 1)).premultiply(base), coat); },
        seat(i: number, kind: number, coat: Color, grown = 1) { if (grown < .02) return; const [x, z, turn] = SEATS[i]; add((away ? back : sit)[kind & 3], m.compose(at.set(x, .1 - (1 - grown) * .1, z), q.setFromAxisAngle(Y, turn), size.setScalar(grown)).premultiply(base), coat); },
        stand(x: number, y: number, z: number, heading: number, scale: number, kind: number, coat: Color) { if (scale < .005) return; add(up[kind & 3], m.compose(at.set(x, y, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)), coat); },
        /** Somebody who is only passing by, with both arms down. */
        walk(x: number, y: number, z: number, heading: number, scale: number, kind: number, coat: Color) { add(calm[kind & 3], m.compose(at.set(x, y, z), q.setFromAxisAngle(Y, heading), size.setScalar(scale)), coat); },
        end() { all.forEach(p => { p.mesh.visible = p.mesh.count > 0; p.mesh.instanceMatrix.needsUpdate = p.coat.needsUpdate = true; }); },
        theme(dark: boolean) { lit = dark; glow.lamp.value = dark ? 3.2 : 1; glow.tail.value = dark ? 2.2 : .8; glow.self.value = dark ? .05 : 0; inner.self.value = dark ? .32 : .06; glass.opacity = dark ? .13 : .2; glass.color.set(dark ? '#8fd6e8' : '#bfe4ee'); shell.envMapIntensity = dark ? .55 : .7; },
    };
}

// The miniature Tel Aviv that the shared ride drives through (scripts/living/build-streets.py). Streets and coast are
// the model's; the houses, trees and lamps are drawn. At night the windows and lamps are lit. One unit is 25 m.
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, Material, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, Vector3, WebGLProgramParametersWithUniforms } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noise } from './kit';

interface Streets { land: number[]; sand: number[]; foam: number[]; blocks: number[][]; parks: number[]; houses: number[]; trees: number[]; dash: number[]; lamps: number[] }
const TILE = 44, KERB = .07, REACH = [84, 112];

export async function buildStreets() {
    const data = await fetch('/streets.json').then(r => { if (!r.ok) throw new Error('streets'); return r.json() as Promise<Streets>; });
    const group = new Group(), shown = { value: 1 }, time = { value: 0 }, night = { value: 1 }, small = innerWidth < 900;
    // Every material fades out towards the edge of the drawn area, and all together when the camera leaves.
    const EDGE = `float edge = 1.0 - smoothstep(0.66, 1.0, length(vCity / vec2(${REACH.map(v => v.toFixed(1)).join()}))); `;
    const city = <T extends Material>(material: T, extra?: (shader: WebGLProgramParametersWithUniforms) => void) => {
        material.transparent = true; material.customProgramCacheKey = () => `city${extra ? ' facade' : ''}`;   // or three.js would give them all the first one's program
        material.onBeforeCompile = shader => {
            shader.uniforms.uShown = shown; shader.uniforms.uNight = night;
            shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCity;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 cityAt = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ncityAt = instanceMatrix * cityAt;\n#endif\nvCity = cityAt.xz;');
            shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCity; uniform float uShown; uniform float uNight;').replace('#include <dithering_fragment>', `${EDGE} gl_FragColor.a *= edge * uShown;`);
            extra?.(shader);
        };
        return material;
    };
    const flat = (list: number[], hole = 1) => { const s = new Shape(); for (let i = 0; i < list.length; i += 2) { const x = list[i] / 100 * hole, y = -list[i + 1] / 100 * hole; if (i) s.lineTo(x, y); else s.moveTo(x, y); } return s; };
    const place = (g: BufferGeometry, y: number) => g.rotateX(-Math.PI / 2).translate(0, y, 0);
    const surface = (g: BufferGeometry, material: Material, order: number, receives = true) => { const mesh = new Mesh(g, material); mesh.receiveShadow = receives; mesh.renderOrder = order; mesh.frustumCulled = false; group.add(mesh); return mesh; };

    // Sea, sand, asphalt, pavements.
    const sea = new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uShown: shown, uTime: time, uDeep: { value: new Color() }, uCrest: { value: new Color() } }, vertexShader: 'varying vec2 vCity; void main() { vCity = vec2(position.x, -position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uShown; uniform float uTime; uniform vec3 uDeep; uniform vec3 uCrest; varying vec2 vCity; void main() { ${EDGE} vec2 p = vCity; float w = sin(p.x * 2.1 + p.y * 0.7 + uTime * 0.8 + sin(p.y * 1.3 + uTime * 0.4) * 1.4) * sin(p.y * 1.9 - p.x * 0.5 - uTime * 0.5 + sin(p.x * 0.9) * 1.7); gl_FragColor = vec4(mix(uDeep, uCrest, smoothstep(0.45, 1.0, w) * 0.55), edge * uShown); }` });
    const water = new Mesh(new PlaneGeometry(240, 260), sea); water.rotation.x = -Math.PI / 2; water.position.y = -.2; water.renderOrder = -6; group.add(water);
    const asphalt = city(new MeshStandardMaterial({ roughness: .93 })), sand = city(new MeshStandardMaterial({ roughness: 1 })), foam = city(new MeshBasicMaterial({ toneMapped: false })), pavement = city(new MeshStandardMaterial({ roughness: .95 })), lawn = city(new MeshStandardMaterial({ roughness: 1 })), white = city(new MeshBasicMaterial({ toneMapped: false }));
    surface(place(new ShapeGeometry(flat(data.land)), 0), asphalt, -4); surface(place(new ShapeGeometry(flat(data.sand)), .012), sand, -3); surface(place(new ShapeGeometry(flat(data.foam)), -.05), foam, -5, false);
    const park = new Set(data.parks), slabs: BufferGeometry[][] = [[], []]; data.blocks.forEach((b, i) => slabs[+park.has(i)].push(place(new ExtrudeGeometry(flat(b), { depth: KERB, bevelEnabled: false }), 0)));
    surface(mergeGeometries(slabs[0])!, pavement, -2); surface(mergeGeometries(slabs[1])!, lawn, -2);
    const dash: number[] = [], dashes: number[] = []; for (let i = 0; i < data.dash.length; i += 3) { const x = data.dash[i] / 100, z = data.dash[i + 1] / 100, a = data.dash[i + 2] / 100, c = Math.cos(a), s = Math.sin(a), n = dash.length / 3; for (const [u, v] of [[-.17, -.017], [.17, -.017], [.17, .017], [-.17, .017]]) dash.push(x + c * u - s * v, .012, z + s * u + c * v); dashes.push(n, n + 2, n + 1, n, n + 3, n + 2); }
    const lines = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(dash), 3)); lines.setIndex(dashes); surface(lines, white, -1, false);

    // The houses, in square tiles so that only those on screen are drawn. Each is one outline: wall, parapet, sunken roof.
    const tiles = new Map<string, number[]>(), tile = (x: number, z: number, i: number) => { const key = `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`, list = tiles.get(key); if (list) list.push(i); else tiles.set(key, [i]); };
    const H = data.houses, tanks: Matrix4[] = [], m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), at = new Vector3(), size = new Vector3();
    for (let i = 0; i < H.length; i += 7) tile(H[i] / 100, H[i + 1] / 100, i);
    const facade = city(new MeshStandardMaterial({ roughness: .86 }), shader => {
        Object.assign(shader.uniforms, { uWall: wall, uShade: shade, uPane: pane, uRoof: roof });
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFace; varying vec4 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = vec4(aFace.xy, aFace.zw);');
        // u and v run along the wall and up it; z is the house's own number; w is its height, or negative on the roof.
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFace; uniform vec3 uWall; uniform vec3 uShade; uniform vec3 uPane; uniform vec3 uRoof; float litGlass; float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }')
            .replace('#include <map_fragment>', `#include <map_fragment>
vec3 plaster = mix(uShade, uWall, hash(vec3(floor(vFace.z + 0.5), 1.0, 2.0))); litGlass = 0.0;
if (vFace.w < 0.0) diffuseColor.rgb = mix(uRoof, plaster, 0.35);
else {
    float number = floor(vFace.z + 0.5); vec2 cell = vec2(vFace.x / 0.17, vFace.y / 0.18), f = fract(cell), w = clamp(fwidth(cell), 0.0001, 1.0); vec3 id = vec3(floor(cell), number);
    float wide = hash(vec3(id.x, 4.0, number)) > 0.6 ? 0.04 : 0.2;
    float across = smoothstep(wide - w.x, wide + w.x, f.x) * (1.0 - smoothstep(1.0 - wide - w.x, 1.0 - wide + w.x, f.x)), tall = smoothstep(0.26 - w.y, 0.26 + w.y, f.y) * (1.0 - smoothstep(0.8 - w.y, 0.8 + w.y, f.y));
    float pane = across * tall * step(vFace.y, vFace.w - 0.06), slab = smoothstep(0.8, 0.86, f.y) * (1.0 - smoothstep(0.94, 1.0, f.y));
    diffuseColor.rgb = mix(plaster * (1.0 - 0.16 * smoothstep(0.55, 0.8, f.y) * (1.0 - slab)), uPane, pane * 0.88) * mix(0.62, 1.0, smoothstep(0.0, 0.3, vFace.y));
    litGlass = pane * step(0.52, hash(id)) * (0.45 + 0.55 * hash(id + 7.0));
}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += litGlass * uNight * mix(vec3(1.0, 0.56, 0.2), vec3(1.0, 0.8, 0.52), hash(vec3(floor(vFace.z + 0.5), 9.0, floor(vFace.y / 0.18)))) * 1.25;');
    });
    const wall = { value: new Color() }, shade = { value: new Color() }, pane = { value: new Color() }, roof = { value: new Color() };
    const solid = (g: BufferGeometry, material: Material) => { const mesh = new Mesh(g, material); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); };
    tiles.forEach(list => {
        const P: number[] = [], N: number[] = [], F: number[] = [], I: number[] = [];
        for (const i of list) {
            const cx = H[i] / 100, cz = H[i + 1] / 100, w = H[i + 2] / 200, d = H[i + 3] / 200, a = H[i + 4] / 100, h = H[i + 5] / 100, c = Math.cos(a), s = Math.sin(a), seed = (i / 7) % 97, turned = H[i + 6] ? (i / 7) % 4 : -1;
            const ring: [number, number, number, number, number][] = []; let u = 0, px = 0, pz = 0;
            [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], k) => { const r = k === turned ? Math.min(w, d) * .8 : .035, steps = k === turned ? 5 : 1; for (let j = 0; j <= steps; j++) { const t = (k + j / steps) * Math.PI / 2, nx = Math.cos(t), nz = Math.sin(t), x = sx * (w - r) + nx * r, z = sz * (d - r) + nz * r; if (ring.length) u += Math.hypot(x - px, z - pz); ring.push([x, z, nx, nz, u]); px = x; pz = z; } });
            ring.push([ring[0][0], ring[0][1], ring[0][2], ring[0][3], u + Math.hypot(ring[0][0] - px, ring[0][1] - pz)]);
            const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, fu: number, fw: number) => { P.push(cx + c * x - s * z, y, cz + s * x + c * z); N.push(c * nx - s * nz, ny, s * nx + c * nz); F.push(fu, y, seed, fw); return P.length / 3 - 1; };
            const strip = (low: (r: typeof ring[0]) => number, high: (r: typeof ring[0]) => number) => { let a0 = -1, b0 = -1; for (const r of ring) { const a1 = low(r), b1 = high(r); if (a0 >= 0) I.push(a0, b0, a1, a1, b0, b1); a0 = a1; b0 = b1; } };
            strip(r => put(r[0], 0, r[1], r[2], 0, r[3], r[4], h), r => put(r[0], h, r[1], r[2], 0, r[3], r[4], h));
            strip(r => put(r[0], h, r[1], 0, 1, 0, 0, -1), r => put(r[0] - r[2] * .045, h, r[1] - r[3] * .045, 0, 1, 0, 0, -1));
            strip(r => put(r[0] - r[2] * .045, h, r[1] - r[3] * .045, -r[2], 0, -r[3], 0, -1), r => put(r[0] - r[2] * .045, h - .05, r[1] - r[3] * .045, -r[2], 0, -r[3], 0, -1));
            const first = P.length / 3; ring.forEach(r => put(r[0] - r[2] * .045, h - .05, r[1] - r[3] * .045, 0, 1, 0, 0, -1)); for (let j = 1; j < ring.length - 2; j++) I.push(first, first + j + 1, first + j);
            if (h < 1.7) for (let k = 0; k < (w * d > .55 ? 2 : 1); k++) { const lx = (noise(i + k) - .5) * w, lz = (noise(i + k + 40) - .5) * d * .8; tanks.push(new Matrix4().compose(at.set(cx + c * lx - s * lz, h - .05, cz + s * lx + c * lz), q.setFromAxisAngle(up, .3), size.setScalar(1))); }
        }
        const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(P), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)).setAttribute('aFace', new BufferAttribute(new Float32Array(F), 4)); g.setIndex(I); solid(g, facade);
    });
    // Instanced things, tiled the same way.
    const scatter = (g: BufferGeometry, material: Material, list: Matrix4[], casts: boolean, order = 0) => { const sets = new Map<string, Matrix4[]>(); list.forEach(x => { const key = `${Math.floor(x.elements[12] / TILE)},${Math.floor(x.elements[14] / TILE)}`, l = sets.get(key); if (l) l.push(x); else sets.set(key, [x]); }); sets.forEach(l => { const mesh = new InstancedMesh(g, material, l.length); l.forEach((x, i) => mesh.setMatrixAt(i, x)); mesh.computeBoundingSphere(); mesh.castShadow = casts; mesh.receiveShadow = casts; mesh.renderOrder = order; group.add(mesh); }); };
    // A solar water heater on almost every roof, as in the real city.
    const heater = city(new MeshStandardMaterial({ roughness: .5 })), leaf = city(new MeshStandardMaterial({ roughness: 1 }));
    scatter(mergeGeometries([new CylinderGeometry(.035, .035, .15, 7).rotateZ(Math.PI / 2).translate(0, .1, -.05), new BoxGeometry(.15, .012, .13).rotateX(.6).translate(0, .06, .05)])!, heater, tanks, !small);
    const trees: Matrix4[] = []; for (let i = 0; i < data.trees.length; i += 3) { const r = data.trees[i + 2] / 100; trees.push(m.compose(at.set(data.trees[i] / 100, KERB + r * .85, data.trees[i + 1] / 100), q.setFromAxisAngle(up, i), size.set(r, r * (.95 + noise(i) * .35), r * .92)).clone()); }
    const crown = new SphereGeometry(1, small ? 7 : 9, small ? 5 : 6), v = crown.getAttribute('position'); for (let i = 0; i < v.count; i++) { const k = 1 + .13 * Math.sin(v.getX(i) * 5 + v.getY(i) * 3) * Math.cos(v.getZ(i) * 6); v.setXYZ(i, v.getX(i) * k, v.getY(i) * k, v.getZ(i) * k); }
    scatter(crown, leaf, trees, true);
    const pool = new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uShown: shown }, vertexShader: 'varying vec2 vAt; varying vec2 vCity; void main() { vAt = position.xz; vec4 w = instanceMatrix * vec4(position, 1.0); vCity = w.xz; gl_Position = projectionMatrix * modelViewMatrix * w; }', fragmentShader: `uniform float uShown; varying vec2 vAt; varying vec2 vCity; void main() { ${EDGE} float d = length(vAt); gl_FragColor = vec4(1.0, 0.68, 0.36, (exp(-d * d * 5.0) * 0.3 + exp(-d * d * 500.0)) * smoothstep(1.0, 0.8, d) * edge * uShown); }` });
    const lamps: Matrix4[] = []; for (let i = 0; i < data.lamps.length; i += 2) lamps.push(new Matrix4().makeScale(1.25, 1, 1.25).setPosition(data.lamps[i] / 100, KERB + .02, data.lamps[i + 1] / 100));
    const glow = new Group(); { const before = group.children.length; scatter(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), pool, lamps, false, 1); group.children.slice(before).forEach(c => glow.add(c)); group.add(glow); }

    return {
        group,
        update(t: number, visible: number) { time.value = t; shown.value = visible; group.visible = visible > .004; },
        theme(dark: boolean) {
            const set = (material: MeshStandardMaterial | MeshBasicMaterial, a: string, b: string) => material.color.set(dark ? a : b); night.value = +dark; glow.visible = dark;
            set(asphalt, '#20272d', '#a9b3b9'); set(sand, '#5b4f3c', '#f3e2bd'); set(foam, '#2c6f80', '#ffffff'); set(pavement, '#4a555d', '#e9e6df'); set(lawn, '#1f4a3a', '#b5d09b'); set(white, '#5a6a73', '#f4f7f8'); set(heater, '#a9b9c2', '#ffffff'); set(leaf, '#2b6650', '#7ba766');
            wall.value.set(dark ? '#8fa3b0' : '#ffffff'); shade.value.set(dark ? '#5d7080' : '#e6d9c6'); pane.value.set(dark ? '#0b151c' : '#7f9fae'); roof.value.set(dark ? '#5b6b76' : '#f6f3ee');
            sea.uniforms.uDeep.value.set(dark ? '#05202c' : '#9fd3e0').convertLinearToSRGB(); sea.uniforms.uCrest.value.set(dark ? '#17637a' : '#e2f6fa').convertLinearToSRGB();
        },
    };
}

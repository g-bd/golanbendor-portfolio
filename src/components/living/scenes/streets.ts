// The miniature Tel Aviv that the shared ride drives through (scripts/living/build-streets.py). Streets and coast are
// the model's; the houses are the city's own, with their true outline and height (Tel Aviv-Yafo municipality); trees and
// lamps are drawn. Facades and roofs are modelled in Blender (scripts/living/facades.py),
// and so is the light on the ground (streets-light.py). At night the windows and lamps are lit. One unit is 25 m.
import { LIT_WINDOWS } from './windows';
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DataArrayTexture, DoubleSide, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Material, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshStandardMaterial, NoColorSpace, PlaneGeometry, Quaternion, RepeatWrapping, ShaderMaterial, Shape, ShapeGeometry, ShapeUtils, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLProgramParametersWithUniforms } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noise } from './kit';
import { breather, picture, soon } from './warm';

interface Streets { land: number[]; sand: number[][]; foam: number[][]; lawns: number[][]; blocks: number[][]; parks: number[]; houses: number[]; tops: number[]; zebra: number[]; palms: number[]; trees: number[]; dash: number[]; lamps: number[] }
const TILE = 22, KERB = .035;
/** A house that stands between the reader and the car sinks into the ground until the car has passed. aMid: where its middle is, how wide it is, and how high. */
const SINK = /* glsl */`attribute vec4 aMid; uniform vec3 uCar; uniform float uOpen;
float sunk() { vec2 way = normalize(cameraPosition.xz - uCar.xz + 0.0001), to = aMid.xy - uCar.xz; float along = dot(to, way), off = length(to - way * clamp(along, 0.0, 0.5 + aMid.w * 0.95)) - aMid.z; return uOpen * smoothstep(0.62, 0.2, off) * max(0.0, aMid.w - 0.09); }`;
export const REACH = [58, 78];
/** A strip of square pictures, one under the other, as the layers of one repeating texture. */
async function layers(url: string, colour: boolean) {
    const image = await fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' })), S = image.width, n = image.height / S, canvas = document.createElement('canvas'); canvas.width = canvas.height = S;
    const draw = canvas.getContext('2d', { willReadFrequently: true })!, all = new Uint8Array(S * S * 4 * n);
    // Turned over, so that a picture's own ground is at 0.
    for (let i = 0; i < n; i++) { draw.setTransform(1, 0, 0, -1, 0, S); draw.drawImage(image, 0, i * S, S, S, 0, 0, S, S); all.set(draw.getImageData(0, 0, S, S).data, i * S * S * 4); }
    image.close(); const t = new DataArrayTexture(all, S, S, n); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = colour ? SRGBColorSpace : NoColorSpace; t.needsUpdate = true; return soon(t);
}

export async function buildStreets() {
    const [data, colours, relief, windows, light] = await Promise.all([fetch('/streets.json').then(r => { if (!r.ok) throw new Error('streets'); return r.json() as Promise<Streets>; }), layers('/city/facades.webp', true), layers('/city/facades-relief.webp', false), layers('/city/facades-night.webp', true), picture('/city/streets-light.webp', false)]);
    light.anisotropy = 4;
    // The city is put together in short turns, so that scrolling stays smooth meanwhile.
    const pause = breather(); await new Promise(done => setTimeout(done));
    const group = new Group(), shown = { value: 1 }, night = { value: 1 }, car = { value: new Vector3() }, open = { value: 0 }, eye = { value: new Vector3() }, small = innerWidth < 900, close = { value: 1 }, details: InstancedMesh[] = [], leafy: InstancedMesh[] = [];
    // Every material fades out towards the edge of the drawn area, and all together when the camera leaves.
    const EDGE = `float edge = 1.0 - smoothstep(0.66, 1.0, length(vCity / vec2(${REACH.map(v => v.toFixed(1)).join()}))); `;
    const city = <T extends Material>(material: T, extra?: (shader: WebGLProgramParametersWithUniforms) => void, key = 'plain', seen = shown) => {
        const sinks = ['facade', 'leaf', 'fixed'].includes(key); material.transparent = true; material.customProgramCacheKey = () => `city ${key}`;   // or three.js would give them all the first one's program
        material.onBeforeCompile = shader => {
            Object.assign(shader.uniforms, { uShown: seen, uNight: night, uCar: car, uOpen: open });
            shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${sinks ? SINK : ''} varying vec2 vCity;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 cityAt = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ncityAt = instanceMatrix * cityAt;\n#endif\nvCity = cityAt.xz;');
            if (sinks) shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition = viewMatrix * vec4((modelMatrix * vec4(cityAt.xyz, 1.0)).xyz - vec3(0.0, sunk(), 0.0), 1.0); gl_Position = projectionMatrix * mvPosition;');
            shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCity; uniform float uShown; uniform float uNight;').replace('#include <dithering_fragment>', `${EDGE} gl_FragColor.a *= edge * uShown;`);
            extra?.(shader);
        };
        return material;
    };
    const flat = (list: number[], hole = 1) => { const s = new Shape(); for (let i = 0; i < list.length; i += 2) { const x = list[i] / 100 * hole, y = -list[i + 1] / 100 * hole; if (i) s.lineTo(x, y); else s.moveTo(x, y); } return s; };
    const place = (g: BufferGeometry, y: number) => g.rotateX(-Math.PI / 2).translate(0, y, 0);
    const surface = (g: BufferGeometry, material: Material, order: number, receives = true) => { const mesh = new Mesh(g, material); mesh.receiveShadow = receives; mesh.renderOrder = order; mesh.frustumCulled = false; group.add(mesh); return mesh; };

    // Sand, asphalt, pavements; the sea is in scenes/city.ts.
    // The ground takes its shade and its lamplight from the picture made in Blender, and a little grain.
    const floor = (kind: number, roughness: number) => city(new MeshStandardMaterial({ roughness }), shader => {
        shader.uniforms.uLight = { value: light };
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uLight; float speck(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); } float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(speck(i), speck(i + vec2(1, 0)), f.x), mix(speck(i + vec2(0, 1)), speck(i + 1.0), f.x), f.y); }`)
            .replace('#include <map_fragment>', `#include <map_fragment>
vec3 falls = texture2D(uLight, vCity / vec2(${(REACH[0] * 2).toFixed(1)}, ${(REACH[1] * 2).toFixed(1)}) + 0.5).rgb; float close = 1.0 - smoothstep(0.012, 0.05, fwidth(vCity.x) + fwidth(vCity.y));
float grain = soft(vCity * 1.3) * 0.5 + soft(vCity * 5.0) * 0.3 + soft(vCity * 31.0) * 0.2 * close; diffuseColor.rgb *= ${['0.80 + 0.34 * grain', '0.88 + 0.2 * grain', '0.62 + 0.72 * grain', '0.9 + 0.18 * grain'][kind]};
${kind === 1 ? 'vec2 slab = abs(fract(vCity / 0.06) - 0.5); diffuseColor.rgb *= 1.0 - 0.13 * close * smoothstep(0.44, 0.49, max(slab.x, slab.y));' : ''}
diffuseColor.rgb *= mix(0.42, 1.0, falls.r);`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.62, 0.3) * falls.g * uNight * 2.1;');
    }, `floor ${kind}`);
    const asphalt = floor(0, .93), sand = floor(3, 1), foam = city(new MeshBasicMaterial({ toneMapped: false })), pavement = floor(1, .95), lawn = floor(2, 1), white = city(new MeshBasicMaterial({ toneMapped: false }));
    surface(place(new ShapeGeometry(flat(data.land)), 0), asphalt, -4); await pause(); surface(place(mergeGeometries(data.sand.map(g => new ShapeGeometry(flat(g))))!, .006), sand, -3); surface(place(mergeGeometries(data.foam.map(g => new ShapeGeometry(flat(g))))!, -.05), foam, -5, false);
    await pause(); const park = new Set(data.parks), slabs: BufferGeometry[][] = [[], []]; for (const [i, b] of data.blocks.entries()) { await pause(); slabs[+park.has(i)].push(place(new ExtrudeGeometry(flat(b), { depth: KERB, bevelEnabled: false }), 0)); }
    await pause();     surface(mergeGeometries(slabs[0])!, pavement, -2); for (const g of data.lawns) { await pause(); slabs[1].push(place(new ExtrudeGeometry(flat(g), { depth: KERB + .008, bevelEnabled: false }), 0)); } surface(mergeGeometries(slabs[1])!, lawn, -1);
    await pause(); const dash: number[] = [], dashes: number[] = []; for (let i = 0; i < data.dash.length; i += 3) { const x = data.dash[i] / 100, z = data.dash[i + 1] / 100, a = data.dash[i + 2] / 100, c = Math.cos(a), s = Math.sin(a), n = dash.length / 3; for (const [u, v] of [[-.09, -.008], [.09, -.008], [.09, .008], [-.09, .008]]) dash.push(x + c * u - s * v, .006, z + s * u + c * v); dashes.push(n, n + 2, n + 1, n, n + 3, n + 2); }
    for (let i = 0; i < data.zebra.length; i += 3) { const x = data.zebra[i] / 100, z = data.zebra[i + 1] / 100, a = data.zebra[i + 2] / 100, c = Math.cos(a), s = Math.sin(a), n = dash.length / 3; for (const [u, v] of [[-.075, -.02], [.075, -.02], [.075, .02], [-.075, .02]]) dash.push(x + c * u - s * v, .006, z + s * u + c * v); dashes.push(n, n + 2, n + 1, n, n + 3, n + 2); }
    const lines = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(dash), 3)); lines.setIndex(dashes); surface(lines, white, -1, false);

    await pause();
    // Shadows sink with their houses.
    const depth = new MeshDepthMaterial(); depth.onBeforeCompile = shader => { Object.assign(shader.uniforms, { uCar: car, uOpen: open, uEye: eye }); shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uEye;\n${SINK.replace(/cameraPosition/g, 'uEye')}`).replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position = projectionMatrix * viewMatrix * vec4((modelMatrix * vec4(transformed, 1.0)).xyz - vec3(0.0, sunk(), 0.0), 1.0);'); };
    const middles: number[] = [];
    // The houses, in square tiles so that only those on screen are drawn. Each is an outline with a wall, a parapet and a sunken roof.
    const FLOOR = .14, BAY = .136, tiles = new Map<string, number[]>(), H = data.houses, m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), at = new Vector3(), size = new Vector3();
    for (let i = 0; i < H.length; i += 5 + H[i + 4] * 2) { const x = H[i + 5] / 100, z = H[i + 6] / 100; if ((x / REACH[0]) ** 2 + (z / REACH[1]) ** 2 > 1.02) continue; const key = `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`, list = tiles.get(key); if (list) list.push(i); else tiles.set(key, [i]); }
    const facade = city(new MeshStandardMaterial({ roughness: .86 }), shader => {
        Object.assign(shader.uniforms, { uColours: { value: colours }, uRelief: { value: relief }, uWindows: { value: windows }, uSky: sky });
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFace; attribute vec3 aKind; varying vec4 vFace; flat varying vec3 vKind; varying vec3 vOut; varying vec3 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = aFace; vKind = aKind; vOut = normal; vEye = cameraPosition - (modelMatrix * vec4(transformed, 1.0)).xyz;');
        // aFace: along the wall, up it, the house's own number, and its height (or -1 on the roof, -2 on the parapet). aKind: facade, ground floor, roof.
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; varying vec4 vFace; flat varying vec3 vKind; varying vec3 vOut; varying vec3 vEye; uniform sampler2DArray uColours; uniform sampler2DArray uRelief; uniform sampler2DArray uWindows; uniform vec3 uSky; vec3 litGlass; vec3 bend; float glassy; float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\n' + LIT_WINDOWS)
            .replace('#include <map_fragment>', `#include <map_fragment>
float number = floor(vFace.z + 0.5), pick = hash(vec3(number, 1.0, 2.0)); litGlass = vec3(0.0); bend = vec3(0.5, 0.5, 0.0); glassy = 0.0;
vec3 plaster = pick < 0.5 ? vec3(1.0, 0.99, 0.96) : pick < 0.68 ? vec3(0.98, 0.91, 0.79) : pick < 0.8 ? vec3(0.93, 0.83, 0.72) : pick < 0.9 ? vec3(0.86, 0.88, 0.88) : vec3(0.97, 0.84, 0.76); if (vKind.x > 2.5) plaster = mix(vec3(1.0), plaster, 0.25);
if (vFace.w < 0.0) {
    vec2 r = vFace.xy / 0.48; vec3 top = texture(uColours, vec3(r, vKind.z)).rgb; diffuseColor.rgb = vFace.w < -1.5 ? plaster * 0.78 : vKind.z > 9.5 ? top : top * mix(vec3(1.0), plaster, 0.4) * (1.0 - 0.34 * uNight); if (vFace.w > -1.5) bend = texture(uRelief, vec3(r, vKind.z)).rgb;
} else {
    vec2 cell = vFace.xy / vec2(${BAY}, ${FLOOR}), uv = cell / 4.0, gx = dFdx(uv), gy = dFdy(uv); float level = floor(cell.y), floors = floor((vFace.w - 0.02) / ${FLOOR});
    if (level >= floors) diffuseColor.rgb = plaster * 0.8;
    else {
        float layer = vKind.x; vec2 s = uv + vec2(floor(pick * 4.0), floor(pick * 16.0)) * 0.25;
        if (level < 1.0) { layer = 6.0; s = vec2(uv.x + floor(pick * 4.0) * 0.25, (vKind.y + clamp(cell.y, 0.03, 0.97)) * 0.25); }
        vec3 c = textureGrad(uColours, vec3(s, layer), gx, gy).rgb; bend = textureGrad(uRelief, vec3(s, layer), gx, gy).rgb; glassy = bend.b;
        diffuseColor.rgb = c * mix(plaster, vec3(1.0), glassy) * mix(0.66, 1.0, smoothstep(0.0, 0.2, vFace.y));
        // Shops and entrances stay lit; above them the homes. Far away, windows blend into the glow of their building.
        float away = smoothstep(0.2, 0.62, max(fwidth(cell.x), fwidth(cell.y))); vec3 lit = level < 1.0 ? vec3(mix(0.35 + 0.6 * hash(vec3(floor(cell.x * 0.34), 2.0, number)), 0.42, away)) : litWindows(cell, number, step(3.5, vKind.x), away) * 1.9;
        if (uNight > 0.0) litGlass = textureGrad(uWindows, vec3(s, layer), gx, gy).rgb * lit + diffuseColor.rgb * vec3(1.0, 0.6, 0.3) * 0.26 * exp(-vFace.y * 9.0);
    }
}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
    vec3 o = normalize(vOut), t = abs(o.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(-o.z, 0.0, o.x)), b = abs(o.y) > 0.5 ? vec3(0.0, 0.0, -1.0) : vec3(0.0, 1.0, 0.0); vec2 k = bend.rg * 2.0 - 1.0;
    vec3 n = normalize(t * k.x + b * k.y + o * sqrt(max(0.05, 1.0 - dot(k, k)))); normal = normalize((viewMatrix * vec4(n, 0.0)).xyz);
}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 o = normalize(vOut), e = normalize(vEye); float f = pow(1.0 - max(0.0, dot(o, e)), 2.0); totalEmissiveRadiance += litGlass * uNight + uSky * glassy * (0.12 + 0.7 * f); }`);
    }, 'facade');
    // Where the drawing does not fade, what is near can be drawn before what is behind it and before the ground: the picture is the same, but nothing hidden is worked out.
    const whole: { mesh: Mesh; x: number; z: number }[] = [], first = (mesh: Mesh, places: number[][]) => {
        let x = 0, z = 0, out = 0; for (const [a, b] of places) { x += a / places.length; z += b / places.length; out = Math.max(out, Math.hypot(a / REACH[0], b / REACH[1])); }
        if (out < .63) whole.push({ mesh, x, z });
    };
    const sky = { value: new Color() }, solid = (g: BufferGeometry, material: Material) => { const mesh = new Mesh(g, material); mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = depth; group.add(mesh); return mesh; };
    for (const list of tiles.values()) {
        const P: number[] = [], N: number[] = [], F: number[] = [], K: number[] = [], I: number[] = [], M: number[] = [];
        for (const i of list) {
            // Neighbours overlap a little and many are equally high. A hand's breadth of difference keeps their roofs from flickering through each other.
            await pause(); const kind = H[i] % 10, near = H[i] > 9, front = H[i + 1], roof = H[i + 2], h = H[i + 3] / 100 + i * .618034 % 1 * .012, n = H[i + 4], seed = i % 997, tall = h + .035, ring: Vector2[] = [];
            for (let k = 0, x = 0, z = 0; k < n; k++) { x += H[i + 5 + k * 2]; z += H[i + 6 + k * 2]; ring.push(new Vector2(x / 100, z / 100)); }
            if (ShapeUtils.area(ring) < 0) ring.reverse();
            const mx = ring.reduce((s, p) => s + p.x, 0) / n, mz = ring.reduce((s, p) => s + p.y, 0) / n, wide = ring.reduce((s, p) => s + Math.hypot(p.x - mx, p.y - mz), 0) / n; middles.push(mx, mz, wide, tall); const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, w: number) => { P.push(x, y, z); N.push(nx, ny, nz); F.push(u, v, seed, w); K.push(kind, front, roof); M.push(mx, mz, wide, tall); return P.length / 3 - 1; };
            // Walls: gentle corners share their light, sharp ones do not.
            const side = ring.map((a, k) => { const b = ring[(k + 1) % n], l = a.distanceTo(b) || 1; return { l, nx: (b.y - a.y) / l, nz: -(b.x - a.x) / l }; }), inner = ring.map((a, k) => { const s = side[(k + n - 1) % n], t = side[k], d = Math.max(.35, 1 + s.nx * t.nx + s.nz * t.nz); return new Vector2(a.x - (s.nx + t.nx) / d * .02, a.y - (s.nz + t.nz) / d * .02); });
            let u = 0;
            ring.forEach((a, k) => {
                const b = ring[(k + 1) % n], t = side[k], s = side[(k + n - 1) % n], r = side[(k + 1) % n], round = (o: typeof t) => o.nx * t.nx + o.nz * t.nz > .8, n0 = round(s) ? [(s.nx + t.nx) / 2, (s.nz + t.nz) / 2] : [t.nx, t.nz], n1 = round(r) ? [(r.nx + t.nx) / 2, (r.nz + t.nz) / 2] : [t.nx, t.nz], top = roof > 9 || !near ? h : tall;
                // Whole bays on every straight wall, so no window is cut by a corner.
                if (!round(s)) u = Math.ceil(u / BAY) * BAY; const wide = round(s) || round(r) ? t.l : Math.max(1, Math.round(t.l / BAY)) * BAY, a0 = put(a.x, 0, a.y, n0[0], 0, n0[1], u, 0, tall), a1 = put(a.x, top, a.y, n0[0], 0, n0[1], u, top, tall), b0 = put(b.x, 0, b.y, n1[0], 0, n1[1], u + wide, 0, tall), b1 = put(b.x, top, b.y, n1[0], 0, n1[1], u + wide, top, tall); I.push(a0, a1, b0, b0, a1, b1); u += wide;
                if (roof > 9 || !near) return;
                const p = inner[k], c = inner[(k + 1) % n], e = [put(a.x, tall, a.y, 0, 1, 0, 0, 0, -2), put(b.x, tall, b.y, 0, 1, 0, 0, 0, -2), put(p.x, tall, p.y, 0, 1, 0, 0, 0, -2), put(c.x, tall, c.y, 0, 1, 0, 0, 0, -2), put(p.x, tall, p.y, -t.nx, 0, -t.nz, 0, 0, -2), put(c.x, tall, c.y, -t.nx, 0, -t.nz, 0, 0, -2), put(p.x, h, p.y, -t.nx, 0, -t.nz, 0, 0, -2), put(c.x, h, c.y, -t.nx, 0, -t.nz, 0, 0, -2)]; I.push(e[0], e[2], e[1], e[1], e[2], e[3], e[4], e[6], e[5], e[5], e[6], e[7]);
            });
            // The roof picture lies along the longest wall.
            const long = side.reduce((a, b) => b.l > a.l ? b : a), over = (x: number, z: number) => [x * -long.nz + z * long.nx, x * long.nx + z * long.nz];
            if (roof > 9 && n === 4) {      // tiled, with a ridge along the longer side
                const k = side[0].l >= side[1].l ? 0 : 1, [a, b, c, d] = [0, 1, 2, 3].map(j => ring[(k + j) % 4]), short = Math.min(side[0].l, side[1].l), y = h + short * .26, half = (p: Vector2, o: Vector2, to: Vector2, from: Vector2) => { const x = (p.x + o.x) / 2, z = (p.y + o.y) / 2, l = to.distanceTo(from) || 1; return [x + (to.x - from.x) / l * short * .42, z + (to.y - from.y) / l * short * .42]; }, e0 = half(a, d, b, a), e1 = half(b, c, a, b);
                const face = (pts: number[][], s: { nx: number; nz: number }) => { const ny = .88, k2 = .47, ids = pts.map(([x, py, z]) => put(x, py, z, s.nx * k2, ny, s.nz * k2, x * -s.nz + z * s.nx, (x * -s.nx - z * s.nz), -1)); for (let j = 1; j < ids.length - 1; j++) I.push(ids[0], ids[j + 1], ids[j]); };
                const S = (j: number) => side[(k + j) % 4]; face([[a.x, h, a.y], [b.x, h, b.y], [e1[0], y, e1[1]], [e0[0], y, e0[1]]], S(0)); face([[b.x, h, b.y], [c.x, h, c.y], [e1[0], y, e1[1]]], S(1)); face([[c.x, h, c.y], [d.x, h, d.y], [e0[0], y, e0[1]], [e1[0], y, e1[1]]], S(2)); face([[d.x, h, d.y], [a.x, h, a.y], [e0[0], y, e0[1]]], S(3));
            } else { const first = P.length / 3; (near ? inner : ring).forEach(p => { const [ru, rv] = over(p.x, p.y); put(p.x, roof > 9 ? h : h, p.y, 0, 1, 0, ru + seed * .13, rv, -1); }); ShapeUtils.triangulateShape(near ? inner : ring, []).forEach(([a, b, c]) => I.push(first + a, first + c, first + b)); }
        }
        await pause(); const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(P), 3)).setAttribute('normal', new BufferAttribute(Int8Array.from(N, v => Math.round(v * 127)), 3, true)).setAttribute('aFace', new BufferAttribute(new Float32Array(F), 4)).setAttribute('aKind', new BufferAttribute(new Uint8Array(K), 3)).setAttribute('aMid', new BufferAttribute(new Float32Array(M), 4)); g.setIndex(I); first(solid(g, facade), list.map(i => [H[i + 5] / 100, H[i + 6] / 100])); await pause();
    }
    // Instanced things, tiled the same way. The tiles share one shape.
    const shared = (g: BufferGeometry) => { const same = new BufferGeometry(); Object.entries(g.attributes).forEach(([name, a]) => same.setAttribute(name, a)); same.setIndex(g.index); return same; };
    const scatter = async (g: BufferGeometry, material: Material, list: Matrix4[], casts: boolean, order = 0, into?: InstancedMesh[], middle?: (x: Matrix4) => number[]) => { const sets = new Map<string, Matrix4[]>(); list.forEach(x => { const key = `${Math.floor(x.elements[12] / TILE)},${Math.floor(x.elements[14] / TILE)}`, l = sets.get(key); if (l) l.push(x); else sets.set(key, [x]); }); for (const l of sets.values()) { await pause(); const shape = middle ? shared(g).setAttribute('aMid', new InstancedBufferAttribute(new Float32Array(l.flatMap(middle)), 4)) : g, mesh = new InstancedMesh(shape, material, l.length); l.forEach((x, i) => mesh.setMatrixAt(i, x)); mesh.computeBoundingSphere(); mesh.castShadow = casts; mesh.receiveShadow = casts; mesh.renderOrder = order; group.add(mesh); into?.push(mesh); } };
    // On the roofs: solar water heaters, stair heads, air conditioners and pergolas, with a mat on top because slats thinner than a pixel would flicker. The colour of each piece is in its vertices.
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, tone: string, tilt = 0) => tinted(new BoxGeometry(w, h, d).rotateX(tilt).translate(x, y + h / 2, z), tone), tinted = (g: BufferGeometry, tone: string) => { const c = new Color(tone), n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); return g.setAttribute('color', new BufferAttribute(a, 3)); };
    const heater = city(new MeshStandardMaterial({ roughness: .5, vertexColors: true }), undefined, 'fixed', close), kinds = [
        mergeGeometries([tinted(new CylinderGeometry(.017, .017, .075, small ? 5 : 8).rotateZ(Math.PI / 2).translate(0, .062, -.03), '#f2f4f4'), box(.078, .006, .075, 0, .028, .02, '#16283c', .6), box(.004, .05, .004, -.03, 0, -.03, '#8b9296'), box(.004, .05, .004, .03, 0, -.03, '#8b9296')])!,
        mergeGeometries([box(.13, .115, .16, 0, 0, 0, '#ebe7de'), box(.145, .008, .175, 0, .115, 0, '#d3cfc6'), box(.036, .078, .004, .02, 0, .081, '#5b6a70')])!,
        mergeGeometries([box(.045, .036, .02, -.03, 0, 0, '#d9dcdc'), box(.045, .036, .02, .03, 0, 0, '#d9dcdc'), box(.045, .036, .02, 0, 0, .045, '#c9cdcd'), box(.034, .028, .002, -.03, .004, .011, '#3d4447'), box(.034, .028, .002, .03, .004, .011, '#3d4447')])!,
        mergeGeometries([...[-.09, .09].flatMap(x => [-.06, .06].map(z => box(.007, .09, .007, x, 0, z, '#8a5c3a'))), box(.2, .005, .14, 0, .09, 0, '#a5764f'), ...[-.05, 0, .05].map(z => box(.21, .008, .012, 0, .094, z, '#8a5c3a')), box(.06, .03, .03, -.07, 0, .085, '#4f7a41'), box(.09, .022, .05, .02, 0, 0, '#d8b98d')])!,
    ];
    const tops: Matrix4[][] = [[], [], [], []]; for (let i = 0; i < data.tops.length; i += 5) tops[data.tops[i]].push(m.compose(at.set(data.tops[i + 1] / 100, data.tops[i + 3] / 100, data.tops[i + 2] / 100), q.setFromAxisAngle(up, data.tops[i] ? -data.tops[i + 4] / 100 : .35), size.setScalar(1)).clone()); 
    // What stands on a roof goes down with its house: the nearest one of the right height.
    const near = new Map<string, number[]>(); for (let i = 0; i < middles.length; i += 4) { const key = `${Math.floor(middles[i] / 2.5)},${Math.floor(middles[i + 1] / 2.5)}`, list = near.get(key); if (list) list.push(i); else near.set(key, [i]); }
    const under = (x: Matrix4) => { const e = x.elements, cx = Math.floor(e[12] / 2.5), cz = Math.floor(e[14] / 2.5); let best = [e[12], e[14], .1, e[13]], score = 1e9; for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) for (const i of near.get(`${a},${b}`) ?? []) { const d = Math.hypot(middles[i] - e[12], middles[i + 1] - e[14]) - middles[i + 2] + Math.abs(middles[i + 3] - .035 - e[13]) * 6; if (d < score) { score = d; best = middles.slice(i, i + 4); } } return best; };
    for (const [k, list] of tops.entries()) await scatter(kinds[k], heater, list, !small || k === 1, 0, details, under);
    // Trees: a lumpy crown whose leaves, gaps and ragged edge are made in the shader.
    const leaf = city(new MeshStandardMaterial({ roughness: 1 }), shader => {
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLeaf; varying vec3 vBall; varying float vTree; varying vec3 vToEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBall = position; vec4 leafAt = instanceMatrix * vec4(position, 1.0); vLeaf = leafAt.xyz; vTree = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453); vToEye = cameraPosition - (modelMatrix * leafAt).xyz;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLeaf; varying vec3 vBall; varying float vTree; varying vec3 vToEye; float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + 1.0), f.x), f.y), f.z); }')
            .replace('#include <map_fragment>', `#include <map_fragment>
float near = 1.0 - smoothstep(0.012, 0.05, fwidth(vLeaf.x) + fwidth(vLeaf.z)); float big = n3(vLeaf * 22.0), leaves = near > 0.0 ? mix(0.5, n3(vLeaf * 80.0), near) : 0.5;
diffuseColor.rgb *= mix(vec3(0.82, 0.95, 0.72), vec3(1.16, 1.06, 0.86), vTree) * (0.62 + 0.3 * big + 0.36 * leaves) * mix(0.42, 1.14, smoothstep(-0.75, 0.75, vBall.y)) * mix(0.5, 1.1, smoothstep(0.74, 1.02, length(vBall)));`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 g = vec3(n3(vLeaf * 42.0 + 7.0), n3(vLeaf * 42.0 + 31.0), n3(vLeaf * 42.0 + 57.0)) - 0.5; float rim = dot(normal, normalize((viewMatrix * vec4(vToEye, 0.0)).xyz)); if (rim < 0.34 * leaves * near + 0.02) discard; normal = normalize(normal + (viewMatrix * vec4(g, 0.0)).xyz * 0.95); }`);
    }, 'leaf');
    const trees: Matrix4[] = [], trunks: Matrix4[] = []; for (let i = 0; i < data.trees.length; i += 3) { const r = data.trees[i + 2] / 100; trees.push(m.compose(at.set(data.trees[i] / 100, KERB + r * 1.12, data.trees[i + 1] / 100), q.setFromAxisAngle(up, i), size.set(r * 1.1, r * (.78 + noise(i) * .3), r * 1.04)).clone()); trunks.push(m.compose(at.set(data.trees[i] / 100, KERB, data.trees[i + 1] / 100), q.identity(), size.setScalar(r)).clone()); }
    // Seen from its middle, the crown reaches as far as the furthest of its round tufts, so they meet in soft folds.
    const tufts = Array.from({ length: 13 }, (_, i) => { const y = 1 - i / 12 * 1.35, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), far = .54 + noise(i * 7) * .12; return [Math.cos(a) * r * far, y * far, Math.sin(a) * r * far, .4 + noise(i * 3 + 1) * .1]; });
    const ball = (around: number, up: number) => { const crown = new SphereGeometry(1, around, up), v = crown.getAttribute('position'); for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i); let k = .7; for (const [a, b, c, r] of tufts) { const along = x * a + y * b + z * c, off = a * a + b * b + c * c - along * along; if (off < r * r) k = Math.max(k, along + Math.sqrt(r * r - off)); } v.setXYZ(i, x * k, Math.max(-.6, y * k), z * k); } crown.computeVertexNormals(); return crown; }, crown = ball(small ? 9 : 18, small ? 6 : 11), plain = [ball(small ? 7 : 10, small ? 5 : 7), ball(small ? 6 : 8, small ? 4 : 5)];
    const self = (tall: number) => (x: Matrix4) => { const e = x.elements, r = Math.hypot(e[0], e[1], e[2]); return [e[12], e[14], r * .6, r * tall]; }; await scatter(crown, leaf, trees, true, 0, leafy, self(2));
    // From further away a crown is a few pixels wide, and a plainer one looks the same.
    const woods = leafy.map(mesh => { const { center, radius } = mesh.boundingSphere!, far = plain.map(g => shared(g).setAttribute('aMid', mesh.geometry.getAttribute('aMid'))); first(mesh, Array.from({ length: mesh.count }, (_, i) => { mesh.getMatrixAt(i, m); return [m.elements[12], m.elements[14]]; })); return { mesh, center, radius, near: mesh.geometry, far }; });
    await scatter(tinted(new CylinderGeometry(.09, .13, .8, 5).translate(0, .4, 0), '#6b5644'), heater, trunks, false, 0, details, self(2.2));
    // Palms by the sea.
    const fronds = [tinted(new CylinderGeometry(.012, .019, .52, 6).translate(0, .26, 0), '#8a7560')]; for (let k = 0; k < 13; k++) { const g = new PlaneGeometry(.052, .25, 2, 5), p = g.getAttribute('position'), low = k % 2 * .3; for (let i = 0; i < p.count; i++) { const l = p.getY(i) + .125, x = p.getX(i), w = Math.sin(Math.min(1, l / .25 + .12) * 2.9); p.setXYZ(i, x * w, .52 + l * (.55 - low) - l * l * 4.6 - Math.abs(x) * .7, l * .95); } g.rotateY(k * 2.399); g.computeVertexNormals(); fronds.push(tinted(g, k % 3 ? '#5f8f4e' : '#7ba35c')); }
    const palm = city(new MeshStandardMaterial({ roughness: .9, vertexColors: true, side: DoubleSide })), palms: Matrix4[] = []; for (let i = 0; i < data.palms.length; i += 3) palms.push(m.compose(at.set(data.palms[i] / 100, .01, data.palms[i + 1] / 100), q.setFromAxisAngle(up, i), size.setScalar(data.palms[i + 2] / 100)).clone());
    await scatter(mergeGeometries(fronds.map(g => { const x = g.toNonIndexed(); return x; }))!, palm, palms, true);
    const pool = new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uShown: shown }, vertexShader: 'varying vec2 vAt; varying vec2 vCity; void main() { vAt = position.xz; vec4 w = instanceMatrix * vec4(position, 1.0); vCity = w.xz; gl_Position = projectionMatrix * modelViewMatrix * w; }', fragmentShader: `uniform float uShown; varying vec2 vAt; varying vec2 vCity; void main() { ${EDGE} float d = length(vAt); gl_FragColor = vec4(1.0, 0.68, 0.36, (exp(-d * d * 7.0) * 0.1 + exp(-d * d * 620.0)) * smoothstep(1.0, 0.8, d) * edge * uShown); }` });
    const lamps: Matrix4[] = []; for (let i = 0; i < data.lamps.length; i += 2) lamps.push(new Matrix4().makeScale(.7, 1, .7).setPosition(data.lamps[i] / 100, KERB + .02, data.lamps[i + 1] / 100));
    const glow = new Group(); { const before = group.children.length; await scatter(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), pool, lamps, false, 1); group.children.slice(before).forEach(c => glow.add(c)); group.add(glow); }

    return {
        group, blocks: data.blocks, planted: data.trees,
        dispose() { [colours, relief, windows, light].forEach(t => t.dispose()); },
        /** `rise` lifts the town out of the ground; `near` opens the view to the car at `at`; from a `distance`, what is too small to see is left out. */
        update(visible: number, rise = 1, at?: Vector3, near = 0, distance = 0, from?: Vector3) { if (from) eye.value.copy(from); const far = small ? 22 : 26; close.value = visible * Math.min(1, Math.max(0, (far * 1.5 - distance) / (far * .5))); details.forEach(d => { d.visible = close.value > .004; }); leafy.forEach(d => { d.castShadow = distance < far * (small ? 1 : 3); });
            woods.forEach(w => { const off = (w.center.distanceTo(eye.value) - w.radius) * (small ? 1.6 : 1); w.mesh.geometry = off < 38 ? w.near : w.far[+(off > 80)]; }); whole.forEach(w => { const rank = Math.min(.9, Math.hypot(w.x - eye.value.x, eye.value.y, w.z - eye.value.z) / 400); w.mesh.renderOrder = visible > .999 ? rank - 30 : rank - .95; });   // while the town appears: after the ground, and still no house through another
            if (at) car.value.set(at.x, .1, at.z); open.value = near; shown.value = visible; group.visible = visible > .004; group.scale.y = Math.max(.004, rise); },
        theme(dark: boolean) {
            const set = (material: MeshStandardMaterial | MeshBasicMaterial, a: string, b: string) => material.color.set(dark ? a : b); night.value = +dark; glow.visible = dark;
            set(asphalt, '#3a434b', '#8d959b'); set(sand, '#6b5d48', '#f0dcb4'); set(foam, '#2c6f80', '#ffffff'); set(pavement, '#66727b', '#ece7dd'); set(lawn, '#2f5a3c', '#9dbb78'); set(white, '#7c8a92', '#f4f7f8'); set(heater, '#93a5b1', '#ffffff'); set(leaf, '#3c7350', '#7fa25c');
            facade.color.set(dark ? '#9fb2c0' : '#ffffff'); sky.value.set(dark ? '#0d2733' : '#a9cfe4'); set(palm, '#8fb0a4', '#ffffff');
        },
    };
}

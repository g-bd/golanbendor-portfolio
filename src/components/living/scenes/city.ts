// All of Tel Aviv-Yafo, seen while the view pulls back from the streets to the metropolis (scripts/living/build-city.py).
// Every building of the municipality's map is one box in its true place, direction and height; the ground is a picture
// with the model's streets, shade and shadows in it. Close to the ride scenes/streets.ts draws the same houses in detail.
import { LIT_WINDOWS } from './windows';
import { BoxGeometry, BufferAttribute, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, Shape, ShapeGeometry, Sphere, SRGBColorSpace, Texture, Vector3 } from 'three';
import { file, json } from '../files';
import { REACH } from './streets';
import { picture } from './warm';

const TILE = 90, BAY = .136, FLOOR = .14;
export async function buildCity() {
    const small = innerWidth < 900;
    const [raw, plan, land0, glow] = await Promise.all([file('/city/city.bin').then(b => b.arrayBuffer()), json<{ box: number[]; coast: number[] }>('/city/city.json'), picture('/city/city-ground-sm.webp'), picture('/city/city-glow.webp')]);
    const fine = (t: Texture) => { t.anisotropy = 8; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; return t; }; fine(land0).colorSpace = SRGBColorSpace; fine(glow);
    const [x0, x1, z0, z1] = plan.box, group = new Group(), shown = { value: 0 }, hole = { value: 1 }, night = { value: 1 }, time = { value: 0 }, map = { value: glow };
    const AT = `vec2 plan = vec2((vCity.x - ${x0.toFixed(1)}) / ${(x1 - x0).toFixed(1)}, 1.0 - (vCity.y - ${z0.toFixed(1)}) / ${(z1 - z0).toFixed(1)}); vec3 aux = texture2D(uAux, plan).rgb;`;

    // The land, cut along the coast, and the sea beside it.
    const outline = new Shape(); outline.moveTo(x1, -z1); outline.lineTo(x1, -z0); for (let i = 0; i < plan.coast.length; i += 2) outline.lineTo(plan.coast[i], -plan.coast[i + 1]); outline.closePath();
    const land = new ShapeGeometry(outline).rotateX(-Math.PI / 2), p = land.getAttribute('position'), uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) uv.set([(p.getX(i) - x0) / (x1 - x0), 1 - (p.getZ(i) - z0) / (z1 - z0)], i * 2); land.setAttribute('uv', new BufferAttribute(uv, 2));
    const ground = new MeshStandardMaterial({ map: land0, roughness: 1, transparent: true, depthWrite: false }); ground.customProgramCacheKey = () => 'city ground';
    ground.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, { uHole: hole, uShown: shown, uNight: night, uAux: map });
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCity;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCity = position.xz;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCity; uniform float uShown; uniform float uNight; uniform float uHole; uniform sampler2D uAux;')
            // The detailed streets cover this part completely.
            .replace('void main() {', `void main() { if (uHole > 0.999 && uShown > 0.999 && length(vCity / vec2(${REACH.map(v => v.toFixed(1)).join()})) < 0.91) discard;`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${AT} totalEmissiveRadiance += (diffuseColor.rgb + 0.05) * vec3(1.0, 0.62, 0.3) * aux.r * uNight * 4.6;`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= aux.g * uShown;');
    };
    const floor = new Mesh(land, ground); floor.renderOrder = -7; floor.position.y = -.03;
    const sea = new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uShown: shown, uTime: time, uAux: map, uDeep: { value: new Color() }, uCrest: { value: new Color() } }, vertexShader: 'varying vec2 vCity; void main() { vCity = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uShown; uniform float uTime; uniform vec3 uDeep; uniform vec3 uCrest; uniform sampler2D uAux; varying vec2 vCity; void main() { ${AT} vec2 p = vCity * 0.45; float w = sin(p.x * 2.1 + p.y * 0.7 + uTime * 0.5 + sin(p.y * 1.3 + uTime * 0.3) * 1.4) * sin(p.y * 1.9 - p.x * 0.5 - uTime * 0.35 + sin(p.x * 0.9) * 1.7); gl_FragColor = vec4(mix(uDeep, uCrest, smoothstep(0.5, 1.0, w) * 0.3), aux.b * uShown); }` });
    const water = new Mesh(new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), sea); water.position.y = -.25; water.renderOrder = -8; group.add(water, floor);

    // One box per building.
    const walls = new MeshStandardMaterial({ roughness: .9, transparent: true }); walls.customProgramCacheKey = () => 'city walls';
    walls.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, { uShown: shown, uNight: night, uHole: hole });
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aBox; attribute vec2 aSize; varying vec4 vFace; varying float vNear; flat varying float vPick; uniform float uHole;')
            .replace('#include <beginnormal_vertex>', 'float c = cos(aBox.w), s = sin(aBox.w); vec3 objectNormal = vec3(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c);')
            .replace('#include <begin_vertex>', `float ring = length(aBox.xy / vec2(${REACH.map(v => v.toFixed(1)).join()})); vNear = 1.0 - smoothstep(0.93, 1.0, ring); vPick = fract(sin(dot(aBox.xy, vec2(12.9898, 78.233))) * 43758.5453);
vec2 flatAt = position.xz * aSize; vec3 transformed = vec3(flatAt.x * c - flatAt.y * s + aBox.x, position.y * aBox.z, flatAt.x * s + flatAt.y * c + aBox.y); if (uHole > 0.99 && ring < 0.86) transformed = vec3(0.0, -9.0, 0.0);
vFace = vec4(abs(normal.x) > 0.5 ? flatAt.y : flatAt.x, position.y * aBox.z, abs(normal.y), aBox.z);`);
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFace; varying float vNear; flat varying float vPick; uniform float uShown; uniform float uNight; uniform float uHole; vec3 litGlass; float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\n' + LIT_WINDOWS)
            .replace('#include <map_fragment>', `float seen = 1.0 - uHole * vNear; if (seen < 0.01) discard; float pick = vPick, tower = smoothstep(1.3, 1.7, vFace.w); litGlass = vec3(0.0);
vec3 plaster = pick < 0.5 ? vec3(0.93, 0.92, 0.89) : pick < 0.68 ? vec3(0.9, 0.83, 0.72) : pick < 0.8 ? vec3(0.85, 0.76, 0.66) : pick < 0.9 ? vec3(0.78, 0.8, 0.8) : vec3(0.88, 0.76, 0.69);
if (vFace.z > 0.5) diffuseColor.rgb *= pow(mix(vec3(0.88), plaster, 0.4) * (0.86 + 0.16 * fract(pick * 7.0)), vec3(2.2)) * (1.0 - 0.34 * uNight);
else {
    vec2 cell = vFace.xy / vec2(${BAY}, ${FLOOR}), in_ = fract(cell); float far = smoothstep(0.3, 0.9, max(fwidth(cell.x), fwidth(cell.y)));
    float pane = step(0.24, in_.x) * step(in_.x, 0.76) * step(0.3, in_.y) * step(in_.y, 0.8); pane = mix(pane, 0.26, far); pane = mix(pane, 0.62, tower * 0.6);
    diffuseColor.rgb *= mix(pow(plaster, vec3(2.2)), mix(vec3(0.1, 0.16, 0.2), vec3(0.16, 0.3, 0.38), tower), pane) * mix(0.62, 1.0, smoothstep(0.0, 0.3, vFace.y));
    litGlass = litWindows(cell, floor(pick * 900.0), tower, far) * pane * mix(1.7, 3.4, far) + vec3(1.0, 0.6, 0.3) * 0.12 * exp(-vFace.y * 7.0);
}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += litGlass * uNight;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= seen * uShown;');
    };
    const box = new BoxGeometry(1, 1, 1).translate(0, .5, 0), I = box.index!, faces = [0, 1, 2, 4, 5].flatMap(f => Array.from({ length: 6 }, (_, i) => I.getX(f * 6 + i)));    // no floor
    const view = new DataView(raw), tiles = new Map<string, number[]>(); for (let i = 0; i < raw.byteLength; i += 8) { const key = `${Math.floor(view.getInt16(i, true) / 80 / TILE)},${Math.floor(view.getInt16(i + 2, true) / 80 / TILE)}`, list = tiles.get(key); if (list) list.push(i); else tiles.set(key, [i]); }
    const inner: Mesh[] = [];   // blocks that the detailed streets replace
    for (const list of tiles.values()) {
        const at = new Float32Array(list.length * 4), size = new Float32Array(list.length * 2), low = new Vector3(1e9, 0, 1e9), high = new Vector3(-1e9, 0, -1e9);
        list.forEach((i, k) => { const x = view.getInt16(i, true) / 80, z = view.getInt16(i + 2, true) / 80, h = (view.getUint8(i + 6) / 72) ** 2 + i / 8 * .618034 % 1 * .012;   // so that equal roofs do not flicker through each other
             at.set([x, z, h, view.getUint8(i + 7) / 256 * Math.PI], k * 4); size.set([(view.getUint8(i + 4) / 64) ** 2, (view.getUint8(i + 5) / 64) ** 2], k * 2); low.set(Math.min(low.x, x), 0, Math.min(low.z, z)); high.set(Math.max(high.x, x), Math.max(high.y, h), Math.max(high.z, z)); });
        const g = new InstancedBufferGeometry(); g.setIndex(faces); g.setAttribute('position', box.getAttribute('position')); g.setAttribute('normal', box.getAttribute('normal')); g.setAttribute('uv', box.getAttribute('uv')); g.setAttribute('aBox', new InstancedBufferAttribute(at, 4)); g.setAttribute('aSize', new InstancedBufferAttribute(size, 2)); g.instanceCount = list.length;
        g.boundingSphere = new Sphere(low.clone().add(high).multiplyScalar(.5), low.distanceTo(high) / 2 + 6); const block = new Mesh(g, walls); group.add(block); if (list.every(i => Math.hypot(view.getInt16(i, true) / 80 / REACH[0], view.getInt16(i + 2, true) / 80 / REACH[1]) < .84)) inner.push(block); await new Promise(done => setTimeout(done));
    }
    let gone = false;
    return {
        group,
        /** On large screens the ground gets its sharper picture once the scene is running. */
        async refine() { if (small) return; const sharp = await picture('/city/city-ground.webp'); if (gone) { sharp.dispose(); return; } fine(sharp).colorSpace = SRGBColorSpace; const old = ground.map; ground.map = sharp; old?.dispose(); },
        /** `near` is how much of the middle is left to the detailed streets; `rise` lifts the town out of the ground. */
        update(t: number, visible: number, near: number, rise: number) { time.value = t; shown.value = visible; hole.value = near; inner.forEach(m => { m.visible = near <= .99; }); group.visible = visible > .004; group.scale.y = Math.max(.004, rise); },
        theme(dark: boolean) { night.value = +dark; ground.color.set(dark ? '#76838f' : '#ffffff'); walls.color.set(dark ? '#a9bccb' : '#ffffff'); sea.uniforms.uDeep.value.set(dark ? '#05202c' : '#9fd3e0').convertLinearToSRGB(); sea.uniforms.uCrest.value.set(dark ? '#17637a' : '#e2f6fa').convertLinearToSRGB(); },
        dispose() { gone = true; ground.map?.dispose(); glow.dispose(); },
    };
}

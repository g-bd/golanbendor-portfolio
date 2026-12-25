// What a bus lane does. One avenue with a signalled crossing, in three versions (signal.focus): buses in the same
// queue as the cars; a lane added for them, so the pavements move apart; or a lane taken from the cars. The avenue is
// an illustration. How many cars drive in, and how full the buses are, follow the shares that the 2018 paper found.
import { BoxGeometry, Color, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, ShadowMaterial, SphereGeometry, Texture, CanvasTexture } from 'three';
import type { StageScene } from './stage';
import { clamp, display, free, lerp, lights, noise, orbit, smooth } from './kit';
import { buildCast, diorama } from './models';

const LONG = 37, LANE = 3.4, KERB = 7.1, CROSS = 9, STOP = -13.5, GREEN = 8.5, RED = 6.5;
/** Cars that arrive per second and direction, and passengers in a bus: the paper's shares of car (58, 49, 35%) and bus (18, 36, 47%). */
const ARRIVE = [.62, .52, .375], FULL = [6, 12, 16];
interface Rider { dir: 1 | -1; s: number; v: number; bus: boolean; lane: number; z: number; kind: number; coat: number; stop: number; size: number; leaving: boolean }

const ROAD = /* glsl */`
varying vec2 vAt; uniform float uHalf; uniform float uPaint; uniform float uNight; uniform vec3 uRoad; uniform vec3 uLine; uniform vec3 uBus; uniform sampler2D uWord;
float line(float v, float at, float w) { float d = abs(v - at), a = fwidth(v); return 1.0 - smoothstep(w - a, w + a, d); }
float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
    float z = abs(vAt.y), way = vAt.y > 0.0 ? 1.0 : -1.0, s = vAt.x * way, edge = uHalf - z; if (edge < -0.3) discard;
    vec3 c = uRoad * (0.93 + 0.07 * grain(vAt * 9.0) + 0.05 * sin(vAt.x * 0.6) * sin(vAt.y * 1.7));
    float zebra = step(abs(vAt.x - ${CROSS.toFixed(1)}), 2.0), clear = step(3.1, abs(vAt.x - ${CROSS.toFixed(1)}));
    // The bus lane is rolled out along the kerb, with its name on it.
    float lane = step(edge, ${LANE.toFixed(1)}) * step(s, -${LONG.toFixed(1)} + uPaint * ${(LONG * 2 + 1).toFixed(1)}) * (1.0 - zebra);
    c = mix(c, uBus * (0.94 + 0.06 * grain(vAt * 7.0)), lane * 0.92);
    vec2 w = vec2(fract((s + 4.2) / 17.0) * 17.0 / 5.4, (edge - 0.45) / 2.5); float word = w.x < 1.0 && w.y > 0.0 && w.y < 1.0 ? texture2D(uWord, w).r : 0.0;
    float white = word * lane * clear * 0.85 + line(edge, ${LANE.toFixed(1)}, 0.075) * smoothstep(0.0, 0.05, uPaint) * lane * clear;
    white += line(z, 0.12, 0.05) * clear + line(z, ${LANE.toFixed(1)}, 0.06) * step(fract(vAt.x / 3.0), 0.5) * clear;
    white += zebra * step(fract((vAt.y + 0.3) / 1.15), 0.52) * step(0.35, edge) + line(s, way * ${CROSS.toFixed(1)} - 2.9, 0.16) * step(0.12, z) * step(0.1, edge);
    c = mix(c, uLine, clamp(white, 0.0, 1.0) * 0.88);
    // Soft shade at the kerb, and by night the pools of the street lamps.
    c *= mix(0.72, 1.0, smoothstep(0.0, 0.9, edge));
    vec2 l = vec2(abs(fract((vAt.x + 25.5) / 16.9 + 0.5) - 0.5) * 16.9, edge); float pool = exp(-(l.x * l.x + (l.y - 0.6) * (l.y - 0.6)) * 0.06);
    c = mix(c, c * (vec3(0.42, 0.52, 0.62) + mix(vec3(2.5, 1.65, 0.9), vec3(1.0, 0.86, 0.6), lane) * pool), uNight);
    gl_FragColor = vec4(c, 1.0);
}`;

export async function avenueScene({ environment }: { environment: () => Texture }): Promise<StageScene> {
    const phone = innerWidth < 900, [cast, model] = await Promise.all([buildCast(environment(), { cars: 1, standing: phone ? 60 : 110, low: true, private: 60, buses: 10, edge: [LONG, 60] }), diorama('avenue')]);
    const scene = new Scene(), camera = new PerspectiveCamera(24, 1, 10, 700), rig = lights(scene, 44, [-40, 70, 26]); scene.traverse(o => { if (o instanceof Mesh) o.visible = false; });
    const [far, near] = model.parts; scene.add(far, near, cast.group);
    const sheet = document.createElement('canvas'), pen = sheet.getContext('2d')!; sheet.width = 512; sheet.height = 192; pen.fillStyle = '#000'; pen.fillRect(0, 0, 512, 192); pen.fillStyle = '#fff'; pen.font = '700 172px "IBM Plex Sans", Arial, sans-serif'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText('BUS', 256, 104); const word = new CanvasTexture(sheet); word.anisotropy = 8;
    const ground = new ShaderMaterial({ uniforms: { uHalf: { value: KERB }, uPaint: { value: 0 }, uNight: { value: 1 }, uRoad: { value: new Color() }, uLine: { value: new Color() }, uBus: { value: new Color() }, uWord: { value: word } }, vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: ROAD });
    const wide = (KERB + LANE) * 2 + .4, road = new Mesh(new PlaneGeometry(LONG * 2, wide).rotateX(-Math.PI / 2), ground), dim = new ShadowMaterial({ depthWrite: false }), catcher = new Mesh(road.geometry, dim), base = new Mesh(new BoxGeometry(LONG * 2 - .1, 1.48, KERB * 2), new MeshBasicMaterial({ toneMapped: false })); catcher.position.y = .012; catcher.receiveShadow = true; catcher.renderOrder = 1; base.position.y = -.76; scene.add(road, catcher, base);
    // The signals at the crossing.
    const metal = new MeshStandardMaterial({ roughness: .5 }), bulbs = [-1, 1].map(way => { const pole = new Mesh(new CylinderGeometry(.07, .07, 4.2, 8), metal), head = new Mesh(new BoxGeometry(.42, 1.15, .42), metal), arm = new Mesh(new BoxGeometry(.1, .1, 2.6), metal), top = new Mesh(new SphereGeometry(.2, 14, 10), new MeshBasicMaterial({ toneMapped: false })), low = new Mesh(top.geometry, new MeshBasicMaterial({ toneMapped: false })); [pole, head, arm].forEach(o => { o.castShadow = true; }); scene.add(pole, head, arm, top, low); return { way, pole, head, arm, top, low }; });

    let mode = 0, open = 0, paint = 0, clock = 0, seed = 3, list: Rider[] = []; const rnd = () => noise(seed++ * 1.71), due = { '1': 0, '-1': 1.3 }, busDue = { '1': 1, '-1': 5 };
    const lanes = () => mode === 2 ? 1 : 2, outer = () => mode === 1 ? 2 : 1;
    const green = () => clock % (GREEN + RED) < GREEN, line = (d: number) => d * CROSS - 3.4;    // where the first vehicle stops, along its own direction
    const walkers = Array.from({ length: phone ? 10 : 18 }, (_, i) => ({ x: (noise(i + 3) - .5) * 70, side: i % 2 ? 1 : -1, way: noise(i + 60) > .5 ? 1 : -1, off: 1.9 + noise(i + 90) * .8, v: .9 + noise(i + 20) * .5, kind: i, coat: Math.floor(noise(i + 7) * 4), cross: -1 }));
    const advance = (dt: number, still = false) => {
        clock += dt; const speed = 9.5;
        for (const d of [1, -1] as const) {
            const key = `${d}` as '1' | '-1'; due[key] -= dt; busDue[key] -= dt;
            const clearAt = (lane: number, need: number) => !list.some(o => o.dir === d && !o.leaving && o.lane === lane && o.s < -LONG + need);
            if (busDue[key] <= 0 && clearAt(outer(), 11)) { list.push({ dir: d, s: -LONG - 7, v: 7, bus: true, lane: outer(), z: (outer() + .5) * LANE, kind: 0, coat: Math.floor(rnd() * 99), stop: 0, size: 1, leaving: false }); busDue[key] = 8.5 + rnd() * 2; }
            else if (due[key] <= 0) { const from = mode === 2 ? 0 : rnd() < .5 ? 0 : 1, lane = [from, 1 - from].find(l => l < lanes() && clearAt(l, 4)); if (lane !== undefined) { list.push({ dir: d, s: -LONG - 3, v: 8, bus: false, lane, z: (lane + .5) * LANE, kind: Math.floor(rnd() * 2), coat: Math.floor(rnd() * 6), stop: -1, size: 1, leaving: false }); due[key] = (.6 + rnd() * .8) / ARRIVE[mode]; } }
        }
        for (const o of list) {
            let room = 60; const half = o.bus ? 6 : 2.3, stop = line(o.dir) - half + 2.4 - .6;
            for (const p of list) if (p !== o && p.dir === o.dir && !p.leaving && p.lane === o.lane && p.s > o.s) room = Math.min(room, p.s - o.s - half - (p.bus ? 6 : 2.3) - 1.1);
            if (o.s < stop + .5) { const togo = stop - o.s; if (!green() && togo > -.4 && togo > o.v * .28 - 1) room = Math.min(room, Math.max(0, togo)); }
            if (o.bus && o.stop >= 0 && o.stop < 2.2) { const togo = STOP * o.dir + (o.dir < 0 ? 0 : 3) - o.s; if (togo > -1) { room = Math.min(room, Math.max(0, togo)); if (togo < .15) o.stop += dt; } else o.stop = 9; }
            const goal = clamp(Math.sqrt(Math.max(0, room) * 6), 0, speed); o.v = goal < o.v ? Math.max(goal, o.v - 14 * dt) : Math.min(goal, o.v + 3.4 * dt); o.s += Math.min(o.v * dt, Math.max(0, room));
            o.z = still ? (o.lane + .5) * LANE : lerp(o.z, (o.lane + .5) * LANE, 1 - Math.exp(-dt * 3)); if (o.leaving) o.size = Math.max(0, o.size - dt * 2.4);
        }
        list = list.filter(o => o.s < LONG + 8 && o.size > 0);
        for (const w of walkers) {
            if (w.cross >= 0) { w.cross += dt * 1.9 / (KERB + 2); if (w.cross >= 1) { w.cross = -1; w.side *= -1; } continue; }
            w.x += w.way * w.v * dt; if (Math.abs(w.x) > LONG + 1) w.way *= -1;
            const t = clock % (GREEN + RED) - GREEN; if (t > .4 && t < 2.2 && Math.abs(w.x - CROSS) < 1.5) w.cross = 0;
        }
    };
    const change = (n: number, still: boolean) => {
        mode = n; for (const o of list) { if (o.bus) o.lane = outer(); else if (o.lane >= lanes()) o.leaving = true; } if (still) list = list.filter(o => !o.leaving);
        // A bus that moves over needs the space.
        for (const b of list) if (b.bus) for (const o of list) if (o !== b && !o.leaving && o.dir === b.dir && o.lane === b.lane && Math.abs(o.s - b.s) < (o.bus ? 12.5 : 9)) o.leaving = true;
    };
    const settle = (n: number) => { list = []; change(n, true); open = +(n === 1); paint = +(n > 0); clock = 0; seed = 9 + n * 31; for (let i = 0; i < 27 * 20; i++) advance(1 / 20, true); };
    settle(0);

    const coats = Array.from({ length: 4 }, () => new Color()), cars = Array.from({ length: 6 }, () => new Color()), yellow = new Color(), stopOn = new Color(), goOn = new Color(), off = new Color();
    return {
        scene, camera, film: true,
        update(f) {
            const pick = clamp(Math.round(f.signal.focus ?? 0), 0, 2); if (pick !== mode) { if (f.motion) change(pick, false); else settle(pick); }
            if (f.motion) { const dt = Math.min(.05, f.dt); advance(dt); open = lerp(open, +(mode === 1), 1 - Math.exp(-dt * 2.6)); paint = clamp(paint + dt * (mode ? .55 : -1.6)); }
            const half = KERB + open * LANE; far.position.z = -open * LANE; near.position.z = open * LANE; ground.uniforms.uHalf.value = half; ground.uniforms.uPaint.value = smooth(0, 1, paint); base.scale.z = half / KERB;
            cast.begin();
            for (const o of list) {
                const x = o.s * o.dir, z = (o.z + .12) * o.dir, turn = o.dir * Math.PI / 2;
                if (o.bus) { cast.bus(x, z, turn, smooth(0, 8.5, LONG - Math.abs(x)), yellow); const full = Math.min(FULL[mode], phone ? 8 : 20); for (let i = 0; i < full; i++) cast.rider((i * 7 + o.coat) % 16, coats[(i + o.coat) % 4]); }
                else cast.own(o.kind, x, z, turn, o.size * smooth(0, 4, LONG - Math.abs(x)), cars[o.coat]);
            }
            const go = green(); bulbs.forEach(b => { const x = CROSS - b.way * 3.1, z = b.way * (half + .5); b.pole.position.set(x, 2.1, z); b.arm.position.set(x, 4.15, z - b.way * 1.2); b.head.position.set(x, 3.75, z - b.way * 2.4); b.top.position.set(x - b.way * .16, 4.02, z - b.way * 2.4); b.low.position.set(x - b.way * .16, 3.46, z - b.way * 2.4); (b.top.material as MeshBasicMaterial).color.copy(go ? off : stopOn); (b.low.material as MeshBasicMaterial).color.copy(go ? goOn : off); });
            for (const w of walkers) { const z = w.cross >= 0 ? lerp(w.side, -w.side, w.cross) * (half + w.off) : w.side * (half + w.off), bob = Math.abs(Math.sin(f.t * 5 * w.v + w.kind)) * .05, heading = w.cross >= 0 ? (w.side > 0 ? Math.PI : 0) : w.way * Math.PI / 2; if (Math.abs(w.x) < LONG - .3) cast.stand(w.x, (Math.abs(z) < half ? .01 : .17) + bob, z, heading, 1.15, w.kind, coats[w.coat]); }
            for (const side of [-1, 1]) for (let i = 0; i < 3; i++) cast.stand(STOP - 1.6 + i * 1.3, .17, side * (half + 1.25 + (i % 2) * .4), side > 0 ? Math.PI : 0, 1.15, i + (side > 0 ? 1 : 0), coats[(i + side + 1) % 4]);
            cast.end();
            orbit(camera, { azimuth: -24 + clamp(f.signal.spin, -50, 50) + (f.motion ? Math.sin(f.t * .12) * 5 : 0), polar: 54, distance: 150, x: 0, y: 1, z: -1.5, aspect: f.aspect, fit: 1.3 });
        },
        rest() { settle(mode); },
        theme(dark) {
            rig.theme(dark); rig.key.intensity = dark ? 1.1 : 2.6; cast.theme(dark); void model.theme(dark).catch(() => {}); dim.opacity = dark ? .5 : .34; const u = ground.uniforms;
            u.uNight.value = +dark; u.uRoad.value.copy(display(dark ? '#3d4449' : '#7e8488')); u.uLine.value.copy(display(dark ? '#dfe7ea' : '#ffffff')); u.uBus.value.copy(display(dark ? '#b8791c' : '#e9ab3a')); (base.material as MeshBasicMaterial).color.set(dark ? '#0d1215' : '#8f979b');
            (dark ? ['#3fc4de', '#e9eef0', '#7f9df0', '#ff8f6b'] : ['#0f86a3', '#33505e', '#5470c4', '#c65436']).forEach((c, i) => coats[i].set(c)); (dark ? ['#c9d2d6', '#8d9aa1', '#4a5960', '#e8edef', '#9c3344', '#35566b'] : ['#ffffff', '#c3cacd', '#5b676d', '#e7eaeb', '#b52a3f', '#3d6b86']).forEach((c, i) => cars[i].set(c)); yellow.set(dark ? '#ffb521' : '#ffb412');
            metal.color.set(dark ? '#3b464c' : '#4b5459'); stopOn.set('#ff2f45'); goOn.set('#35e08a'); off.set(dark ? '#12181b' : '#2b3338');
        },
        dispose() { word.dispose(); model.dispose(); free(scene); },
    };
}

// How many shared cars are enough? A small street grid where people at the kerb ask for a ride. A ring on the
// pavement counts their wait; shared cars drive in, collect them and leave. Somebody whose ring runs out is turned
// down and goes red. signal.focus is the fleet: five cars, or ten. The grid explains the rule of the 2019 paper (a
// wait of twelve minutes at most); the rates beside it are the paper's own.
import { BoxGeometry, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Texture, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { StageScene } from './stage';
import { clamp, display, free, lerp, lights, noise, orbit, smooth } from './kit';
import { buildCast, diorama, SEATS, steps } from './models';

type P = [number, number];
const HALF = 23, MID = 10.5, LANE = 1.7, KERB = 4.15, BOX = 3.5, SPEED = 7.2, PATIENCE = 15, WALK = 2, FLEET = [5, 10], ASK = 1.4, CAR = 1.16, MAN = 1.5;
const right = ([x, z]: P): P => [-z, x], node = (i: number): P => [i & 1 ? MID : -MID, i & 2 ? MID : -MID];
interface Path { x: Float32Array; z: Float32Array; n: number; cross: { node: number; from: number; to: number }[]; legs: { a: P; d: P; from: number; to: number }[] }
interface Person { x: number; z: number; leg: { a: P; d: P }; along: number; born: number; kind: number; coat: number; car: Car | null; walk: number; no: number }
interface Car { path: Path; s: number; v: number; seats: (Person | null)[]; stops: { s: number; who: Person }[]; hold: number; turned: number; stuck: number; heading: number }

/** A drive through the grid, in the right-hand lane: in at one edge, through some junctions, out at another. */
function drive(from: P, nodes: number[], to: P): Path {
    const X: number[] = [], Z: number[] = [], cross: Path['cross'] = [], legs: Path['legs'] = [], C = nodes.map(node), stops = [from, ...C, to]; let s = 0;
    const put = (x: number, z: number) => { X.push(x); Z.push(z); }, dir = (a: P, b: P): P => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    let dense: P[] = [];
    for (let i = 0; i < stops.length - 1; i++) {
        const d = dir(stops[i], stops[i + 1]), r = right(d), a: P = [stops[i][0] + r[0] * LANE + (i ? d[0] * BOX : 0), stops[i][1] + r[1] * LANE + (i ? d[1] * BOX : 0)], last = i === stops.length - 2, b: P = [stops[i + 1][0] + r[0] * LANE - (last ? 0 : d[0] * BOX), stops[i + 1][1] + r[1] * LANE - (last ? 0 : d[1] * BOX)];
        const start = s, long = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < long; k += .25) dense.push([a[0] + d[0] * k, a[1] + d[1] * k]); s += long; legs.push({ a, d, from: start, to: s });
        if (last) break;
        const e = dir(stops[i + 1], stops[i + 2]), q = right(e), c: P = [stops[i + 1][0] + q[0] * LANE + e[0] * BOX, stops[i + 1][1] + q[1] * LANE + e[1] * BOX], straight = Math.abs(d[0] * e[0] + d[1] * e[1]) > .5, m: P = straight ? [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2] : d[0] ? [c[0], b[1]] : [b[0], c[1]];
        let bend = 0; const arc: P[] = []; for (let k = 0; k <= 24; k++) { const t = k / 24, u = 1 - t; arc.push([u * u * b[0] + 2 * u * t * m[0] + t * t * c[0], u * u * b[1] + 2 * u * t * m[1] + t * t * c[1]]); if (k) bend += Math.hypot(arc[k][0] - arc[k - 1][0], arc[k][1] - arc[k - 1][1]); }
        cross.push({ node: nodes[i], from: s, to: s + bend }); s += bend; dense.push(...arc);
    }
    // Even steps of a quarter metre.
    let run = 0, next = 0; for (let i = 0; i < dense.length; i++) { if (i) { const l = Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]); while (next <= run + l && l > 0) { const k = (next - run) / l; put(lerp(dense[i - 1][0], dense[i][0], k), lerp(dense[i - 1][1], dense[i][1], k)); next += .25; } run += l; } } dense = [];
    return { x: Float32Array.from(X), z: Float32Array.from(Z), n: X.length, cross, legs };
}
const OUT = HALF + 3.4;
const gates: { p: P; at: number }[] = [0, 1, 2, 3].flatMap(i => { const [x, z] = node(i); return [{ p: [Math.sign(x) * OUT, z] as P, at: i }, { p: [x, Math.sign(z) * OUT] as P, at: i }]; });
/** Every sensible drive: up to four junctions, never the same one twice, never out where it came in. */
const drives: Path[] = [];
gates.forEach(g => { const go = (list: number[]) => { const last = list[list.length - 1]; gates.forEach(o => { if (o.at === last && o !== g) drives.push(drive(g.p, list, o.p)); }); if (list.length < 3) for (const n of [last ^ 1, last ^ 2]) if (!list.includes(n)) go([...list, n]); }; go([g.at]); });

export async function gridScene({ environment }: { environment: () => Texture }): Promise<StageScene> {
    const [cast, model] = await Promise.all([buildCast(environment(), { cars: 12, standing: 40, calm: 10, plain: true, edge: [HALF, HALF] }), diorama('grid')]);
    const scene = new Scene(), camera = new PerspectiveCamera(24, 1, 10, 600), rig = lights(scene, 34, [-40, 70, 26]); scene.traverse(o => { if (o instanceof Mesh) o.visible = false; }); scene.add(...model.parts, cast.group);

    // The waiting ring: an arc that fills up, and turns from blue through amber to red.
    const RINGS = 40, state = new InstancedBufferAttribute(new Float32Array(RINGS * 2), 2).setUsage(DynamicDrawUsage), plate = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2); plate.setAttribute('aState', state);
    const dial = new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uCalm: { value: display('#000') }, uWarn: { value: display('#000') }, uOver: { value: display('#000') }, uRest: { value: 0 } }, vertexShader: 'attribute vec2 aState; varying vec2 vAt; varying vec2 vState; void main() { vAt = position.xz; vState = aState; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 uCalm; uniform vec3 uWarn; uniform vec3 uOver; uniform float uRest; varying vec2 vAt; varying vec2 vState; void main() { float r = length(vAt), w = fwidth(r), band = smoothstep(0.7 - w, 0.7 + w, r) * (1.0 - smoothstep(0.95 - w, 0.95 + w, r)); float turn = atan(vAt.x, -vAt.y) / 6.2832; turn = turn < 0.0 ? turn + 1.0 : turn; float k = vState.x, on = k >= 1.0 ? 1.0 : 1.0 - smoothstep(k - 0.004, k + 0.004, turn); vec3 c = k >= 1.0 ? uOver : mix(uCalm, uWarn, smoothstep(0.35, 0.85, k)); gl_FragColor = vec4(mix(vec3(uRest), c, on), (band * mix(0.4, 1.0, on) + (1.0 - smoothstep(0.7 - w, 0.7, r)) * 0.16 * on) * vState.y); }' });
    const rings = new InstancedMesh(plate, dial, RINGS), cross = new InstancedMesh(mergeGeometries([new BoxGeometry(.95, .24, .2).rotateZ(Math.PI / 4), new BoxGeometry(.95, .24, .2).rotateZ(-Math.PI / 4)])!, new MeshBasicMaterial({ toneMapped: false }), 12); [rings, cross].forEach((o, i) => { o.frustumCulled = false; o.instanceMatrix.setUsage(DynamicDrawUsage); o.renderOrder = i ? 9 : 4; scene.add(o); });

    // ------------------------------------------------------------ the little simulation
    let clock = 0, due = 0, idle = 0, fleet = 0, seed = 1, people: Person[] = [], cars: Car[] = []; const inside: { car: Car; way: P[] }[][] = [[], [], [], []], rnd = () => noise(seed++ * 1.37);
    const spots = [...new Map(drives.flatMap(p => p.legs.map(l => [`${l.a.map(v => v.toFixed(1))}|${l.d}`, l] as const))).values()].flatMap(l => { const long = l.to - l.from, inner = long < 15; return (inner ? [7.6] : Math.abs(l.a[0]) > HALF || Math.abs(l.a[1]) > HALF ? [7.4] : [7.4]).map(along => ({ leg: l, along })); });
    const at = (p: Path, s: number, out: Vector3) => { const f = clamp(s / .25, 0, p.n - 1.001), i = Math.floor(f), k = f - i; return out.set(lerp(p.x[i], p.x[i + 1], k), 0, lerp(p.z[i], p.z[i + 1], k)); };
    const passes = (path: Path, who: Person) => { for (const l of path.legs) if (l.d[0] === who.leg.d[0] && l.d[1] === who.leg.d[1] && Math.abs(l.a[0] - who.leg.a[0]) + Math.abs(l.a[1] - who.leg.a[1]) < .1) return l.from + who.along; return -1; };
    const taken = (c: Car) => c.seats.filter(Boolean).length + c.stops.length;
    const ask = () => {
        const free = spots.filter(s => !people.some(w => w.leg.a[0] === s.leg.a[0] && w.leg.a[1] === s.leg.a[1] && Math.abs(w.along - s.along) < 2.5)); if (!free.length) return; const s = free[Math.floor(rnd() * free.length)], r = right(s.leg.d), o = KERB - LANE;
        people.push({ leg: s.leg, along: s.along, x: s.leg.a[0] + s.leg.d[0] * s.along + r[0] * o, z: s.leg.a[1] + s.leg.d[1] * s.along + r[1] * o, born: clock, kind: seed & 3, coat: Math.floor(rnd() * 4), car: null, walk: -1, no: -1 });
    };
    const join = (c: Car, who: Person, s: number) => { who.car = c; c.stops.push({ s, who }); c.stops.sort((a, b) => a.s - b.s); };
    const car = (path: Path): Car => ({ path, s: 0, v: SPEED, seats: [null, null, null, null], stops: [], hold: 0, turned: 0, stuck: 0, heading: 0 }), rider = (c: Car): Person => ({ x: 0, z: 0, leg: c.path.legs[0], along: 0, born: 0, kind: seed & 3, coat: Math.floor(rnd() * 4), car: c, walk: 9, no: -1 });
    const send = () => {
        for (const who of people) {
            if (who.car || who.no >= 0) continue;
            let best: Car | null = null, bestS = 0; for (const c of cars) { const s = passes(c.path, who); if (s > c.s + 5 && taken(c) < 4 && (!best || s - c.s < bestS - best.s)) { best = c; bestS = s; } }
            if (best) { join(best, who, bestS); continue; }
            if (cars.length >= FLEET[fleet]) continue;
            const ways = drives.filter(p => passes(p, who) > 0 && !cars.some(c => c.s < 9 && Math.hypot(c.path.x[0] - p.x[0], c.path.z[0] - p.z[0]) < 1)); if (!ways.length) continue;
            // The way that passes most people who are waiting, and reaches this one soonest.
            const score = (p: Path) => people.reduce((n, o) => n + +(!o.car && o.no < 0 && passes(p, o) > 0) * 14, 0) - passes(p, who) * .5 - p.n * .05 + rnd() * 6; let way = ways[0], top = -1e9; for (const p of ways) { const v = score(p); if (v > top) { top = v; way = p; } }
            const c = car(way); if (rnd() < .45) c.seats[0] = rider(c); cars.push(c); join(c, who, passes(way, who));
        }
    };
    /** The rest of the fleet passes through with people already on board. */
    const roam = () => {
        const ways = drives.filter(p => p.cross.length > 1 && !cars.some(c => c.s < 9 && Math.hypot(c.path.x[0] - p.x[0], c.path.z[0] - p.z[0]) < 1)); if (!ways.length) return; const c = car(ways[Math.floor(rnd() * ways.length)]); c.seats[1] = rider(c); cars.push(c);
    };
    const a = new Vector3(), b = new Vector3(), other = new Vector3();
    const advance = (dt: number) => {
        clock += dt; due -= dt; if (due <= 0) { ask(); due = ASK * (.6 + rnd() * .8); } send(); if ((idle += dt) > 1.4) { idle = 0; if (cars.length < FLEET[fleet] * .8) roam(); }
        for (const c of cars) {
            let room = 99;
            if (c.stops.length) room = Math.min(room, c.stops[0].s - c.s);
            for (const j of c.path.cross) {   // junctions are shared only by cars whose paths do not cross
                const line = j.from - 4.6 - c.s; const list = inside[j.node], mine = list.findIndex(x => x.car === c); if (c.s > j.to + 2.4) { if (mine >= 0) list.splice(mine, 1); continue; }
                if (line < -.4) break;
                if (mine < 0 && line < 7) {   // go in when the way out is clear and nobody inside crosses this path
                    at(c.path, j.to + 2.6, a); at(c.path, j.to + 3.2, b).sub(a); if (!cars.some(o => o !== c && o.v < 2 && at(o.path, o.s, other).distanceTo(a) < 4.6 && Math.sin(o.heading) * b.x + Math.cos(o.heading) * b.z > .1)) {
                        const way: P[] = []; for (let s = j.from - 2; s <= j.to + 2.2; s += .8) { at(c.path, s, a); way.push([a.x, a.z]); }
                        if (list.every(x => x.way.every(p => way.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 2.7)))) { list.push({ car: c, way }); break; }
                    }
                }
                if (mine < 0) room = Math.min(room, line); break;
            }
            for (let look = 2; look < 13; look += 1) { at(c.path, c.s + look, a); at(c.path, c.s + look + .5, b).sub(a); for (const o of cars) { if (o === c) continue; at(o.path, o.s, other); if (other.distanceTo(a) < 1.5 && Math.sin(o.heading) * b.x + Math.cos(o.heading) * b.z > .1) room = Math.min(room, look - 6.2); } }
            const goal = c.hold > 0 ? 0 : clamp(Math.sqrt(Math.max(0, room - .05) * 7), 0, SPEED); c.v = goal < c.v ? Math.max(goal, c.v - 12 * dt) : Math.min(goal, c.v + 5 * dt); const step = Math.min(c.v * dt, Math.max(0, room)); c.s += step; c.turned += step / CAR; at(c.path, c.s, a); at(c.path, c.s + .6, b).sub(a); if (b.lengthSq() > .01) c.heading = Math.atan2(b.x, b.z);
            if (c.hold > 0) { c.hold -= dt; continue; }
            c.stuck = c.v < .2 ? c.stuck + dt : 0;
            if (c.stops.length && c.stops[0].s - c.s < .12) { const { who } = c.stops.shift()!; if (who.no < 0) { who.walk = 0; c.hold = WALK + .5; c.v = 0; const free = c.seats.findIndex(x => !x); c.seats[Math.max(0, free)] = who; } }
        }
        cars = cars.filter(c => { const done = c.s > c.path.n * .25 - .6 || c.stuck > 40; if (done) { inside.forEach((list, i) => { inside[i] = list.filter(x => x.car !== c); }); c.stops.forEach(x => { x.who.car = null; }); } return !done; });
        for (const w of people) { if (w.walk >= 0) w.walk += dt; else if (w.no >= 0) w.no += dt; else if (clock - w.born > PATIENCE) { w.no = 0; if (w.car) { w.car.stops = w.car.stops.filter(x => x.who !== w); w.car = null; } } }
        people = people.filter(w => w.walk < WALK && w.no < 3.6);
    };
    const restart = (n: number) => { fleet = n; people = []; cars = []; inside.forEach((_, i) => { inside[i] = []; }); due = 0; seed = 5 + n * 90; for (let i = 0; i < 640; i++) advance(1 / 20); };
    restart(0);

    // A few people who are only passing by, in grey and without a ring, round and round their own block.
    const small = innerWidth < 900, stroll = [[0, 0, 5.7], [0, 0, 5.7], [18.4, 0, 3.4], [0, 18.4, 3.4], [-18.4, 18.4, 3.2], [18.4, 18.4, 3.2], [-18.4, -18.4, 3.6], [18.4, -18.4, 3.6], [-18.4, 0, 3.4], [0, -18.4, 3.4]].map(([x, z, r], i) => {
        const wide = Math.abs(x) < 1 ? 5.9 : r, deep = Math.abs(z) < 1 ? 5.9 : r; return { x, z, wide, deep, at: noise(i + 4) * 40, v: (.85 + noise(i + 30) * .4) * (i % 2 ? 1 : -1), kind: i };
    });
    const round = (w: typeof stroll[0], t: number) => { const long = (w.wide + w.deep) * 4; let k = (((w.at + t * w.v) % long) + long) % long; const { wide: a, deep: d } = w; if (k < 2 * a) return [w.x - a + k, w.z - d, 1, 0]; k -= 2 * a; if (k < 2 * d) return [w.x + a, w.z - d + k, 0, 1]; k -= 2 * d; if (k < 2 * a) return [w.x + a - k, w.z + d, -1, 0]; return [w.x - a, w.z + d - k + 2 * a, 0, -1]; };

    const coats = ['#000', '#000', '#000', '#000'].map(c => new Color(c)), paint = new Color(), red = new Color(), grey = new Color(), tone = new Color(), m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), size = new Vector3();
    return {
        scene, camera, film: true, shade: { radius: 1.6, power: 1.1 },
        update(f) {
            const pick = clamp(Math.round(f.signal.focus ?? 0), 0, 1); if (pick !== fleet) { fleet = pick; if (!f.motion) restart(pick); }
            if (f.motion) advance(Math.min(.05, f.dt));
            cast.begin(f.motion ? f.t : 0); let r = 0, x = 0; const azimuth = 37 + clamp(f.signal.spin, -60, 60) + (f.motion ? Math.sin(f.t * .13) * 7 : 0);
            for (const c of cars) {
                at(c.path, c.s, a); cast.car(a.x, .01, a.z, c.heading, CAR * smooth(0, 4.2, HALF - Math.max(Math.abs(a.x), Math.abs(a.z))), paint, c.turned, false, c.hold > 0 ? smooth(WALK + .5, WALK + .15, c.hold) * smooth(0, .4, c.hold) : 0, c.hold > 0 || c.v < 1 ? 1 : 0);
                c.seats.forEach((who, i) => { if (!who) return; if (who.walk >= WALK) { cast.seat(i, who.kind, coats[who.coat]); return; }
                    // From the pavement to the open door, then ducking in to the seat.
                    const co = Math.cos(c.heading), si = Math.sin(c.heading), spot = (lx: number, lz: number): P => [a.x + (co * lx + si * lz) * CAR, a.z + (co * lz - si * lx) * CAR], door = spot(-1.12, 0), chair = spot(SEATS[i][0], SEATS[i][1] * .8), go = smooth(.3, 1.2, who.walk), get = smooth(1.15, WALK, who.walk), from: P = go < 1 ? [who.x, who.z] : door, to: P = go < 1 ? door : chair, k = go < 1 ? go : get;
                    cast.stand(lerp(from[0], to[0], k), lerp(.16, .1 * CAR, go) , lerp(from[1], to[1], k), Math.atan2(to[0] - from[0], to[1] - from[1]), lerp(MAN, CAR, Math.max(go * .6, get)), who.kind, coats[who.coat], steps((go * 1.6 + get) / 1.3), Math.min(1, who.walk * 4) * (1 - smooth(.7, 1, get)), get); });
            }
            for (const w of people) {
                if (w.walk >= 0) continue;
                const age = clock - w.born, grown = smooth(0, .5, age) * (1 - smooth(2.9, 3.6, w.no)), face = Math.atan2(-right(w.leg.d)[0], -right(w.leg.d)[1]);
                cast.stand(w.x, .16, w.z, face, MAN * grown, w.kind, tone.copy(coats[w.coat]).lerp(red, smooth(0, .25, w.no)));
                if (r < RINGS) { state.setXY(r, w.no >= 0 ? 1 : Math.min(.999, age / PATIENCE), grown); rings.setMatrixAt(r++, m.compose(size.set(w.x, .19, w.z), q.identity(), new Vector3(1.38, 1, 1.38))); }
                if (w.no >= 0 && x < 12) cross.setMatrixAt(x++, m.compose(size.set(w.x, 3.75 + Math.sin(f.t * 3) * .08, w.z), q.setFromAxisAngle(up, azimuth * Math.PI / 180), new Vector3().setScalar(smooth(0, .3, w.no) * grown * 1.05)));
            }
            for (const w of stroll) { const [px, pz, dx, dz] = round(w, f.motion ? f.t : 0), way = Math.sign(w.v); cast.walk(px, .16, pz, Math.atan2(dx * way, dz * way), MAN * .92, w.kind, grey, steps(f.t * Math.abs(w.v) / MAN / .92), 1); }
            rings.count = r; cross.count = x; rings.visible = r > 0; cross.visible = x > 0; rings.instanceMatrix.needsUpdate = cross.instanceMatrix.needsUpdate = state.needsUpdate = true; cast.end();
            orbit(camera, { azimuth, polar: 49, distance: small ? 137 : 129, x: 0, y: small ? 1.2 : -.4, z: 0, aspect: f.aspect, fit: 1.28 });
        },
        rest() { if (people.length > 14) restart(fleet); },
        theme(dark) {
            rig.theme(dark); rig.key.intensity = dark ? 1.1 : 2.6; cast.theme(dark); const fetched = model.theme(dark).catch(() => {});
            paint.set(dark ? '#e6f3f7' : '#ffffff'); (dark ? ['#3fc4de', '#f0b04a', '#e9eef0', '#7f9df0'] : ['#0f86a3', '#dd8a12', '#33505e', '#5470c4']).forEach((c, i) => coats[i].set(c)); grey.set(dark ? '#5d6b73' : '#a7b1b6'); red.set(dark ? '#ff3358' : '#d0102f'); (cross.material as MeshBasicMaterial).color.set(dark ? '#ff4668' : '#d0102f');
            const u = dial.uniforms; u.uCalm.value.copy(display(dark ? '#5fe0f5' : '#0d86a6')); u.uWarn.value.copy(display(dark ? '#ffb43c' : '#e08600')); u.uOver.value.copy(display(dark ? '#ff3d62' : '#d0102f')); u.uRest.value = dark ? .9 : .2;
            return fetched;
        },
        dispose() { model.dispose(); free(scene); },
    };
}

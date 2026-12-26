// People on the pavements and on bicycles around the shared ride: an illustration, not part of the simulation. There are
// no buses on purpose, because in this run the shared fleet carries their passengers too.
// Everybody on foot walks round a block of the drawn town, so where they are follows from the time alone. Those on
// bicycles find their own way through the streets, never in the lane that the ride drives in. One unit is 25 m.
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Quaternion, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, lerp, noise, smooth } from './kit';
import { steps, type Cast } from './models';

/** People and bicycles are as large as those who take the ride (scenes/ride.ts). */
const SIZE = .22 * 1.08, EDGE = .052, APART = 2.7, PACE = .34, RIDE = 1.35;
/** Beyond this the lightest figures do. It lies outside the view beside the car, so nobody changes there while one looks. */
const NEAR = 8.6;
type Street = [ax: number, az: number, bx: number, bz: number, lanes: number];

/** A bicycle with its lamps, and its cranks apart, so that they turn under the feet. Metres; it faces +z. The people are posed on it in scripts/living/people.py. */
export function bicycle() {
    const tone = (g: BufferGeometry, colour: string, kind: number) => { const out = g.index ? g.toNonIndexed() : g, n = out.getAttribute('position').count, c = new Color(colour).convertLinearToSRGB(), a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) a.set([c.r * 255, c.g * 255, c.b * 255, kind], i * 4); out.deleteAttribute('uv'); return out.setAttribute('aCol', new BufferAttribute(a, 4, true)); };
    const from = new Vector3(), to = new Vector3(), up = new Vector3(0, 1, 0), lay = new Quaternion(), tube = (a: number[], b: number[], r: number, colour = '#ffffff', kind = 191) => { from.set(a[0], a[1], a[2]); to.set(b[0], b[1], b[2]); const l = from.distanceTo(to), g = new CylinderGeometry(r, r, l, 6, 1); g.applyQuaternion(lay.setFromUnitVectors(up, to.sub(from).normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return tone(g, colour, kind); };
    const R = .335, back = [0, R, -.5], front = [0, R, .6], low = [0, .29, -.02], seat = [0, .86, -.2], head = [0, .82, .42], parts: BufferGeometry[] = [];
    for (const [, y, z] of [back, front]) {
        parts.push(tone(new TorusGeometry(R - .02, .021, 6, 26).rotateY(Math.PI / 2).translate(0, y, z), '#1b1d1f', 255), tone(new TorusGeometry(R - .05, .009, 4, 26).rotateY(Math.PI / 2).translate(0, y, z), '#c9ced2', 255));
        for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI; parts.push(tube([0, y - Math.sin(a) * (R - .05), z - Math.cos(a) * (R - .05)], [0, y + Math.sin(a) * (R - .05), z + Math.cos(a) * (R - .05)], .0035, '#aeb4b8', 255)); }
    }
    parts.push(tube(low, seat, .02), tube(low, head, .024), tube([0, .7, -.14], [0, .78, .41], .02));
    for (const x of [-.05, .05]) parts.push(tube([x, back[1], back[2]], low, .012), tube([x, back[1], back[2]], [0, .74, -.16], .01), tube([x, front[1], front[2]], [0, .72, .45], .014));
    parts.push(tube(head, [0, 1.02, .36], .016, '#c9ced2', 255), tube([-.27, 1.06, .34], [.27, 1.06, .34], .013, '#c9ced2', 255), tube([-.31, 1.06, .33], [-.2, 1.06, .34], .019, '#1b1d1f', 255), tube([.2, 1.06, .34], [.31, 1.06, .33], .019, '#1b1d1f', 255));
    parts.push(tube(seat, [0, .93, -.22], .014, '#c9ced2', 255), tone(new BoxGeometry(.15, .05, .24).translate(0, .945, -.23), '#22262a', 255), tone(new BoxGeometry(.05, .05, .03).translate(0, .93, .5), '#ffffff', 128), tone(new BoxGeometry(.045, .045, .025).translate(0, .72, -.33), '#ff2030', 60));
    // Mudguards and a basket.
    parts.push(tone(new TorusGeometry(R + .025, .012, 4, 12, 2.1).rotateY(Math.PI / 2).rotateX(.35).translate(0, R, -.5), '#ffffff', 191), tone(new BoxGeometry(.3, .2, .22).translate(0, .93, .62), '#7a5a3c', 255));
    const pedals = [1, -1].flatMap(x => [tube([x * .06, 0, 0], [x * .09, x * .165, 0], .011, '#8d9498', 255), tone(new BoxGeometry(.09, .02, .09).translate(x * .13, x * .165, 0), '#1b1d1f', 255)]);
    const merged = (list: BufferGeometry[]) => { const g = mergeGeometries(list)!; list.forEach(x => x.dispose()); return g; };
    return { frame: merged(parts), cranks: merged([...pedals, tone(new CylinderGeometry(.075, .075, .012, 14).rotateZ(Math.PI / 2).translate(.05, 0, 0), '#8d9498', 255)]) };
}

export function buildLife(blocks: number[][], trees: number[], streets: number[][], route: number[][]) {
    const phone = innerWidth < 900;
    // The line people walk along: a little inside the kerb of every block.
    const loops = blocks.map((list, b) => {
        const p: [number, number][] = []; for (let i = 0; i < list.length; i += 2) p.push([list[i] / 100, list[i + 1] / 100]);
        let area = 0; p.forEach(([x, z], i) => { const [u, v] = p[(i + 1) % p.length]; area += x * v - u * z; }); if (area < 0) p.reverse();
        const n = p.length, in_ = p.map(([x, z], i) => { const [ax, az] = p[(i + n - 1) % n], [bx, bz] = p[(i + 1) % n], a = Math.hypot(x - ax, z - az) || 1, c = Math.hypot(bx - x, bz - z) || 1, nx = -((z - az) / a + (bz - z) / c), nz = (x - ax) / a + (bx - x) / c, l = Math.hypot(nx, nz) || 1; return [x + nx / l * EDGE, z + nz / l * EDGE] as [number, number]; });
        const at = [0]; in_.forEach(([x, z], i) => { const [u, v] = in_[(i + 1) % n]; at.push(at[i] + Math.hypot(u - x, v - z)); });
        let mx = 0, mz = 0; in_.forEach(([x, z]) => { mx += x / n; mz += z / n; });
        return { p: in_, at, long: at[n], x: mx, z: mz, wide: Math.max(...in_.map(([x, z]) => Math.hypot(x - mx, z - mz))), people: Math.floor(at[n] / APART), seed: b * 31.7 };
    }).filter(l => l.long > 2.5);

    // Nobody walks through a tree: near one the line bends around it. Worked out when a block first comes into view.
    const TRUNK = .5, cells = new Map<string, number[]>(), STEP = .12; for (let i = 0; i < trees.length; i += 3) { const k = `${Math.round(trees[i] / 100)},${Math.round(trees[i + 1] / 100)}`, c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]); }
    const bends = new Map<number, Float32Array>(), bend = (l: typeof loops[0]) => {
        let out = bends.get(l.seed); if (out) return out; const n = Math.ceil(l.long / STEP), raw = new Float32Array(n * 2); out = new Float32Array(n * 2); let e = 0;
        for (let i = 0; i < n; i++) {
            const d = i * STEP; while (e < l.p.length - 1 && l.at[e + 1] <= d) e++; const [ax, az] = l.p[e], [bx, bz] = l.p[(e + 1) % l.p.length], k = (d - l.at[e]) / Math.max(.001, l.at[e + 1] - l.at[e]), x = lerp(ax, bx, k), z = lerp(az, bz, k), cx = Math.round(x), cz = Math.round(z);
            for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const t of cells.get(`${cx + u},${cz + v}`) ?? []) { const dx = x - trees[t] / 100, dz = z - trees[t + 1] / 100, off = Math.hypot(dx, dz) || .01, want = trees[t + 2] / 100 * TRUNK + .06; if (off < want) { raw[i * 2] += dx / off * (want - off); raw[i * 2 + 1] += dz / off * (want - off); } }
        }
        for (let i = 0; i < n; i++) for (let j = -2; j < 3; j++) for (const q of [0, 1]) out[i * 2 + q] += raw[(i + j + n) % n * 2 + q] * (3 - Math.abs(j)) / 9; bends.set(l.seed, out); return out;
    };

    // The streets as a graph, for bicycles.
    const nodes: { x: number; z: number; to: { n: number; half: number; shut: boolean }[] }[] = [], index = new Map<string, number>(), node = (x: number, z: number) => { const k = `${x},${z}`; let i = index.get(k); if (i === undefined) { i = nodes.push({ x: x / 25, z: z / 25, to: [] }) - 1; index.set(k, i); } return i; };
    const taken = new Set<string>(); for (let i = 1; i < route.length; i++) taken.add(`${node(route[i - 1][1], route[i - 1][2])},${node(route[i][1], route[i][2])}`);
    for (const [ax, az, bx, bz, lanes] of streets as Street[]) { const a = node(ax, az), b = node(bx, bz), half = (.5 + Math.min(8, lanes) * .15) / 2; if (a === b) continue; nodes[a].to.push({ n: b, half, shut: taken.has(`${a},${b}`) }); nodes[b].to.push({ n: a, half, shut: taken.has(`${b},${a}`) }); }
    const COUNT = phone ? 8 : 20, tones = Array.from({ length: 6 }, () => new Color()), paints = Array.from({ length: 5 }, () => new Color());
    const riders = Array.from({ length: COUNT }, (_, i) => ({ i, a: -1, b: -1, half: .4, k: 0, x: 0, z: 0, turn: 0, v: 1, gone: 0, grown: 0, seed: i * 17.3 }));
    type Bike = typeof riders[0];
    const roll = (r: Bike) => noise(r.seed += 1.37), spot = { x: 0, z: 0 };
    const aim = (r: Bike, k: number) => { const a = nodes[r.a], b = nodes[r.b], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, o = r.half - .085; spot.x = a.x + dx / l * k - dz / l * o; spot.z = a.z + dz / l * k + dx / l * o; return l; };
    const near: number[] = [];
    /** Starts somewhere between `from` and `to` away from what the reader looks at; those beyond that are out of sight. */
    const place = (r: Bike, at: Vector3, from: number, to: number) => {
        near.length = 0; nodes.forEach((n, i) => { const d = Math.hypot(n.x - at.x, n.z - at.z); if (d > from && d < to && n.to.some(e => !e.shut)) near.push(i); }); if (!near.length) { r.a = -1; return; }
        r.a = near[Math.floor(roll(r) * near.length)]; const ways = nodes[r.a].to.filter(e => !e.shut), e = ways[Math.floor(roll(r) * ways.length)]; r.b = e.n; r.half = e.half; const l = aim(r, 0); r.k = roll(r) * l; aim(r, r.k); r.x = spot.x; r.z = spot.z; r.turn = Math.atan2(nodes[r.b].x - nodes[r.a].x, nodes[r.b].z - nodes[r.a].z); r.grown = 0; r.v = .8 + roll(r) * .4;
    };
    const ahead = new Vector3(); let time = 0, wide = -1;
    return {
        /** Adds everybody within `reach` of `look` to the cast. `car` is where the ride is and `heading` its way; `amount` fades people in and out by size. */
        step(cast: Cast, dt: number, look: Vector3, car: Vector3, heading: number, reach: number, amount: number, scale = 1) {
            if (amount < .01) { wide = -1; return; }
            time += dt; const S = SIZE * scale, most = phone ? 90 : 240, thin = clamp(9.5 / reach, phone ? .1 : .3, 1); let c = 0;
            for (const l of loops) {
                if (Math.hypot(l.x - look.x, l.z - look.z) > reach + l.wide) continue;
                for (let i = 0; i < l.people && c < most; i++) {
                    const s = l.seed + i * 7.13, size = smooth(thin + .06, thin - .06, noise(s + 4) * .97); if (size < .05) continue;
                    const way = noise(s) > .5 ? 1 : -1, pace = PACE * (.8 + .4 * noise(s + 1)); let d = (i * APART + noise(s + 2) * APART * .8 + way * pace * time) % l.long; if (d < 0) d += l.long;
                    let lo = 0, hi = l.p.length; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (l.at[mid] <= d) lo = mid; else hi = mid; }
                    const [ax, az] = l.p[lo], [bx, bz] = l.p[(lo + 1) % l.p.length], k = (d - l.at[lo]) / Math.max(.001, l.at[lo + 1] - l.at[lo]), round = bend(l), r = d / STEP, r0 = Math.floor(r) % (round.length / 2), r1 = (r0 + 1) % (round.length / 2), x = lerp(ax, bx, k) + lerp(round[r0 * 2], round[r1 * 2], r % 1), z = lerp(az, bz, k) + lerp(round[r0 * 2 + 1], round[r1 * 2 + 1], r % 1), off = Math.hypot(x - look.x, z - look.z); if (off > reach) continue;
                    // Round a corner they turn, not jump.
                    const on = clamp(.5 + (d - l.at[lo]) / .24), [cx, cz] = l.p[(lo + l.p.length - 1) % l.p.length], [ex, ez] = l.p[(lo + 2) % l.p.length], end = clamp(.5 + (l.at[lo + 1] - d) / .24), h = [ax - cx, az - cz, bx - ax, bz - az, ex - bx, ez - bz], u = (q: number) => Math.hypot(h[q], h[q + 1]) || 1, hx = (h[0] / u(0) * (1 - on) + h[2] / u(2) + h[4] / u(4) * (1 - end)) * way, hz = (h[1] / u(0) * (1 - on) + h[3] / u(2) + h[5] / u(4) * (1 - end)) * way, kind = Math.floor(noise(s + 5) * 4);
                    cast.passer(x, .037, z, Math.atan2(hx, hz), S * size * amount * smooth(reach, reach * .86, off) * (.94 + .1 * noise(s + 6)), kind, tones[Math.floor(noise(s + 7) * 6)], steps((d * way + 1e3) / S), off > NEAR || phone); c++;
                }
            }
            const fresh = wide < 0 || Math.abs(wide - reach) > reach * .35; if (fresh) wide = reach;
            ahead.set(car.x + Math.sin(heading) * .8, 0, car.z + Math.cos(heading) * .8);
            for (const r of riders) {
                if (r.i >= (reach > 12 ? COUNT : COUNT * .3)) continue;
                const off = Math.hypot(r.x - look.x, r.z - look.z); if (fresh || r.a < 0 || off > reach * 1.12) for (let t = 0; t < 6; t++) { place(r, look, fresh ? .5 : reach * .74, reach); if (r.a < 0 || !riders.some(o => o !== r && o.a >= 0 && Math.hypot(r.x - o.x, r.z - o.z) < 1.1)) break; } if (r.a < 0) continue;
                const l = aim(r, r.k), tx = spot.x + Math.sin(r.turn) * .55, tz = spot.z + Math.cos(r.turn) * .55, close = Math.min(Math.hypot(tx - car.x, tz - car.z), Math.hypot(tx - ahead.x, tz - ahead.z)), crowded = riders.some(o => o !== r && o.a >= 0 && Math.hypot(tx - o.x, tz - o.z) < .42 && (o.i < r.i || Math.cos(o.turn - r.turn) > .5)), free = (close > .62 ? 1 : .12) * (crowded ? .25 : 1);
                r.v = lerp(r.v, free * (.85 + .35 * noise(r.i + 40)), 1 - Math.exp(-dt * 4)); r.k += r.v * RIDE * dt; r.gone += r.v * RIDE * dt; r.grown = Math.min(1, r.grown + dt * 1.6);
                if (r.k >= l) {
                    const ways = nodes[r.b].to.filter(e => !e.shut && e.n !== r.a), e = ways[Math.floor(roll(r) * ways.length)] ?? nodes[r.b].to.find(e => e.n === r.a && !e.shut); if (!e) { r.a = -1; continue; }
                    r.a = r.b; r.b = e.n; r.half = e.half; r.k -= l;
                }
                aim(r, r.k); const ox = r.x, oz = r.z, soft = 1 - Math.exp(-dt * 6.5); r.x += (spot.x - r.x) * soft; r.z += (spot.z - r.z) * soft; const mx = r.x - ox, mz = r.z - oz; let lean = 0;
                if (Math.hypot(mx, mz) > .0008) { let d = Math.atan2(mx, mz) - r.turn; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; r.turn += d * Math.min(1, dt * 9); lean = clamp(-d * .5, -.3, .3); }
                cast.bike(r.x, .006, r.z, r.turn, S * amount * r.grown * smooth(reach * 1.1, reach * .9, off), r.i % 4, tones[(r.i * 5 + 2) % 6], paints[r.i % 5], r.gone / S, lean, off > NEAR || phone);
            }
        },
        theme(dark: boolean) {
            (dark ? ['#cfd4d6', '#7d878c', '#a89c8c', '#6d6370', '#59646b', '#b9bcae'] : ['#efece5', '#7b8790', '#b3a48d', '#6f6470', '#4c5a63', '#a3a898']).forEach((c, i) => tones[i].set(c));
            (dark ? ['#e8edf0', '#8fa3a8', '#c9bda4', '#57656d', '#a7b3a6'] : ['#ffffff', '#5f747d', '#cbb994', '#39474f', '#7f9180']).forEach((c, i) => paints[i].set(c));
        },
    };
}

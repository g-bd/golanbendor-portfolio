// One shared trip through central Tel Aviv, followed from pickup to pickup and to the last drop-off.
// The route, the times and the four people are one real vehicle of the simulation (scripts/living/build-shared.py).
// Each passenger leaves a coloured line on the road for as long as they are on board, so the places where
// lines run side by side are the places where the ride is shared. One unit is 25 m.
import { BufferAttribute, BufferGeometry, Color, ConeGeometry, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Frame } from './stage';
import { clamp, display, lerp, smooth } from './kit';
import { SEATS, steps, type Cast } from './models';

interface Ride { length: number; at: [number, number]; route: [t: number, x: number, z: number][]; riders: [on: number, off: number, x: number, z: number, x2: number, z2: number][]; streets: number[][] }
/** The car is drawn about five times larger than life, just wide enough for its lane. It starts shortly before the third pickup. */
const SCALE = 25, SPEED = 30, CAR = .22, HOLD = 150, START = 575, LANE = .16;
/** One colour per passenger. */
export const RIDER_TINTS = { dark: ['#ff5c7c', '#ffb84d', '#5fd0ff', '#8be08f'], light: ['#d81f4a', '#e58a00', '#0b87a6', '#3b8f47'] };
const LINE = /* glsl */`attribute float aTime; varying float vTime; void main() { vTime = aTime; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const LINE_FRAGMENT = /* glsl */`uniform vec3 uTint; uniform float uNow; uniform float uFade; varying float vTime; void main() { if (vTime > uNow) discard; gl_FragColor = vec4(uTint, uFade * (0.62 + 0.38 * exp((vTime - uNow) / 60.0))); }`;

/** The trip as a group that any scene can hold. `at` is where its middle lies on the metropolitan map, in 250 m units. */
export async function buildRide(cast: Cast) {
    const data = await fetch('/ride.json').then(r => { if (!r.ok) throw new Error('ride'); return r.json() as Promise<Ride>; }), group = new Group();

    // The route with its corners rounded off and moved into the right-hand lane, as evenly spaced points that each know their time.
    const raw = data.route.filter((p, i, all) => !i || p[1] !== all[i - 1][1] || p[2] !== all[i - 1][2] || p[0] - all[i - 1][0] > 3), pts: { x: number; z: number; t: number }[] = [];
    for (let i = 0; i < raw.length - 1; i++) { const [t, x, z] = raw[i], [t2, x2, z2] = raw[i + 1], n = Math.max(1, Math.round(Math.hypot(x2 - x, z2 - z) / 3)); for (let k = 0; k < n; k++) pts.push({ x: lerp(x, x2, k / n) / SCALE, z: lerp(z, z2, k / n) / SCALE, t: lerp(t, t2, k / n) }); }
    const end = raw[raw.length - 1]; pts.push({ x: end[1] / SCALE, z: end[2] / SCALE, t: end[0] });
    const sides = () => pts.map((_, i) => { const a = pts[Math.max(0, i - 6)], b = pts[Math.min(pts.length - 1, i + 6)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; }); let side = sides(); pts.forEach((p, i) => { p.x += side[i][0] * LANE; p.z += side[i][1] * LANE; });
    // Where the trip doubles back, the car turns round to the left in a half circle instead of on the spot, and has done so before anyone gets in.
    for (let i = 1; i < raw.length - 1; i++) {
        const [t, x, z] = raw[i], ax = x - raw[i - 1][1], az = z - raw[i - 1][2], bx = raw[i + 1][1] - x, bz = raw[i + 1][2] - z, la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1; if ((ax * bx + az * bz) / la / lb > -.9) continue;
        const dx = ax / la, dz = az / la, from = pts.findIndex(p => p.t > t - 14), to = pts.findIndex(p => p.t > t), arc: typeof pts = []; for (let k = 0; k <= 42; k++) { const a = k / 42 * Math.PI, c = Math.cos(a) * LANE, s = Math.sin(a) * LANE * 1.15; arc.push({ x: x / SCALE - dz * c + dx * s, z: z / SCALE + dx * c + dz * s, t: t - 14 + k / 42 * 9 }); } arc.push({ ...arc[42], t });
        // Beside the corner the lanes were still bending round it: put them straight.
        for (let k = Math.max(0, from - 12); k < Math.min(pts.length, to + 12); k++) { const p = pts[k], sign = p.t < t ? 1 : -1, along = Math.min(0, (p.x - x / SCALE) * dx + (p.z - z / SCALE) * dz); p.x = x / SCALE + dx * along - dz * LANE * sign; p.z = z / SCALE + dz * along + dx * LANE * sign; }
        pts.splice(from, to - from, ...arc); break;
    }
    for (let pass = 0; pass < 16; pass++) { const old = pts.map(p => ({ ...p })); for (let i = 1; i < pts.length - 1; i++) { pts[i].x = (old[i - 1].x + old[i].x * 2 + old[i + 1].x) / 4; pts[i].z = (old[i - 1].z + old[i].z * 2 + old[i + 1].z) / 4; } }
    side = sides();
    const index = (t: number) => { let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid].t <= t) lo = mid; else hi = mid; } return lo; };
    const where = (t: number, out: Vector3) => { const i = index(t), a = pts[i], b = pts[i + 1] ?? a, k = clamp((t - a.t) / Math.max(.01, b.t - a.t)); return out.set(lerp(a.x, b.x, k), 0, lerp(a.z, b.z, k)); };
    /** The pavement beside the car at a moment of the trip. */
    const kerb = (t: number) => { const i = index(t), p = where(t, new Vector3()), [x, z] = side[i]; return p.set(p.x + x * .36, .035, p.z + z * .36); };

    const now = { value: 0 }, fade = { value: 1 }, marker = mergeGeometries([new SphereGeometry(.3, 20, 14).translate(0, .82, 0).toNonIndexed(), new ConeGeometry(.262, .66, 20, 1, true).rotateX(Math.PI).translate(0, .37, 0).toNonIndexed()])!;
    const riders = data.riders.map(([on, off], i) => {
        const tint = { value: display('#000') }, coat = new Color(), paint = new MeshStandardMaterial({ roughness: .35 }), flat = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
        const ring = new Mesh(new RingGeometry(.09, .11, 48), flat), pin = new Mesh(marker, paint); ring.rotation.x = -Math.PI / 2; ring.position.copy(kerb(on)); ring.position.y += .015; ring.renderOrder = 4; pin.castShadow = true;
        // The line this person leaves on the road, in a strip of its own.
        const part = pts.filter(p => p.t >= on && p.t <= off), xyz: number[] = [], time: number[] = [], order: number[] = [], lane = (i - 1.5) * .07;
        let nx = 0, nz = 0; part.forEach((p, k) => { const a = part[Math.max(0, k - 2)], b = part[Math.min(part.length - 1, k + 2)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l > .01) { nx = -dz / l; nz = dx / l; } for (const o of [lane - .03, lane + .03]) { xyz.push(p.x + nx * o, (.01 + i * .0015), p.z + nz * o); time.push(p.t); } if (k) { const v = k * 2; order.push(v - 2, v - 1, v, v, v - 1, v + 1); } });
        const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3)).setAttribute('aTime', new BufferAttribute(new Float32Array(time), 1)); g.setIndex(order);
        const line = new Mesh(g, new ShaderMaterial({ vertexShader: LINE, fragmentShader: LINE_FRAGMENT, transparent: true, depthWrite: false, side: 2, uniforms: { uTint: tint, uNow: now, uFade: fade } })); line.frustumCulled = false; line.renderOrder = 2;
        group.add(ring, pin, line);
        return { on, off, from: kerb(on), to: kerb(Math.min(off, data.length - 1)), tint, coat, paint, flat, ring, pin, line };
    });
    const pos = new Vector3(), ahead = new Vector3(), look = new Vector3(), before = new Vector3(), spot = new Vector3(), paint = new Color(), state = [0, 0, 0, 0]; let clock = START, heading = 0, turned = 0, first = true;
    return {
        group, at: data.at, streets: data.streets, route: data.route as number[][], heading: () => heading, look, at3: pos, state, reset: () => { first = true; },
        /** Moves the trip on and adds its car and people to the cast. `size` enlarges them, `lines` fades the lines. */
        step(f: Frame, size = 1, lines = 1) {
            // Time slows down around every pickup and drop-off, so they can be watched.
            let near = 1; riders.forEach(r => { for (const e of [r.on, r.off]) near = Math.min(near, smooth(6, 46, Math.abs(clock - e - 4))); });
            const total = data.length + HOLD; clock = f.motion ? clock + f.dt * SPEED * lerp(.2, 1, near) : 830; if (clock > total) { clock = 0; first = true; }
            const t = Math.min(clock, data.length), big = CAR * size; now.value = t; fade.value = (f.motion ? smooth(total, total - 50, clock) : 1) * lines;
            before.copy(pos); where(t, pos); where(Math.min(data.length, t + 5), ahead); const dx = ahead.x - pos.x, dz = ahead.z - pos.z;
            if (Math.hypot(dx, dz) > .03) { const turn = Math.atan2(dx, dz); if (first) heading = turn; else { let d = turn - heading; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; heading += d * Math.min(1, f.dt * 7); } }
            if (!first) turned += pos.distanceTo(before) / CAR;
            if (first || !f.motion) look.copy(pos); else look.lerp(pos, 1 - Math.exp(-f.dt * 7));
            let open = 0; riders.forEach(r => { const on = t - r.on, off = r.off >= data.length - 1 ? clock - data.length : t - r.off; open = Math.max(open, smooth(-1.5, 2, on) * smooth(20, 16, on), smooth(-.5, 2.5, off) * smooth(17, 13, off)); });
            cast.car(pos.x, .005, pos.z, heading, big, paint, turned, false, open, open > 0 ? 1 : 0);
            const c = Math.cos(heading), s = Math.sin(heading);
            riders.forEach((r, i) => {
                // Calling from the pavement, walking to the door, sitting, stepping out at the destination.
                const last = r.off >= data.length - 1, on = t - r.on, off = last ? clock - data.length : t - r.off, walk = smooth(1, 9, on), get = smooth(8.5, 15, on), sit = +(on >= 15 && off < 2), rise = smooth(2, 8, off), out = smooth(7.5, 19, off), seen = smooth(r.on - 260, r.on - 215, i ? t : t + 300) * smooth(total, total - 40, clock);
                state[i] = off > 4 ? 2 : on > 9 ? 1 : 0;
                cast.seat(i, i, r.coat, sit);
                const [sx, sz] = SEATS[i], place = (lx: number, lz: number) => [pos.x + (c * lx + s * lz) * big, pos.z + (c * lz - s * lx) * big], [dx2, dz2] = place(-1.14, 0), [cx, cz] = place(sx, sz * .8), door = spot.set(dx2, .02, dz2);
                if (on < 15) { const ax = walk < 1 ? r.from.x : door.x, az = walk < 1 ? r.from.z : door.z, bx = walk < 1 ? door.x : cx, bz = walk < 1 ? door.z : cz, k = walk < 1 ? walk : get, far = Math.hypot(door.x - r.from.x, door.z - r.from.z) * walk + big * get;
                    cast[on > .5 ? 'walk' : 'stand'](lerp(ax, bx, k), lerp(r.from.y, .005 + .1 * big, walk), lerp(az, bz, k), Math.atan2(bx - ax, bz - az), CAR * lerp(1.12, 1, get) * size * seen, i, r.coat, steps(far / (CAR * size)), smooth(.4, 1.6, on) * smooth(1, .75, get), smooth(.1, .85, get)); }
                else if (off >= 2) { const inside = rise < 1, ax = inside ? cx : door.x, az = inside ? cz : door.z, bx = inside ? door.x : r.to.x, bz = inside ? door.z : r.to.z, k = inside ? rise : out;
                    cast.walk(lerp(ax, bx, k), lerp(.005 + .1 * big, r.to.y, out), lerp(az, bz, k), Math.atan2(bx - ax, bz - az), CAR * lerp(1, 1.12, out) * size * smooth(total, total - 40, clock) * (last ? 1 : 1 - smooth(120, 160, off)), i, r.coat, steps((big * rise + Math.hypot(r.to.x - door.x, r.to.z - door.z) * out) / (CAR * size)), smooth(2, 3, off) * smooth(1, .85, out), 1 - smooth(.1, .8, rise)); }
                const pulse = f.motion ? (f.t * .7 + i * .3) % 1 : .4; r.ring.scale.setScalar(size * (1 + pulse * 1.9)); r.flat.opacity = seen * (1 - walk) * (1 - pulse) * lines; r.ring.visible = r.flat.opacity > .01;
                const shown = sit * lines * smooth(1.35, 1.1, size); r.pin.position.set(r.to.x, .05 + (f.motion ? Math.sin(f.t * 2.2 + i) * .03 : 0) * size, r.to.z); r.pin.scale.setScalar(Math.max(.001, shown * size * .42)); r.pin.visible = shown > .01;
            });
            first = false;
        },
        theme(dark: boolean) {
            paint.set(dark ? '#16b4d2' : '#cf1638');
            RIDER_TINTS[dark ? 'dark' : 'light'].forEach((tint, i) => { const r = riders[i]; if (!r) return; r.tint.value.copy(display(tint)); r.coat.set(tint); r.paint.color.set(tint); r.paint.emissive.set(tint); r.paint.emissiveIntensity = dark ? .5 : .12; r.flat.color.set(tint); });
        },
    };
}

/** From the ground to the light, and the two directions of its shadow picture. */
const SUN = new Vector3(-34, 50, 62), ACROSS = new Vector3(0, 1, 0).cross(SUN).normalize(), ALONG = SUN.clone().normalize().cross(ACROSS), held = new Vector3();
/** Keeps the key light, and so the shadow it casts, over the car. `reach` is how far around it shadows are drawn. */
export function follow(key: DirectionalLight, look: Vector3, reach: number) {
    // It moves by whole points of the shadow picture, or the edges of every shadow would shiver while the car drives.
    const dot = reach * 2 / key.shadow.mapSize.x, snap = (v: Vector3) => { const d = look.dot(v); held.addScaledVector(v, Math.round(d / dot) * dot - d); }; held.copy(look); snap(ACROSS); snap(ALONG);
    key.position.copy(held).add(SUN); key.target.position.copy(held); key.target.updateMatrixWorld();
    const c = key.shadow.camera; if (Math.abs(c.right - reach) / reach > .02) { Object.assign(c, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 84 + reach * 1.5 }); c.updateProjectionMatrix(); key.shadow.normalBias = Math.max(.018, reach * .0022); key.shadow.bias = -.0002; }
}

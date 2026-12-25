// One shared trip through central Tel Aviv, followed from pickup to pickup and to the last drop-off.
// The route, the times and the four people are one real vehicle of the simulation (scripts/living/build-shared.py).
// Each passenger leaves a coloured line on the road for as long as they are on board, so the places where
// lines run side by side are the places where the ride is shared. One unit is 25 m.
import { BufferAttribute, BufferGeometry, Color, ConeGeometry, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Frame } from './stage';
import { clamp, display, lerp, smooth } from './kit';
import type { Cast } from './models';

interface Ride { length: number; at: [number, number]; route: [t: number, x: number, z: number][]; riders: [on: number, off: number, x: number, z: number, x2: number, z2: number][] }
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
    for (let i = 0; i < raw.length - 1; i++) { const [t, x, z] = raw[i], [t2, x2, z2] = raw[i + 1], n = Math.max(1, Math.round(Math.hypot(x2 - x, z2 - z) / 9)); for (let k = 0; k < n; k++) pts.push({ x: lerp(x, x2, k / n) / SCALE, z: lerp(z, z2, k / n) / SCALE, t: lerp(t, t2, k / n) }); }
    const end = raw[raw.length - 1]; pts.push({ x: end[1] / SCALE, z: end[2] / SCALE, t: end[0] });
    const side = pts.map((_, i) => { const a = pts[Math.max(0, i - 3)], b = pts[Math.min(pts.length - 1, i + 3)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; }); pts.forEach((p, i) => { p.x += side[i][0] * LANE; p.z += side[i][1] * LANE; });
    for (let pass = 0; pass < 4; pass++) { const old = pts.map(p => ({ ...p })); for (let i = 1; i < pts.length - 1; i++) { pts[i].x = (old[i - 1].x + old[i].x * 2 + old[i + 1].x) / 4; pts[i].z = (old[i - 1].z + old[i].z * 2 + old[i + 1].z) / 4; } }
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
        part.forEach((p, k) => { const a = part[Math.max(0, k - 1)], b = part[Math.min(part.length - 1, k + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; for (const o of [lane - .03, lane + .03]) { xyz.push(p.x + nx * o, (.01 + i * .0015), p.z + nz * o); time.push(p.t); } if (k) { const v = k * 2; order.push(v - 2, v - 1, v, v, v - 1, v + 1); } });
        const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3)).setAttribute('aTime', new BufferAttribute(new Float32Array(time), 1)); g.setIndex(order);
        const line = new Mesh(g, new ShaderMaterial({ vertexShader: LINE, fragmentShader: LINE_FRAGMENT, transparent: true, depthWrite: false, side: 2, uniforms: { uTint: tint, uNow: now, uFade: fade } })); line.frustumCulled = false; line.renderOrder = 2;
        group.add(ring, pin, line);
        return { on, off, from: kerb(on), to: kerb(Math.min(off, data.length - 1)), tint, coat, paint, flat, ring, pin, line };
    });
    const pos = new Vector3(), ahead = new Vector3(), look = new Vector3(), before = new Vector3(), spot = new Vector3(), paint = new Color(), state = [0, 0, 0, 0]; let clock = START, heading = 0, turned = 0, first = true;
    return {
        group, at: data.at, look, at3: pos, state, reset: () => { first = true; },
        /** Moves the trip on and adds its car and people to the cast. `size` enlarges them, `lines` fades the lines. */
        step(f: Frame, size = 1, lines = 1) {
            // Time slows down around every pickup and drop-off, so they can be watched.
            let near = 1; riders.forEach(r => { for (const e of [r.on, r.off]) near = Math.min(near, smooth(6, 46, Math.abs(clock - e - 4))); });
            const total = data.length + HOLD; clock = f.motion ? clock + f.dt * SPEED * lerp(.3, 1, near) : 830; if (clock > total) { clock = 0; first = true; }
            const t = Math.min(clock, data.length), big = CAR * size; now.value = t; fade.value = (f.motion ? smooth(total, total - 50, clock) : 1) * lines;
            before.copy(pos); where(t, pos); where(Math.min(data.length, t + 5), ahead); const dx = ahead.x - pos.x, dz = ahead.z - pos.z;
            if (Math.hypot(dx, dz) > .03) { const turn = Math.atan2(dx, dz); if (first) heading = turn; else { let d = turn - heading; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; heading += d * Math.min(1, f.dt * 7); } }
            if (!first) turned += pos.distanceTo(before) / CAR;
            if (first || !f.motion) look.copy(pos); else look.lerp(pos, 1 - Math.exp(-f.dt * 7));
            cast.car(pos.x, .005, pos.z, heading, big, paint, turned);
            const c = Math.cos(heading), s = Math.sin(heading);
            riders.forEach((r, i) => {
                // Calling from the pavement, walking to the door, sitting, stepping out at the destination.
                const last = r.off >= data.length - 1, on = t - r.on, off = last ? clock - data.length : t - r.off, walk = smooth(-2, 13, on), sit = smooth(9, 20, on) * (1 - smooth(0, 9, off)), out = smooth(4, 20, off), seen = smooth(r.on - 260, r.on - 215, i ? t : t + 300) * smooth(total, total - 40, clock);
                state[i] = off > 4 ? 2 : on > 9 ? 1 : 0;
                cast.seat(i, i, r.coat, sit);
                const door = spot.set(pos.x - c * big * .95, .02, pos.z + s * big * .95);
                if (on < 15) cast.stand(lerp(r.from.x, door.x, walk), lerp(r.from.y, .02, walk), lerp(r.from.z, door.z, walk), Math.atan2(door.x - r.from.x, door.z - r.from.z), CAR * 1.12 * size * seen * (1 - smooth(9, 15, on)), i, r.coat);
                else if (off > 0) cast.stand(lerp(door.x, r.to.x, out), lerp(.02, r.to.y, out), lerp(door.z, r.to.z, out), heading - Math.PI / 2, CAR * 1.12 * size * smooth(1, 7, off) * smooth(total, total - 40, clock) * (last ? 1 : 1 - smooth(120, 160, off)), i, r.coat);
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

/** Keeps the key light, and so the shadow it casts, over the car. `reach` is how far around it shadows are drawn. */
export function follow(key: DirectionalLight, look: Vector3, reach: number) {
    key.position.set(look.x - 40, 70, look.z + 26); key.target.position.copy(look); key.target.updateMatrixWorld();
    const c = key.shadow.camera; if (Math.abs(c.right - reach) / reach > .02) { Object.assign(c, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 84 + reach * 1.5 }); c.updateProjectionMatrix(); key.shadow.normalBias = Math.max(.018, reach * .0022); key.shadow.bias = -.0002; }
}

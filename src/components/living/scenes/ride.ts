// One shared trip through central Tel Aviv, followed from the first pickup to the last drop-off.
// The route, the times and the four people are one real vehicle of the simulation
// (scripts/living/build-shared.py). The car and the passengers are drawn far larger than life.
// Each passenger leaves a coloured line on the road for as long as they are on board, so the
// places where lines run side by side are the places where the ride is shared.
import { BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, ConeGeometry, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, RingGeometry, ShaderMaterial, SphereGeometry, Texture, Vector3 } from 'three';
import type { Frame } from './stage';
import { clamp, display, lerp, smooth } from './kit';
import { buildCar } from './car';

interface Ride { length: number; at: [number, number]; route: [t: number, x: number, z: number][]; riders: [on: number, off: number, x: number, z: number, x2: number, z2: number][]; streets: [number, number, number, number, number][] }
const SCALE = 25, SPEED = 46, CAR = 1.9, HOLD = 170;
/** One colour per passenger. */
export const RIDER_TINTS = { dark: ['#ff5c7c', '#ffb84d', '#f3f8f8', '#86e08c'], light: ['#0b87a6', '#e08a00', '#12303d', '#3b8f47'] };
const LINE = /* glsl */`attribute float aTime; varying float vTime; void main() { vTime = aTime; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const LINE_FRAGMENT = /* glsl */`uniform vec3 uTint; uniform float uNow; uniform float uFade; varying float vTime; void main() { if (vTime > uNow) discard; gl_FragColor = vec4(uTint, uFade * (0.72 + 0.28 * exp((vTime - uNow) / 60.0))); }`;

/** The trip as a group that any scene can hold. One unit is 25 m; `at` is where its middle lies on the metropolitan map, in 250 m units. */
export async function buildRide(environment: () => Texture) {
    const [data, car] = await Promise.all([fetch('/ride.json').then(r => { if (!r.ok) throw new Error('ride'); return r.json() as Promise<Ride>; }), buildCar(environment())]);
    const scene = new Group(), at = new Vector3(), size = new Vector3(), q = new Quaternion(), up = new Vector3(0, 1, 0), m = new Matrix4();
    const asphalt = new MeshStandardMaterial({ roughness: .85, transparent: true }), streets = new InstancedMesh(new BoxGeometry(1, .16, 1), asphalt, data.streets.length); streets.receiveShadow = true; streets.frustumCulled = false; scene.add(streets);
    data.streets.forEach(([x, z, x2, z2, lanes], i) => { const dx = (x2 - x) / SCALE, dz = (z2 - z) / SCALE, l = Math.hypot(dx, dz), w = .8 + Math.min(8, lanes) * .34; q.setFromAxisAngle(up, -Math.atan2(dz, dx)); streets.setMatrixAt(i, m.compose(at.set((x + x2) / 2 / SCALE, -.08 - (i % 5) * .004, (z + z2) / 2 / SCALE), q, size.set(l + w * .8, 1, w))); });

    // The route with its corners rounded off, as evenly spaced points that each know their time.
    const raw = data.route.filter((p, i, all) => !i || p[1] !== all[i - 1][1] || p[2] !== all[i - 1][2] || p[0] - all[i - 1][0] > 3), pts: { x: number; z: number; t: number }[] = [];
    for (let i = 0; i < raw.length - 1; i++) { const [t, x, z] = raw[i], [t2, x2, z2] = raw[i + 1], n = Math.max(1, Math.round(Math.hypot(x2 - x, z2 - z) / 12)); for (let k = 0; k < n; k++) pts.push({ x: lerp(x, x2, k / n) / SCALE, z: lerp(z, z2, k / n) / SCALE, t: lerp(t, t2, k / n) }); }
    const end = raw[raw.length - 1]; pts.push({ x: end[1] / SCALE, z: end[2] / SCALE, t: end[0] });
    for (let pass = 0; pass < 3; pass++) { const old = pts.map(p => ({ ...p })); for (let i = 1; i < pts.length - 1; i++) { pts[i].x = (old[i - 1].x + old[i].x * 2 + old[i + 1].x) / 4; pts[i].z = (old[i - 1].z + old[i].z * 2 + old[i + 1].z) / 4; } }
    const where = (t: number, out: Vector3) => { let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid].t <= t) lo = mid; else hi = mid; } const a = pts[lo], b = pts[hi], k = clamp((t - a.t) / Math.max(.01, b.t - a.t)); return out.set(lerp(a.x, b.x, k), 0, lerp(a.z, b.z, k)); };

    const now = { value: 0 }, fade = { value: 1 };
    const riders = data.riders.map(([on, off, x, z, x2, z2], i) => {
        const tint = { value: display('#000') }, paint = new MeshStandardMaterial({ roughness: .35 }), flat = new MeshBasicMaterial({ transparent: true, depthWrite: false });
        const person = new Group(), body = new Mesh(new CapsuleGeometry(.52, 1.25, 6, 18), paint), head = new Mesh(new SphereGeometry(.56, 20, 14), paint); body.position.y = 1.15; head.position.y = 2.75; body.castShadow = head.castShadow = true; person.add(body, head);
        const ring = new Mesh(new RingGeometry(.82, 1, 48), flat), flag = new Mesh(new ConeGeometry(.75, 1.7, 4), paint); ring.rotation.x = -Math.PI / 2; ring.position.set(x / SCALE, .1, z / SCALE); flag.rotation.x = Math.PI; flag.castShadow = true;
        // The line this person leaves on the road, in a lane of its own.
        const part = pts.filter(p => p.t >= on && p.t <= off), xyz: number[] = [], time: number[] = [], index: number[] = [], lane = (i - 1.5) * .62;
        part.forEach((p, k) => { const a = part[Math.max(0, k - 1)], b = part[Math.min(part.length - 1, k + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; for (const o of [lane - .27, lane + .27]) { xyz.push(p.x + nx * o, .06 + i * .012, p.z + nz * o); time.push(p.t); } if (k) { const v = k * 2; index.push(v - 2, v - 1, v, v, v - 1, v + 1); } });
        const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3)).setAttribute('aTime', new BufferAttribute(new Float32Array(time), 1)); g.setIndex(index);
        const line = new Mesh(g, new ShaderMaterial({ vertexShader: LINE, fragmentShader: LINE_FRAGMENT, transparent: true, depthWrite: false, side: 2, uniforms: { uTint: tint, uNow: now, uFade: fade } })); line.frustumCulled = false; line.renderOrder = 2 + i;
        scene.add(person, ring, flag, line);
        return { on, off, from: new Vector3(x / SCALE, 0, z / SCALE), to: new Vector3(x2 / SCALE, 0, z2 / SCALE), tint, paint, flat, person, ring, flag };
    });
    scene.add(car.car); car.lights(1);
    const pos = new Vector3(), ahead = new Vector3(), look = new Vector3(), seat = new Vector3(), before = new Vector3(); let clock = 0, heading = 0, first = true, dark = true;
    return {
        group: scene, at: data.at, look, reset: () => { first = true; },
        /** Moves the trip on. `size` enlarges the car and its passengers, `streets` fades the streets. Returns how far the trip is over (0…1). */
        step(f: Frame, size = 1, streetsShown = 1) {
            const total = data.length + HOLD; clock = f.motion ? clock + f.dt * SPEED : data.length * .5; if (clock > total) { clock -= total; first = true; }
            const t = Math.min(clock, data.length), big = CAR * size; now.value = t; fade.value = (f.motion ? smooth(total, total - 60, clock) : 1); asphalt.opacity = streetsShown; streets.visible = streetsShown > .01;
            before.copy(pos); where(t, pos); where(Math.min(data.length, t + 7), ahead); const dx = ahead.x - pos.x, dz = ahead.z - pos.z;
            if (Math.hypot(dx, dz) > .05) { const turn = Math.atan2(dx, dz); if (first) heading = turn; else { let d = turn - heading; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; heading += d * Math.min(1, f.dt * 7); } }
            car.car.position.copy(pos); car.car.rotation.y = heading; car.car.scale.setScalar(big); car.roll(first ? 0 : pos.distanceTo(before) / CAR); car.beam.visible = dark;
            if (first || !f.motion) look.copy(pos); else look.lerp(pos, 1 - Math.exp(-f.dt * 3.2));
            const c = Math.cos(heading), s = Math.sin(heading);
            riders.forEach((r, i) => {
                // Waiting at the corner, hopping onto the roof, riding, hopping off at the destination.
                const side = i % 2 ? .5 : -.5, along = i < 2 ? .28 : -.95; seat.set(pos.x + (side * c + along * s) * big, 1.42 * big, pos.z + (-side * s + along * c) * big);
                const board = smooth(r.on - 4, r.on + 26, t), alight = r.off >= data.length ? smooth(data.length, data.length + 40, clock) : smooth(r.off, r.off + 30, t), wait = smooth(r.on - 300, r.on - 220, t + (i ? 0 : 300)), hop = Math.sin(Math.PI * board) + Math.sin(Math.PI * alight), riding = board * (1 - alight);
                r.person.position.lerpVectors(r.from, seat, board).lerp(r.to, alight); r.person.position.y += hop * 3.2 * size + (f.motion && board === 0 ? Math.abs(Math.sin(f.t * 3 + i)) * .35 : 0);
                r.person.scale.setScalar(Math.max(.001, size * wait * lerp(1.55, .92, riding) * (1 - smooth(r.off + 150, r.off + 230, clock)) * fade.value)); r.person.rotation.y = heading;
                const calling = wait * (1 - board), pulse = f.motion ? (f.t * .7 + i * .3) % 1 : .4; r.ring.scale.setScalar(size * (1 + pulse * 3.2)); r.flat.opacity = calling * (1 - pulse) * .9; r.ring.visible = calling > .01;
                r.flag.position.set(r.to.x, (3.4 + (f.motion ? Math.sin(f.t * 2.2 + i) * .25 : 0) + alight * 2.4) * size, r.to.z); r.flag.scale.setScalar(Math.max(.001, size * board * fade.value)); r.flag.rotation.y = f.t * .9;
            });
            first = false; return smooth(data.length - 40, data.length + 60, clock) * +f.motion;
        },
        theme(isDark: boolean) {
            dark = isDark; car.theme(dark); asphalt.color.set(dark ? '#3a3f42' : '#b3c3cb');
            RIDER_TINTS[dark ? 'dark' : 'light'].forEach((tint, i) => { const r = riders[i]; if (!r) return; r.tint.value.copy(display(tint)); r.paint.color.set(tint); r.paint.emissive.set(tint); r.paint.emissiveIntensity = dark ? .45 : .12; r.flat.color.set(tint); });
        },
        dispose: () => car.dispose(),
    };
}

/** Keeps the key light, and so the shadow it casts, over the car. */
export function follow(key: DirectionalLight, look: Vector3) { key.position.set(look.x - 40, 70, look.z + 26); key.target.position.copy(look); key.target.updateMatrixWorld(); }

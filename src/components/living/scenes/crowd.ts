// How many shared cars are enough? A hundred requests for a ride, as a hundred people on a square, while a convoy
// circles them: one car for every 5,000 in the fleet. The people left standing in red are the requests the paper
// found were turned down: 6% with 50,000 cars, 1.66% (drawn as two) with 100,000. signal.focus is the fleet size.
// The square and the convoy are drawn for the explanation; the two rates are the paper's.
import { CapsuleGeometry, Color, CylinderGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Quaternion, RingGeometry, Scene, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { StageScene } from './stage';
import { clamp, free, lerp, lights, noise, orbit, smooth } from './kit';
import { smallCar } from './fleet';

const SIDE = 10, GAP = 3.1, RING = 25.5, LEFT = [6, 2], CARS = [10, 20];
export async function crowdScene(): Promise<StageScene> {
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 600), rig = lights(scene, 36, [-34, 60, 22]);
    const person = mergeGeometries([new CapsuleGeometry(.52, 1.25, 4, 14).translate(0, 1.15, 0), new SphereGeometry(.56, 16, 10).translate(0, 2.75, 0)]), skin = new MeshStandardMaterial({ roughness: .4 }), people = new InstancedMesh(person, skin, SIDE * SIDE);
    const paint = new MeshStandardMaterial({ roughness: .35 }), glass = new MeshStandardMaterial({ roughness: .25 }), cars = new InstancedMesh(smallCar(), [paint, glass], CARS[1]), tar = new MeshStandardMaterial({ roughness: .85 }), stone = new MeshStandardMaterial({ roughness: .9 });
    const road = new Mesh(new RingGeometry(RING - 2.3, RING + 2.3, 96), tar), square = new Mesh(new CylinderGeometry(RING - 2.9, RING - 2.9, .5, 96), stone), halo = new InstancedMesh(new RingGeometry(1, 1.22, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), LEFT[0]);
    road.rotation.x = -Math.PI / 2; road.position.y = .02; square.position.y = -.05; road.receiveShadow = square.receiveShadow = people.receiveShadow = true; people.castShadow = cars.castShadow = true;
    [people, cars, halo].forEach(o => { o.frustumCulled = false; o.instanceMatrix.setUsage(DynamicDrawUsage); }); people.setColorAt(0, new Color()); scene.add(road, square, people, cars, halo);
    // Who is turned down: scattered over the square, and the two of the larger fleet are among the six.
    const missed = [34, 67, 12, 58, 81, 26], rank = Array.from({ length: SIDE * SIDE }, (_, i) => missed.indexOf(i)), served = new Float32Array(SIDE * SIDE), kept = new Float32Array(CARS[1]);
    const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), at = new Vector3(), size = new Vector3(), tone = new Color(), yes = new Color(), no = new Color(), idle = new Color();
    let since = 0, before = -1, spin = 0;
    return {
        scene, camera, film: true,
        update(f) {
            const pick = clamp(Math.round(f.signal.focus ?? 0), 0, 1); if (pick !== before) { since = 0; before = pick; } since = f.motion ? since + f.dt : 60; spin += f.dt * .16;
            // The convoy passes round the square and the people it reaches light up.
            for (let i = 0; i < SIDE * SIDE; i++) {
                const x = (i % SIDE - 4.5) * GAP, z = (Math.floor(i / SIDE) - 4.5) * GAP, out = rank[i] >= 0 && rank[i] < LEFT[pick], turn = (Math.atan2(z, x) / (Math.PI * 2) + 1) % 1, reach = smooth(turn * 1.7 + .3, turn * 1.7 + .8, since), hop = !out ? Math.sin(Math.PI * smooth(turn * 1.7 + .3, turn * 1.7 + 1, since)) : 0;
                served[i] = lerp(served[i], out ? 0 : reach, f.motion ? .2 : 1);
                people.setMatrixAt(i, m.compose(at.set(x, .2 + hop * 1.8 + (out && since > 2.4 && f.motion ? Math.abs(Math.sin(f.t * 3 + i)) * .5 : 0), z), q.setFromAxisAngle(up, noise(i) * 6), size.setScalar(out ? 1 + .22 * smooth(2, 2.6, since) : 1)));
                people.setColorAt(i, tone.copy(idle).lerp(out ? no : yes, out ? smooth(2, 2.6, since) : served[i]));
            }
            for (let k = 0; k < LEFT[0]; k++) { const i = missed[k], on = k < LEFT[pick] ? smooth(2, 2.6, since) : 0, beat = f.motion ? (f.t * .6 + k * .27) % 1 : .3; halo.setMatrixAt(k, m.compose(at.set((i % SIDE - 4.5) * GAP, .24, (Math.floor(i / SIDE) - 4.5) * GAP), q.identity(), size.setScalar(on * (1 + beat * .7)))); }
            for (let i = 0; i < CARS[1]; i++) {
                // The first ten cars are always there; the second ten join between them.
                const extra = i >= CARS[0]; kept[i] = lerp(kept[i], +(!extra || pick === 1), f.motion ? .07 : 1); const a = ((i % CARS[0]) + (extra ? .5 : 0)) / CARS[0] * Math.PI * 2 + spin;
                cars.setMatrixAt(i, m.compose(at.set(Math.cos(a) * RING, .05, Math.sin(a) * RING), q.setFromAxisAngle(up, -a), size.setScalar(Math.max(.001, kept[i] * 1.25))));
            }
            [people, cars, halo].forEach(o => { o.instanceMatrix.needsUpdate = true; }); people.instanceColor!.needsUpdate = true;
            orbit(camera, { azimuth: 24 + f.signal.spin + (f.motion ? Math.sin(f.t * .14) * 14 : 0), polar: 50, distance: 124, y: 0, z: 1, aspect: f.aspect, fit: 1.12 });
        },
        rest() { before = -1; served.fill(0); },
        theme(dark) {
            rig.theme(dark); tar.color.set(dark ? '#343a3e' : '#aebec6'); stone.color.set(dark ? '#1a2023' : '#d5e0e4'); idle.set(dark ? '#4b5b62' : '#93a6af'); yes.set(dark ? '#35c9e6' : '#1489a8'); no.set(dark ? '#ff4d73' : '#c4102f');
            skin.emissive.set('#ffffff'); skin.emissiveIntensity = dark ? .05 : 0; paint.color.set(dark ? '#e6f6f9' : '#f7fafb'); glass.color.set(dark ? '#12323c' : '#33505c'); (halo.material as MeshBasicMaterial).color.set(dark ? '#ff4d73' : '#c4102f');
        },
        dispose() { free(scene); },
    };
}

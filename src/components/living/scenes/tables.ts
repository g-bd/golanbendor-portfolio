// Beer Sheva: 22 rebuilt tables come down onto the official ones, cell by cell. Cells that do
// not match stay in the air (which ones is an illustration, the 22 tables are the real list).
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshStandardMaterial, PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three';
import type { StageScene } from './stage';
import { free, ground, lerp, lights, noise, orbit, palette, sceneData, smooth } from './kit';

export async function tablesScene(): Promise<StageScene> {
    const { tables } = await sceneData(), families = new Map<string, string[]>();
    tables.forEach(id => families.set(id[0], [...(families.get(id[0]) ?? []), id]));
    const places = [...families.values()].flatMap((ids, row) => ids.map((_, n) => ({ x: (n - (ids.length - 1) / 2) * 33, z: (row - 3) * 24, row, n })));
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 2000), rig = lights(scene, 120, [-110, 150, 40]);
    const slabMaterial = new MeshStandardMaterial({ roughness: .8 }), cellMaterial = new MeshStandardMaterial({ roughness: .42 });
    const slabs = new InstancedMesh(new BoxGeometry(29, .8, 19.5), slabMaterial, places.length), cells = new InstancedMesh(new BoxGeometry(3.9, 1.1, 3.7), cellMaterial, places.length * 24);
    slabs.receiveShadow = cells.castShadow = cells.receiveShadow = true; slabs.frustumCulled = cells.frustumCulled = false; scene.add(slabs, cells);
    const m = new Matrix4(), q = new Quaternion(), one = new Vector3(1, 1, 1), at = new Vector3(), hit = new Vector3();
    places.forEach((p, i) => slabs.setMatrixAt(i, m.compose(at.set(p.x, .4, p.z), q, one)));
    const bad = (i: number) => noise(i + 11) < .045;
    let lens = 0; const near = new Vector3();
    return {
        scene, camera,
        update(f) {
            orbit(camera, { azimuth: -27 + f.signal.spin + (f.motion ? Math.sin(f.t * .2) * 6 : 0), polar: 49, distance: 292, aspect: f.aspect, y: 3 });
            const found = f.over && f.motion && ground(camera, f.px, f.py, hit); lens = lerp(lens, found ? 1 : 0, .1); if (found) near.lerp(hit, .25);
            const cycle = f.motion ? f.t % 13 : 7;
            places.forEach((p, i) => {
                const wait = .5 + (6 - p.row) * .34 + p.n * .16;
                for (let k = 0; k < 24; k++) {
                    const id = i * 24 + k, cx = p.x + (k % 6 - 2.5) * 4.5, cz = p.z + (Math.floor(k / 6) - 1.5) * 4.3;
                    const down = smooth(wait, wait + 1.1, cycle - (k % 6) * .07), up = smooth(11, 12.6, cycle - (k % 6) * .04);
                    const lift = lerp(1, 0, down) + up, pull = lens * Math.exp(-((cx - near.x) ** 2 + (cz - near.z) ** 2) / 90);
                    m.compose(at.set(cx, 1.4 + lift * 17 + (bad(id) ? 3.4 * down * (1 - up) : 0) + pull * 5, cz), q, one); cells.setMatrixAt(id, m);
                }
            });
            cells.instanceMatrix.needsUpdate = true;
        },
        theme(dark) {
            const c = palette(dark), cell = new Color(dark ? '#2aa9c1' : c.cyan), hot = new Color(c.hot), head = new Color(c.paper);
            slabMaterial.color.set(dark ? '#1a323d' : '#c6d5db'); rig.theme(dark);
            for (let i = 0; i < places.length * 24; i++) cells.setColorAt(i, bad(i) ? hot : i % 24 < 6 ? head : cell);
            if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
        },
        dispose() { free(scene); },
    };
}

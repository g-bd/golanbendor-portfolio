// The planning-guidelines knowledge base as a city: one tower per document, one sheet per page
// (5,971 of them). A question pulls the pages it is answered from. Which pages is an illustration.
import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, QuadraticBezierCurve3, Quaternion, Scene, SphereGeometry, Vector3 } from 'three';
import type { StageScene } from './stage';
import { clamp, free, lights, noise, orbit, palette, sceneData, smooth } from './kit';

const SHEET = .088, BEADS = 26;
export async function libraryScene(): Promise<StageScene> {
    const { docs } = await sceneData(), total = docs.reduce((a, b) => a + b, 0), golden = Math.PI * (3 - Math.sqrt(5)), up = new Vector3(0, 1, 0);
    const towers = docs.map((pages, i) => { const r = 13.2 * Math.sqrt(i + .3), a = i * golden; return { x: r * Math.cos(a), z: r * Math.sin(a) * .92, turn: (noise(i) - .5) * .5, pages }; });
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 2000), rig = lights(scene, 110, [-95, 130, 55], false);
    const paper = new MeshStandardMaterial({ roughness: .85 }), glow = new MeshStandardMaterial({ roughness: .4 });
    const sheets = new InstancedMesh(new BoxGeometry(9.2, SHEET * .74, 12.6), paper, total); sheets.castShadow = sheets.receiveShadow = true; sheets.frustumCulled = false; scene.add(sheets);
    const m = new Matrix4(), q = new Quaternion(), one = new Vector3(1, 1, 1), at = new Vector3();
    let n = 0;
    towers.forEach(t => { for (let k = 0; k < t.pages; k++, n++) { q.setFromAxisAngle(up, t.turn + (noise(n) - .5) * .05); sheets.setMatrixAt(n, m.compose(at.set(t.x + (noise(n + .3) - .5) * .5, k * SHEET, t.z + (noise(n + .6) - .5) * .5), q, one)); } });
    const cited = [0, 1, 2].map(() => { const page = new Mesh(new BoxGeometry(9.4, .5, 12.8), glow); scene.add(page); return page; });
    const beads = new InstancedMesh(new SphereGeometry(.42, 8, 6), glow, BEADS * 3); beads.frustumCulled = false; scene.add(beads);
    const answer = new Group(), card = new Mesh(new BoxGeometry(34, 21, .8), paper); answer.add(card);
    [22, 26, 14].forEach((w, i) => { const bar = new Mesh(new BoxGeometry(w, 1.5, .5), i === 2 ? glow : new MeshStandardMaterial()); bar.position.set(-13 + w / 2, 4.6 - i * 4.6, .6); answer.add(bar); });
    const inks = answer.children.slice(1, 3) as Mesh<BoxGeometry, MeshStandardMaterial>[];
    answer.position.set(0, 66, 0); scene.add(answer);
    let round = 0, clock = 4, asked = 0;
    return {
        scene, camera,
        update(f) {
            if (f.signal.action !== asked) { asked = f.signal.action; round++; clock = 0; }
            clock += f.dt; if (f.motion && clock > 8.5) { clock = 0; round++; }
            const t = f.motion ? clock : 4;
            orbit(camera, { azimuth: -20 + f.signal.spin + (f.motion ? Math.sin(f.t * .15) * 10 : 0), polar: 61, distance: 268, aspect: f.aspect, fit: 1.25, y: 27 });
            const out = smooth(.1, 1.1, t) * (1 - smooth(7.4, 8.3, t)), arrive = smooth(1.7, 2.6, t) * (1 - smooth(7.4, 8.3, t));
            answer.quaternion.copy(camera.quaternion); answer.scale.setScalar(Math.max(.001, arrive)); answer.position.y = 64 + arrive * 5;
            cited.forEach((page, i) => {
                const tower = towers[(round * 5 + i * 7 + Math.floor(noise(round + i) * 4)) % 19], y = (.35 + .5 * noise(round * 3 + i)) * tower.pages * SHEET, a = camera.position.x - tower.x, b = camera.position.z - tower.z, l = Math.hypot(a, b);
                page.position.set(tower.x + a / l * 9 * out, y, tower.z + b / l * 9 * out); page.rotation.y = tower.turn; page.visible = out > .01;
                const curve = new QuadraticBezierCurve3(page.position, at.clone().set(page.position.x * .6, 74, page.position.z * .6), answer.position);
                for (let k = 0; k < BEADS; k++) {
                    const u = (k + .5) / BEADS, on = clamp((t - 1 - i * .18) * 1.3 - u) > 0 ? out : 0, pulse = f.motion ? .55 + .6 * Math.max(0, Math.sin((u * 3 - t * 1.1) * 6.283)) : .8;
                    m.makeScale(on * pulse + .0001, on * pulse + .0001, on * pulse + .0001); m.setPosition(curve.getPoint(u)); beads.setMatrixAt(i * BEADS + k, m);
                }
            });
            beads.instanceMatrix.needsUpdate = true;
        },
        theme(dark) {
            const c = palette(dark); rig.theme(dark); paper.color.set(dark ? '#8fa6b0' : '#ffffff');
            glow.color.set(c.cyan); glow.emissive = new Color(c.cyan); glow.emissiveIntensity = dark ? .8 : .15; inks.forEach(i => i.material.color.set(dark ? '#23343d' : '#7f959f'));
        },
        dispose() { free(scene); },
    };
}

// The Blender car (scripts/living/car.py) as a live model, and the scene for the scroll car.
import { Color, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, Scene, Texture } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { StageScene } from './stage';
import { clamp, free, lerp, lights } from './kit';

let model: Promise<Group> | null = null;
const load = () => (model ??= new GLTFLoader().loadAsync('/city/car.glb').then(g => g.scene).catch(error => { model = null; throw error; }));

export async function buildCar(environment: Texture) {
    const root = (await load()).clone(true), body = new Group(), car = new Group(), wheels: Group[] = [];
    const paint = new MeshPhysicalMaterial({ metalness: .5, roughness: .28, clearcoat: 1, clearcoatRoughness: .06, envMap: environment });
    const kinds: Record<string, MeshStandardMaterial> = {
        paint, glass: new MeshPhysicalMaterial({ color: '#0a141b', roughness: .05, metalness: .2, clearcoat: 1, envMap: environment }),
        black: new MeshStandardMaterial({ color: '#08090b', roughness: .6 }), tyre: new MeshStandardMaterial({ color: '#0c0d10', roughness: .85 }),
        lamp: new MeshStandardMaterial({ color: '#f4fbff', emissive: '#dff4ff', emissiveIntensity: 1.4 }), tail: new MeshStandardMaterial({ color: '#ff1233', emissive: '#ff1233', emissiveIntensity: .8 }),
    };
    root.traverse(o => { const mesh = o as Mesh; if (!mesh.isMesh) return; mesh.material = kinds[(mesh.material as MeshStandardMaterial).name] ?? paint; mesh.castShadow = true; mesh.geometry = mesh.geometry.clone(); });
    ([...root.children] as Object3D[]).forEach(part => {
        if (!part.name.startsWith('wheel')) { body.add(part); return; }
        const pivot = new Group(); pivot.position.copy(part.position); part.position.set(0, 0, 0); pivot.add(part); wheels.push(pivot); car.add(pivot);
    });
    car.add(body);
    return {
        car, body, tail: kinds.tail,
        roll(distance: number) { wheels.forEach(w => { w.rotation.x += distance; }); },
        theme(dark: boolean) { paint.color.copy(new Color(dark ? '#19b3cf' : '#c8123f')); paint.envMapIntensity = dark ? 1.1 : .9; },
    };
}

/** progress carries the signed scroll speed (-1…1); `down` is the screen direction of travel. */
export const scrollCarScene = (way: 'down' | 'across') => async ({ environment }: { environment: () => Texture }): Promise<StageScene> => {
    const scene = new Scene(), camera = new PerspectiveCamera(26, 1, .5, 60), rig = lights(scene, 5, [-3.5, 7, 3]), it = await buildCar(environment());
    scene.add(it.car);
    let yaw = 0, heading = 1, speed = 0, pitch = 0, calm = 0;
    return {
        scene, camera,
        awake: f => { calm = Math.abs(f.signal.progress) > .002 ? 0 : calm + 1; return calm < 90; },
        update(f) {
            const now = clamp(f.signal.progress, -1, 1), side = f.rtl ? -1 : 1;
            if (Math.abs(now) > .03) heading = Math.sign(now);
            const turned = heading > 0 ? 0 : Math.PI, before = speed;
            speed = lerp(speed, now, .16); pitch = lerp(pitch, clamp((Math.abs(speed) - Math.abs(before)) * 9, -1, 1), .2);
            yaw = f.motion ? lerp(yaw, turned, .11) : turned;
            // Seen from above and a little to the side, so the flank, the glass and the wheels all show.
            const base = way === 'down' ? -.27 * side : Math.PI / 2 * side;
            it.car.rotation.y = base + yaw * side;
            it.body.rotation.x = -pitch * .09; it.body.rotation.z = Math.sin(yaw) * .1; it.body.position.y = f.motion ? Math.sin(f.t * 21) * .012 * Math.abs(speed) : 0;
            it.roll(Math.abs(speed) * f.dt * 26); it.tail.emissiveIntensity = pitch < -.05 ? 3.2 : .8;
            const height = way === 'down' ? 9.4 : 6.2, back = way === 'down' ? 8.6 : 10.5;
            camera.position.set(0, height, back); camera.aspect = f.aspect; camera.lookAt(0, .5, way === 'down' ? .1 : 0);
            camera.fov = way === 'down' ? 27 : 22; camera.updateProjectionMatrix();
        },
        theme(dark) { it.theme(dark); rig.theme(dark); rig.key.intensity = dark ? 3.2 : 2.6; },
        dispose() { free(scene); },
    };
};

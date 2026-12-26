// The car (scripts/living/car.py) and the scene that drives it along the scroll rail.
import { file } from '../files';
import { AdditiveBlending, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NormalBlending, PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, Texture } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { StageScene } from './stage';
import { clamp, free, lerp, lights } from './kit';
import { picture } from './warm';

/** The angle from above at which the rail and the finale both look at the car, so it can pass from one to the other. */
export const CAR_VIEW = 44;
/** Pixels per metre at which the rail draws the car. Its canvas is taller than the car needs, so the headlights fade out inside it. */
const RAIL_HEIGHT = 300;
export const RAIL_SCALE = 119 / (2 * 26 * Math.tan(8 * Math.PI / 180));
const AXLE = 1.43, TRACK = .83, WHEEL = .35;
type Parts = { model: Group; map: Texture; orm: Texture };
let parts: Promise<Parts> | null = null;
export const carParts = () => (parts ??= Promise.all([file('/city/car.glb').then(b => b.arrayBuffer()).then(b => new GLTFLoader().parseAsync(b, '')), picture('/city/car-map.webp', false), picture('/city/car-orm.webp', false)])
    .then(([gltf, map, orm]) => { map.colorSpace = SRGBColorSpace; [map, orm].forEach(t => { t.anisotropy = 8; }); return { model: gltf.scene, map, orm }; })
    .catch(error => { parts = null; throw error; }));

/** Soft shapes on the ground: the contact shadow, and the pool of light from the lamps. */
function glow(kind: 'shadow' | 'beam') {
    const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 128; c.height = 256;
    if (kind === 'shadow') { g.filter = 'blur(13px)'; g.fillStyle = '#000'; g.beginPath(); g.roundRect(26, 26, 76, 204, 26); g.fill(); g.fill(); }
    else {
        // Two overlapping cones that reach zero well before every edge.
        const image = g.createImageData(128, 256);
        for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) {
            const far = y / 255, cone = (at: number) => Math.exp(-1 * (((x - 63.5) / 64 - at * (1 + far * .5)) / (.085 + far * .3)) ** 2);
            const edge = clamp((1 - Math.abs(x - 63.5) / 64) * 4), value = (cone(-.27) + cone(.27)) * (1 - far) ** 1.7 * clamp(y / 10) * edge * edge * .85;
            image.data.set([255, 255, 255, Math.min(255, value * 255)], (y * 128 + x) * 4);
        }
        g.putImageData(image, 0, 0);
    }
    return new CanvasTexture(c);
}

export async function buildCar(environment: Texture) {
    const { model, map, orm } = await carParts(), car = new Group(), body = new Group(), wheels: Group[] = [], steer: Group[] = [];
    const paint = { value: new Color() }, brake = { value: 1 }, lamps = { value: 1 };
    const skin = new MeshPhysicalMaterial({ map, metalnessMap: orm, roughnessMap: orm, metalness: .72, roughness: 1, clearcoat: 1, clearcoatRoughness: .03, envMap: environment, alphaTest: .5 });
    // The texture stores everything except paint; its mask says where the theme's colour goes.
    skin.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, { uPaint: paint, uBrake: brake, uLamps: lamps });
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPaint; uniform float uBrake; uniform float uLamps;')
            .replace('#include <map_fragment>', '#include <map_fragment>\nvec4 carMask = texture2D( metalnessMap, vMetalnessMapUv ); diffuseColor.rgb = mix( diffuseColor.rgb, uPaint, carMask.b );')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += carMask.r * diffuseColor.rgb * ( diffuseColor.g < 0.4 ? uBrake : uLamps );');
    };
    const mirror = new MeshPhysicalMaterial({ metalness: .72, roughness: .3, clearcoat: 1, clearcoatRoughness: .03, envMap: environment });
    const kinds: Record<string, MeshStandardMaterial> = {
        skin, paint: mirror, black: new MeshStandardMaterial({ color: '#060708', roughness: .9 }), tyre: new MeshStandardMaterial({ color: '#0b0c0e', roughness: .8, envMap: environment, envMapIntensity: .5 }),
        rim: new MeshStandardMaterial({ color: '#c3c9cf', metalness: 1, roughness: .24, envMap: environment }), disc: new MeshStandardMaterial({ color: '#5c6066', metalness: 1, roughness: .45, envMap: environment }),
    };
    const dress = (root: Group | Mesh) => root.traverse(o => { const m = o as Mesh; if (m.isMesh) { m.material = kinds[(m.material as MeshStandardMaterial).name] ?? kinds.black; m.geometry = m.geometry.clone(); m.castShadow = true; } });
    [...model.children].forEach(child => {
        const part = child.clone(true) as Group;
        if (!part.name.startsWith('wheel')) { dress(part); body.add(part); return; }
        for (const z of [AXLE, -AXLE]) for (const x of [TRACK, -TRACK]) {
            const pivot = new Group(), spin = new Group(), wheel = part.clone(true) as Group; dress(wheel); if (x < 0) wheel.rotation.y = Math.PI;
            wheel.position.set(0, 0, 0); spin.add(wheel); pivot.add(spin); pivot.position.set(x, WHEEL, z); car.add(pivot); wheels.push(spin); if (z > 0) steer.push(pivot);
        }
    });
    const shadow = new Mesh(new PlaneGeometry(3.15, 6.1), new MeshBasicMaterial({ map: glow('shadow'), transparent: true, depthWrite: false, toneMapped: false })), beam = new Mesh(new PlaneGeometry(5.4, 6.6), new MeshBasicMaterial({ map: glow('beam'), transparent: true, depthWrite: false, toneMapped: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = .015; beam.rotation.x = -Math.PI / 2; beam.position.set(0, .03, 5.3); shadow.renderOrder = 1; beam.renderOrder = 2;
    car.add(shadow, beam, body);
    return {
        car, body, beam,
        roll(metres: number) { wheels.forEach(w => { w.rotation.x += metres / WHEEL; }); },
        steer(angle: number) { steer.forEach(p => { p.rotation.y = angle; }); },
        brake(on: number) { brake.value = 1.1 + on * 5; },
        lights(on: number, pool = on) { lamps.value = .9 + on * 2.6; beam.material.opacity = pool * beam.userData.power; },
        theme(dark: boolean) {
            paint.value.set(dark ? '#13a9c6' : '#c4102f'); mirror.color.copy(paint.value); skin.envMapIntensity = mirror.envMapIntensity = dark ? 1.15 : 1.25;
            (shadow.material as MeshBasicMaterial).opacity = dark ? .85 : .5; beam.userData.power = dark ? .5 : .0; beam.material.blending = dark ? AdditiveBlending : NormalBlending; beam.material.color.set(dark ? '#cfeeff' : '#ffffff');
        },
        dispose() { shadow.material.map?.dispose(); beam.material.map?.dispose(); },
    };
}

/** signal.progress is the signed scroll speed (-1…1). `down`: seen from above in its lane. `across`: the phone header, from the side. */
export const scrollCarScene = (way: 'down' | 'across') => async ({ environment }: { environment: () => Texture }): Promise<StageScene> => {
    const scene = new Scene(), camera = new PerspectiveCamera(16, 1, 1, 90), rig = lights(scene, 5, [-3.5, 8, 2]), it = await buildCar(environment());
    scene.add(it.car);
    let yaw = 0, heading = 1, speed = 0, pitch = 0, calm = 0, wheel = 0, dark = true;
    return {
        scene, camera, film: true,
        awake: f => { calm = Math.abs(f.signal.progress) > .002 ? 0 : calm + 1; return calm < 110; },
        update(f) {
            const now = clamp(f.signal.progress, -1, 1), side = f.rtl ? -1 : 1, before = speed;
            if (Math.abs(now) > .03) heading = Math.sign(now);
            const turned = heading > 0 ? 0 : Math.PI, was = yaw;
            speed = lerp(speed, now, .12); yaw = f.motion ? lerp(yaw, turned, .085) : turned; if (Math.abs(turned - yaw) < .002) yaw = turned;
            const gain = Math.abs(speed) - Math.abs(before), turning = yaw - was, swing = Math.sin(yaw);
            pitch = lerp(pitch, clamp(gain * 16, -1, 1), .16); wheel = lerp(wheel, clamp(turning * 7, -.55, .55), .2);
            it.car.rotation.y = (way === 'down' ? 0 : Math.PI / 2 * side) + yaw * side;
            it.car.position.set(way === 'down' ? -swing * .7 * side : 0, 0, way === 'down' ? 0 : swing * .9);
            it.body.rotation.x = -pitch * .035; it.body.rotation.z = clamp(turning * 1.6, -.07, .07) * side; it.body.position.y = f.motion ? Math.sin(f.t * 31) * .006 * Math.abs(speed) : 0;
            it.steer(wheel * side); it.roll(Math.abs(speed) * f.dt * 13 + Math.abs(turning) * 1.2); it.brake(clamp(-pitch * 1.6)); it.lights(clamp(.35 + Math.abs(speed) * 1.5));
            const angle = (way === 'down' ? CAR_VIEW : 76) * Math.PI / 180, distance = way === 'down' ? 26 : 21;
            camera.position.set(0, Math.cos(angle) * distance, Math.sin(angle) * distance); camera.aspect = f.aspect; camera.fov = way === 'down' ? 2 * Math.atan(RAIL_HEIGHT / RAIL_SCALE / 52) * 180 / Math.PI : 7.4; camera.lookAt(0, way === 'down' ? .4 : .62, 0); camera.updateProjectionMatrix();
            it.beam.visible = dark && way === 'down';
        },
        theme(isDark) { dark = isDark; it.theme(dark); rig.theme(dark); rig.key.intensity = dark ? 2.2 : 2.6; },
        dispose() { it.dispose(); free(scene); },
    };
};

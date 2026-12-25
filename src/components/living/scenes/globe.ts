// The talks, on a globe: land as dots, a great-circle arc from Tel Aviv to every city. Scrolling turns it from
// Asia to America; picking a city in the list turns it there. Labels are ordinary text in the page (signal.place).
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, NormalBlending, PerspectiveCamera, Points, Scene, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import globe from '@/data/globe.json';
import type { StageScene } from './stage';
import { clamp, display, free, lerp, palette, smooth } from './kit';

const R = 100, RAD = Math.PI / 180;
const point = (lat: number, lon: number, r = R) => new Vector3(r * Math.cos(lat * RAD) * Math.sin(lon * RAD), r * Math.sin(lat * RAD), r * Math.cos(lat * RAD) * Math.cos(lon * RAD));
const LAND = /* glsl */`
uniform float uSize; varying float vFace;
void main() { vec4 view = modelViewMatrix * vec4(position, 1.0); vFace = dot(normalize(normalMatrix * normalize(position)), normalize(-view.xyz)); gl_Position = projectionMatrix * view; gl_PointSize = uSize * (0.35 + 0.65 * clamp(vFace, 0.0, 1.0)) / -view.z; }`;
const LAND_FRAGMENT = /* glsl */`
uniform vec3 uColor; varying float vFace;
void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uColor, (1.0 - smoothstep(0.75, 1.0, d)) * smoothstep(0.02, 0.5, vFace)); }`;
const ARC = /* glsl */`varying float vAlong; varying float vFace; void main() { vAlong = uv.x; vFace = dot(normalize(position), normalize(cameraPosition)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const ARC_FRAGMENT = /* glsl */`
uniform vec3 uColor; uniform vec3 uTip; uniform float uGrow; uniform float uTime; uniform float uOn; uniform float uSeed; varying float vAlong; varying float vFace;
void main() {
    if (vAlong > uGrow) discard;
    float pulse = smoothstep(0.88, 1.0, fract(vAlong - uTime * 0.22 + uSeed));
    gl_FragColor = vec4(mix(uColor, uTip, max(pulse, uOn * 0.5)), (0.42 + 0.5 * pulse + 0.5 * uOn) * smoothstep(0.2, 0.42, vFace));
}`;

export function globeScene(): StageScene {
    const golden = Math.PI * (3 - Math.sqrt(5)), dots: number[] = []; let n = 0;
    globe.land.split(' ').forEach(gap => { n += parseInt(gap, 36); const y = 1 - (n + .5) / globe.dots * 2, lon = ((n * golden) % (2 * Math.PI)) - Math.PI, r = Math.sqrt(1 - y * y) * R; dots.push(r * Math.sin(lon), y * R, r * Math.cos(lon)); });
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 50, 1200);
    const land = new BufferGeometry(); land.setAttribute('position', new BufferAttribute(new Float32Array(dots), 3));
    const earth = new Points(land, new ShaderMaterial({ vertexShader: LAND, fragmentShader: LAND_FRAGMENT, transparent: true, depthWrite: false, uniforms: { uSize: { value: 1 }, uColor: { value: display('#fff') } } }));
    const sea = new Mesh(new SphereGeometry(R * .992, 64, 48), new ShaderMaterial({ uniforms: { uSea: { value: display('#000') }, uRim: { value: display('#000') } }, vertexShader: 'varying float vFace; void main() { vec4 view = modelViewMatrix * vec4(position, 1.0); vFace = dot(normalize(normalMatrix * normal), normalize(-view.xyz)); gl_Position = projectionMatrix * view; }', fragmentShader: 'uniform vec3 uSea; uniform vec3 uRim; varying float vFace; void main() { gl_FragColor = vec4(mix(uRim, uSea, smoothstep(0.0, 0.62, vFace)), 1.0); }' }));
    const air = new Mesh(new SphereGeometry(R * 1.13, 64, 48), new ShaderMaterial({ side: BackSide, transparent: true, depthWrite: false, uniforms: { uRim: { value: display('#000') }, uPower: { value: 1 } }, vertexShader: 'varying float vFace; void main() { vec4 view = modelViewMatrix * vec4(position, 1.0); vFace = -dot(normalize(normalMatrix * normal), normalize(-view.xyz)); gl_Position = projectionMatrix * view; }', fragmentShader: 'uniform vec3 uRim; uniform float uPower; varying float vFace; void main() { gl_FragColor = vec4(uRim, uPower * pow(smoothstep(0.0, 0.5, vFace), 2.2)); }' }));
    const cities = globe.cities.map(([lat, lon]) => point(lat, lon, R * 1.004)), home = cities[0];
    const arcs = cities.slice(1).map((to, i) => {
        const angle = home.angleTo(to), lift = .03 + .24 * (angle / Math.PI) ** .8, steps = Array.from({ length: 33 }, (_, k) => { const u = k / 32, s = Math.sin(angle); return home.clone().multiplyScalar(Math.sin((1 - u) * angle) / s).add(to.clone().multiplyScalar(Math.sin(u * angle) / s)).setLength(R * (1.004 + Math.sin(Math.PI * u) * lift)); });
        return new Mesh(new TubeGeometry(new CatmullRomCurve3(steps), 48, .34, 6), new ShaderMaterial({ vertexShader: ARC, fragmentShader: ARC_FRAGMENT, transparent: true, depthWrite: false, uniforms: { uColor: { value: display('#fff') }, uTip: { value: display('#fff') }, uGrow: { value: 0 }, uTime: { value: 0 }, uOn: { value: 0 }, uSeed: { value: i * .37 } } }));
    });
    const mark = new MeshBasicMaterial(), pins = new InstancedMesh(new SphereGeometry(1, 16, 12), mark, cities.length), heart = new MeshBasicMaterial(), base = new Mesh(new SphereGeometry(1.7, 20, 16), heart); base.position.copy(home);
    [air, sea, earth, ...arcs, pins, base].forEach((o, i) => { o.frustumCulled = false; o.renderOrder = i; scene.add(o); });
    const m = new Matrix4(), at = new Vector3(), eye = new Vector3();
    let intro = 0, lat = 34, lon = 50, spin = 0;
    return {
        scene, camera,
        update(f) {
            const focus = f.signal.focus ?? -1, city = focus > 0 ? globe.cities[focus] : null;
            intro = f.motion ? Math.min(1, intro + f.dt / 3.4) : 1;
            // Halfway between home and the city that was picked, so both ends of the line are in view.
            const middle = city ? home.clone().add(cities[focus]).normalize() : null, goalLat = middle ? Math.asin(middle.y) / RAD * .82 : 33, goalLon = middle ? Math.atan2(middle.x, middle.z) / RAD : lerp(58, -8, f.signal.progress);
            const ease = f.motion ? 1 - Math.exp(-f.dt * (city ? 3.4 : 5)) : 1; lat = lerp(lat, goalLat, ease); lon = lerp(lon, goalLon, ease); if (city) spin = f.signal.spin;
            const turn = lon - (f.signal.spin - spin) * -.6 + (f.motion && !city ? Math.sin(f.t * .2) * 2 : 0), d = 465 * Math.max(1, 1 / f.aspect);
            eye.copy(point(clamp(lat + (f.over && !city ? f.py * 5 : 0), -60, 75), turn, d)); camera.position.copy(eye); camera.aspect = f.aspect; camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
            earth.material.uniforms.uSize.value = f.height * 3.5;
            arcs.forEach((arc, i) => { const u = arc.material.uniforms; u.uGrow.value = smooth(0, 1, intro * 1.8 - i * .05) * 1.001; u.uTime.value = f.motion ? f.t : 0; u.uOn.value = lerp(u.uOn.value, +(focus === i + 1), .15); });
            cities.forEach((c, i) => {
                const seen = smooth(.04, .22, at.copy(c).normalize().dot(eye.clone().normalize()) - R / d), size = i ? (focus === i ? 2.1 : 1.05) : .001;
                m.makeScale(size, size, size).setPosition(c); pins.setMatrixAt(i, m); at.copy(c).multiplyScalar(1.015).project(camera); f.signal.place?.(i, (at.x + 1) / 2, (1 - at.y) / 2, seen);
            });
            pins.instanceMatrix.needsUpdate = true; base.scale.setScalar(1 + (f.motion ? .16 * Math.sin(f.t * 3) : 0));
        },
        rest() { intro = 0; },
        theme(dark) {
            const c = palette(dark), rim = display(dark ? '#1d6f84' : '#9cc3d1');
            earth.material.uniforms.uColor.value.copy(display(dark ? '#5f94a5' : '#5b8696')); sea.material.uniforms.uSea.value.copy(display(dark ? '#081016' : '#f1f5f7')); sea.material.uniforms.uRim.value.copy(display(dark ? '#16414e' : '#c6d9e0'));
            air.material.uniforms.uRim.value.copy(rim); air.material.uniforms.uPower.value = dark ? .5 : .4; air.material.blending = dark ? AdditiveBlending : NormalBlending; air.material.needsUpdate = true;
            arcs.forEach(a => { a.material.uniforms.uColor.value.copy(display(c.cyan)); a.material.uniforms.uTip.value.copy(display(c.white)); }); mark.color.set(c.white); heart.color.set(c.hot);
        },
        dispose() { free(scene); },
    };
}

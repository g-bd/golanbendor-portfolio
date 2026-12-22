// From survey forms to a report, in one shot. The same 96 bars (every quarter hour of the
// simulated Jerusalem day) lie on loose forms, are read, sorted, checked, and stand up as the
// daily traffic curve. signal.progress runs 0…4 over the five steps.
import { BoxGeometry, CanvasTexture, Color, Euler, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, SRGBColorSpace, Vector3 } from 'three';
import type { StageScene } from './stage';
import { DAY_TOTALS } from '@/data/cityDay';
import { clamp, free, lerp, lights, noise, orbit, palette, smooth } from './kit';

const PEAK = Math.max(...DAY_TOTALS), LEVEL = DAY_TOTALS.map(v => v / PEAK), FLAGGED = [22, 46, 71], FORMS = 24;
const SLOT = LEVEL.map((_, i) => i).sort((a, b) => noise(a + 40) - noise(b + 40)).reduce<number[]>((all, value, slot) => { all[value] = slot; return all; }, []);
interface Pose { p: Vector3; q: Quaternion; s: Vector3 }
const pose = (): Pose => ({ p: new Vector3(), q: new Quaternion(), s: new Vector3() });

function form() {
    const c = document.createElement('canvas'); c.width = 192; c.height = 256; const g = c.getContext('2d')!;
    g.fillStyle = '#fff'; g.fillRect(0, 0, 192, 256); g.fillStyle = '#5b7480'; g.fillRect(18, 18, 84, 9); g.fillStyle = '#b9c8cf'; g.fillRect(18, 36, 52, 6);
    g.strokeStyle = '#b9c8cf'; g.lineWidth = 2; for (let y = 62; y <= 238; y += 22) { g.beginPath(); g.moveTo(18, y); g.lineTo(174, y); g.stroke(); } g.strokeRect(18, 62, 156, 176); g.beginPath(); g.moveTo(78, 62); g.lineTo(78, 238); g.stroke();
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
function label(text: string) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d')!;
    g.font = '500 60px "IBM Plex Sans Hebrew", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(text, 128, 48);
    return new CanvasTexture(c);
}

export function storyScene(): StageScene {
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 5, 3000), rig = lights(scene, 95, [-70, 130, 60]);
    const paper = new MeshStandardMaterial({ roughness: .85, map: form() }), ink = new MeshStandardMaterial({ roughness: .4 });
    const sheets = new InstancedMesh(new BoxGeometry(15, .14, 20), paper, FORMS), bars = new InstancedMesh(new BoxGeometry(1, 1, 1), ink, 96);
    [sheets, bars].forEach(o => { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); });
    const scan = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: 2 })); scene.add(scan);
    const hours = [0, 6, 12, 18, 24].map(h => { const o = new Mesh(new PlaneGeometry(14, 5.25), new MeshBasicMaterial({ map: label(`${String(h).padStart(2, '0')}:00`), transparent: true, depthWrite: false })); o.renderOrder = 2; o.position.set(-66 + h * 5.5, -4.6, 3); scene.add(o); return o; });
    const m = new Matrix4(), e = new Euler(), a = pose(), b = pose(), sheet = Array.from({ length: FORMS }, pose), ink0 = new Color(), ink1 = new Color(), hot = new Color(), done = new Color(), mix = new Color();
    let shown = -1;
    const sheetPose = (i: number, s: number, t: number, out: Pose) => {
        const col = i % 6, row = Math.floor(i / 6), tidy = smooth(.15, .95, s - (col * .03)), gone = smooth(1.35, 1.95, s);
        out.p.set(lerp((col - 2.5) * 21 + (noise(i) - .5) * 20, (col - 2.5) * 19, tidy), lerp(8 + noise(i + 5) * 34 + Math.sin(t * .7 + i) * 1.6, .1, tidy) - gone * 1.2, lerp((row - 1.5) * 24 + (noise(i + 9) - .5) * 22, (row - 1.5) * 24, tidy));
        out.q.setFromEuler(e.set((noise(i + 2) - .5) * 1.1 * (1 - tidy), (noise(i + 3) - .5) * 1.5 * (1 - tidy), (noise(i + 4) - .5) * 1.0 * (1 - tidy)));
        out.s.setScalar(Math.max(.001, 1 - gone));
    };
    const barPose = (i: number, step: number, tall: number, out: Pose) => {
        const v = LEVEL[i], slot = SLOT[i], quarter = i % 4, hour = Math.floor(i / 4);
        out.q.identity();
        if (step <= 1) {
            const s = sheet[slot % FORMS], k = Math.floor(slot / FORMS), wide = 2 + v * 6;
            out.p.set(-.6 + wide / 2, .4 + (step === 1 ? 5 + v * 2 : 0), -2.2 + k * 3.4).applyQuaternion(s.q).add(s.p); out.q.copy(s.q); out.s.set(wide, .5, 1.3);
        } else if (step <= 3) {
            const odd = step === 3 && FLAGGED.includes(i), h = 1 + v * 5 + (odd ? 15 : 0); out.p.set((hour - 11.5) * 5.4, h / 2, (quarter - 1.5) * 8.6); out.s.set(4.2, h, 6.6);
        } else { const h = Math.max(.25, v * 46 * tall); out.p.set(-66 + (i + .5) * 1.375, h / 2, 0); out.s.set(1.02, h, 4); }
    };
    return {
        scene, camera,
        update(f) {
            shown = shown < 0 || !f.motion ? f.signal.progress : lerp(shown, f.signal.progress, 1 - Math.exp(-f.dt * 6));
            const s = shown, tall = f.aspect < .9 ? 2 : f.aspect < 1.3 ? 1.35 : 1, end = smooth(3.1, 3.95, s);
            for (let i = 0; i < FORMS; i++) { sheetPose(i, s, f.motion ? f.t : 0, sheet[i]); sheets.setMatrixAt(i, m.compose(sheet[i].p, sheet[i].q, sheet[i].s)); }
            sheets.instanceMatrix.needsUpdate = true; sheets.visible = s < 1.96;
            const from = Math.min(3, Math.floor(s));
            for (let i = 0; i < 96; i++) {
                const wait = from === 0 ? .5 + (SLOT[i] % 6) * .05 : (from === 3 ? i / 96 : noise(i + 60)) * .4, k = smooth(wait, wait + (from === 0 ? .25 : .55), s - from);
                barPose(i, from, tall, a); barPose(i, from + 1, tall, b);
                a.p.lerp(b.p, k); a.p.y += from ? Math.sin(Math.PI * k) * (6 + noise(i) * 12) : 0; a.q.slerp(b.q, k); a.s.lerp(b.s, k);
                bars.setMatrixAt(i, m.compose(a.p, a.q, a.s));
                const odd = FLAGGED.includes(i) ? smooth(2.45, 2.75, s) * (1 - smooth(3.05, 3.3, s)) : 0;
                mix.copy(ink0).lerp(ink1, smooth(.5, 1, s)); mix.lerp(hot, Math.max(odd, LEVEL[i] > .9 ? end : 0)); mix.lerp(done, 0); bars.setColorAt(i, mix);
            }
            bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
            const pass = clamp((s - .42) / .5), check = clamp((s - 2.3) / .5), on = pass > 0 && pass < 1 ? pass : check > 0 && check < 1 ? check : 0;
            scan.position.set(lerp(-68, 68, on), 11, 0); scan.rotation.y = Math.PI / 2; scan.scale.set(104, 22, 1); scan.material.opacity = Math.sin(Math.PI * on) * .3;
            hours.forEach(h => { h.material.opacity = end * .75; h.visible = end > .01; h.scale.setScalar(f.aspect < .9 ? 1.6 : 1); h.position.y = f.aspect < .9 ? -7 : -4.6; });
            const drift = f.motion ? Math.sin(f.t * .2) * 5 * (1 - end * .7) : 0, keys = (v: number[]) => { const i = Math.min(3, Math.floor(s)); return lerp(v[i], v[i + 1], smooth(0, 1, s - i)); };
            orbit(camera, { azimuth: keys([-26, -14, -24, 20, -9]) + drift + f.signal.spin * .6, polar: keys([57, 48, 52, 55, 80]), distance: keys([265, 292, 262, 268, 285]) * (f.aspect > 1.95 ? 1.24 : 1), aspect: f.aspect, fit: 1.15, y: keys([14, 4, 2, 4, 17 * tall]), sy: f.aspect < .8 ? .02 : -.035 });
        },
        theme(dark) {
            const c = palette(dark); rig.theme(dark); paper.color.set(dark ? '#8ea3ad' : '#ffffff'); ink0.set(dark ? '#d5e4ea' : '#24485a'); ink1.set(dark ? '#2fb5cf' : c.cyan); hot.set(c.hot); done.set(c.cyan);
            scan.material.color.set(c.cyan); hours.forEach(h => h.material.color.set(dark ? '#a9b8bf' : '#3a5562'));
        },
        dispose() { paper.map?.dispose(); hours.forEach(h => h.material.map?.dispose()); free(scene); },
    };
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useMotion } from '@/context/MotionContext';
import { useTheme } from '@/context/ThemeContext';
import { ahead, FLEET, roomy } from './files';
import type { SceneFactory, Signal } from './scenes/stage';

// Every small 3D scene on the site. Code and data load only as the scene approaches the
// screen; until then, and without WebGL, the Blender still of the same scene is shown.
const SCENES = {
    google: () => import('./scenes/networks').then(m => m.googleScene),
    counts: () => import('./scenes/networks').then(m => m.countsScene),
    beersheva: () => import('./scenes/tables').then(m => m.tablesScene),
    rail: () => import('./scenes/transit').then(m => m.railScene),
    bus: () => import('./scenes/transit').then(m => m.busScene),
    globe: () => import('./scenes/globe').then(m => m.globeScene),
    docs: () => import('./scenes/library').then(m => m.libraryScene),
    story: () => import('./scenes/story').then(m => m.storyScene),
    papers: () => import('./scenes/papers').then(m => m.papersScene),
    crowd: () => import('./scenes/grid').then(m => m.gridScene),
    lanes: () => import('./scenes/avenue').then(m => m.avenueScene),
    fleet: () => import('./scenes/fleet').then(m => m.fleetScene),
    portrait: () => import('./scenes/portrait').then(m => m.portraitScene),
    finale: () => import('./scenes/finale').then(m => m.finaleScene),
    carDown: () => import('./scenes/car').then(m => m.scrollCarScene('down')),
    carAcross: () => import('./scenes/car').then(m => m.scrollCarScene('across')),
} satisfies Record<string, () => Promise<SceneFactory>>;
/** The largest scene needs longer to get ready, so it starts from further away. */
const EARLY: Partial<Record<SceneName, string>> = { fleet: '2600px' };
/** And its files are on their way as soon as the page itself has settled; once they are here it gets ready, wherever the visitor is. */
const AHEAD: Partial<Record<SceneName, string[]>> = { fleet: FLEET };
export type SceneName = keyof typeof SCENES;
type Mounted = Awaited<ReturnType<typeof import('./scenes/stage')['mount']>>;

/** `wait`: the scene can open at a different place than its still shows, so the still is only for visits where the scene fails; until it is ready a small ring turns. */
export default function SceneCanvas({ name, signal, still, wait: patient = false, drag = false, className = '', onReady }: { name: SceneName; signal?: Signal; still?: string; wait?: boolean; drag?: boolean; className?: string; onReady?: () => void }) {
    const { motion } = useMotion();
    const { theme } = useTheme();
    const { direction } = useLanguage();
    const canvas = useRef<HTMLCanvasElement>(null), mounted = useRef<Mounted | null>(null), themeRef = useRef(theme), ready = useRef(onReady);
    const [own] = useState<Signal>(() => ({ progress: 0, spin: 0, action: 0 }));
    const [live, setLive] = useState(false), [failed, setFailed] = useState(false);
    const shared = signal ?? own, rtl = direction === 'rtl';
    useEffect(() => { ready.current = onReady; }, [onReady]);
    useEffect(() => { themeRef.current = theme; mounted.current?.theme(theme === 'dark'); }, [theme]);

    useEffect(() => {
        const el = canvas.current;
        if (!el) return;
        let gone = false, begun = false, wait: ReturnType<typeof setTimeout> | undefined, settled: ReturnType<typeof setTimeout> | undefined;
        const near = new IntersectionObserver(entries => { const entry = entries[entries.length - 1];
            // A jump through the menu passes over every scene. Starting only the ones still near a moment later lets the destination come first.
            clearTimeout(wait);
            if (entry.isIntersecting) wait = setTimeout(start, 90);
        }, { rootMargin: EARLY[name] ?? '900px' });
        const start = () => {
            if (begun || gone) return;
            begun = true; near.disconnect();
            Promise.all([import('./scenes/stage'), SCENES[name]()]).then(async ([stage, factory]) => {
                if (gone) return;
                const made = await stage.mount(el, factory, { dark: themeRef.current === 'dark', motion, rtl, signal: shared, onReady: () => {} });
                if (gone) { made.remove(); return; }
                mounted.current = made; made.theme(themeRef.current === 'dark'); setLive(true); ready.current?.();
            }).catch(() => { if (!gone) setFailed(true); /* No WebGL, or offline: the still stays. */ });
        };
        near.observe(el.parentElement ?? el);
        const files = AHEAD[name], loaded = () => { settled = setTimeout(() => { if (files && !begun && roomy()) Promise.all([ahead(files), import('./scenes/stage'), SCENES[name]()]).then(start).catch(() => {}); }, 700); };
        if (files) { if (document.readyState === 'complete') loaded(); else addEventListener('load', loaded, { once: true }); }
        const redraw = () => mounted.current?.redraw();
        el.addEventListener('scene:redraw', redraw);

        // Pointer position for every scene; a horizontal drag turns the ones that allow it.
        const host = el.parentElement ?? el;
        let from = 0, dragging = false;
        const move = (event: PointerEvent) => {
            const frame = mounted.current?.frame; if (!frame) return;
            const box = host.getBoundingClientRect();
            if (event.pointerType === 'mouse' || dragging) { frame.px = (event.clientX - box.left) / box.width * 2 - 1; frame.py = 1 - (event.clientY - box.top) / box.height * 2; frame.over = !dragging; }
            if (dragging) { shared.spin += (event.clientX - from) * -.35; from = event.clientX; redraw(); }
        };
        const leave = () => { if (mounted.current) mounted.current.frame.over = false; };
        const down = (event: PointerEvent) => { if (!drag || event.button || (event.target as Element).closest('a, button')) return; dragging = true; from = event.clientX; host.setPointerCapture(event.pointerId); };
        const up = () => { dragging = false; };
        host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave); host.addEventListener('pointerdown', down);
        host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
        return () => {
            gone = true; clearTimeout(wait); clearTimeout(settled); removeEventListener('load', loaded); near.disconnect(); mounted.current?.remove(); mounted.current = null; setLive(false); el.removeEventListener('scene:redraw', redraw);
            host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); host.removeEventListener('pointerdown', down);
            host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up);
        };
    }, [name, motion, rtl, drag, shared]);

    return (
        <div className={`scene ${className}`} data-live={live} data-wait={(patient && !failed) || undefined} data-drag={drag || undefined}>
            {still && ['dark', 'light'].map(t => <img key={t} className={`scene-still theme-only-${t}`} src={`/city/projects/${still}-${t}.webp`} srcSet={`/city/projects/${still}-${t}-sm.webp 800w, /city/projects/${still}-${t}.webp 1600w`} sizes="(max-width: 900px) 100vw, 60vw" alt="" loading="lazy" />)}
            {patient && !live && !failed && <span className="scene-ring" aria-hidden="true" />}
            <canvas ref={canvas} aria-hidden="true" />
        </div>
    );
}

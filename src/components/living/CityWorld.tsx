'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { city } from './cityStore';
import type { Morphs, Place, Replay, View } from './cityEngine';

// One fixed canvas behind the whole home page. Scroll position becomes a single number,
// `phase` (0 = hero, 1 = question, ... 4 = Tel Aviv); it is eased, and the camera, the
// geometry and the light are all functions of it, so any jump stays continuous.
// Without WebGL, or before it is ready, the rendered still in the hero remains.

interface Act { id: string; place: Place; azimuth: number; polar: number; distance: number; tx: number; tz: number; sx: number; sy: number; height: number; phone: { distance: number; sx?: number; sy: number } }
const ACTS: Act[] = [
    { id: 'intro', place: 0, azimuth: -24, polar: 57, distance: 385, tx: 16, tz: 8, sx: .2, sy: -.05, height: 34, phone: { distance: 640, sy: .16 } },
    { id: 'question', place: 0, azimuth: 0, polar: 14, distance: 505, tx: 14, tz: 4, sx: .2, sy: .02, height: 15, phone: { distance: 980, sy: .2 } },
    { id: 'read', place: 1, azimuth: -8, polar: 40, distance: 500, tx: 0, tz: 0, sx: .21, sy: .02, height: 3, phone: { distance: 900, sy: -.18 } },
    { id: 'test', place: 0, azimuth: 46, polar: 54, distance: 456, tx: 18, tz: 14, sx: .21, sy: .0, height: 34, phone: { distance: 760, sy: -.17 } },
    { id: 'build', place: 2, azimuth: -14, polar: 48, distance: 520, tx: 0, tz: 6, sx: .19, sy: .0, height: 2.5, phone: { distance: 860, sy: -.17 } },
];
/** How far the camera travels round each map, and how much it leans in, while its section scrolls by. */
const TRAVEL = [[0, 0], [16, 10], [36, 12], [30, 8], [32, 10]];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function CityWorld({ motion, rtl, places }: { motion: boolean; rtl: boolean; places: { place: string; note: string }[] }) {
    const { theme } = useTheme();
    const canvas = useRef<HTMLCanvasElement>(null);
    const labels = useRef<HTMLDivElement>(null);
    const themeRef = useRef(theme);
    const engineRef = useRef<{ setTheme: (theme: 'dark' | 'light') => void; redraw: () => void } | null>(null);

    useEffect(() => { themeRef.current = theme; engineRef.current?.setTheme(theme); engineRef.current?.redraw(); }, [theme]);

    useEffect(() => {
        const el = canvas.current;
        if (!el) return;
        let disposed = false, cleanup = () => {};
        const controller = new AbortController();
        const load = (url: string) => fetch(url, { signal: controller.signal }).then(r => { if (!r.ok) throw new Error(url); return r.json(); });
        // One quiet retry: a dropped request on a weak connection should not cost the visitor the city.
        const get = (url: string) => load(url).catch(async error => { if (disposed) throw error; await new Promise(done => setTimeout(done, 1200)); return load(url); });

        Promise.all([import('./cityEngine'), get('/jerusalem-replay.json') as Promise<Replay>, get('/city-morphs.json') as Promise<Morphs>]).then(async ([{ createCity }, replay, morphs]) => {
            if (disposed) return;
            const engine = createCity(el, replay, morphs);
            engine.setTheme(themeRef.current); await engine.ready();
            if (disposed) { engine.dispose(); return; }
            engine.setTheme(themeRef.current);
            const phone = () => window.innerWidth <= 900;
            let phase = -1, target = 0, visible = 1, leaving = false, frame = 0, last = 0, clockTime = 0, hover = -1, started = 0;
            let pointer: { x: number; y: number } | null = null, moved = false, px = 0, py = 0;
            let quality = Math.min(window.devicePixelRatio, phone() ? 1.75 : 2), slow = 0, seen = 0, dayScroll = 0, heroShift = .16;
            // Phones: how far the city still is under the portrait's screen (1 = a whole screen), how far it has turned on its way up, where the question's map fits, and how the map rides with its chapter's window.
            let played = false, below = 0, reveal = 0, ask = { sy: .2, far: 1 }, ride = ACTS.map(() => 0), along = ACTS.map(() => .5);
            const eased = ACTS.map(() => .5);

            const resize = () => { engine.resize(window.innerWidth, el.clientHeight, quality); measure(); wake(); };
            // Each act holds while its section is being read, and travels between them.
            const measure = () => {
                const vh = window.innerHeight, y = window.scrollY;
                const spans = ACTS.map(({ id }) => { const r = document.getElementById(id)?.getBoundingClientRect(); return r ? { top: r.top + y, bottom: r.bottom + y } : { top: 0, bottom: 0 }; });
                const small = phone();
                const hold = spans.map(({ top, bottom }, i): [number, number] => {
                    if (i === 0) return [0, vh * .12];
                    if (i === 1) return [top - vh * .1, Math.max(top, bottom - vh * 1.02)];
                    const a = top - vh * (i === 2 ? small ? 1.05 : .55 : .3); return [a, i === 4 ? Infinity : Math.max(a, bottom - vh * .78)];
                });
                const pin = document.querySelector<HTMLElement>('.overture-pin'), pinned = small && motion && !!pin && getComputedStyle(pin).position === 'sticky'; played = pinned;
                if (played) { hold[0][1] = spans[1].top - vh * .42; hold[1][0] = spans[1].top - vh * .1; }
                if (small) {
                    // Each map scrolls away with its own window, and the next one is swapped in while neither is on screen.
                    const tops = ACTS.map(({ id }, i) => i < 2 ? 0 : (document.querySelector(`#${id} .act-window`)?.getBoundingClientRect().top ?? 0) / vh);
                    ride = tops.map((top, i) => i < 2 ? 0 : clamp(top, -1.4, 1.4));
                    for (const i of [2, 3]) { hold[i][1] = y + tops[i] * vh + vh * .64; hold[i + 1][0] = hold[i][1] + vh * .3; }
                    const words = document.querySelector('.question-pin .day-readout')?.getBoundingClientRect(), page = document.querySelector('.question-pin')?.getBoundingClientRect();
                    if (words && page) { const used = clamp((words.bottom - page.top) / vh, .3, .75); ask = { sy: used / 2 - .01, far: Math.max(1, .54 / (1 - used)) }; }
                }
                along = spans.map(({ top, bottom }) => clamp((y + vh * .8 - top) / Math.max(1, bottom - top + vh * .6)));
                below = played ? 1 - clamp(y / vh) : 0;
                reveal = played ? ease(clamp((y / vh - .3) / .9)) : 0;
                target = 0;
                for (let i = 0; i < hold.length; i++) {
                    if (y >= hold[i][0]) target = i;
                    if (i < 4 && y > hold[i][1]) target = i + clamp((y - hold[i][1]) / Math.max(1, hold[i + 1][0] - hold[i][1]));
                }
                if (!motion) target = Math.round(target);
                dayScroll = clamp((y - spans[1].top) / Math.max(1, spans[1].bottom - spans[1].top - vh));
                // On a wide screen the next chapter takes this very map over (scenes/approach.ts), so it stays until it is covered.
                const next = motion && !small ? document.getElementById('shared')?.getBoundingClientRect() : null, handed = !!next && next.height > vh * 1.5; leaving = handed && next.top < vh * .55;
                visible = handed ? (next.top < -vh * 1.2 ? 0 : 1 - city.covered) : 1 - clamp((y - (spans[4].bottom - vh * .8)) / (vh * .45));
                const figure = document.querySelector('.overture-portrait')?.getBoundingClientRect();
                if (figure) heroShift = (figure.top + figure.height * .62) / vh - .5;
                el.style.opacity = visible.toFixed(3);
                el.style.visibility = visible > 0 ? 'visible' : 'hidden';
                // While the canvas is hidden nobody sees it travel, so arrive in place.
                if (visible === 0) { phase = 4; along.forEach((v, i) => { eased[i] = v; }); }
            };
            const compose = (): View => {
                const i = Math.min(3, Math.floor(phase)), t = clamp(phase - i), e = ease(t), a = ACTS[i], b = ACTS[i + 1], small = phone();
                const pick = (key: 'distance' | 'sx' | 'sy') => lerp(small ? a.phone[key] ?? 0 : a[key], small ? b.phone[key] ?? 0 : b[key], e);
                const mirror = rtl && !small ? -1 : 1;
                // The hero keeps the city beside the portrait, on the right in both languages.
                const side = (act: Act) => act.id === 'intro' ? (rtl ? .2 : .13) : act.sx * mirror;
                // Phones: where each act's map sits, and how far away it is.
                // A phone on its side has no room below the words, so the map stands beside them.
                const lying = small && window.innerHeight < 500, dir = rtl ? -1 : 1;
                const aside = (act: number) => !lying ? 0 : act === 0 ? .14 * dir : act === 1 ? .26 * dir : 0;
                const place = (act: number) => lying && act < 2 ? (act ? .06 : .04 + below) : act === 0 ? (played ? .035 + below : heroShift) : act === 1 ? ask.sy : ACTS[act].phone.sy + ride[act];
                const far = (act: number) => lying ? ACTS[act].phone.distance * [.74, .56, .7, .74, .7][act] : ACTS[act].phone.distance * (act === 0 ? lerp(1, .98, reveal) : act === 1 ? ask.far : 1);
                const wide = small ? 1 : clamp(1.6 / (window.innerWidth / window.innerHeight), .92, 1.35);
                const travel = (act: number, k: 0 | 1) => motion ? (eased[act] - .5) * TRAVEL[act][k] : 0;
                const sway = motion ? Math.sin(clockTime * .09) * 3.2 : 0, k = 1 - e * .6;
                return {
                    from: a.place, to: b.place, mix: t,
                    azimuth: lerp(a.azimuth + travel(i, 0) + (i === 0 ? reveal * 46 : 0), b.azimuth + travel(i + 1, 0), e) * mirror + sway + px * 5 * k, polar: lerp(a.polar + travel(i, 1) - (i === 0 ? reveal * 9 : 0), b.polar + travel(i + 1, 1), e) + py * 2.5 * k,
                    distance: (small ? lerp(far(i), far(i + 1), e) : pick('distance')) * wide, tx: lerp(a.tx, b.tx, e), tz: lerp(a.tz, b.tz, e), sx: small ? lerp(aside(i), aside(i + 1), e) : lerp(side(a), side(b), e), sy: !small ? pick('sy') : i >= 2 && t > 0 ? place(i + 1) : lerp(place(i), place(i + 1), e),
                    height: lerp(a.height, b.height, e) * (motion ? ease(clamp((clockTime - started) / 2.4)) : 1), bin: city.time, clockTime: motion ? clockTime : 3,
                };
            };
            const tick = (now: number) => {
                frame = 0;
                const dt = Math.min(.05, last ? (now - last) / 1000 : .016), raw = last ? now - last : 16; last = now;
                if (motion) clockTime += dt;
                phase = phase < 0 || !motion ? target : phase + (target - phase) * (1 - Math.exp(-dt * 5.2));
                if (Math.abs(target - phase) < .0004) phase = target;
                along.forEach((v, i) => { eased[i] += (v - eased[i]) * (1 - Math.exp(-dt * 5.2)); });
                // Whose clock is it: the scroll (question), the reader's choice (chapter two), or the city's own.
                const act = Math.round(target);
                const goal = act === 1 && motion ? 20 + dayScroll * 74 : act === 3 ? city.choice : null;
                if (goal !== null) city.time = motion && Math.abs(goal - city.time) > .04 ? city.time + (goal - city.time) * (1 - Math.exp(-dt * 6)) : goal;
                else if (motion && city.playing) city.time = (city.time + dt * (clockTime < 6 && city.time < 31 ? 2.3 : .75)) % 96;
                city.emit();
                if (pointer && motion) { px += (pointer.x / window.innerWidth - .5 - px) * .04; py += (pointer.y / window.innerHeight - .5 - py) * .04; }
                engine.render(city.view = compose());
                labels.current?.querySelectorAll('p').forEach((label, i) => { label.dataset.on = String(Math.abs(phase - 2 - i) < .22 && visible > .6 && !leaving); });
                if (moved || hover >= 0) {
                    const jerusalem = Math.abs(phase - act) < .08 && ACTS[act].place === 0;
                    if (moved) hover = pointer ? engine.pick(pointer.x, pointer.y, jerusalem) : engine.pick(0, 0, false);
                    const bin = Math.floor(city.time) % 96;
                    city.probe(hover >= 0 && jerusalem && pointer ? { ...pointer, bin, count: replay.links[hover].bins[bin] } : null);
                    if (!jerusalem) hover = engine.pick(0, 0, false);
                    moved = false;
                }
                // Trade resolution for smoothness on slower graphics hardware.
                if (++seen > 20 && raw < 200) { slow = slow * .95 + raw * .05; if (seen > 90 && slow > 24 && quality > 1) { quality = Math.max(1, quality - .4); seen = 0; slow = 0; engine.resize(window.innerWidth, el.clientHeight, quality); } }
                if (visible > 0 && !document.hidden && motion) frame = requestAnimationFrame(tick);
            };
            const wake = () => { if (!frame && visible > 0 && !document.hidden) { last = 0; frame = requestAnimationFrame(tick); } };
            const onScroll = () => { measure(); wake(); };
            const onPointer = (event: PointerEvent) => {
                if (event.pointerType !== 'mouse') return;
                const free = !(event.target as Element).closest?.('a, button, input, video, .site-header, .road-nav, .act-copy, .offers-band, .after-city, .finale, dialog');
                pointer = { x: event.clientX, y: event.clientY }; moved = true;
                if (!free) { hover = engine.pick(0, 0, false); city.probe(null); moved = false; }
                wake();
            };
            const onLeave = () => { pointer = null; moved = true; wake(); };

            started = clockTime;
            city.ready = true;
            if (!motion) city.time = 31;
            resize(); measure(); wake();
            engineRef.current = { setTheme: engine.setTheme, redraw: wake };
            document.documentElement.dataset.city = 'ready';
            window.addEventListener('scroll', onScroll, { passive: true });
            window.addEventListener('resize', resize);
            window.addEventListener('pointermove', onPointer, { passive: true });
            window.addEventListener('city:redraw', wake); window.addEventListener('city:cover', onScroll);
            document.documentElement.addEventListener('pointerleave', onLeave);
            document.addEventListener('visibilitychange', wake);
            cleanup = () => {
                cancelAnimationFrame(frame); engineRef.current = null; city.ready = false; city.probe(null);
                delete document.documentElement.dataset.city;
                window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onPointer); window.removeEventListener('city:redraw', wake); window.removeEventListener('city:cover', onScroll);
                document.documentElement.removeEventListener('pointerleave', onLeave); document.removeEventListener('visibilitychange', wake);
                engine.dispose();
            };
        }).catch(() => {
            // No WebGL, or offline: the rendered 07:45 still and the project images stand in.
            if (disposed) return;
            city.time = 31; city.playing = false; city.emit();
            document.documentElement.dataset.city = 'none';
        });
        return () => { disposed = true; controller.abort(); cleanup(); };
    }, [motion, rtl]);

    return (
        <>
            <canvas ref={canvas} className="city-world" aria-hidden="true" />
            <div ref={labels} className="place-labels" aria-hidden="true">{places.map(p => <p key={p.place}><strong>{p.place}</strong>{p.note}</p>)}</div>
        </>
    );
}

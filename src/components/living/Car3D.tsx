'use client';

import { useEffect, useRef, useState } from 'react';
import SceneCanvas from './SceneCanvas';
import { makeSignal } from './useSectionProgress';

// The scroll car as a real model. A still of the same model stands in until it has loaded,
// which starts once the page is quiet (or on the first scroll). progress = signed scroll speed.
export default function Car3D({ way }: { way: 'down' | 'across' }) {
    const host = useRef<HTMLSpanElement>(null);
    const [signal] = useState(makeSignal);
    const [wanted, setWanted] = useState(false), [live, setLive] = useState(false);
    useEffect(() => {
        let y = window.scrollY, at = performance.now(), stop: ReturnType<typeof setTimeout> | undefined;
        const onScroll = () => {
            const now = performance.now(), dt = Math.max(8, now - at), dy = window.scrollY - y; y = window.scrollY; at = now;
            if (Math.abs(dy) < 1) return;
            setWanted(!!host.current?.getClientRects().length);
            signal.set(Math.max(-1, Math.min(1, dy / dt / 2.2)) || 0);
            clearTimeout(stop); stop = setTimeout(() => { signal.set(0); }, 110);
        };
        // The header car is hidden until the page scrolls, so only the rail's loads ahead.
        const quiet = setTimeout(() => { if (way === 'down') setWanted(!!host.current?.getClientRects().length); }, 2500);
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => { clearTimeout(stop); clearTimeout(quiet); window.removeEventListener('scroll', onScroll); };
    }, [signal, way]);
    return <span ref={host} className="car-3d" data-live={live && wanted} data-way={way}>{!(live && wanted) && ['dark', 'light'].map(theme => <img key={theme} className={`car-still theme-only-${theme}`} src={`/city/car-${way}-${theme}.webp`} alt="" loading="lazy" />)}{wanted && <SceneCanvas name={way === 'down' ? 'carDown' : 'carAcross'} signal={signal} onReady={() => setLive(true)} />}</span>;
}

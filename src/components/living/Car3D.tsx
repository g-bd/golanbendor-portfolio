'use client';

import { useEffect, useRef, useState } from 'react';
import CarIcon from '@/components/site/CarIcon';
import SceneCanvas from './SceneCanvas';
import { makeSignal } from './useSectionProgress';

// The scroll car as a real model. The flat render stands in until the first scroll, so pages
// where nobody scrolls never load it. progress = signed scroll speed.
export default function Car3D({ id, way }: { id: string; way: 'down' | 'across' }) {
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
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => { clearTimeout(stop); window.removeEventListener('scroll', onScroll); };
    }, [signal]);
    return <span ref={host} className="car-3d" data-live={live && wanted} data-way={way}>{!(live && wanted) && <CarIcon gradientId={id} />}{wanted && <SceneCanvas name={way === 'down' ? 'carDown' : 'carAcross'} signal={signal} onReady={() => setLive(true)} />}</span>;
}

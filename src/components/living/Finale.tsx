'use client';

import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { living } from '@/data/livingContent';
import { useLanguage } from '@/context/LanguageContext';
import SceneCanvas from './SceneCanvas';
import { makeSignal, useSectionProgress } from './useSectionProgress';

// The end of the road: scrolling drives the car along the logo to its pin.
export default function Finale({ motion, children }: { motion: boolean; children: ReactNode }) {
    const { language } = useLanguage();
    const root = useRef<HTMLElement>(null);
    const [signal] = useState(makeSignal);
    const [arrived, setArrived] = useState(!motion), [shown, setShown] = useState(true);
    const onChange = useCallback((box: DOMRect, vh: number) => {
        if (box.top > vh && document.documentElement.dataset.handoff) { delete document.documentElement.dataset.handoff; window.dispatchEvent(new Event('road:release')); }
        // The footer pushes the scene up at the very end. The rail goes up with it, so the two roads stay joined.
        document.querySelector<HTMLElement>('.road-nav')?.style.setProperty('--rail-lift', `${Math.min(0, Math.max(-vh, box.bottom - vh)).toFixed(1)}px`);
        // Phones: message first; then the road holds the screen while the car drives it.
        const small = window.innerWidth <= 900, copy = small && root.current?.querySelector('.finale-copy')?.getBoundingClientRect();
        signal.set(!motion ? 1 : copy ? Math.min(1, Math.max(0, (vh * .95 - copy.bottom) / Math.max(1, box.bottom - copy.bottom - vh * .1))) : Math.min(1, Math.max(0, (vh * .9 - box.top) / Math.max(1, box.height - vh * .2))));
        setArrived(signal.progress > .9); setShown(small || signal.progress > .28);
    }, [motion, signal]);
    useSectionProgress(root, onChange);
    // The menu's Contact link lands here from anywhere, so the road's code is fetched once the page has settled.
    useEffect(() => { const timer = setTimeout(() => { import('./scenes/stage').then(() => import('./scenes/finale')).catch(() => {}); }, 4000); return () => clearTimeout(timer); }, []);
    return (
        <section ref={root} id="contact" className="finale" data-still={!motion}>
            <div className="finale-pin">
                <SceneCanvas name="finale" signal={signal} drag />
                <div className="finale-copy" data-shown={shown}>{children}</div>
                {motion && <button className="finale-again" data-on={arrived} tabIndex={arrived ? 0 : -1} onClick={() => { signal.fire(); }}><RotateCw size={16} />{living[language].again}</button>}
            </div>
        </section>
    );
}

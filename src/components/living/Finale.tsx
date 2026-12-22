'use client';

import { ReactNode, useCallback, useRef, useState } from 'react';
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
        // Phones: message first, then the road in its own space, driven by its own box.
        const own = window.innerWidth <= 900 && root.current?.querySelector('.scene')?.getBoundingClientRect();
        signal.set(!motion ? 1 : own ? Math.min(1, Math.max(0, (vh * .95 - own.top) / own.height)) : Math.min(1, Math.max(0, (vh * .9 - box.top) / Math.max(1, box.height - vh * .2))));
        setArrived(signal.progress > .9); setShown(!!own || signal.progress > .33);
    }, [motion, signal]);
    useSectionProgress(root, onChange);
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

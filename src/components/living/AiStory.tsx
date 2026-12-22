'use client';

import { useCallback, useRef, useState } from 'react';
import { living } from '@/data/livingContent';
import { useLanguage } from '@/context/LanguageContext';
import SceneCanvas from './SceneCanvas';
import { makeSignal, useSectionProgress } from './useSectionProgress';

// Survey forms become a planning report as the page scrolls: one pinned 3D shot, one sentence
// at a time. The step buttons jump to a moment. With motion off, they simply change the scene.
const SPAN = 4.45;
export default function AiStory({ motion }: { motion: boolean }) {
    const { language } = useLanguage();
    const t = living[language].report;
    const root = useRef<HTMLDivElement>(null);
    const [signal] = useState(makeSignal);
    const [step, setStep] = useState(4);
    const onChange = useCallback((box: DOMRect, vh: number) => {
        if (!motion) { if (!signal.action) { signal.set(4); setStep(4); } return; }
        const x = Math.min(SPAN, Math.max(0, -box.top / Math.max(1, box.height - vh)) * SPAN), i = Math.floor(x), f = Math.min(1, Math.max(0, (x - i - .3) / .62));
        signal.set(Math.min(4, i + f * f * (3 - 2 * f)));
        setStep(Math.min(4, Math.round(signal.progress)));
    }, [motion, signal]);
    useSectionProgress(root, onChange);
    const go = (i: number) => {
        const el = root.current; if (!el) return;
        if (motion) { window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (i + .12) / SPAN * (el.offsetHeight - window.innerHeight), behavior: 'smooth' }); return; }
        signal.set(i); signal.fire(); setStep(i); el.querySelector('canvas')?.dispatchEvent(new Event('scene:redraw'));
    };
    return (
        <div ref={root} className="ai-story" data-still={!motion}>
            <div className="ai-pin">
                <SceneCanvas name="story" signal={signal} />
                <div className="ai-head"><h3>{t.title}</h3></div>
                <div className="ai-foot">
                    <p className="ai-line" aria-live="polite" key={step}>{t.steps[step].line}</p>
                    <ol>{t.steps.map((s, i) => <li key={s.name}><button aria-pressed={step === i} data-passed={i < step} onClick={() => go(i)}><span>{s.name}</span></button></li>)}</ol>
                    <p className="fine">{t.note}</p>
                </div>
            </div>
        </div>
    );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { living } from '@/data/livingContent';
import { useLanguage } from '@/context/LanguageContext';
import SceneCanvas from './SceneCanvas';
import { makeSignal, useSectionProgress } from './useSectionProgress';

// A shared fleet for the Tel Aviv area, in five steps: one ride, the streets around it, the whole area, the same
// morning with today's private cars, and a fleet that picks people up at stops. Scrolling pulls the camera back; the buttons jump. The figures come from the
// runs themselves (scripts/living/build-shared.py and the 2019 paper).
const STEPS = 5;
export default function SharedCity({ motion }: { motion: boolean }) {
    const { language } = useLanguage();
    const t = living[language].shared;
    const root = useRef<HTMLElement>(null), cities = useRef<HTMLDivElement>(null), chosen = useRef(false), told = useRef('0000');
    const [signal] = useState(makeSignal);
    const [step, setStep] = useState(0);
    const [riders, setRiders] = useState('0000');
    const show = useCallback((i: number) => { signal.look(i); setStep(i); }, [signal]);
    useEffect(() => {
        signal.look(0); if (!motion) signal.set(.3);
        signal.listen({ tell: states => { const now = states.join(''); if (now !== told.current) { told.current = now; setRiders(now); } }, place: (i, x, y, seen) => {
            const el = cities.current?.children[i] as HTMLElement | undefined, box = cities.current; if (!el || !box) return;
            el.style.opacity = seen.toFixed(2); el.style.transform = `translate(${(x * box.clientWidth).toFixed(1)}px, ${(y * box.clientHeight).toFixed(1)}px)`;
        } });
    }, [motion, signal]);
    useSectionProgress(root, useCallback((box: DOMRect, vh: number) => {
        // Without WebGL the section is an ordinary one beside a still of the shared fleet, and only the buttons change it.
        if (!motion || box.height < vh * 1.5) { if (motion && !chosen.current) { chosen.current = true; show(2); } return; }
        const x = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - vh))) * STEPS; signal.set(x);
        const i = Math.min(STEPS - 1, Math.floor(x)); if (i !== signal.focus) show(i);
    }, [motion, show, signal]));
    const go = (i: number) => {
        const el = root.current; if (!el) return;
        if (motion && el.offsetHeight > window.innerHeight * 1.5) { window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (i + .6) / STEPS * (el.offsetHeight - window.innerHeight), behavior: 'smooth' }); return; }
        signal.set(i + .8); show(i); el.querySelector('canvas')?.dispatchEvent(new Event('scene:redraw'));
    };
    const now = t.steps[step];
    return (
        <section ref={root} id="shared" className="shared" data-still={!motion} aria-labelledby="shared-title">
            <div className="shared-pin">
                <SceneCanvas name="fleet" signal={signal} still="shared" />
                <div ref={cities} className="shared-cities" aria-hidden="true">{t.cities.map((name, i) => <span key={name} data-sea={i === 4 || undefined}><b>{name}</b></span>)}</div>
                <div className="shared-copy">
                    <h2 id="shared-title">{t.title}</h2>
                    <p className="shared-text">{t.text}</p>
                    <div className="shared-modes" role="group" aria-label={t.choose}>{t.steps.map((m, i) => <button key={m.name} aria-pressed={step === i} data-passed={i < step} onClick={() => go(i)}>{m.name}</button>)}</div>
                    <div className="shared-now" key={step} data-step={step} aria-live="polite">
                        <p className="shared-number"><b dir="ltr">{now.number}</b><span>{now.unit}</span></p>
                        <p className="shared-line">{now.line}</p>
                        {step === 0 && motion && <ul className="shared-riders" aria-hidden="true">{[...riders].map((s, i) => <li key={i} data-state={s}><svg viewBox="0 0 20 22" width="20" height="22"><circle cx="10" cy="5.4" r="4.4" /><path d="M1.5 22c0-6.4 3.4-10 8.5-10s8.5 3.6 8.5 10z" /></svg><span>{t.riding[+s]}</span></li>)}</ul>}
                        {now.facts.length > 0 && <dl>{now.facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
                    </div>
                    <p className="fine">{t.note} <a href={`/${language}/research/shared-automated-fleet/`}>{t.link}<ArrowUpRight size={14} /></a></p>
                </div>
            </div>
        </section>
    );
}

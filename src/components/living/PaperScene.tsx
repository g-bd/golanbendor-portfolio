'use client';

import { useEffect, useRef, useState } from 'react';
import { living } from '@/data/livingContent';
import { useLanguage } from '@/context/LanguageContext';
import { useMotion } from '@/context/MotionContext';
import SceneCanvas from './SceneCanvas';
import { makeSignal } from './useSectionProgress';

/** The 2018 paper: three versions of one morning, with how people travelled in each. It moves on by itself until the reader picks one. */
export function LanesScene({ on = true }: { on?: boolean }) {
    const { language } = useLanguage();
    const { motion } = useMotion();
    const t = living[language].lanes;
    const root = useRef<HTMLDivElement>(null);
    const [signal] = useState(() => Object.assign(makeSignal(), { focus: 0 }));
    const [step, setStep] = useState(0), [held, setHeld] = useState(false);
    useEffect(() => { signal.look(step); root.current?.querySelector('canvas')?.dispatchEvent(new Event('scene:redraw')); }, [signal, step]);
    useRest(root, signal, on);
    useEffect(() => {
        if (!on || held || !motion) return;
        const timer = setInterval(() => setStep(s => (s + 1) % 3), 15000);
        return () => clearInterval(timer);
    }, [on, held, motion]);
    const now = t.steps[step];
    return (
        <div ref={root} className="paper-scene lanes-scene">
            <SceneCanvas name="lanes" signal={signal} still="paper-5" drag />
            <div className="lanes-panel">
                <div className="lanes-steps" role="group" aria-label={t.choose}>{t.steps.map((s, i) => <button key={s.name} tabIndex={on ? 0 : -1} aria-pressed={step === i} onClick={() => { setHeld(true); setStep(i); }}>{s.name}</button>)}</div>
                <p className="lanes-title">{t.split}</p>
                <ul className="lanes-split">{t.modes.map((name, i) => <li key={name} style={{ flexGrow: now.split[i] }}><b dir="ltr">{now.split[i]}%</b><span>{name}</span></li>)}</ul>
                <p className="lanes-times"><span>{t.bus} <b>{now.bus}</b></span><span>{t.car} <b>{now.car}</b></span></p>
            </div>
        </div>
    );
}

/** The 2019 paper: a hundred requests for a ride, and how many are turned down with each fleet size. */
export function CrowdScene({ on = true }: { on?: boolean }) {
    const { language } = useLanguage();
    const { motion } = useMotion();
    const t = living[language].crowd;
    const root = useRef<HTMLDivElement>(null);
    const [signal] = useState(() => Object.assign(makeSignal(), { focus: 0 }));
    const [step, setStep] = useState(0), [held, setHeld] = useState(false);
    useEffect(() => { signal.look(step); root.current?.querySelector('canvas')?.dispatchEvent(new Event('scene:redraw')); }, [signal, step]);
    useRest(root, signal, on);
    useEffect(() => {
        if (!on || held || !motion) return;
        const timer = setInterval(() => setStep(s => 1 - s), 12000);
        return () => clearInterval(timer);
    }, [on, held, motion]);
    return (
        <div ref={root} className="paper-scene lanes-scene">
            <SceneCanvas name="crowd" signal={signal} still="paper-4" drag />
            <div className="lanes-panel crowd-panel">
                <div className="lanes-steps" data-two role="group" aria-label={t.choose}>{t.steps.map((s, i) => <button key={s.name} tabIndex={on ? 0 : -1} aria-pressed={step === i} onClick={() => { setHeld(true); setStep(i); }}>{s.name}</button>)}</div>
                <p className="crowd-number"><b dir="ltr">{t.steps[step].missed}</b> {t.missed}</p>
            </div>
        </div>
    );
}

/** Stops a scene that has faded behind another one, and starts it again before it fades back in. */
export function useRest(root: React.RefObject<HTMLElement | null>, signal: ReturnType<typeof makeSignal>, on: boolean) {
    useEffect(() => {
        if (on) { signal.rest(false); root.current?.querySelector('canvas')?.dispatchEvent(new Event('scene:redraw')); return; }
        const timer = setTimeout(() => signal.rest(true), 700);
        return () => clearTimeout(timer);
    }, [on, root, signal]);
}

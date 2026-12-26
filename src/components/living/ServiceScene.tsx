'use client';

import { useEffect, useRef, useState } from 'react';
import { living } from '@/data/livingContent';
import type { ServiceSlug } from '@/data/servicesContent';
import { useLanguage } from '@/context/LanguageContext';
import { useMotion } from '@/context/MotionContext';
import ArticleScene from './ArticleScene';
import { LanesScene } from './PaperScene';
import SceneCanvas from './SceneCanvas';
import { makeSignal } from './useSectionProgress';

/** The five steps from loose forms to a report. It moves on by itself until the reader picks a step. */
function StepsScene() {
    const { language } = useLanguage();
    const { motion } = useMotion();
    const t = living[language].report;
    const root = useRef<HTMLDivElement>(null);
    const [signal] = useState(() => Object.assign(makeSignal(), { progress: 0 }));
    const [step, setStep] = useState(0), [held, setHeld] = useState(false);
    useEffect(() => {
        const redraw = () => root.current?.querySelector('canvas')?.dispatchEvent(new Event('scene:redraw'));
        if (!motion) { signal.set(step); redraw(); return; }
        const from = signal.progress, start = performance.now(), length = 900 + Math.abs(step - from) * 500;
        let frame = requestAnimationFrame(function move(now) {
            const x = Math.min(1, (now - start) / length); signal.set(from + (step - from) * x * x * (3 - 2 * x)); redraw();
            if (x < 1) frame = requestAnimationFrame(move);
        });
        return () => cancelAnimationFrame(frame);
    }, [signal, step, motion]);
    useEffect(() => {
        if (held || !motion) return;
        const timer = setInterval(() => setStep(s => (s + 1) % 5), 4200);
        return () => clearInterval(timer);
    }, [held, motion]);
    return (
        <div ref={root} className="paper-scene steps-scene">
            <SceneCanvas name="story" signal={signal} still="story" />
            <p className="steps-line" key={step}>{t.steps[step].line}</p>
            <div className="lanes-steps" role="group" aria-label={t.title}>{t.steps.map((s, i) => <button key={s.name} aria-pressed={step === i} onClick={() => { setHeld(true); setStep(i); }}>{s.name}</button>)}</div>
        </div>
    );
}

/** The narrower services open with the scene of the article that explains the same subject. */
const ARTICLES: Partial<Record<ServiceSlug, string>> = { 'matsim-consulting': 'what-matsim-models', 'traffic-count-planning': 'where-to-count-traffic', 'transport-model-review': 'validation-before-automation' };

export default function ServiceScene({ slug }: { slug: ServiceSlug }) {
    const { language } = useLanguage();
    const t = living[language], ai = slug === 'ai-workshops';
    const article = ARTICLES[slug];
    if (article) return <ArticleScene slug={article} language={language} />;
    if (slug === 'ai-for-planning-teams') return <figure className="article-scene"><SceneCanvas name="google" still="google" drag /><figcaption>{t.projects.google.text}<small>{t.projects.google.hint}</small></figcaption></figure>;
    return <figure className="article-scene" data-own={ai ? 'steps' : 4}>{ai ? <StepsScene /> : <LanesScene />}<figcaption>{!ai && t.papers.scenes[4]}<small>{ai ? t.report.note : t.lanes.note}</small></figcaption></figure>;
}

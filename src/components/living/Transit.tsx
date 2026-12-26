'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { living } from '@/data/livingContent';
import { external, VIEWERS } from '@/lib/site';
import { useLanguage } from '@/context/LanguageContext';
import Note from './Note';
import SceneCanvas from './SceneCanvas';
import { between, makeSignal, useSectionProgress } from './useSectionProgress';

/** One survey scene. Its caption is ordinary text that the scene moves to the station or street it is about. */
export function TransitScene({ name }: { name: 'rail' | 'bus' }) {
    const { language } = useLanguage();
    const t = living[language].transit[name];
    const root = useRef<HTMLDivElement>(null), tip = useRef<HTMLParagraphElement>(null);
    const [signal] = useState(makeSignal);
    useEffect(() => {
        let said = '';
        signal.listen({ label: (text, x, y) => {
            const el = tip.current, box = root.current; if (!el || !box) return;
            el.dataset.on = String(text !== null); if (text === null) return;
            if (text !== said) { said = text; const [title, number, year] = text.split('|'); el.querySelector('strong')!.textContent = title; el.querySelector('b')!.textContent = number; el.querySelector('i')!.textContent = year; }
            const half = el.offsetWidth / 2 + 8, px = Math.min(box.clientWidth - half, Math.max(half, x * box.clientWidth));
            el.style.transform = `translate(${px.toFixed(1)}px, ${Math.max(el.offsetHeight + 6, y * box.clientHeight).toFixed(1)}px)`;
        } });
    }, [signal]);
    useSectionProgress(root, useCallback((box: DOMRect, vh: number) => { signal.set(between(vh - box.top, 0, vh + box.height)); }, [signal]));
    return (
        <div ref={root} className="transit-scene" role="img" aria-label={t.alt}>
            <SceneCanvas name={name} signal={signal} still={name} drag />
            <p ref={tip} className="scene-tip" aria-hidden="true"><span><strong /><b dir="ltr" /> {t.unit} <i dir="ltr" /></span></p>
        </div>
    );
}

/** Two public surveys side by side: every train station that was counted, every street the buses run on. */
export default function Transit() {
    const { language } = useLanguage();
    const t = living[language].transit;
    return (
        <article className="transit">
            <div className="transit-head"><h3><a href={`/${language}/work/transit/`}>{t.title}<ArrowUpRight size={26} /></a></h3><p>{t.text}</p></div>
            <div className="transit-pair">
                {(['rail', 'bus'] as const).map(name => (
                    <div key={name}>
                        <TransitScene name={name} />
                        <h4>{t[name].title}</h4><p>{t[name].text}</p>
                        <a className="text-link" href={VIEWERS[name]} {...external}>{t.open}<ArrowUpRight size={17} /></a>
                    </div>
                ))}
            </div>
            <Note>{t.note}</Note>
        </article>
    );
}

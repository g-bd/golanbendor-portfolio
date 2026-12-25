'use client';

import { useCallback, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { living } from '@/data/livingContent';
import { asset } from '@/lib/site';
import type { Paper } from '@/data/siteContent';
import { useLanguage } from '@/context/LanguageContext';
import SceneCanvas from './SceneCanvas';
import { makeSignal, useSectionProgress } from './useSectionProgress';

/** The papers beside one 3D city that acts out the paper being read. */
export default function Papers({ papers }: { papers: Paper[] }) {
    const { language } = useLanguage();
    const t = living[language].papers;
    const list = useRef<HTMLDivElement>(null);
    const [signal] = useState(makeSignal);
    const [active, setActive] = useState(0);
    const show = useCallback((i: number) => { signal.set(i); setActive(i); list.current?.parentElement?.querySelector('canvas')?.dispatchEvent(new Event('scene:redraw')); }, [signal]);
    useSectionProgress(list, useCallback((_: DOMRect, viewport: number) => {
        const line = viewport * (window.innerWidth <= 900 ? .72 : .5), rows = [...(list.current?.querySelectorAll('.papers-item') ?? [])].map(e => { const b = e.getBoundingClientRect(); return Math.abs(b.top + b.height / 2 - line); });
        const nearest = rows.indexOf(Math.min(...rows)); if (nearest >= 0 && nearest !== signal.progress) show(nearest);
    }, [show, signal]));
    return (
        <div className="papers">
            <div className="papers-stage">
                <SceneCanvas name="papers" signal={signal} still="papers" drag />
                <p className="papers-note" key={active}>{t.scenes[active]}</p>
            </div>
            <div className="papers-list" ref={list}>
                {papers.map((paper, i) => (
                    <a className="papers-item" data-on={i === active} key={paper.doi} href={`https://doi.org/${paper.doi}`} target="_blank" rel="noopener noreferrer" onPointerEnter={event => { if (event.pointerType === 'mouse') show(i); }} onFocus={() => show(i)}>
                        <span className="papers-year" dir="ltr">{paper.year}</span>
                        <h3>{paper.title}</h3><p>{paper.desc}</p>
                        <span className="papers-source"><img src={asset(`paper ${i + 1}.webp`)} alt="" loading="lazy" /><span><i dir="ltr">{paper.journal}</i><b>{t.read}<ArrowUpRight size={17} /></b></span></span>
                    </a>
                ))}
                <p className="fine">{t.note}</p>
            </div>
        </div>
    );
}

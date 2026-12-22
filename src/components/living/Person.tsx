'use client';

import { useCallback, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { content } from '@/data/siteContent';
import { useLanguage } from '@/context/LanguageContext';
import { asset, external, SCHOLAR } from '@/lib/site';
import { Career } from '@/components/site/AboutBlocks';
import SceneCanvas from './SceneCanvas';
import { between, makeSignal, useSectionProgress } from './useSectionProgress';

// The photograph stays beside the biography and the career while they scroll. It assembles
// from Jerusalem's road network on the way in and returns to it on the way out.
export default function Person({ motion }: { motion: boolean }) {
    const { language, direction } = useLanguage();
    const t = content[language];
    const root = useRef<HTMLDivElement>(null), figure = useRef<HTMLDivElement>(null);
    const [signal] = useState(makeSignal);
    const [ready, setReady] = useState(false), [solid, setSolid] = useState(true);
    const onChange = useCallback((box: DOMRect, vh: number) => {
        const small = window.innerWidth <= 900, own = figure.current?.getBoundingClientRect() ?? box;
        const arrive = small ? between(vh - own.top, vh * .12, vh * .72) : between(vh - box.top, vh * .05, vh * .7);
        const leave = small ? 0 : between(vh * 1.02 - box.bottom, 0, vh * .5);
        signal.set(motion ? Math.min(arrive, 1 - leave) : 1);
        setSolid(signal.progress > .985);
    }, [motion, signal]);
    useSectionProgress(root, onChange);
    return (
        <div ref={root} className="person">
            <div className="person-side">
                <div ref={figure} className="person-figure" data-solid={!ready || solid}>
                    {motion && <SceneCanvas name="portrait" signal={signal} onReady={() => setReady(true)} />}
                    <img src="/golan-portrait.webp" srcSet="/golan-portrait-mobile.webp 480w, /golan-portrait.webp 867w" sizes="(max-width: 900px) 70vw, 36vw" alt={t.fullName} width={867} height={1300} loading="lazy" />
                </div>
            </div>
            <div className="person-copy">
                <h2>{t.aboutTitle[0]} <span>{t.aboutTitle[1]}</span></h2>
                <p>{t.aboutText}</p><p>{t.aboutText2}</p>
                <ul>{t.proof.map(item => <li key={item}>{item}</li>)}</ul>
                <div className="act-links">
                    <a className="text-link" href={asset(direction === 'rtl' ? 'Golan_Resume_HE.pdf' : 'Golan_Resume.pdf')} {...external}>{t.resume}<ArrowUpRight size={18} /></a>
                    <a className="text-link secondary" href={SCHOLAR} {...external}>{t.scholar}<ArrowUpRight size={18} /></a>
                </div>
                <Career lang={language} />
            </div>
        </div>
    );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { DAY_TOTALS } from '@/data/cityDay';
import { living } from '@/data/livingContent';
import { useLanguage } from '@/context/LanguageContext';

// The AI-workflow story told with the same 96 bars in five arrangements. Each bar is one
// quarter hour; only transforms change, so CSS carries every transition.
const W = 960, H = 400, MAX = Math.max(...DAY_TOTALS), FLAGGED = [22, 46, 71];
const noise = (n: number) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
const FORMS = Array.from({ length: 8 }, (_, f) => ({ x: 78 + (f % 4) * 215 + noise(f) * 50, y: 34 + Math.floor(f / 4) * 188 + noise(f + 9) * 26, r: (noise(f + 20) - .5) * 17 }));
// The order in which the forms were "found": a fixed shuffle.
const SHUFFLE = Array.from({ length: 96 }, (_, i) => i).sort((a, b) => noise(a + 40) - noise(b + 40));
const SLOT = SHUFFLE.reduce<number[]>((all, value, slot) => { all[value] = slot; return all; }, []);

function pose(i: number, stage: number) {
    const v = DAY_TOTALS[i] / MAX, slot = SLOT[i];
    if (stage === 0) {
        const form = FORMS[slot % 8], k = Math.floor(slot / 8), a = form.r * Math.PI / 180;
        const lx = 18 + (k % 2) * 58, ly = 40 + Math.floor(k / 2) * 17;
        return { x: form.x + lx * Math.cos(a) - ly * Math.sin(a), y: form.y + lx * Math.sin(a) + ly * Math.cos(a), r: form.r, w: 14 + v * 26, h: 4 };
    }
    if (stage === 1) return { x: 60 + (slot % 8) * 108, y: 28 + Math.floor(slot / 8) * 29, r: 0, w: 6 + v * 78, h: 9 };
    if (stage < 4) return { x: 34 + Math.floor(i / 4) * 37.6, y: 90 + (i % 4) * 58, r: 0, w: 28, h: 6 + v * 36 };
    return { x: 30 + i * 9.4, y: 362 - v * 320, r: 0, w: 7, h: Math.max(1, v * 320) };
}

export default function PaperToReport({ motion }: { motion: boolean }) {
    const { language } = useLanguage();
    const t = living[language].report;
    const root = useRef<HTMLDivElement>(null);
    const [stage, setStage] = useState(0);
    const [auto, setAuto] = useState(true);
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: .45 });
        if (root.current) observer.observe(root.current);
        return () => observer.disconnect();
    }, []);
    useEffect(() => {
        if (!motion || !auto || !inView || stage >= 4) return;
        const timer = setTimeout(() => setStage(s => s + 1), stage ? 2600 : 1500);
        return () => clearTimeout(timer);
    }, [motion, auto, inView, stage]);
    const shown = motion || !auto ? stage : 4;
    return (
        <div ref={root} className="report" data-stage={shown}>
            <div className="report-head"><h3>{t.title}</h3><p>{t.intro}</p></div>
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.chart} direction="ltr">
                <g className="report-forms">{FORMS.map((f, i) => <g key={i} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.r.toFixed(1)})`}><rect width="132" height="160" rx="3" /><path d="M16 20h54M16 28h32" /></g>)}</g>
                <g className="report-axis">{[0, 6, 12, 18, 24].map(h => <text key={h} x={30 + h / 24 * 902} y="386" textAnchor="middle">{String(h).padStart(2, '0')}:00</text>)}<path d="M30 364H932" /></g>
                {DAY_TOTALS.map((_, i) => {
                    const p = pose(i, shown);
                    return <rect key={i} className="report-bar" width="1" height="1" data-peak={DAY_TOTALS[i] / MAX > .9} data-flag={FLAGGED.includes(i)}
                        style={{ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.r.toFixed(1)}deg) scale(${p.w.toFixed(1)}, ${p.h.toFixed(1)})`, transitionDelay: `${(i * 5)}ms` }} />;
                })}
            </svg>
            <ol className="report-steps">
                {t.steps.map((step, i) => (
                    <li key={step.name}>
                        <button aria-pressed={shown === i} onClick={() => { setAuto(false); setStage(i); }}>
                            <strong>{step.name}</strong>
                            <span><em>{t.hand}</em>{step.hand}</span>
                            <span><em>{t.ai}</em>{step.ai}</span>
                        </button>
                    </li>
                ))}
            </ol>
            <p className="fine">{t.note}</p>
        </div>
    );
}

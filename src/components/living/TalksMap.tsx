'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import map from '@/data/talksMap.json';
import { archive } from '@/data/siteContent';
import { living } from '@/data/livingContent';
import { useLanguage } from '@/context/LanguageContext';
import SceneCanvas from './SceneCanvas';
import { between, makeSignal, useSectionProgress } from './useSectionProgress';

// A globe with a line from Tel Aviv to every city of the talks. Scrolling turns it; pointing at, focusing or
// tapping a city turns it there. Without WebGL the flat map (azimuthal, centred on Tel Aviv) stays in its place.
// Both come from scripts/living; the city order matches `archive.cities`.
const ALWAYS = new Set([0, 2, 3, 6, 8, 14]);
const START = new Set([2, 3, 8, 11, 14]); // labels that sit on the left of their dot

export default function TalksMap({ motion }: { motion: boolean }) {
    const { language } = useLanguage();
    const t = living[language].talks;
    const names = archive[language].cities.split(' · ');
    const root = useRef<HTMLDivElement>(null), labels = useRef<HTMLDivElement>(null), picked = useRef(-1);
    const [signal] = useState(makeSignal);
    const [active, setActive] = useState(-1), [live, setLive] = useState(false);
    useEffect(() => {
        signal.listen({ place: (i, x, y, seen) => {
            const el = labels.current?.children[i] as HTMLElement | undefined, box = labels.current; if (!el || !box) return;
            const wanted = picked.current > 0 ? i === 0 || i === picked.current : ALWAYS.has(i) && (i !== 3 || box.clientWidth > 420); // Singapore has no room on a phone
            el.dataset.flip = String(x > .82); el.style.opacity = wanted ? seen.toFixed(2) : '0'; el.style.transform = `translate(${(x * box.clientWidth).toFixed(1)}px, ${(y * box.clientHeight).toFixed(1)}px)`;
        } });
    }, [signal]);
    useSectionProgress(root, useCallback((box: DOMRect, vh: number) => { signal.set(between(vh - box.top, vh * .25, vh * .8 + box.height)); }, [signal]));
    const pick = (i: number) => { picked.current = i; signal.look(i); setActive(i); if (!motion) root.current?.querySelector('canvas')?.dispatchEvent(new Event('scene:redraw')); };
    const farthest = map.cities.reduce((best, c, i) => c.km > map.cities[best].km ? i : best, 0), shown = active > 0 ? active : farthest;
    return (
        <div ref={root} className="talks reveal">
            <figure className="talks-map" dir="ltr" data-live={live}>
                <svg viewBox="-470 -400 950 720" role="img" aria-label={t.map}>
                    <path className="talks-land" d={map.land} />
                    {map.cities.map((c, i) => i > 0 && <line key={i} className="talks-line" data-on={active === i} x1="0" y1="0" x2={c.x} y2={c.y} pathLength={1} style={{ animationDelay: `${i * 70}ms` }} />)}
                    {map.cities.map((c, i) => (
                        <g key={i} className="talks-city" data-home={i === 0} transform={`translate(${c.x} ${c.y})`}>
                            <circle r={i ? 3.6 : 6} />
                            {(active < 1 ? ALWAYS.has(i) : active === i) && <text x={START.has(i) ? -11 : 11} y={i === 0 ? 24 : 5} textAnchor={START.has(i) ? 'end' : 'start'}>{names[i]}</text>}
                        </g>
                    ))}
                </svg>
                <SceneCanvas name="globe" signal={signal} drag onReady={() => setLive(true)} />
                <div ref={labels} className="globe-labels" aria-hidden="true">{names.map((name, i) => <span key={name} data-home={i === 0} data-on={active === i}><b>{name}</b></span>)}</div>
            </figure>
            <div className="talks-copy">
                <p className="talks-now" key={active}><strong>{active > 0 ? names[active] : <><span dir="ltr">{names.length - 1}</span> {t.cities}</>}</strong><span>{active > 0 ? '' : `${t.farthest} ${names[shown]}, `}<b dir="ltr">{map.cities[shown].km.toLocaleString('en-US')}</b> {t.km} {t.from}</span></p>
                <ul onPointerLeave={event => { if (event.pointerType === 'mouse') pick(-1); }}>
                    {names.slice(1).map((name, k) => (
                        <li key={name}><button aria-pressed={active === k + 1} onPointerEnter={event => { if (event.pointerType === 'mouse') pick(k + 1); }} onFocus={() => pick(k + 1)} onClick={() => pick(k + 1)}>{name}</button></li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

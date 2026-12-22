'use client';

import { useState } from 'react';
import map from '@/data/talksMap.json';
import { archive } from '@/data/siteContent';
import { living } from '@/data/livingContent';
import { useLanguage } from '@/context/LanguageContext';

// Azimuthal map centred on Tel Aviv, so every straight line is a true great-circle bearing.
// Built by scripts/living/build-data.mjs. The city list order matches `archive.cities`.
const ALWAYS = new Set([0, 2, 3, 6, 8, 11, 14]);
const START = new Set([2, 3, 8, 11, 14]); // labels that sit on the left of their dot

export default function TalksMap() {
    const { language } = useLanguage();
    const t = living[language].talks;
    const names = archive[language].cities.split(' · ');
    const [active, setActive] = useState<number | null>(null);
    return (
        <div className="talks reveal">
            <figure className="talks-map" dir="ltr">
                <svg viewBox="-470 -400 950 720" role="img" aria-label={t.map}>
                    <path className="talks-land" d={map.land} />
                    {map.rings.map(ring => <g key={ring.km} className="talks-ring"><circle r={ring.r} /><text y={ring.r - 7} textAnchor="middle">{ring.km.toLocaleString('en-US')} {t.km}</text></g>)}
                    {map.cities.map((c, i) => i > 0 && <line key={i} className="talks-line" data-on={active === i} x1="0" y1="0" x2={c.x} y2={c.y} pathLength={1} style={{ animationDelay: `${i * 70}ms` }} />)}
                    {map.cities.map((c, i) => (
                        <g key={i} className="talks-city" data-on={active === i} data-home={i === 0} transform={`translate(${c.x} ${c.y})`} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)}>
                            <circle className="talks-hit" r="13" /><circle r={i ? 3.6 : 6} />
                            {(active === null ? ALWAYS.has(i) : active === i) && <text x={START.has(i) ? -11 : 11} y={i === 0 ? 24 : 5} textAnchor={START.has(i) ? 'end' : 'start'}>{names[i]}</text>}
                        </g>
                    ))}
                </svg>
            </figure>
            <div className="talks-copy">
                <ul>
                    {names.slice(1).map((name, k) => (
                        <li key={name} data-on={active === k + 1} onPointerEnter={() => setActive(k + 1)} onPointerLeave={() => setActive(null)}>
                            <span>{name}</span><span dir="ltr">{map.cities[k + 1].km.toLocaleString('en-US')} {t.km}</span>
                        </li>
                    ))}
                </ul>
                <p className="fine">{t.note}</p>
            </div>
        </div>
    );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { DAY_TOTALS } from '@/data/cityDay';
import { living } from '@/data/livingContent';
import { city, clock } from './cityStore';

/** The quarter hour the page opens on, 04:30, as in cityStore. */
const OPENING = 18;
const MAX = Math.max(...DAY_TOTALS);
const curve = DAY_TOTALS.map((n, i) => `${i ? 'L' : 'M'}${((i + .5) / 96 * 960).toFixed(1)} ${(58 - n / MAX * 54).toFixed(1)}`).join('');

// Big clock + live total. Written straight to the DOM from the city's clock.
export function DayReadout({ className = '' }: { className?: string }) {
    const { language } = useLanguage();
    const time = useRef<HTMLElement>(null), total = useRef<HTMLElement>(null);
    useEffect(() => {
        const paint = () => {
            if (time.current) time.current.textContent = clock(city.time);
            if (total.current) total.current.textContent = DAY_TOTALS[Math.floor(city.time) % 96].toLocaleString('en-US');
        };
        paint();
        return city.subscribe(paint);
    }, []);
    return (
        <p className={`day-readout ${className}`} aria-hidden="true">
            <b ref={time} dir="ltr">{clock(OPENING)}</b>
            <span><strong ref={total} dir="ltr">{DAY_TOTALS[OPENING].toLocaleString('en-US')}</strong> {living[language].clockUnit}</span>
        </p>
    );
}

// The day as a curve you can drag. It is a native range input, so keyboard and touch come free.
export default function DayTimeline({ motion }: { motion: boolean }) {
    const { language } = useLanguage();
    const t = living[language];
    const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
    const [playing, setPlaying] = useState(true);
    useEffect(() => {
        const paint = () => {
            const bin = city.time % 96;
            root.current?.style.setProperty('--now', (bin / 96).toFixed(4));
            if (input.current && document.activeElement !== input.current) input.current.value = String(Math.floor(bin));
            input.current?.setAttribute('aria-valuetext', `${clock(bin)}, ${DAY_TOTALS[Math.floor(bin)].toLocaleString('en-US')}`);
        };
        paint();
        return city.subscribe(paint);
    }, []);
    const play = (on: boolean) => { city.playing = on; setPlaying(on); if (on) input.current?.blur(); };
    return (
        <div ref={root} className="day-timeline" dir="ltr" style={{ ['--now' as string]: OPENING / 96 }}>
            {motion && <button className="day-play" onClick={() => play(!playing)} aria-label={playing ? t.pause : t.play}>{playing ? <Pause size={15} /> : <Play size={15} />}</button>}
            <div className="day-track">
                <svg viewBox="0 0 960 60" preserveAspectRatio="none" aria-hidden="true">
                    <path className="day-area" d={`${curve}L960 60L0 60Z`} />
                    <path className="day-line" d={curve} />
                </svg>
                <i className="day-needle" aria-hidden="true" />
                <input ref={input} type="range" min="0" max="95" step="1" defaultValue={OPENING} aria-label={t.timeline}
                    onChange={event => { play(false); city.time = Number(event.target.value) + .001; city.emit(); window.dispatchEvent(new Event('city:redraw')); }} />
                <div className="day-hours" aria-hidden="true">{['00', '06', '12', '18', '24'].map(h => <span key={h}>{h}:00</span>)}</div>
            </div>
        </div>
    );
}

// Tooltip that follows the pointer over a road.
export function RoadTip() {
    const { language } = useLanguage();
    const tip = useRef<HTMLDivElement>(null);
    useEffect(() => city.onProbe(probe => {
        const el = tip.current;
        if (!el) return;
        el.dataset.on = String(Boolean(probe));
        if (!probe) return;
        el.style.transform = `translate(${probe.x}px, ${probe.y}px)`;
        el.querySelector('b')!.textContent = String(probe.count);
        el.querySelector('i')!.textContent = `${clock(probe.bin)}–${clock(probe.bin + 1)}`;
    }), []);
    return <div ref={tip} className="road-tip" aria-hidden="true"><div><b dir="ltr">0</b> {living[language].roadCount}<i dir="ltr" /></div></div>;
}

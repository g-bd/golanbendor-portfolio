'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import Note from './Note';
import { living } from '@/data/livingContent';
import { clock } from './cityStore';

// The same day, rendered in Blender as a physical model (scripts/living/sculpture.py).
// The film opens at 04:00 and closes on itself 24 hours later; the clock reads the video.
export default function DayFilm({ motion }: { motion: boolean }) {
    const { language } = useLanguage();
    const { theme } = useTheme();
    const t = living[language].day;
    const video = useRef<HTMLVideoElement>(null), time = useRef<HTMLElement>(null);
    const [near, setNear] = useState(false); // the poster waits until the film is close, or it loads with the opening
    useEffect(() => {
        const el = video.current;
        if (!el || near) return;
        const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) setNear(true); }, { rootMargin: '1200px' });
        observer.observe(el);
        return () => observer.disconnect();
    }, [near, motion, theme]);
    useEffect(() => {
        const el = video.current;
        if (!el || !motion) return;
        let frame = 0;
        const paint = () => {
            if (time.current && el.duration) time.current.textContent = clock(16 + el.currentTime / el.duration * 96);
            frame = requestAnimationFrame(paint);
        };
        const observer = new IntersectionObserver(entries => { const entry = entries[entries.length - 1];
            cancelAnimationFrame(frame);
            if (entry.isIntersecting) { el.play().catch(() => {}); frame = requestAnimationFrame(paint); } else el.pause();
        }, { threshold: .2 });
        observer.observe(el);
        return () => { cancelAnimationFrame(frame); observer.disconnect(); };
    }, [motion, theme]);
    return (
        <section className="day-film" aria-labelledby="day-film-title">
            <div className="day-film-frame">
                {motion
                    ? <video key={theme} ref={video} src={`/city/day-${theme}-web.mp4`} poster={near ? `/city/peak-${theme}.webp` : undefined} muted loop playsInline preload="none" aria-label={t.alt} />
                    : <img src={`/city/peak-${theme}.webp`} alt={t.alt} loading="lazy" />}
            </div>
            <div className="shell day-film-copy">
                <b ref={time} dir="ltr" aria-hidden="true">07:45</b>
                <div><h2 id="day-film-title">{t.title}</h2><p>{t.text}</p><Note>{t.note}</Note></div>
            </div>
        </section>
    );
}

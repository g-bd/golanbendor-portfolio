'use client';

import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useMotion } from '@/context/MotionContext';
import { archive } from '@/data/siteContent';
import { speakingCopy } from '@/data/pagesContent';
import Label from './Label';
import TalksMap from '@/components/living/TalksMap';
import { living } from '@/data/livingContent';
import Events from './Events';

// Section 04: map of conference cities centred on Tel Aviv, selected recognition, event gallery
// (the conference talks play inline inside the gallery frame).
export default function GlobalStory() {
    const { language } = useLanguage();
    const { motion } = useMotion();
    const t = archive[language];
    const [moreOpen, setMoreOpen] = useState(false);
    return (
        <section id="global" className="global-story shell section-pad">
            <div className="lead"><h2>{living[language].talks.title}</h2><p>{living[language].talks.text}</p></div>
            <TalksMap motion={motion} />
            <div className="awards-block reveal">
                <Label>{t.recognitionLabel}</Label>
                <div className="awards">{t.awards.slice(0, 3).map(([year, title, desc]) => <article key={title}><p className="eyebrow">{year}</p><h3>{title}</h3><p>{desc}</p></article>)}</div>
                <details className="more-awards" onToggle={event => setMoreOpen(event.currentTarget.open)}>
                    <summary>{t.recognitionMore}<span aria-hidden="true">+</span></summary>
                    <div className="awards">{moreOpen && t.awards.slice(3).map(([year, title, desc]) => <article key={title}><p className="eyebrow">{year}</p><h3>{title}</h3><p>{desc}</p></article>)}</div>
                </details>
            </div>
            <Events t={t} rtl={language === 'he'} motion={motion} />
            <a className="text-link archive-link" href={`/${language}/speaking/`}>{speakingCopy[language].title}<ArrowUpRight size={17} /></a>
        </section>
    );
}

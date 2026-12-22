'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Check, Copy } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useMotion } from '@/context/MotionContext';
import { content } from '@/data/siteContent';
import { living } from '@/data/livingContent';
import { editorialWords } from '@/data/editorialContent';
import { asset, EMAIL, external, HOME_SECTIONS, logo, SCHOLAR, WHATSAPP } from '@/lib/site';
import { markViewTransition } from '@/lib/viewTransition';
import CityWorld from '@/components/living/CityWorld';
import DayTimeline, { DayReadout, RoadTip } from '@/components/living/DayTimeline';
import DayFilm from '@/components/living/DayFilm';
import PaperToReport from '@/components/living/PaperToReport';
import { city, clock } from '@/components/living/cityStore';
import AmbientVideo from './AmbientVideo';
import RoadRail from './RoadRail';
import CaseDialog from './CaseDialog';
import CountUp from './CountUp';
import { Career } from './AboutBlocks';
import GlobalStory from './GlobalStory';
import MediaStory from './MediaStory';

const LOGOS = ['mot.png', 'ayalon.svg', 'netivei_israel.jpg', 'jtmt.jpg', 'cbs.jpg'];
const TIMES = [32, 52, 72];

// The home page is one continuous shot. A fixed WebGL city (CityWorld) sits behind the
// hero, the question and the three project acts, and returns for the contact section; the
// sections here only provide the text and the scroll length that drives it.
export default function HomePage() {
    const { language, direction } = useLanguage();
    const { motion } = useMotion();
    const t = content[language], l = living[language];
    const rtl = direction === 'rtl';
    const [activeSection, setActiveSection] = useState<string>('intro');
    const [selectedProject, setSelectedProject] = useState<number | null>(null);
    const [time, setTime] = useState(TIMES[0]);
    const [copied, setCopied] = useState('');
    const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Active section for the road rail, and the hero text's exit.
    useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            let current: string = 'intro';
            for (const id of HOME_SECTIONS) {
                const top = document.getElementById(id)?.getBoundingClientRect().top;
                if (top !== undefined && top <= window.innerHeight * 0.4) current = id;
            }
            setActiveSection(current);
            document.getElementById('intro')?.style.setProperty('--exit', motion ? Math.min(1, window.scrollY / (window.innerHeight * .7)).toFixed(3) : '0');
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll);
        return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
    }, [motion]);

    useEffect(() => {
        const observer = new IntersectionObserver(entries => entries.forEach(entry => {
            if (entry.isIntersecting) { entry.target.setAttribute('data-revealed', 'true'); entry.target.classList.add('in-view'); observer.unobserve(entry.target); }
        }), { threshold: 0.12 });
        document.querySelectorAll('.headline').forEach(element => element.classList.add('will-reveal'));
        document.querySelectorAll('.reveal, .headline').forEach(element => observer.observe(element));
        return () => observer.disconnect();
    }, []);
    useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);

    async function copyEmail() {
        if (copyTimer.current) clearTimeout(copyTimer.current);
        try { await navigator.clipboard.writeText(EMAIL); setCopied(t.copied); } catch { setCopied(t.copyFail); }
        copyTimer.current = setTimeout(() => setCopied(''), 3500);
    }
    const chooseTime = (bin: number) => { setTime(bin); city.choose(bin); };

    return (
        <>
            <CityWorld motion={motion} rtl={rtl} places={l.acts} />
            <RoadTip />
            <RoadRail sections={HOME_SECTIONS} labels={[t.chapters[0], ...t.nav]} active={activeSection} motion={motion} rtl={rtl} />

            <section id="intro" className="overture">
                <div className="overture-still" role="img" aria-label={l.stillAlt} />
                <div className="overture-copy">
                    <p className="overture-person"><img src="/city/face.webp" alt="" width={60} height={60} fetchPriority="high" /><span><strong>{t.fullName}</strong>{l.role}</span></p>
                    <h1><span>{l.hero[0]}</span> <span>{l.hero[1]}</span></h1>
                    <p className="overture-intro">{t.intro}</p>
                    <div className="overture-actions"><a className="button" href="#work">{t.explore}<ArrowDown size={17} /></a><a className="text-link" href="#contact">{t.talk}</a></div>
                </div>
                <div className="overture-day">
                    <DayReadout />
                    <p className="overture-source">{l.source}</p>
                    <DayTimeline motion={motion} />
                </div>
            </section>

            <section id="question" className={motion ? 'question-act' : 'question-act still'}>
                <div className="question-pin">
                    <h2>{t.bridge[0]} <span>{t.bridge[1]}</span></h2>
                    <p>{t.bridgeDesc}</p>
                    <DayReadout className="large" />
                    {motion && <p className="question-hint">{l.questionHint}</p>}
                </div>
            </section>

            <section id="work" className="acts">
                {t.projects.map((p, i) => (
                    <article key={p.id} id={p.id} className="act">
                        <img className="act-fallback" src={asset(p.image)} alt="" loading="lazy" />
                        <div className="act-window" aria-hidden="true"><p className="act-place"><strong>{l.acts[i].place}</strong>{l.acts[i].note}</p></div>
                        <div className="act-copy">
                            <p className="act-name">{p.name}</p>
                            <h2>{p.title.split('\n').map(line => <span key={line}>{line} </span>)}</h2>
                            <p className="act-text">{p.text}</p>
                            {p.id === 'read' && <div className="act-facts"><p><b dir="ltr"><CountUp value={p.metric} /></b>{p.metricLabel}</p><p><b dir="ltr"><CountUp value={p.second} /></b>{p.secondLabel}</p></div>}
                            {p.id === 'test' && <div className="act-times" role="group" aria-label={l.times}>
                                <span>{l.times}</span>{TIMES.map(bin => <button key={bin} dir="ltr" aria-pressed={time === bin} onClick={() => chooseTime(bin)}>{clock(bin)}</button>)}
                                <DayReadout />
                            </div>}
                            {p.id === 'build' && p.video && <div className="act-video"><AmbientVideo name={p.video} poster={p.image} enabled={motion} /></div>}
                            <p className="act-finding">{p.finding}</p>
                            <div className="act-links">
                                <a className="text-link" href={`/${language}/work/${p.path}/`}>{p.caseLink}<ArrowUpRight size={18} /></a>
                                <button className="text-link secondary" onClick={() => setSelectedProject(i)}>{t.viewCase}</button>
                            </div>
                        </div>
                    </article>
                ))}
            </section>

            <div className="after-city">
                <section className="shell more" aria-labelledby="more-title">
                    <div className="lead"><h2 id="more-title">{language === 'he' ? 'עוד פרויקטים' : 'More projects'}</h2><a className="text-link" href={`/${language}/work/`}>{t.more}<ArrowUpRight size={17} /></a></div>
                    <div className="more-grid">
                        {t.other.map(p => (
                            <a className="more-item reveal" key={p.path} href={`/${language}/work/${p.path}/`} onClick={markViewTransition}>
                                <div><img src={asset(p.image.replace('.jpg', '-sm.jpg'))} srcSet={`${asset(p.image.replace('.jpg', '-sm.jpg'))} 800w, ${asset(p.image)} 1400w`} sizes="(max-width: 760px) 100vw, 620px" alt="" loading="lazy" /></div>
                                <h3>{p.title}<ArrowUpRight size={20} /></h3>
                            </a>
                        ))}
                    </div>
                    <div className="partners">
                        <p>{l.partners}</p>
                        <ul>{LOGOS.map((name, i) => <li key={name}><img src={logo(name)} alt="" loading="lazy" /><span>{t.organizations[i]}</span></li>)}</ul>
                    </div>
                </section>

                <section id="expertise" className="shell chapter">
                    <div className="lead"><h2>{l.expertise}</h2><p>{t.expertiseDesc}</p></div>
                    <div className="offers">
                        {t.services.map(service => (
                            <article key={service.title} className="reveal">
                                <h3>{service.title}</h3>
                                <p>{service.desc}</p>
                                <ul>{service.items.map(item => <li key={item}>{item}</li>)}</ul>
                                <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(service.title)}`} className="text-link">{service.cta}<ArrowUpRight size={18} /></a>
                            </article>
                        ))}
                    </div>
                    <PaperToReport motion={motion} />
                </section>

                <section id="about" className="shell chapter">
                    <div className="person">
                        <div className="person-photo"><picture><source media="(max-width: 760px)" srcSet="/golan-portrait-mobile.webp" /><img src="/golan-portrait.webp" alt={t.fullName} width={867} height={1300} loading="lazy" /></picture></div>
                        <div className="person-copy">
                            <h2>{t.aboutTitle[0]} <span>{t.aboutTitle[1]}</span></h2>
                            <p>{t.aboutText}</p><p>{t.aboutText2}</p>
                            <ul>{t.proof.map(item => <li key={item}>{item}</li>)}</ul>
                            <div className="act-links">
                                <a className="text-link" href={asset(rtl ? 'Golan_Resume_HE.pdf' : 'Golan_Resume.pdf')} {...external}>{t.resume}<ArrowUpRight size={18} /></a>
                                <a className="text-link secondary" href={SCHOLAR} {...external}>{t.scholar}<ArrowUpRight size={18} /></a>
                            </div>
                        </div>
                    </div>
                    <Career lang={language} />
                </section>

                <DayFilm motion={motion} />

                <section id="research" className="shell chapter">
                    <div className="lead"><h2>{t.researchTitle}</h2><a className="text-link" href={`/${language}/research/`}>{editorialWords[language].research}<ArrowUpRight size={18} /></a></div>
                    <div className="shelf">
                        {t.papers.map((paper, i) => (
                            <a className="shelf-item reveal" key={paper.doi} href={`https://doi.org/${paper.doi}`} {...external}>
                                <span dir="ltr">{paper.year}</span>
                                <div><h3>{paper.title}</h3><p>{paper.desc}</p><p className="journal" dir="ltr">{paper.journal}</p></div>
                                <img src={asset(`paper ${i + 1}.webp`)} alt="" loading="lazy" />
                            </a>
                        ))}
                    </div>
                </section>

                <GlobalStory />
                <MediaStory />
            </div>

            <section id="contact" className="closing">
                <div className="closing-copy">
                    <h2>{t.contactTitle[0]} {t.contactTitle[1]}</h2>
                    <p>{t.contactDesc}</p>
                    <div className="overture-actions">
                        <a className="button" href={`mailto:${EMAIL}`}>{t.email}<ArrowUpRight size={18} /></a>
                        <a className="text-link" href={WHATSAPP} {...external}>{t.whatsapp}</a>
                    </div>
                    <div className="email-line">
                        <a href={`mailto:${EMAIL}`} dir="ltr">{EMAIL}</a>
                        <button className="icon-button" onClick={copyEmail} aria-label={t.copy}>{copied ? <Check size={16} /> : <Copy size={16} />}</button>
                        <span className="copy-status" role="status">{copied}</span>
                    </div>
                </div>
            </section>

            <CaseDialog project={selectedProject === null ? null : t.projects[selectedProject]} t={t} language={language} onClose={() => setSelectedProject(null)} />
        </>
    );
}

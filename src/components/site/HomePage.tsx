'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { ArrowDown, ArrowUpRight, Check, Copy } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useMotion } from '@/context/MotionContext';
import { content } from '@/data/siteContent';
import { living } from '@/data/livingContent';
import { editorialWords } from '@/data/editorialContent';
import { mainServices, type ServiceSlug } from '@/data/servicesContent';
import { EMAIL, external, HOME_SECTIONS, logo, WHATSAPP } from '@/lib/site';
import { markViewTransition } from '@/lib/viewTransition';
import CityWorld from '@/components/living/CityWorld';
import DayTimeline, { DayReadout, RoadTip } from '@/components/living/DayTimeline';
import DayFilm from '@/components/living/DayFilm';
import AiStory from '@/components/living/AiStory';
import Papers from '@/components/living/Papers';
import Library from '@/components/living/Library';
import Person from '@/components/living/Person';
import ProjectStill from '@/components/site/ProjectStill';
import SharedCity from '@/components/living/SharedCity';
import Transit from '@/components/living/Transit';
import Finale from '@/components/living/Finale';
import SceneCanvas from '@/components/living/SceneCanvas';
import { city, clock } from '@/components/living/cityStore';
import RoadRail from './RoadRail';
import CaseDialog from './CaseDialog';
import CountUp from './CountUp';
import GlobalStory from './GlobalStory';
import MediaStory from './MediaStory';

const TIMES = [32, 52, 72];
// The lines under each service that have a page of their own, in the order of `services[].items`.
const ITEM_PAGES: (ServiceSlug | null)[][] = [['matsim-consulting', null, 'transport-model-review', 'traffic-count-planning'], [null, null, null, 'ai-for-planning-teams']];

// The home page is one continuous shot. A fixed WebGL city (CityWorld) sits behind the
// hero, the question and the three project acts; those sections only provide the text and the
// scroll length that drives it. Later scenes are separate SceneCanvas instances.
// Trimmed to their ink; the widths give all five the same visible area.
const PARTNER_LOGOS: [string, number][] = [['mot-trim.webp', 100], ['ayalon.svg', 122], ['netivei_israel-trim.webp', 146], ['jtmt-trim.webp', 104], ['cbs-trim.webp', 80]];

/** Keeps the active section to itself, so that passing from one to the next does not draw the whole page again. */
function ActiveRail(props: Omit<ComponentProps<typeof RoadRail>, 'active'>) {
    const [active, setActive] = useState('intro');
    useEffect(() => { const change = (event: Event) => setActive((event as CustomEvent<string>).detail); window.addEventListener('page:section', change); return () => window.removeEventListener('page:section', change); }, []);
    return <RoadRail {...props} active={active} />;
}

export default function HomePage() {
    const { language, direction } = useLanguage();
    const { motion } = useMotion();
    const t = content[language], l = living[language];
    const rtl = direction === 'rtl';
    const [selectedProject, setSelectedProject] = useState<number | null>(null);
    const [time, setTime] = useState(TIMES[0]);
    const [copied, setCopied] = useState('');
    const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Active section for the road rail, and the hero text's exit.
    useEffect(() => {
        let frame = 0, shown = '';
        const update = () => {
            frame = 0;
            let current: string = 'intro';
            for (const id of HOME_SECTIONS) {
                const top = document.getElementById(id)?.getBoundingClientRect().top;
                if (top !== undefined && top <= window.innerHeight * 0.4) current = id;
            }
            if (current !== shown) { shown = current; window.dispatchEvent(new CustomEvent('page:section', { detail: current })); }
            const intro = document.getElementById('intro'), question = document.getElementById('question');
            // Phones play the opening as three beats in one place (living.css): the portrait, the simulation, the question.
            if (motion && window.innerWidth <= 900 && intro && question) {
                const part = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
                const vh = window.innerHeight, y = window.scrollY / vh, box = question.getBoundingClientRect(), top = box.top / vh, end = box.bottom / vh - 1;
                const sim = part(top, .26, .48), ask = part(top, .1, -.05) * part(end, -.34, -.02);
                intro.style.setProperty('--lift', Math.min(1.1, Math.max(0, y)).toFixed(4)); intro.style.setProperty('--sim', sim.toFixed(3)); question.style.setProperty('--ask', ask.toFixed(3));
                intro.dataset.beat = y < 1 ? 'portrait' : sim > .02 ? 'simulation' : 'done'; question.dataset.on = String(ask > .02);
            }
            intro?.style.setProperty('--exit', motion ? Math.min(1, window.scrollY / (window.innerHeight * .7)).toFixed(3) : '0');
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
            <ActiveRail sections={HOME_SECTIONS} labels={[t.chapters[0], ...t.nav]} motion={motion} rtl={rtl} />

            <section id="intro" className={motion ? 'overture live' : 'overture'}>
                <div className="overture-pin">
                <div className="overture-still" role="img" aria-label={l.stillAlt} />
                <div className="overture-copy">
                    <p className="overture-person"><span><strong>{t.fullName}</strong>{l.role}</span></p>
                    <h1><span>{l.hero[0]}</span> <span>{l.hero[1]}</span></h1>
                    <p className="overture-intro">{t.intro}</p>
                    <div className="overture-actions"><a className="button" href="#work">{t.explore}<ArrowDown size={17} /></a><a className="text-link" href="#contact">{t.talk}</a></div>
                </div>
                <div className="overture-portrait"><img src="/golan-portrait.webp" srcSet="/golan-portrait-mobile.webp 480w, /golan-portrait.webp 867w" sizes="(max-width: 900px) 70vw, 36vw" alt={t.fullName} width={867} height={1300} fetchPriority="high" /></div>
                <div className="overture-day">
                    <DayReadout />
                    <p className="overture-source">{l.source}</p>
                    <DayTimeline motion={motion} />
                </div>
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

            {/* What he does, right after the opening. The city changes from Jerusalem to the national survey behind it. */}
            <section id="expertise" className="offers-band">
                <div className="shell">
                    <h2>{l.expertise}</h2>
                    <div className="offers">
                        {t.services.map((service, i) => (
                            <article key={service.title}>
                                <h3><a href={`/${language}/services/${mainServices[i]}/`}>{service.title}<ArrowUpRight size={24} /></a></h3>
                                <p>{service.desc}</p>
                                <ul>{service.items.map((item, j) => { const page = ITEM_PAGES[i][j]; return <li key={item}>{page ? <a href={`/${language}/services/${page}/`}>{item}<ArrowUpRight size={17} /></a> : item}</li>; })}</ul>
                            </article>
                        ))}
                    </div>
                    <div className="partners">
                        <p>{l.partners}</p>
                        <ul>{PARTNER_LOGOS.map(([file, width], i) => <li key={file}><span className="partner-mark"><img src={`/logos/${file}`} style={{ width }} alt="" loading="lazy" /></span><span>{t.organizations[i]}</span></li>)}</ul>
                    </div>
                </div>
            </section>

            <section id="work" className="acts">
                {t.projects.map((p, i) => (
                    <article key={p.id} id={p.id} className="act">
                        <ProjectStill slug={p.path} className="act-fallback" sizes="(max-width: 900px) 100vw, 40vw" />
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
                <SharedCity motion={motion} />
                <section className="shell more" aria-labelledby="more-title">
                    <div className="lead"><h2 id="more-title">{language === 'he' ? 'עוד פרויקטים' : 'More projects'}</h2><a className="text-link" href={`/${language}/work/`}>{t.more}<ArrowUpRight size={17} /></a></div>
                    <Transit />
                    <div className="scenes">
                        {t.other.map(p => {
                            const key = p.path as 'google' | 'counts' | 'beersheva';
                            return (
                                <article className="scene-card" key={key}>
                                    <SceneCanvas name={key} still={key} drag />
                                    <div>
                                        <h3><a href={`/${language}/work/${key}/`} onClick={markViewTransition}>{p.title}<ArrowUpRight size={22} /></a></h3>
                                        <p>{l.projects[key].text}</p>
                                        <p className="fine">{l.projects[key].hint}</p>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                    <div className="tools">
                        <h3>{l.tools.title}</h3>
                        <ul>{l.tools.items.map(tool => <li key={tool.href}><a href={tool.href} {...external}><strong>{tool.name}</strong><span>{tool.text}</span><ArrowUpRight size={20} /></a></li>)}</ul>
                    </div>
                </section>

                <AiStory motion={motion} />
                <div className="shell"><Library motion={motion} /></div>

                <section id="about" className="shell chapter">
                    <Person motion={motion} />
                </section>

                <DayFilm motion={motion} />

                <section id="research" className="shell chapter">
                    <div className="lead"><h2>{t.researchTitle}</h2><a className="text-link" href={`/${language}/research/`}>{editorialWords[language].research}<ArrowUpRight size={18} /></a></div>
                    <Papers papers={t.papers} />
                </section>

                <GlobalStory />
                <MediaStory />
            </div>

            <Finale motion={motion}>
                <h2>{t.contactTitle[0]} {t.contactTitle[1]}</h2>
                <p>{t.contactDesc}</p>
                <div className="overture-actions">
                    <a className="button" href={`mailto:${EMAIL}`}>{t.email}<ArrowUpRight size={18} /></a>
                    <a className="button quiet" href={WHATSAPP} {...external}>{t.whatsapp}</a>
                </div>
                <div className="email-line">
                    <a href={`mailto:${EMAIL}`} dir="ltr">{EMAIL}</a>
                    <button className="icon-button" onClick={copyEmail} aria-label={t.copy}>{copied ? <Check size={16} /> : <Copy size={16} />}</button>
                    <span className="copy-status" role="status">{copied}</span>
                </div>
            </Finale>

            <CaseDialog project={selectedProject === null ? null : t.projects[selectedProject]} t={t} language={language} onClose={() => setSelectedProject(null)} />
        </>
    );
}

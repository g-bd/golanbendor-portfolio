'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Check, Copy, GraduationCap, MapPin, Network, Workflow } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useMotion } from '@/context/MotionContext';
import { content, type StoryProject } from '@/data/siteContent';
import replayFrames from '@/data/jerusalemPreview.json';
import { editorialWords } from '@/data/editorialContent';
import { asset, EMAIL, external, HOME_SECTIONS, logo, SCHOLAR, WHATSAPP } from '@/lib/site';
import { Pipeline, Compare, Journey, Mode } from './Cinema';
import Label from './Label';
import AmbientVideo from './AmbientVideo';
import ScrambleText from './ScrambleText';
import RoadRail from './RoadRail';
import CaseDialog from './CaseDialog';
import CountUp from './CountUp';
import { Academic, Career } from './AboutBlocks';
import GlobalStory from './GlobalStory';
import MediaStory from './MediaStory';
import Headline from './Headline';
import StageMap from './StageMap';
import { markViewTransition } from '@/lib/viewTransition';

const LOGOS = ['mot.png', 'ayalon.svg', 'netivei_israel.jpg', 'jtmt.jpg', 'cbs.jpg'];
const CHAPTER_IDS = ['read', 'test', 'build'];

function ReplayPreview({ frame, legend }: { frame?: number; legend: string }) {
    return (
        <div className="replay-preview" data-sequence={frame !== undefined}>
            <div className="replay-frames">
                {replayFrames.map(({ time, entries, image }, i) => (
                    <figure key={time} data-current={frame === i}>
                        <img src={asset(image)} alt="" width={480} height={690} loading="lazy" />
                        <figcaption><time dir="ltr">{time}</time><span dir="ltr">{entries.toLocaleString('en-US')}</span></figcaption>
                    </figure>
                ))}
            </div>
            <p className="replay-scale">{legend}</p>
        </div>
    );
}

export default function HomePage() {
    const { language, direction, langData } = useLanguage();
    const { motion } = useMotion();
    const t = content[language];
    const rtl = direction === 'rtl';
    const [activeSection, setActiveSection] = useState<string>('intro');
    const [activeProject, setActiveProject] = useState(0);
    const [replayFrame, setReplayFrame] = useState(0);
    const [selectedProject, setSelectedProject] = useState<number | null>(null);
    const [copied, setCopied] = useState('');
    const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [compare,setCompare]=useState(false);
    const [journey,setJourney]=useState(false);
    const stage = useRef<HTMLDivElement>(null);
    const mapLabels = langData.cordon_article.map;

    // Scroll bookkeeping: active section (road rail), active chapter (sticky stage), hero parallax.
    useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            const y = window.scrollY;
            const clamp=(v:number)=>Math.min(1,Math.max(0,v));
            const hero=document.getElementById('intro');
            hero?.style.setProperty('--exit',String(motion?clamp(y/(innerHeight*.52)):0));
            const film=document.getElementById('question');
            if(film){
                const box=film.getBoundingClientRect();
                const progress=motion && box.height>innerHeight?clamp(-box.top/(box.height-innerHeight)):0;
                film.style.setProperty('--zoom',String(1+progress**3*9));
                film.style.setProperty('--mask',String(1-clamp((progress-.28)*2.4)));
                film.style.setProperty('--crop',String(clamp((progress-.74)*4)*22)+'%');
            }
            document.documentElement.style.setProperty('--hero-parallax', `${Math.min(60, y * 0.12).toFixed(1)}px`);
            let current: string = 'intro';
            for (const id of HOME_SECTIONS) {
                const top = document.getElementById(id)?.getBoundingClientRect().top;
                if (top !== undefined && top <= window.innerHeight * 0.4) current = id;
            }
            setActiveSection(current);
            let nearest = 0, distance = Infinity;
            CHAPTER_IDS.forEach((id, index) => {
                const rect = document.getElementById(id)?.getBoundingClientRect();
                if (!rect) return;
                if (id === 'test' && motion) {
                    const progress = (window.innerHeight / 2 - rect.top) / rect.height;
                    setReplayFrame(Math.max(0, Math.min(replayFrames.length - 1, Math.floor(progress * replayFrames.length))));
                }
                const d = Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
                if (d < distance) { distance = d; nearest = index; }
            });
            setActiveProject(nearest);
            // Chapter 1 drives the survey map: 0 as the work section enters the viewport,
            // 1 when the bottom of chapter 1 passes the middle of the screen.
            const read = document.getElementById('read')?.getBoundingClientRect();
            const work = document.getElementById('work')?.getBoundingClientRect();
            if (read && work && stage.current) {
                const line = window.innerHeight * 0.6;
                const draw = motion ? Math.min(1, Math.max(0, (line - work.top) / Math.max(1, read.bottom - work.top))) : 1;
                stage.current.style.setProperty('--draw', draw.toFixed(3));
                const counter = stage.current.querySelector('.stage-map-counter');
                if (counter) counter.textContent = Math.round(draw * Number(stage.current.dataset.total || 0)).toLocaleString('en-US');
            }
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll);
        return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
    }, [motion]);

    // Reveal-on-scroll for `.reveal` blocks.
    useEffect(() => {
        const observer = new IntersectionObserver(entries => entries.forEach(entry => {
            if (entry.isIntersecting) { entry.target.setAttribute('data-revealed', 'true'); entry.target.classList.add('in-view'); observer.unobserve(entry.target); }
        }), { threshold: 0.12 });
        document.querySelectorAll('.headline').forEach(element => element.classList.add('will-reveal'));
        document.querySelectorAll('.reveal, .headline').forEach(element => observer.observe(element));
        const stageObserver = new IntersectionObserver(([entry]) => {
            if (stage.current) stage.current.dataset.visible = String(entry.isIntersecting);
        });
        if (stage.current) stageObserver.observe(stage.current);
        return () => { observer.disconnect(); stageObserver.disconnect(); };
    }, []);

    useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);

    async function copyEmail() {
        if (copyTimer.current) clearTimeout(copyTimer.current);
        try { await navigator.clipboard.writeText(EMAIL); setCopied(t.copied); } catch { setCopied(t.copyFail); }
        copyTimer.current = setTimeout(() => setCopied(''), 3500);
    }

    const project = t.projects[activeProject];

    function projectVisual(p: StoryProject, active: boolean, mobile = false) {
        if (p.id === 'read') {
            const total = Number(p.metric);
            const map = <StageMap labels={mapLabels.regions} total={total} count={mobile ? total : undefined} stationsLabel={p.metricLabel} inset={t.surveyInset} />;
            return mobile ? <div className="mobile-survey">{map}</div> : map;
        }
        if (p.id === 'build' && journey) return <Journey/>;
        if (p.id === 'test') {
            if(compare) return <Compare/>;
            return <ReplayPreview frame={!mobile && motion ? replayFrame : undefined} legend={t.replayLegend} />;
        }
        if (p.video) return <AmbientVideo name={p.video} poster={p.image} enabled={motion && active} />;
        return <img src={asset(p.image)} alt={p.alt} loading="lazy" />;
    }

    return (
        <>
            <RoadRail sections={HOME_SECTIONS} labels={[t.chapters[0], ...t.nav]} active={activeSection} motion={motion} rtl={rtl} />

            {/* 00 — Hero */}
            <div className={motion?"opening":"still"}><section id="intro" className="hero">
                <AmbientVideo name="hero-network-web.mp4" mobileName="hero-network-mobile-web.mp4" poster="hero-network-poster.jpg" enabled={motion} className="hero-network" priority />
                <div className="hero-shade" />
                {motion && <div className="portal"><AmbientVideo name="jerusalem-web.mp4" poster="jerusalem-web-poster.jpg" enabled={motion}/></div>}
                <div className="shell hero-grid">
                    <div className="hero-copy">
                        <p className="eyebrow hero-role"><span className="status-dot" />{t.role}</p>
                        <p className="hero-name">{t.fullName}</p>
                        <h1><b>{t.hero[0]}</b><br /><ScrambleText text={t.hero[1]} enabled={motion} rtl={rtl} /></h1>
                        <p className="hero-intro"><span className="desktop-intro">{t.intro}</span><span className="mobile-intro">{t.mobileIntro}</span></p>
                        <p className="hero-agencies">{t.agencies}</p>
                        <div className="hero-actions">
                            <a className="button" href="#work">{t.explore}<ArrowDown size={18} /></a>
                            <a className="text-link" href="#contact">{t.talk}<ArrowUpRight size={19} /></a>
                        </div>
                    </div>
                    <div className="hero-portrait">
                        <div className="portrait-coordinates eyebrow"><MapPin size={13} />{t.location}</div>
                        <picture>
                            <source media="(max-width: 760px)" srcSet="/golan-portrait-mobile.webp" />
                            <img className="portrait" src="/golan-portrait.webp" alt={t.fullName} fetchPriority="high" width={867} height={1300} />
                        </picture>
                        <p className="portrait-caption eyebrow">{t.portraitCaption}</p>
                    </div>
                </div>
                <div className="shell hero-bottom">
                    <a href="#question" className="scroll-prompt"><span className="scroll-cue"><ArrowDown size={15} /></span>{t.scroll}</a>
                    <span className="hero-index eyebrow">00 — 06</span>
                </div>
            </section></div>

            {/* Trusted by */}
            <section className="trust shell" aria-label={t.trusted}>
                <p className="eyebrow">{t.trusted}</p>
                <div className="trust-logos">
                    {LOGOS.map((name, i) => (
                        <div key={name} className="trust-logo"><div className="logo-surface"><img src={logo(name)} alt={t.organizations[i]} loading="lazy" /></div><span>{t.organizations[i]}</span></div>
                    ))}
                </div>
            </section>

            {/* The question */}
            <section id="question" className={motion?"cinema rolling":"cinema"}>
                <div className="film">
                <AmbientVideo name="jerusalem-web.mp4" poster="jerusalem-web-poster.jpg" enabled={motion}/>
                <div className="question">
                <div className="connector-stem" aria-hidden="true" />
                <Label>{t.bridgeLabel}</Label>
                <h2>{t.bridge[0]}<br/>{t.bridge[1]}</h2>
                <p>{t.bridgeDesc}</p>
                <div className="connector-stem end" aria-hidden="true" /></div></div>
            </section>

            {/* 01 — Work story */}
            <section id="work" className="work shell">
                <div className="section-heading reveal"><div><Label>{t.workLabel}</Label><Headline lines={t.workTitle.split('\n')} /></div><p>{t.workDesc}</p></div>
                <div className="story-grid">
                    <div className="story-stage-wrap">
                        <div ref={stage} className={`story-stage accent-${project.color}`} data-chapter={project.id} data-total={t.projects[0].metric}>
                            <div className="stage-top"><span className="eyebrow">{t.imageLabel}</span><span className="eyebrow stage-counter" dir="ltr"><span className="stage-digit" key={activeProject}>0{activeProject + 1}</span> / 03</span><span key={project.id} className="stage-signal" aria-hidden="true" /></div>
                            <div className="stage-images">
                                {t.projects.map((p, i) => (
                                    <div key={p.id} className={`stage-image ${i === activeProject ? 'active' : ''} ${i < activeProject ? 'passed' : ''}`} inert={i !== activeProject} aria-hidden={i !== activeProject}>
                                        {projectVisual(p, i === activeProject)}
                                    </div>
                                ))}
                            </div>
                            <a className="stage-caption" href={`/${language}/work/${project.path}/`}><span className="status-dot" /><span>{project.name}</span><ArrowUpRight size={18} /></a>
                            <nav className="project-stations" aria-label={t.projectNav}>
                                {t.projects.map((p, i) => <a key={p.id} href={`#${p.id}`} className={i === activeProject ? 'active' : ''} aria-current={i === activeProject ? 'step' : undefined}><span>0{i + 1}</span>{p.short}</a>)}
                            </nav>
                        </div>
                    </div>
                    <div className="story-chapters">
                        {t.projects.map((p, i) => (
                            <article key={p.id} id={p.id} className={`story-chapter accent-${p.color} ${activeProject === i ? 'current' : ''}`}>
                                <span className="chapter-number" aria-hidden="true">0{i + 1}</span>
                                <p className="eyebrow">{p.tag}</p>
                                <Headline as="h3" lines={p.title.split('\n')} />
                                <p className="chapter-description">{p.text}</p>
                                <div className="mobile-project-image">
                                    {projectVisual(p, i === activeProject, true)}
                                </div>
                                {i>0 && <Mode brt={i===2} active={i===1?compare:journey} toggle={()=>i===1?setCompare(!compare):setJourney(!journey)}/>}
                                <div className="project-facts">
                                    <div><strong dir="ltr"><CountUp value={p.metric} /></strong><span>{p.metricLabel}</span></div>
                                    <div><strong dir="ltr">{p.id === 'read' ? <CountUp value={p.second} /> : p.second}</strong><span>{p.secondLabel}</span></div>
                                </div>
                                <p className="chapter-finding">{p.finding}</p>
                                <div className="chapter-links">
                                    <a className="text-link" href={`/${language}/work/${p.path}/`}>{p.caseLink}<ArrowUpRight size={19} /></a>
                                    <button className="text-link secondary" onClick={() => setSelectedProject(i)}>{t.viewCase}</button>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
                <div className="more-work reveal">
                    <div className="row-heading"><p className="eyebrow">{t.moreWork}</p><a className="text-link" href={`/${language}/work/`}>{t.more}<ArrowUpRight size={17} /></a></div>
                    <div className="work-thumbnails">
                        {t.other.map(p => (
                            <a className="work-thumbnail" key={p.path} href={`/${language}/work/${p.path}/`} onClick={markViewTransition}>
                                <div><img src={asset(p.image.replace('.jpg', '-sm.jpg'))} srcSet={`${asset(p.image.replace('.jpg', '-sm.jpg'))} 800w, ${asset(p.image)} 1400w`} sizes="(max-width: 760px) 100vw, 380px" alt="" loading="lazy" /><span className="thumbnail-arrow"><ArrowUpRight size={20} /></span></div>
                                <p className="eyebrow">{p.category}</p><h3>{p.title}</h3>
                            </a>
                        ))}
                    </div>
                </div>
            </section>

            {/* 02 — Expertise */}
            <section id="expertise" className="expertise section-pad">
                <div className="shell">
                    <div className="section-heading reveal"><div><Label>{t.expertiseLabel}</Label><Headline lines={t.expertiseTitle} accent={[1]} /></div><p>{t.expertiseDesc}</p></div>
                    <Pipeline/>
                    <div className="services reveal">
                        {t.services.map((service, i) => (
                            <article className={`service accent-${i === 0 ? 'cyan' : 'pink'}`} key={service.title}>
                                <div className="service-top">{i === 0 ? <Network size={33} strokeWidth={1.25} /> : <Workflow size={33} strokeWidth={1.25} />}<span className="eyebrow">0{i + 1}</span></div>
                                <h3>{service.title}</h3>
                                <p>{service.desc}</p>
                                <ul>{service.items.map(item => <li key={item}><Check size={15} />{item}</li>)}</ul>
                                <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(service.title)}`} className="text-link">{service.cta}<ArrowUpRight size={18} /></a>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* 03 — About */}
            <section id="about" className="about shell section-pad">
                <Label>{t.aboutLabel}</Label>
                <div className="about-grid reveal">
                    <div className="about-photo"><img src={asset('key note 7.jpeg')} alt={t.aboutPhoto} loading="lazy" /><span className="photo-caption eyebrow">{t.aboutCaption}</span></div>
                    <div className="about-copy">
                        <Headline lines={t.aboutTitle} accent={[1]} />
                        <p>{t.aboutText}</p><p>{t.aboutText2}</p>
                        <div className="about-links">
                            <a className="text-link" href={asset(rtl ? 'Golan_Resume_HE.pdf' : 'Golan_Resume.pdf')} {...external}>{t.resume}<ArrowUpRight size={18} /></a>
                            <a className="text-link secondary" href={SCHOLAR} {...external}>{t.scholar}<ArrowUpRight size={18} /></a>
                        </div>
                    </div>
                </div>
                <div className="proof-strip reveal">{t.proof.map((item, i) => <span key={item}>{i === 0 && <GraduationCap size={21} />}{item}</span>)}</div>
                <Career lang={language} />
            </section>

            {/* Research */}
            <section id="research" className="research shell">
                <div className="row-heading reveal"><div><p className="eyebrow">{t.researchLabel}</p><Headline lines={[t.researchTitle]} /></div><a className="text-link" href={`/${language}/research/`}>{editorialWords[language].research}<ArrowUpRight size={18} /></a></div>
                <div className="papers">
                    {t.papers.map((paper, i) => (
                        <a className="paper reveal" key={paper.doi} href={`https://doi.org/${paper.doi}`} {...external}>
                            <img className="paper-cover" src={asset(`paper ${i + 1}.webp`)} alt="" loading="lazy" />
                            <span className="paper-year eyebrow">{paper.year}</span>
                            <div><h3>{paper.title}</h3><p>{paper.desc}</p><span className="journal" dir="ltr">{paper.journal}</span></div>
                            <ArrowUpRight size={24} />
                        </a>
                    ))}
                </div>
                <Academic lang={language} />
            </section>

            {/* 04 — Global reach, recognition, events */}
            <GlobalStory />

            {/* 05 — Media & press */}
            <MediaStory />

            {/* 06 — Contact */}
            <section id="contact" className="contact">
                <AmbientVideo name="connect-bg-web.mp4" poster="connect-bg-poster.jpg" enabled={motion} className="contact-network" />
                <div className="contact-shade" />
                <div className="shell contact-copy reveal">
                    <img className="arrival" src="/logo_recolored.png" alt="" loading="lazy"/><Label>{t.contactLabel}</Label>
                    <Headline lines={t.contactTitle} accent={[1]} />
                    <p>{t.contactDesc}</p>
                    <div className="contact-actions">
                        <a className="button" href={`mailto:${EMAIL}`}>{t.email}<ArrowUpRight size={19} /></a>
                        <a className="text-link" href={WHATSAPP} {...external}>{t.whatsapp}<ArrowUpRight size={19} /></a>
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

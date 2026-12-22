'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X } from 'lucide-react';
import { useMotion } from '@/context/MotionContext';
import { ArchiveContent, NewsItem } from '@/data/siteContent';
import { Language } from '@/data/translations';
import { asset, external } from '@/lib/site';
import Label from './Label';
import Headline from './Headline';

const publisher = (color: string) => ({ ['--publisher' as string]: color } as React.CSSProperties);
const formatDate = (iso: string | undefined, lang: Language) => {
    if (!iso) return null;
    const d = new Date(iso + 'T00:00:00Z');
    return d.toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

const EASE = 'cubic-bezier(.2,.7,.2,1)';

// The clipping "lifts off the desk": the dialog grows out of the card that was
// clicked (FLIP animation from the card's rectangle) and shrinks back on close.
function ClippingDialog({ items, index, origin, t, rtl, onIndex, onClose }: { items: NewsItem[]; index: number | null; origin: DOMRect | null; t: ArchiveContent; rtl: boolean; onIndex: (i: number) => void; onClose: () => void }) {
    const ref = useRef<HTMLDialogElement>(null);
    const clipping = useRef<HTMLDivElement>(null);
    const { motion } = useMotion();
    const item = index === null ? null : items[index];
    const closing = useRef(false);

    const flip = useCallback((element: HTMLDialogElement, reverse: boolean) => {
        if (!motion || !origin) return null;
        const to = element.getBoundingClientRect();
        const scale = Math.max(0.15, Math.min(origin.width / to.width, origin.height / to.height));
        const dx = origin.left + origin.width / 2 - (to.left + to.width / 2);
        const dy = origin.top + origin.height / 2 - (to.top + to.height / 2);
        const from = { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${rtl ? -2 : 2}deg)`, opacity: 0.4, boxShadow: '0 4px 12px #0000' };
        const rest = { transform: 'none', opacity: 1, boxShadow: '0 40px 90px #00000066' };
        return element.animate(reverse ? [rest, from] : [from, rest], { duration: reverse ? 150 : 300, easing: EASE, fill: 'both' });
    }, [motion, origin, rtl]);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        if (item && !element.open) { closing.current = false; element.showModal(); flip(element, false); }
        if (!item && element.open) element.close();
    }, [item, flip]);

    useEffect(() => { if (clipping.current) clipping.current.scrollTop = 0; }, [index]);

    const requestClose = () => {
        const element = ref.current;
        if (!element || closing.current) return;
        closing.current = true;
        const animation = flip(element, true);
        if (animation) animation.onfinish = () => { onClose(); };
        else onClose();
    };
    const step = (delta: number) => { if (index === null) return; onIndex((index + delta + items.length) % items.length); };

    return (
        <dialog ref={ref} className="clipping-dialog" onCancel={event => { event.preventDefault(); requestClose(); }} onClose={onClose}
            onClick={event => { if (event.target === ref.current) requestClose(); }}
            onKeyDown={event => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); step((event.key === 'ArrowRight') !== rtl ? 1 : -1); } }}
            aria-labelledby="clipping-title">
            {item && (
                <div className="clipping-inner" style={publisher(item.color)}>
                    <div className="clipping-dialog-heading">
                        <div><p className="publisher-name">{item.source}</p><h2 id="clipping-title">{item.title}</h2></div>
                        <div className="clipping-nav">
                            <button className="round-control" onClick={() => step(-1)} aria-label={t.previousClipping}>{rtl ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}</button>
                            <span className="eyebrow" dir="ltr">{String(index! + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
                            <button className="round-control" onClick={() => step(1)} aria-label={t.nextClipping}>{rtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}</button>
                            <button className="icon-button" onClick={requestClose} aria-label={t.closeClipping}><X /></button>
                        </div>
                    </div>
                    <div ref={clipping} className="clipping-scroll"><img key={item.image} src={asset(item.image)} alt={`${item.source}: ${item.title}`} /></div>
                    <div className="clipping-dialog-foot"><span>{t.clippingNote}</span><a className="text-link" href={item.link} {...external}>{t.readArticle}<ArrowUpRight size={15} /></a></div>
                </div>
            )}
        </dialog>
    );
}

// The coverage as clippings on a desk: the open story's page lies on top, the others wait
// behind it. Choosing a story, in the list or on the desk, brings its page to the front;
// the front page opens full size.
export default function PressDossier({ t, lang = 'en' }: { t: ArchiveContent; lang?: Language }) {
    const { motion } = useMotion();
    const [featured, setFeatured] = useState(0);
    const [open, setOpen] = useState<number | null>(null);
    const [origin, setOrigin] = useState<DOMRect | null>(null);
    const desk = useRef<HTMLDivElement>(null);
    const rtl = lang === 'he', n = t.news.length;
    const touch = (i: number, event: React.MouseEvent<HTMLButtonElement>) => {
        if (i !== featured) { setFeatured(i); return; }
        setOrigin(event.currentTarget.getBoundingClientRect()); setOpen(i);
    };
    const tilt = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!motion || event.pointerType !== 'mouse') return;
        const box = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty('--tx', ((event.clientX - box.left) / box.width - .5).toFixed(3));
        event.currentTarget.style.setProperty('--ty', ((event.clientY - box.top) / box.height - .5).toFixed(3));
    };
    const rest = () => { desk.current?.style.removeProperty('--tx'); desk.current?.style.removeProperty('--ty'); };
    return (
        <div id="press" className="news-section reveal">
            <div className="row-heading"><div><Label>{t.newsLabel}</Label><Headline lines={[t.newsTitle]} /></div><p>{t.pressNote}</p></div>
            <div className="press-desk">
                <div className="press-list">
                    {t.news.map((item, i) => (
                        <article key={item.link} data-on={i === featured} style={publisher(item.color)}>
                            <h3><button aria-expanded={i === featured} aria-controls={`press-${i}`} onClick={() => setFeatured(i)}>
                                <span className="press-source"><b>{item.source}</b>{item.date && <span>{formatDate(item.date, lang)}</span>}</span>
                                <span className="press-title">{item.title}</span>
                            </button></h3>
                            <div className="press-more" id={`press-${i}`}><div>
                                <p>{item.summary}</p>
                                <a className="text-link" href={item.link} {...external}>{t.readArticle}<ArrowUpRight size={17} /></a>
                            </div></div>
                        </article>
                    ))}
                </div>
                <div className="press-stage" ref={desk} onPointerMove={tilt} onPointerLeave={rest}>
                    {t.news.map((item, i) => {
                        const rank = (i - featured + n) % n;
                        return (
                            <button key={item.link} className="press-sheet" data-rank={rank} style={{ ['--ratio' as string]: item.ratio }} onClick={event => touch(i, event)} aria-label={`${rank ? t.featureArticle : t.enlarge}: ${item.source}`}>
                                <img src={asset(item.image.replace(/\.jpe?g$/i, '-md.webp'))} alt="" loading="lazy" draggable={false} />
                                <span aria-hidden="true"><Maximize2 size={16} /></span>
                            </button>
                        );
                    })}
                </div>
            </div>
            <ClippingDialog items={t.news} index={open} origin={origin} t={t} rtl={rtl} onIndex={i => { setOpen(i); setFeatured(i); }} onClose={() => setOpen(null)} />
        </div>
    );
}

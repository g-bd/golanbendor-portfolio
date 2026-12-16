'use client';

import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { content } from '@/data/siteContent';
import frames from '@/data/jerusalemPreview.json';

type Network = {
    width: number; height: number; peak: number;
    links: { a: number[]; b: number[]; bins: number[] }[];
};

export default function NetworkClock({ frame }: { frame: number }) {
    const { theme } = useTheme();
    const { language } = useLanguage();
    const canvas = useRef<HTMLCanvasElement>(null);
    const [network, setNetwork] = useState<Network>();
    // A manual selection lasts until scrolling crosses the next time marker.
    const [choice, setChoice] = useState<{ frame: number; index: number }>();
    if (choice && choice.frame !== frame) setChoice(undefined);
    const index = choice?.frame === frame ? choice.index : frame;
    const current = frames[index];

    useEffect(() => {
        const controller = new AbortController();
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            fetch('/jerusalem-replay.json', { signal: controller.signal })
                .then(response => response.json())
                .then(data => { if (data.links) setNetwork(data); })
                .catch(() => { /* The prerendered map remains visible offline. */ });
        }, { rootMargin: '500px' });
        if (canvas.current) observer.observe(canvas.current);
        return () => { observer.disconnect(); controller.abort(); };
    }, []);

    useEffect(() => {
        const el = canvas.current;
        const ctx = el?.getContext('2d');
        if (!el || !ctx || !network) return;
        const draw = () => {
            const ratio = Math.min(devicePixelRatio, 2.5);
            el.width = Math.round(el.clientWidth * ratio);
            el.height = Math.round(el.clientHeight * ratio);
            const scale = Math.min(el.width / network.width, el.height / network.height);
            ctx.translate((el.width-network.width*scale)/2, (el.height-network.height*scale)/2);
            ctx.scale(scale, scale);
            ctx.lineCap = 'round';
            const colors = theme === 'light'
                ? ['#c4d8df','#8cb9c8','#458da8','#007c99','#005177','#da245b']
                : ['#203241','#29546a','#338ba2','#44dce3','#ffaf83','#ff407a'];
            const paths = colors.map(() => new Path2D());
            const bin = Number(current.time.slice(0,2))*4;
            for (const {a,b,bins} of network.links) {
                const strength = Math.log1p(bins[bin])/Math.log1p(network.peak);
                const path = paths[Math.ceil(strength*(paths.length-1))];
                path.moveTo(a[0],a[1]);
                path.lineTo(b[0],b[1]);
            }
            paths.forEach((path,i) => {
                ctx.strokeStyle = colors[i];
                ctx.lineWidth = .28 + i*.12;
                ctx.stroke(path);
            });
        };
        const resize = new ResizeObserver(draw);
        resize.observe(el);
        draw();
        return () => resize.disconnect();
    }, [network, theme, current]);

    return <figure className="network-clock">
        <div className="network-plot">
            {!network && <img src={'/'+current.image} alt="" loading="lazy" />}
            <canvas ref={canvas} aria-hidden="true"/>
        </div>
        <figcaption>
            <span className="eyebrow">{language==='he'?'ירושלים · סימולציית MATSim':'Jerusalem · MATSim'}</span>
            <strong dir="ltr">{current.entries.toLocaleString('en-US')}</strong>
            <span>{language==='he'?'כניסות למקטעי דרך ב־15 דקות':'Road segment entries in 15 minutes'}</span>
            <div dir="ltr">{frames.map(({time},i)=>
                <button key={time} aria-pressed={index===i} onClick={()=>setChoice({frame,index:i})}>{time}</button>)}</div>
            <a className="text-link" href={`/${language}/work/jerusalem/`}>{content[language].projects[1].caseLink}</a>
        </figcaption>
    </figure>;
}

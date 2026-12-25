'use client';

import { useState } from 'react';
import { living } from '@/data/livingContent';
import type { Language } from '@/data/translations';
import { CrowdScene, LanesScene } from './PaperScene';
import SceneCanvas from './SceneCanvas';
import { makeSignal } from './useSectionProgress';

// The live 3D scene that opens a research overview or a field note. `paper` is a chapter of the papers scene.
const SCENES: Record<string, { name: 'papers' | 'counts' | 'beersheva'; paper?: number; everyone?: boolean; still: string }> = {
    'jerusalem-congestion-pricing': { name: 'papers', paper: 0, still: 'paper-1' },
    'patric-parallel-simulation': { name: 'papers', paper: 1, still: 'paper-2' },
    'population-downscaling': { name: 'papers', paper: 2, still: 'paper-3' },
    'what-matsim-models': { name: 'papers', paper: 2, everyone: true, still: 'matsim' },
    'where-to-count-traffic': { name: 'counts', still: 'note-counts' },
    'validation-before-automation': { name: 'beersheva', still: 'note-beersheva' },
};

export default function ArticleScene({ slug, language }: { slug: string; language: Language }) {
    const scene = SCENES[slug], t = living[language], own = slug === 'shared-automated-fleet' ? 3 : slug === 'dedicated-bus-lanes' ? 4 : 0;
    const [signal] = useState(() => Object.assign(makeSignal(), { progress: scene?.paper ?? 0, everyone: scene?.everyone }));
    if (own) return <figure className="article-scene" data-own={own}>{own === 3 ? <CrowdScene /> : <LanesScene />}<figcaption>{t.papers.scenes[own]}<small>{own === 3 ? t.crowd.note : t.lanes.note}</small></figcaption></figure>;
    if (!scene) return null;
    const caption = scene.everyone ? t.people : scene.name === 'papers' ? t.papers.scenes[scene.paper ?? 0] : t.projects[scene.name].text;
    return (
        <figure className="article-scene">
            <SceneCanvas name={scene.name} signal={signal} still={scene.still} drag />
            <figcaption>{caption}{scene.name === 'papers' && <small>{scene.everyone ? t.peopleNote : t.papers.note}</small>}{scene.name === 'beersheva' && <small>{t.projects.beersheva.hint}</small>}</figcaption>
        </figure>
    );
}

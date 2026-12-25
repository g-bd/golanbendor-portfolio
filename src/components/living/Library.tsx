'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { living } from '@/data/livingContent';
import { useLanguage } from '@/context/LanguageContext';
import SceneCanvas from './SceneCanvas';
import { makeSignal } from './useSectionProgress';

export default function Library({ motion }: { motion: boolean }) {
    const { language } = useLanguage();
    const t = living[language].library;
    const [signal] = useState(makeSignal);
    const ask = () => { signal.fire(); };
    return (
        <div className="library" id="library">
            <SceneCanvas name="docs" signal={signal} still="docs" drag />
            <div className="library-copy">
                <h3>{t.title}</h3><p>{t.text}</p>
                {motion && <button className="button" onClick={ask}>{t.ask}<Sparkles size={17} /></button>}
                <p className="fine">{t.note}</p>
            </div>
        </div>
    );
}

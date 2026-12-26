'use client';

import type { ReactNode } from 'react';
import { living } from '@/data/livingContent';
import { useLanguage } from '@/context/LanguageContext';

/** Where the numbers come from and what is drawn: one quiet line that opens for whoever wants to know. */
export default function Note({ children }: { children: ReactNode }) {
    const { language } = useLanguage();
    return <details className="note"><summary>{living[language].sources}</summary><p className="fine">{children}</p></details>;
}

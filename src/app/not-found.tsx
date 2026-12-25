'use client';

import { useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import SiteShell from '@/components/site/SiteShell';

const COPY = {
    he: { title: 'הדף לא נמצא', desc: 'נראה שהמסלול הזה לא קיים במפה. בואו נחזיר אתכם למסלול הראשי.', cta: 'חזרה לדף הבית' },
    en: { title: 'Page not found', desc: "This route isn't on the map. Let's get you back on the main road.", cta: 'Back to the homepage' },
};
const never = () => () => {};

// One static file answers every missing address, so its language is only known in the browser. The file itself
// speaks both; the full page, in the right language, takes over once it runs there.
export default function NotFound() {
    const pathname = usePathname(), here = useSyncExternalStore(never, () => true, () => false);
    if (!here) return (
        <main className="not-found shell">
            <h1>404</h1>
            {(['he', 'en'] as const).map(lang => <p key={lang} lang={lang} dir={lang === 'he' ? 'rtl' : 'ltr'}>{COPY[lang].title}. <a href={`/${lang}/`}>{COPY[lang].cta}</a></p>)}
        </main>
    );
    const lang = (pathname || '').startsWith('/en') ? 'en' : 'he', t = COPY[lang];
    return (
        <SiteShell>
            <div className="not-found shell" dir={lang === 'he' ? 'rtl' : 'ltr'}>
                <h1>404</h1>
                <h2>{t.title}</h2>
                <p>{t.desc}</p>
                <a href={`/${lang}/`} className="button">{t.cta}<ArrowUpRight size={17} /></a>
            </div>
        </SiteShell>
    );
}

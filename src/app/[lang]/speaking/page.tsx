import { archive } from '@/data/siteContent';
import { speakingCopy } from '@/data/pagesContent';
import type { Language } from '@/data/translations';
import { asset } from '@/lib/site';
import { pressSchema, recordingsSchema, talksSchema } from '@/lib/mediaSchema';
import SpeakingPage from '@/components/pages/SpeakingPage';

// Speaking & media route. JSON-LD is built on the server from the same data the client
// component renders (events, media, press from siteContent.archive). The gallery is described as
// photographs, not as Events: Google rejects an Event without a date and a place, and we hold neither.
export default async function SpeakingRoute({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    const language: Language = lang === 'he' ? 'he' : 'en';
    const t = archive[language];
    const c = speakingCopy[language];
    const base = 'https://drbendor.com';
    const url = `${base}/${language}/speaking/`;

    const photos = t.events.map(event => ({
        '@type': 'ImageObject',
        'name': `${event.title} — ${event.tag}`,
        'caption': event.desc,
        'contentUrl': `${base}${asset(event.image)}`,
    }));
    const collectionSchema = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        'name': c.metaTitle,
        'description': c.metaDescription,
        'url': url,
        'inLanguage': language === 'he' ? 'he-IL' : 'en-US',
        'about': { '@type': 'Person', 'name': 'Dr. Golan Ben-Dor', 'url': base },
        'mainEntity': {
            '@type': 'ItemList',
            'itemListElement': [...talksSchema(language), ...recordingsSchema(language), ...pressSchema(language), ...photos].map((item, i) => ({ '@type': 'ListItem', 'position': i + 1, 'item': item })),
        },
    };
    const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': [
            { '@type': 'ListItem', 'position': 1, 'name': language === 'he' ? 'דף הבית' : 'Home', 'item': `${base}/${language}/` },
            { '@type': 'ListItem', 'position': 2, 'name': c.title, 'item': url },
        ],
    };

    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
            <SpeakingPage />
        </>
    );
}

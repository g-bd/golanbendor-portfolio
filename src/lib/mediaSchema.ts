import { archive } from '@/data/siteContent';
import type { Language } from '@/data/translations';
import { asset } from '@/lib/site';

const BASE = 'https://drbendor.com';
const PERSON = { '@type': 'Person', '@id': `${BASE}/#person`, 'name': 'Dr. Golan Ben-Dor', 'url': BASE };

// JSON-LD for press coverage and recordings, shared by the home and speaking pages.
// Headlines, reporters and dates are the publishers' own (see siteContent.ts).

/** The press articles and the Channel 13 report, as published. */
export function pressSchema(language: Language) {
    const t = archive[language];
    return [
        ...t.media.flatMap(item => item.report ? [{ source: item.source, link: item.link, summary: item.desc, ...item.report }] : []),
        ...t.news,
    ].map(item => ({
        '@type': 'NewsArticle',
        '@id': item.link,
        'url': item.link,
        'headline': item.headline,
        'description': item.summary,
        'datePublished': item.date,
        'inLanguage': 'he',
        'author': { '@type': 'Person', 'name': item.reporter },
        'publisher': { '@type': 'Organization', 'name': item.source },
        'mentions': { '@id': PERSON['@id'] },
    }));
}

/** Recordings that play from our own files. `uploadDate` is the day each file went online here. */
export function recordingsSchema(language: Language) {
    return archive[language].media.map(item => {
        const [minutes, seconds] = item.duration.split(':').map(Number);
        return {
            '@type': 'VideoObject',
            'name': `${item.title} — ${item.source}`,
            'description': item.desc,
            'thumbnailUrl': `${BASE}${asset(item.poster)}`,
            'contentUrl': `${BASE}${asset(item.video)}`,
            'uploadDate': item.uploaded,
            'duration': `PT${minutes}M${seconds}S`,
            'inLanguage': 'he',
            'about': PERSON,
            ...(item.link && { 'isBasedOn': item.link }),
        };
    });
}

/** Conference talks on YouTube, with YouTube's own title, date and length. */
export function talksSchema(language: Language) {
    return archive[language].conferences.map(talk => ({
        '@type': 'VideoObject',
        'name': talk.youtube.title,
        'description': talk.desc,
        'thumbnailUrl': `${BASE}${asset(talk.poster)}`,
        'embedUrl': `https://www.youtube.com/embed/${talk.youtubeId}`,
        'url': `https://www.youtube.com/watch?v=${talk.youtubeId}`,
        'uploadDate': talk.youtube.published,
        'duration': talk.youtube.duration,
        'about': PERSON,
    }));
}

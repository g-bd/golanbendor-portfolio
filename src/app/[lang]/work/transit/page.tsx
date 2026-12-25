'use client';

import { notFound } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import CaseStudy from '@/components/site/case/CaseStudy';

// Case-study route: the article itself is the shared CaseStudy template driven by translations.transit_article.
export default function TransitPage() {
    const { langData: t, language } = useLanguage();
    if (!t.transit_article) return notFound();

    const articleSchema = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        'headline': language === 'en'
            ? 'Public Transport Passenger Surveys: Rail and Bus Data in One Format'
            : 'סקרי נוסעים בתחבורה ציבורית: נתוני רכבת ואוטובוס בפורמט אחד',
        'description': language === 'en'
            ? 'Passenger surveys from 32 rail stations and the Tel Aviv area buses, converted to one data format and opened in two public viewers.'
            : 'סקרי נוסעים מ־32 תחנות רכבת ומהאוטובוסים בגוש דן, שהומרו לפורמט נתונים אחד ונפתחו בשני אתרים ציבוריים.',
        'author': [
            { '@type': 'Person', 'name': 'Dr. Golan Ben-Dor', 'url': 'https://drbendor.com' },
        ],
        'datePublished': '2026-12-25',
        'dateModified': '2026-12-25',
        'publisher': { '@type': 'Person', 'name': 'Dr. Golan Ben-Dor', 'url': 'https://drbendor.com' },
        'mainEntityOfPage': { '@type': 'WebPage', '@id': `https://drbendor.com/${language}/work/transit/` },
        'image': { '@type': 'ImageObject', 'url': 'https://drbendor.com/city/projects/transit-share.jpg', 'width': 1200, 'height': 630 },
        'isBasedOn': ['https://mot-rail-viewer.pages.dev', 'https://mot-onboard-viewer.pages.dev'],
        'inLanguage': language === 'en' ? 'en-US' : 'he-IL',
    };

    const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': [
            { '@type': 'ListItem', 'position': 1, 'name': language === 'en' ? 'Home' : 'דף הבית', 'item': `https://drbendor.com/${language}/` },
            { '@type': 'ListItem', 'position': 2, 'name': language === 'en' ? 'Work' : 'פרויקטים', 'item': `https://drbendor.com/${language}/work/` },
            { '@type': 'ListItem', 'position': 3, 'name': language === 'en' ? 'Public Transport Passenger Surveys' : 'סקרי נוסעים בתחבורה ציבורית', 'item': `https://drbendor.com/${language}/work/transit/` },
        ],
    };

    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
            <CaseStudy slug="transit" />
        </>
    );
}

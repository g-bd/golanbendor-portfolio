import type { Metadata } from 'next';
import { ArrowUpRight } from 'lucide-react';
import { serviceSlugs, servicesContent, servicesIndex, listStill } from '@/data/servicesContent';
import { pageWords } from '@/data/siteContent';

type Props = { params: Promise<{ lang: string }> };
const page = (lang: string) => `https://drbendor.com/${lang}/services/`;
const image = 'https://drbendor.com/og-image.jpg?v=3';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params, { metaTitle: title, metaDescription: description } = servicesIndex[lang === 'he' ? 'he' : 'en'];
    return {
        title, description,
        alternates: { canonical: page(lang), languages: { en: page('en'), he: page('he'), 'x-default': page('he') } },
        openGraph: { title, description, type: 'website', url: page(lang), locale: lang === 'he' ? 'he_IL' : 'en_US', images: [image] },
        twitter: { card: 'summary_large_image', title, description, images: [image] },
    };
}

/** Every service in one list. */
export default async function Services({ params }: Props) {
    const { lang } = await params, language = lang === 'he' ? 'he' : 'en', t = servicesIndex[language], home = pageWords[language].home;
    const schema = [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: t.metaTitle, description: t.metaDescription, url: page(language), inLanguage: language, mainEntity: { '@type': 'ItemList', itemListElement: serviceSlugs.map((slug, i) => ({ '@type': 'ListItem', position: i + 1, name: servicesContent[slug][language].title, url: `${page(language)}${slug}/` })) } },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: home, item: `https://drbendor.com/${language}/` }, { '@type': 'ListItem', position: 2, name: t.title, item: page(language) }] },
    ];
    return <article className="editorial-page shell">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
        <nav className="breadcrumbs" aria-label={language === 'he' ? 'מיקום באתר' : 'Breadcrumb'}><a href={`/${language}/`}>{home}</a><span>/</span><span aria-current="page">{t.title}</span></nav>
        <header className="editorial-header"><h1>{t.metaTitle}</h1><p>{t.intro}</p></header>
        <div className="notes-list">{serviceSlugs.map((slug, i) => <a href={`/${language}/services/${slug}/`} key={slug}><span className="eyebrow" dir="ltr">0{i + 1}</span><span className="note-picture">{['dark', 'light'].map(theme => <img key={theme} className={`theme-only-${theme}`} src={`/city/projects/${listStill(slug)}-${theme}-sm.webp`} alt="" loading="lazy" />)}</span><div><h2>{servicesContent[slug][language].title}</h2><p>{servicesContent[slug][language].intro}</p></div><ArrowUpRight aria-hidden="true" /></a>)}</div>
    </article>;
}

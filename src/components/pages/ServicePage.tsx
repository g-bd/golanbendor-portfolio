import { ArrowUpRight } from 'lucide-react';
import { content, pageWords } from '@/data/siteContent';
import { serviceImages, servicesContent, type ServiceSlug } from '@/data/servicesContent';
import type { Language } from '@/data/translations';
import { EMAIL, external, WHATSAPP } from '@/lib/site';
import ServiceScene from '@/components/living/ServiceScene';

const BASE = 'https://drbendor.com';

/** One service: what it answers, shown by finished work, then what it includes and how to start. */
export default function ServicePage({ slug, language }: { slug: ServiceSlug; language: Language }) {
    const t = servicesContent[slug][language], url = `${BASE}/${language}/services/${slug}/`, home = pageWords[language].home;
    const other: ServiceSlug = slug === 'ai-workshops' ? 'transport-simulation' : 'ai-workshops';
    const to = (href: string) => href.startsWith('http') ? { href, ...external } : { href: `/${language}${href}` };
    const mail = `mailto:${EMAIL}?subject=${encodeURIComponent(t.subject)}`;
    const schema = [
        { '@context': 'https://schema.org', '@type': 'Service', '@id': `${url}#service`, name: t.title, serviceType: t.name, description: t.metaDescription, url, image: `${BASE}/${serviceImages[slug]}`, areaServed: { '@type': 'Country', name: 'Israel' }, availableLanguage: ['he', 'en'], provider: { '@type': 'Person', '@id': `${BASE}/#person`, name: 'Dr. Golan Ben-Dor', url: BASE } },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: home, item: `${BASE}/${language}/` }, { '@type': 'ListItem', position: 2, name: t.title, item: url }] },
    ];
    const actions = <div className="service-actions"><a className="button" href={mail}>{t.cta}<ArrowUpRight size={18} /></a><a className="button quiet" href={WHATSAPP} {...external}>{content[language].whatsapp}</a></div>;
    return (
        <article className="editorial-page service-page shell">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
            <nav className="breadcrumbs" aria-label={language === 'he' ? 'מיקום באתר' : 'Breadcrumb'}><a href={`/${language}/`}>{home}</a><span>/</span><span aria-current="page">{t.title}</span></nav>
            <header className="editorial-header"><div><h1>{t.title}</h1><p>{t.intro}</p>{actions}</div><ServiceScene slug={slug} /></header>
            <section className="service-examples">
                <h2>{t.examplesTitle}</h2>
                <ul>{t.examples.map(e => <li key={e.href}><a {...to(e.href)}><h3>{e.question}</h3><p>{e.text}</p><span className="text-link">{e.link}<ArrowUpRight size={17} /></span></a></li>)}</ul>
            </section>
            <section className="service-covers">
                <h2>{t.coversTitle}</h2>
                <dl>{t.covers.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
            </section>
            <section className="service-covers">
                <h2>{t.faqTitle}</h2>
                <dl>{t.faq.map(({ q, a, link }) => <div key={q}><dt>{q}</dt><dd>{a}{link && <a className="text-link" {...to(link[1])}>{link[0]}<ArrowUpRight size={16} /></a>}</dd></div>)}</dl>
            </section>
            <section className="service-close">
                <h2>{t.closing}</h2><p>{t.closingText}</p>{actions}
                <a className="text-link" href={`/${language}/services/${other}/`}>{servicesContent[other][language].title}<ArrowUpRight size={17} /></a>
            </section>
        </article>
    );
}

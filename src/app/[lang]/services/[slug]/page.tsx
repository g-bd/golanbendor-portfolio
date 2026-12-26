import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { serviceStills, serviceSlugs, servicesContent, type ServiceSlug } from '@/data/servicesContent';
import ServicePage from '@/components/pages/ServicePage';

type Props = { params: Promise<{ lang: string; slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return serviceSlugs.map(slug => ({ slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang, slug } = await params, copy = servicesContent[slug as ServiceSlug]?.[lang === 'he' ? 'he' : 'en'];
    if (!copy) notFound();
    const url = (l: string) => `https://drbendor.com/${l}/services/${slug}/`, title = copy.metaTitle, description = copy.metaDescription;
    const images = [{ url: `https://drbendor.com/city/projects/${serviceStills[slug as ServiceSlug]}-share.jpg`, width: 1200, height: 630, alt: copy.title }];
    return {
        title, description,
        alternates: { canonical: url(lang), languages: { en: url('en'), he: url('he'), 'x-default': url('he') } },
        openGraph: { title, description, type: 'website', url: url(lang), locale: lang === 'he' ? 'he_IL' : 'en_US', images },
        twitter: { card: 'summary_large_image', title, description, images: [images[0].url] },
    };
}
export default async function Service({ params }: Props) {
    const { lang, slug } = await params;
    return <ServicePage slug={slug as ServiceSlug} language={lang === 'he' ? 'he' : 'en'} />;
}

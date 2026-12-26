import { MetadataRoute } from 'next'
import { serviceSlugs } from '@/data/servicesContent'
import { researchStories, fieldNotes } from '@/data/editorialContent'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://drbendor.com'

  return [
    ...['services', ...serviceSlugs.map(slug => `services/${slug}`)].flatMap(path => ['en', 'he'].map(lang => ({
      url: `${baseUrl}/${lang}/${path}/`, lastModified: new Date('2026-12-26'), changeFrequency: 'monthly' as const, priority: 0.9,
      alternates: { languages: { en: `${baseUrl}/en/${path}/`, he: `${baseUrl}/he/${path}/`, 'x-default': `${baseUrl}/he/${path}/` } },
    }))),
    ...['notes', ...fieldNotes.map(note => `notes/${note.slug}`), ...researchStories.map(story => `research/${story.slug}`)].flatMap(path => ['en', 'he'].map(lang => ({
      url: `${baseUrl}/${lang}/${path}/`, lastModified: new Date('2026-12-26'), changeFrequency: 'yearly' as const, priority: 0.6,
      alternates: { languages: { en: `${baseUrl}/en/${path}/`, he: `${baseUrl}/he/${path}/`, 'x-default': `${baseUrl}/he/${path}/` } },
    }))),
    {
      url: `${baseUrl}/en/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 1.0,
      alternates: { languages: { en: `${baseUrl}/en/`, he: `${baseUrl}/he/`, 'x-default': `${baseUrl}/he/` } },
    },
    {
      url: `${baseUrl}/he/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 1.0,
      alternates: { languages: { en: `${baseUrl}/en/`, he: `${baseUrl}/he/`, 'x-default': `${baseUrl}/he/` } },
    },
    {
      url: `${baseUrl}/en/work/`,
      lastModified: new Date('2026-12-25'),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: { languages: { en: `${baseUrl}/en/work/`, he: `${baseUrl}/he/work/`, 'x-default': `${baseUrl}/he/work/` } },
    },
    {
      url: `${baseUrl}/he/work/`,
      lastModified: new Date('2026-12-25'),
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: { languages: { en: `${baseUrl}/en/work/`, he: `${baseUrl}/he/work/`, 'x-default': `${baseUrl}/he/work/` } },
    },
    {
      url: `${baseUrl}/en/work/jerusalem/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/jerusalem/`, he: `${baseUrl}/he/work/jerusalem/`, 'x-default': `${baseUrl}/he/work/jerusalem/` } },
    },
    {
      url: `${baseUrl}/he/work/jerusalem/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/jerusalem/`, he: `${baseUrl}/he/work/jerusalem/`, 'x-default': `${baseUrl}/he/work/jerusalem/` } },
    },
    {
      url: `${baseUrl}/en/work/google/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/google/`, he: `${baseUrl}/he/work/google/`, 'x-default': `${baseUrl}/he/work/google/` } },
    },
    {
      url: `${baseUrl}/he/work/google/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/google/`, he: `${baseUrl}/he/work/google/`, 'x-default': `${baseUrl}/he/work/google/` } },
    },
    {
      url: `${baseUrl}/en/work/beersheva/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/beersheva/`, he: `${baseUrl}/he/work/beersheva/`, 'x-default': `${baseUrl}/he/work/beersheva/` } },
    },
    {
      url: `${baseUrl}/he/work/beersheva/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/beersheva/`, he: `${baseUrl}/he/work/beersheva/`, 'x-default': `${baseUrl}/he/work/beersheva/` } },
    },
    {
      url: `${baseUrl}/en/work/transit/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/transit/`, he: `${baseUrl}/he/work/transit/`, 'x-default': `${baseUrl}/he/work/transit/` } },
    },
    {
      url: `${baseUrl}/he/work/transit/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/transit/`, he: `${baseUrl}/he/work/transit/`, 'x-default': `${baseUrl}/he/work/transit/` } },
    },
    {
      url: `${baseUrl}/en/work/counts/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/counts/`, he: `${baseUrl}/he/work/counts/`, 'x-default': `${baseUrl}/he/work/counts/` } },
    },
    {
      url: `${baseUrl}/he/work/counts/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/counts/`, he: `${baseUrl}/he/work/counts/`, 'x-default': `${baseUrl}/he/work/counts/` } },
    },
    {
      url: `${baseUrl}/en/work/brt/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/brt/`, he: `${baseUrl}/he/work/brt/`, 'x-default': `${baseUrl}/he/work/brt/` } },
    },
    {
      url: `${baseUrl}/he/work/brt/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/brt/`, he: `${baseUrl}/he/work/brt/`, 'x-default': `${baseUrl}/he/work/brt/` } },
    },
    {
      url: `${baseUrl}/en/work/cordon/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/cordon/`, he: `${baseUrl}/he/work/cordon/`, 'x-default': `${baseUrl}/he/work/cordon/` } },
    },
    {
      url: `${baseUrl}/he/work/cordon/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/work/cordon/`, he: `${baseUrl}/he/work/cordon/`, 'x-default': `${baseUrl}/he/work/cordon/` } },
    },
    {
      url: `${baseUrl}/en/speaking/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.7,
      alternates: { languages: { en: `${baseUrl}/en/speaking/`, he: `${baseUrl}/he/speaking/`, 'x-default': `${baseUrl}/he/speaking/` } },
    },
    {
      url: `${baseUrl}/he/speaking/`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'monthly',
      priority: 0.7,
      alternates: { languages: { en: `${baseUrl}/en/speaking/`, he: `${baseUrl}/he/speaking/`, 'x-default': `${baseUrl}/he/speaking/` } },
    },
    {
      url: `${baseUrl}/en/research/`,
      lastModified: new Date('2026-09-08'),
      changeFrequency: 'monthly',
      priority: 0.7,
      alternates: { languages: { en: `${baseUrl}/en/research/`, he: `${baseUrl}/he/research/`, 'x-default': `${baseUrl}/he/research/` } },
    },
    {
      url: `${baseUrl}/he/research/`,
      lastModified: new Date('2026-09-08'),
      changeFrequency: 'monthly',
      priority: 0.7,
      alternates: { languages: { en: `${baseUrl}/en/research/`, he: `${baseUrl}/he/research/`, 'x-default': `${baseUrl}/he/research/` } },
    },
    {
      url: `${baseUrl}/en/accessibility/`,
      lastModified: new Date('2026-12-22'),
      changeFrequency: 'yearly',
      priority: 0.3,
      alternates: { languages: { en: `${baseUrl}/en/accessibility/`, he: `${baseUrl}/he/accessibility/`, 'x-default': `${baseUrl}/he/accessibility/` } },
    },
    {
      url: `${baseUrl}/he/accessibility/`,
      lastModified: new Date('2026-12-22'),
      changeFrequency: 'yearly',
      priority: 0.3,
      alternates: { languages: { en: `${baseUrl}/en/accessibility/`, he: `${baseUrl}/he/accessibility/`, 'x-default': `${baseUrl}/he/accessibility/` } },
    },
    {
      url: `${baseUrl}/en/privacy/`,
      lastModified: new Date('2026-09-07'),
      changeFrequency: 'yearly',
      priority: 0.3,
      alternates: { languages: { en: `${baseUrl}/en/privacy/`, he: `${baseUrl}/he/privacy/`, 'x-default': `${baseUrl}/he/privacy/` } },
    },
    {
      url: `${baseUrl}/he/privacy/`,
      lastModified: new Date('2026-09-07'),
      changeFrequency: 'yearly',
      priority: 0.3,
      alternates: { languages: { en: `${baseUrl}/en/privacy/`, he: `${baseUrl}/he/privacy/`, 'x-default': `${baseUrl}/he/privacy/` } },
    },
  ]
}

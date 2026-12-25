import type { Metadata } from 'next';

/** A search description in the article's own words: its introduction, then whole sentences from the body while they fit. */
export function summary(story: { intro: string; sections: { text: string }[] }, limit = 165) {
  let text = story.intro;
  for (const sentence of story.sections.flatMap(section => section.text.match(/[^.?!]+[.?!]+(?=\s|$)/g) ?? [])) {
    const next = `${text} ${sentence.trim()}`;
    if (next.length > limit) break;
    text = next;
  }
  return text;
}

/** Each article's 3D scene as a picture: its thumbnail, and what is shown when it is shared. */
export const ARTICLE_STILLS: Record<string, string> = { 'jerusalem-congestion-pricing': 'paper-1', 'patric-parallel-simulation': 'paper-2', 'population-downscaling': 'paper-3', 'shared-automated-fleet': 'paper-4', 'dedicated-bus-lanes': 'paper-5', 'what-matsim-models': 'matsim', 'where-to-count-traffic': 'note-counts', 'validation-before-automation': 'note-beersheva' };
export const shareImage = (slug: string) => `https://drbendor.com/${ARTICLE_STILLS[slug] ? `city/projects/${ARTICLE_STILLS[slug]}-share.jpg` : 'og-image.jpg?v=3'}`;

export function editorialMetadata(lang: string, path: string, title: string, description: string): Metadata {
  const url = `https://drbendor.com/${lang}/${path}/`, image = shareImage(path.split('/').pop() ?? '');
  return {
    title, description,
    alternates: { canonical: url, languages: { en: `https://drbendor.com/en/${path}/`, he: `https://drbendor.com/he/${path}/`, 'x-default': `https://drbendor.com/he/${path}/` } },
    openGraph: { title, description, type: 'article', url, locale: lang === 'he' ? 'he_IL' : 'en_US', images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

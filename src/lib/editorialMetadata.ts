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

export function editorialMetadata(lang: string, path: string, title: string, description: string): Metadata {
  const url = `https://drbendor.com/${lang}/${path}/`;
  return {
    title, description,
    alternates: { canonical: url, languages: { en: `https://drbendor.com/en/${path}/`, he: `https://drbendor.com/he/${path}/`, 'x-default': `https://drbendor.com/he/${path}/` } },
    openGraph: { title, description, type: 'article', url, locale: lang === 'he' ? 'he_IL' : 'en_US', images: ['https://drbendor.com/og-image.jpg?v=3'] },
    twitter: { card: 'summary_large_image', title, description, images: ['https://drbendor.com/og-image.jpg?v=3'] },
  };
}

// Shared helpers for the editorial site components.
// Encodes each path segment (spaces in file names) but keeps folder slashes.
export const asset = (name: string) => '/' + name.split('/').map(encodeURIComponent).join('/');
export const logo = (name: string) => `/logos/${name}`;
export const external = { target: '_blank', rel: 'noopener noreferrer' } as const;
export const HOME_SECTIONS = ['intro', 'expertise', 'work', 'about', 'global', 'media', 'contact'] as const;
export const EMAIL = 'golanbendor@gmail.com';
export const WHATSAPP = 'https://wa.me/972522937463';
/** A WhatsApp chat that opens with the subject already written. */
export const whatsapp = (text: string) => `${WHATSAPP}?text=${encodeURIComponent(text)}`;
export const SCHOLAR = 'https://scholar.google.com/citations?user=jsVfMncAAAAJ';
export const LINKEDIN = 'https://linkedin.com/in/golan-ben-dor';
export const GITHUB = 'https://github.com/g-bd';

/** The live public tools behind the survey scenes. */
export const VIEWERS = { rail: 'https://mot-rail-viewer.pages.dev', bus: 'https://mot-onboard-viewer.pages.dev' } as const;

/** '2021-05-25' as a readable date, the same on the server and in the browser. */
export const formatDate = (iso: string, lang: 'en' | 'he') =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

import type { ProjectSlug } from '@/data/siteLinks';

/** The project's own 3D scene as a picture, one per theme. */
export default function ProjectStill({ slug, sizes, className = '' }: { slug: ProjectSlug; sizes: string; className?: string }) {
    const name = `/city/projects/${slug === 'transit' ? 'bus' : slug}`;
    return <>{['dark', 'light'].map(theme => <img key={theme} className={`theme-only-${theme} ${className}`} src={`${name}-${theme}-sm.webp`} srcSet={`${name}-${theme}-sm.webp 800w, ${name}-${theme}.webp 1600w`} sizes={sizes} alt="" loading="lazy" />)}</>;
}

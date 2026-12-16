import type { Metadata } from "next";
import SiteShell from "@/components/site/SiteShell";

type Props = {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
};

// Generate static params for both languages
export async function generateStaticParams() {
  return [{ lang: 'en' }, { lang: 'he' }];
}

// Dynamic metadata based on language
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const isHebrew = lang === 'he';

  const title = isHebrew
    ? "ד״ר גולן בן-דור | מדען ניידות עירונית ומומחה סימולציית תחבורה"
    : "Dr. Golan Ben-Dor | Urban Mobility Scientist & Transport Simulation Expert";

  const description = isHebrew
    ? "הפרויקטים של ד״ר גולן בן-דור בתחבורה ובתהליכי עבודה עם AI. השוו בין שעות הבוקר והערב בסימולציית MATSim בירושלים וגלו את הסקר הארצי והקו הוורוד."
    : "Compare morning and evening traffic in Jerusalem’s MATSim simulation. Explore Dr. Golan Ben-Dor’s national traffic survey, Pink Line BRT analysis and AI workflows.";

  return {
    title: {
      default: title,
      template: isHebrew ? "%s | ד״ר גולן בן-דור" : "%s | Dr. Golan Ben-Dor"
    },
    description,
    alternates: {
      canonical: `https://drbendor.com/${lang}/`,
      languages: {
        'en': 'https://drbendor.com/en/',
        'he': 'https://drbendor.com/he/',
        'x-default': 'https://drbendor.com/he/',
      },
    },
    openGraph: {
      type: 'website',
      locale: isHebrew ? 'he_IL' : 'en_US',
      alternateLocale: isHebrew ? ['en_US'] : ['he_IL'],
      url: `https://drbendor.com/${lang}/`,
      siteName: isHebrew ? 'ד״ר גולן בן-דור' : 'Dr. Golan Ben-Dor',
      title: isHebrew ? 'ד״ר גולן בן-דור | מדען ניידות עירונית' : 'Dr. Golan Ben-Dor | Urban Mobility Scientist',
      description,
      images: [
        {
          url: 'https://drbendor.com/og-image.jpg?v=2',
          width: 1200,
          height: 1200,
          alt: isHebrew
            ? 'ד״ר גולן בן-דור - מדען ניידות עירונית'
            : 'Dr. Golan Ben-Dor - Urban Mobility Scientist',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: isHebrew ? 'ד״ר גולן בן-דור' : 'Dr. Golan Ben-Dor',
      description,
      images: ['https://drbendor.com/og-image.jpg?v=2'],
    },
  };
}

export default async function LangLayout({ children, params }: Props) {
  // hreflang tags are handled via generateMetadata -> alternates.languages.
  // SiteShell renders the shared header, ambient background and footer.
  return <SiteShell>{children}</SiteShell>;
}

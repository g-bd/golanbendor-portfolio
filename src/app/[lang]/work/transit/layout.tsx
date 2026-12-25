import type { Metadata } from "next";

type Props = {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
};

export async function generateStaticParams() {
  return [{ lang: 'en' }, { lang: 'he' }];
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const isHebrew = lang === 'he';

  const title = isHebrew
    ? "סקרי נוסעים בתחבורה ציבורית | רכבת ואוטובוסים"
    : "Public Transport Passenger Surveys | Rail & Bus Data";

  const description = isHebrew
    ? "סקרי נוסעים של 32 תחנות רכבת ושל האוטובוסים בגוש דן, בפורמט אחד ובשני אתרים ציבוריים. ראו בתלת־ממד מי עלה בכל תחנה וכמה נסעו בכל רחוב."
    : "Passenger surveys from 32 rail stations and Tel Aviv area buses, in one format and two public viewers. See in 3D who boarded where and how many rode each street.";

  const keywords = isHebrew
    ? ["סקר נוסעים", "סקר און־בורד", "תחנות רכבת", "אוטובוסים גוש דן", "נתוני תחבורה ציבורית", "גולן בן-דור"]
    : ["passenger survey", "on-board bus survey", "rail station survey", "public transport data", "Tel Aviv buses", "Golan Ben-Dor"];

  return {
    title,
    description,
    keywords,
    authors: [{ name: "Dr. Golan Ben-Dor", url: "https://drbendor.com" }],
    alternates: {
      canonical: `https://drbendor.com/${lang}/work/transit/`,
      languages: {
        'en': 'https://drbendor.com/en/work/transit/',
        'he': 'https://drbendor.com/he/work/transit/',
        'x-default': 'https://drbendor.com/he/work/transit/',
      },
    },
    openGraph: {
      type: 'article',
      locale: isHebrew ? 'he_IL' : 'en_US',
      alternateLocale: isHebrew ? ['en_US'] : ['he_IL'],
      url: `https://drbendor.com/${lang}/work/transit/`,
      siteName: isHebrew ? 'ד״ר גולן בן-דור' : 'Dr. Golan Ben-Dor',
      title: isHebrew
        ? 'סקרי נוסעים בתחבורה ציבורית | ד״ר גולן בן-דור'
        : 'Public Transport Passenger Surveys | Dr. Golan Ben-Dor',
      description,
      images: [
        {
          url: 'https://drbendor.com/city/projects/transit-share.jpg',
          width: 1200,
          height: 630,
          alt: isHebrew
            ? 'מפה תלת־ממדית של נוסעי האוטובוס ברחובות גוש דן'
            : '3D street map of bus passengers in the Tel Aviv area',
        },
      ],
      publishedTime: '2026-12-25T00:00:00.000Z',
      modifiedTime: '2026-12-25T00:00:00.000Z',
      authors: ['Dr. Golan Ben-Dor'],
      tags: isHebrew
        ? ['סקר נוסעים', 'רכבת', 'אוטובוסים', 'תחבורה ציבורית']
        : ['passenger survey', 'rail', 'buses', 'public transport'],
    },
    twitter: {
      card: 'summary_large_image',
      title: isHebrew ? 'סקרי נוסעים בתחבורה ציבורית' : 'Public Transport Passenger Surveys',
      description: isHebrew
        ? 'סקרי רכבת ואוטובוס בפורמט אחד, פתוחים לכולם'
        : 'Rail and bus surveys in one format, open to everyone',
    },
  };
}

export default function TransitLayout({ children }: Props) {
  return <>{children}</>;
}

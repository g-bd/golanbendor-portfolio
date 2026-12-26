'use client';

import { useLanguage } from '@/context/LanguageContext';
import { publications } from '@/data/pagesContent';
import { serviceSlugs, servicesContent, servicesIndex } from '@/data/servicesContent';
import { content } from '@/data/siteContent';
import { asset, EMAIL } from '@/lib/site';

const PERSON = 'https://drbendor.com/#person';

// JSON-LD structured data for the home page (Person, WebSite, ProfilePage, ScholarlyArticle,
// VideoObject, ProfessionalService). Papers and services are read from their data files, so they
// cannot drift from the pages; edit the rest here, not in HomePage.tsx.
export default function HomeStructuredData() {
  const { language } = useLanguage();
  return (
    <>
      {/* BreadcrumbList Schema for Navigation */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "name": language === 'en' ? "Home" : "דף הבית",
                "item": `https://drbendor.com/${language}/`
              }
            ]
          })
        }}
      />

      {/* WebSite Schema for AI and Search Engines */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": "Dr. Golan Ben-Dor | ד״ר גולן בן-דור",
            "alternateName": ["Dr. Golan Ben-Dor Portfolio", "גולן בן דור", "גולן בן-דור", "ד\"ר בן-דור", "Dr. Ben-Dor"],
            "url": "https://drbendor.com",
            "description": "Dr. Golan Ben-Dor’s interactive transport simulations and AI workflows. סימולציות תחבורה אינטראקטיביות ותהליכי עבודה עם בינה מלאכותית של ד״ר גולן בן-דור.",
            "inLanguage": ["en", "he"],
            "author": {
              "@type": "Person",
              "name": "Dr. Golan Ben-Dor"
            },
            "publisher": {
              "@type": "Person",
              "name": "Dr. Golan Ben-Dor"
            }
          })
        }}
      />

      {/* Person Schema with Local SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            "@id": "https://drbendor.com/#person",
            "name": "Dr. Golan Ben-Dor",
            "alternateName": [
              "Golan Ben-Dor",
              "Golan Ben Dor",
              "Dr. Golan Ben Dor",
              "Dr. Ben-Dor",
              "Dr Ben-Dor",
              "Dr Ben Dor",
              "Doctor Ben-Dor",
              "Doctor Golan Ben-Dor",
              "Ben-Dor",
              "Golan Ben-Dor PhD",
              "Dr. Golan Ben-Dor PhD",
              "Golan Bendor",
              "גולן בן דור",
              "גולן בן-דור",
              "בן-דור גולן",
              "ד\"ר גולן בן דור",
              "ד\"ר גולן בן-דור",
              "ד״ר גולן בן דור",
              "ד״ר גולן בן-דור",
              "ד\"ר בן-דור",
              "ד\"ר בן דור",
              "ד״ר בן-דור",
              "ד״ר בן דור",
              "דוקטור גולן בן דור",
              "דוקטור גולן בן-דור",
              "דוקטור בן-דור",
              "דר' גולן בן דור",
              "דר' בן-דור"
            ],
            "givenName": "Golan",
            "familyName": "Ben-Dor",
            "honorificPrefix": "Dr.",
            "honorificSuffix": "PhD",
            "knowsLanguage": ["en", "he"],
            "hasCredential": {
              "@type": "EducationalOccupationalCredential",
              "credentialCategory": "degree",
              "educationalLevel": "PhD",
              "about": "Urban Mobility Simulation & Agent-Based Modeling",
              "recognizedBy": {
                "@type": "CollegeOrUniversity",
                "name": "Tel Aviv University",
                "url": "https://www.tau.ac.il"
              }
            },
            "award": [
              "Selected from 1,700 applicants for the Global Young Scientists Summit (GYSS) 2022",
              "Represented Tel Aviv University at the Pritzker Forum on Global Cities, Chicago (2019)",
              "Mordechai Ofer Foundation PhD Excellence Scholarship in transportation and environmental research (2023)",
              "Shlomo Shmeltzer Smart Transportation Institute innovation scholarship, Tel Aviv University (2019-2023)",
              "Israeli Smart Transportation Research Center (ISTRC) PhD scholarship, Technion (2020-2023)",
              "Selected participant, Bavarian-Israeli Smart City Workshop, Munich (2021)"
            ],
            "jobTitle": ["Transport Simulation Consultant", "AI Workflow Consultant & Lecturer"],
            "description": "Urban mobility scientist specializing in agent-based modeling, MATSim, and transport policy evaluation. מדען ניידות עירונית המתמחה במודלים מבוססי סוכנים, סימולציה תחבורתית והערכת מדיניות תחבורה",
            "url": "https://drbendor.com",
            "image": "https://drbendor.com/profile1.jpg",
            "email": "golanbendor@gmail.com",
            "alumniOf": {
              "@type": "Organization",
              "name": "Tel Aviv University"
            },
            "workLocation": {
              "@type": "Place",
              "address": {
                "@type": "PostalAddress",
                "addressCountry": "IL",
                "addressLocality": "Tel Aviv",
                "addressRegion": "Tel Aviv District"
              }
            },
            "affiliation": [
              {
                "@type": "Organization",
                "name": "Ministry of Transport Israel",
                "alternateName": "משרד התחבורה",
                "url": "https://www.gov.il/he/departments/ministry_of_transport"
              },
              {
                "@type": "Organization",
                "name": "Netivei Israel",
                "alternateName": "נתיבי ישראל",
                "url": "https://www.iroads.co.il"
              },
              {
                "@type": "Organization",
                "name": "Netivei Ayalon",
                "alternateName": "נתיבי איילון",
                "url": "https://www.ayalonhw.co.il"
              },
              {
                "@type": "Organization",
                "name": "Eshed - Transport Planning Administration (Ministry of Transport)",
                "alternateName": "אשד - המינהלת לתכנון תחבורתי",
                "url": "https://www.eshed-mtl.co.il"
              },
              {
                "@type": "Organization",
                "name": "Central Bureau of Statistics Israel",
                "alternateName": "הלשכה המרכזית לסטטיסטיקה",
                "url": "https://www.cbs.gov.il"
              },
              {
                "@type": "Organization",
                "name": "Tel Aviv University",
                "alternateName": "אוניברסיטת תל אביב",
                "url": "https://www.tau.ac.il"
              }
            ],
            "knowsAbout": [
              "Urban Mobility Simulation",
              "Agent-Based Modeling",
              "MATSim",
              "Transport Policy Evaluation",
              "Traffic Simulation",
              "Congestion Pricing",
              "Urban Planning",
              "Transportation Research",
              "Smart Cities",
              "Data-Driven Urbanism",
              "Artificial Intelligence",
              "Machine Learning",
              "Google Maps Analytics",
              "Digital Road Network Basemaps",
              "מפות בסיס דיגיטליות של רשתות כבישים",
              "Traffic Monitoring Systems",
              "Spatial Analytics",
              "GIS",
              "Big Data",
              "Cloud Computing",
              "Traffic Count Planning",
              "Transport Model Validation",
              "AI Workshops",
              "סדנאות AI",
              "תכנון ספירות תנועה",
              "בקרת מודלים תחבורתיים",
              "סימולציה תחבורתית",
              "מודלים מבוססי סוכנים",
              "ניידות עירונית",
              "מדיניות תחבורה",
              "סימולציית תנועה",
              "תמחור עומס",
              "תכנון עירוני",
              "מחקר תחבורה",
              "ערים חכמות",
              "בינה מלאכותית",
              "למידת מכונה",
              "מערכות ניטור תנועה",
              "אנליטיקה מרחבית",
              "ניתוח נתוני תחבורה"
            ],
            "sameAs": [
              "https://linkedin.com/in/golan-ben-dor",
              "https://github.com/g-bd",
              "https://scholar.google.com/citations?user=jsVfMncAAAAJ&hl",
              "https://orcid.org/0000-0001-6576-1431",
              "https://www.researchgate.net/profile/Golan-Ben-Dor",
              "https://www.wikidata.org/wiki/Q137592726"
            ]
          })
        }}
      />

      {/* ProfilePage Schema - Google profile rich results */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            "name": language === 'en'
              ? "Dr. Golan Ben-Dor - Urban Mobility Scientist"
              : "ד\"ר גולן בן-דור - מדען ניידות עירונית",
            "url": `https://drbendor.com/${language}/`,
            "inLanguage": language,
            "dateCreated": "2025-11-01T00:00:00.000Z",
            "dateModified": "2026-12-26T00:00:00.000Z",
            "mainEntity": { "@id": "https://drbendor.com/#person" }
          })
        }}
      />

      {/* Papers: bibliographic facts come from the publication records, descriptions from the home page copy */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(publications.map(p => ({
            "@context": "https://schema.org",
            "@type": "ScholarlyArticle",
            "headline": p.title,
            "description": content[language].papers.find(paper => paper.doi === p.doi)?.desc,
            "author": p.authors.map(name => name === 'Golan Ben-Dor' ? { "@type": "Person", "@id": PERSON, "name": name, "url": "https://drbendor.com" } : { "@type": "Person", "name": name }),
            "datePublished": `${p.year}-${String(p.month).padStart(2, '0')}`,
            "inLanguage": "en",
            "image": `https://drbendor.com${asset(p.cover)}`,
            "isPartOf": { "@type": "PublicationVolume", "volumeNumber": p.volume, "isPartOf": { "@type": "Periodical", "name": p.journal } },
            "url": `https://doi.org/${p.doi}`,
            "sameAs": `https://doi.org/${p.doi}`
          })))
        }}
      />

      {/* The two recordings that play on this page from our own files */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "VideoObject",
              "name": "Dr. Golan Ben-Dor TV Interview on Smart Cities",
              "description": "Television interview about urban mobility simulation and data in smart city planning in Israel.",
              "thumbnailUrl": "https://drbendor.com/interview-poster.jpg",
              "uploadDate": "2025-12-07T00:00:00+02:00",
              "duration": "PT2M8S",
              "contentUrl": "https://drbendor.com/article%20tv.mp4",
              "inLanguage": "he"
            },
            {
              "@context": "https://schema.org",
              "@type": "VideoObject",
              "name": "Dr. Golan Ben-Dor on a Podcast",
              "description": "Short podcast excerpt with Dr. Golan Ben-Dor.",
              "thumbnailUrl": "https://drbendor.com/podcast-portrait-poster.jpg",
              "uploadDate": "2025-12-07T00:00:00+02:00",
              "duration": "PT44S",
              "contentUrl": "https://drbendor.com/podcast%20video.mp4",
              "inLanguage": "he"
            }
          ])
        }}
      />

      {/* The consulting practice, with every service and its page */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ProfessionalService",
            "@id": "https://drbendor.com/#business",
            "name": "Dr. Golan Ben-Dor | Transport Simulation & AI Consulting",
            "alternateName": "ד״ר גולן בן-דור | ייעוץ תחבורה וסדנאות AI",
            "description": servicesIndex[language].metaDescription,
            "image": "https://drbendor.com/profile1.jpg",
            "url": `https://drbendor.com/${language}/services/`,
            "email": EMAIL,
            "telephone": "+972-52-293-7463",
            "address": { "@type": "PostalAddress", "addressLocality": "Tel Aviv", "addressRegion": "Tel Aviv District", "addressCountry": "IL" },
            "areaServed": { "@type": "Country", "name": "Israel" },
            "knowsLanguage": ["he", "en"],
            "founder": { "@id": PERSON },
            "hasOfferCatalog": {
              "@type": "OfferCatalog",
              "name": servicesIndex[language].title,
              "itemListElement": serviceSlugs.map(slug => ({
                "@type": "Offer",
                "itemOffered": { "@type": "Service", "@id": `https://drbendor.com/${language}/services/${slug}/#service`, "name": servicesContent[slug][language].title, "description": servicesContent[slug][language].metaDescription, "url": `https://drbendor.com/${language}/services/${slug}/` }
              }))
            }
          })
        }}
      />
    </>
  );
}

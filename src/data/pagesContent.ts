// Copy for the standalone /speaking and /research pages (both languages). The pages read their
// facts (events, media, awards, cities, papers, theses) from siteContent.ts; only the page
// framing lives here. Keep en/he in sync whenever you touch this file.
import { Language } from './translations';

export interface SpeakingCopy {
  metaTitle: string; metaDescription: string;
  eyebrow: string; title: string; intro: string;
  talksLabel: string; talksTitle: string; talksDesc: string;
  talkHint: string;
  mediaLabel: string; mediaTitle: string; mediaDesc: string; play: string; nowPlaying: string;
  pressLabel: string; pressTitle: string; pressDesc: string; pressStudy: string;
  recognitionLabel: string; recognitionTitle: string; recognitionDesc: string;
  citiesLabel: string; citiesTitle: string; citiesDesc: string;
  ctaLabel: string; ctaTitle: string; ctaText: string; ctaButton: string;
}

export interface ResearchCopy {
  metaTitle: string; metaDescription: string;
  eyebrow: string; title: string; intro: string;
  papersLabel: string; papersTitle: string; papersDesc: string;
  authors: string; publishedIn: string; volume: string; article: string; pages: string; readOn: string; abstractLabel: string; abstractNote: string;
  related: string; thesesLabel: string; thesesTitle: string; thesesDesc: string; openPdf: string;
  scholarLabel: string; scholarTitle: string; scholarText: string; scholarCta: string;
  ctaLabel: string; ctaTitle: string; ctaText: string; ctaButton: string;
}

export const speakingCopy: Record<Language, SpeakingCopy> = {
  en: {
    metaTitle: 'Speaker on Transport & AI: Talks and Media',
    metaDescription: 'Talks, interviews and press coverage of Dr. Golan Ben-Dor on transport simulation and AI: Channel 13, Calcalist, TheMarker, mako and conferences in 16 cities.',
    eyebrow: 'SPEAKING & MEDIA', title: 'Speaking & media',
    intro: 'Conference talks, research posters, panels, interviews and lectures: the places where the research meets its audience.',
    talksLabel: 'TALKS & APPEARANCES', talksTitle: 'Talks & appearances', talksDesc: 'Keynotes, posters, workshops and research meetings.',
    talkHint: 'A silent excerpt plays here; the full talk with sound loads from YouTube (privacy-enhanced) only when you press it.',
    mediaLabel: 'INTERVIEWS & LECTURES', mediaTitle: 'Interviews & lectures', mediaDesc: 'Television, podcast and classroom recordings. Hebrew audio, no subtitles.', play: 'Watch video', nowPlaying: 'Now playing',
    pressLabel: 'IN THE PRESS', pressTitle: 'In the press', pressDesc: 'Articles about the research in Calcalist, TheMarker and mako, in Hebrew.', pressStudy: 'About the study',
    recognitionLabel: 'RECOGNITION', recognitionTitle: 'Recognition', recognitionDesc: 'Scholarships, summits and delegations.',
    citiesLabel: 'CITIES', citiesTitle: 'Cities', citiesDesc: 'Where the work has been presented.',
    ctaLabel: 'NEXT', ctaTitle: 'Invite a talk or a workshop.', ctaText: 'Keynotes, research seminars and AI workflow training for teams.', ctaButton: 'Get in touch',
  },
  he: {
    metaTitle: 'מרצה על תחבורה ו־AI: הרצאות, ראיונות וכתבות',
    metaDescription: 'ד״ר גולן בן-דור בתקשורת ובכנסים: ראיון בחדשות 13, כתבות בכלכליסט, ב־TheMarker וב־mako, והרצאות על סימולציה תחבורתית ו־AI ב־16 ערים.',
    eyebrow: 'הרצאות ותקשורת', title: 'הרצאות ותקשורת',
    intro: 'הרצאות בכנסים, פוסטרים מחקריים, פאנלים, ראיונות ושיעורים: המקומות שבהם המחקר פוגש את הקהל שלו.',
    talksLabel: 'הרצאות והופעות', talksTitle: 'הרצאות והופעות', talksDesc: 'הרצאות מרכזיות, פוסטרים, סדנאות ומפגשי מחקר.',
    talkHint: 'כאן מתנגן קטע שקט; ההרצאה המלאה עם קול נטענת מ־YouTube (במצב פרטיות מוגברת) רק בלחיצה.',
    mediaLabel: 'ראיונות והרצאות', mediaTitle: 'ראיונות והרצאות', mediaDesc: 'הקלטות מהטלוויזיה, מפודקאסט ומכיתת הלימוד. שמע בעברית, ללא כתוביות.', play: 'לצפייה בסרטון', nowPlaying: 'מתנגן עכשיו',
    pressLabel: 'כתבות בעיתונות', pressTitle: 'כתבות בעיתונות', pressDesc: 'כתבות על המחקר בכלכליסט, ב־TheMarker וב־mako.', pressStudy: 'על המחקר',
    recognitionLabel: 'מלגות והוקרה', recognitionTitle: 'מלגות והוקרה', recognitionDesc: 'מלגות, פסגות ומשלחות.',
    citiesLabel: 'ערים', citiesTitle: 'ערים', citiesDesc: 'היכן הוצגה העבודה.',
    ctaLabel: 'הצעד הבא', ctaTitle: 'להזמין הרצאה או סדנה.', ctaText: 'הרצאות מרכזיות, סמינרים מחקריים והכשרות AI לצוותים.', ctaButton: 'לשיחה',
  },
};

export const researchCopy: Record<Language, ResearchCopy> = {
  en: {
    metaTitle: 'Research & Publications',
    metaDescription: 'Peer-reviewed research by Dr. Golan Ben-Dor on agent-based transport simulation: congestion pricing, large-scale MATSim and population downscaling, plus both theses.',
    eyebrow: 'RESEARCH', title: 'Research',
    intro: 'Peer-reviewed work on agent-based transport simulation: how to evaluate policy under uncertainty, how to run models at scale, and how much of a population a simulation really needs.',
    papersLabel: 'PUBLICATIONS', papersTitle: 'Publications', papersDesc: 'Three journal articles and six conference papers, 2018–2024.',
    authors: 'Authors', publishedIn: 'Published in', volume: 'Vol.', article: 'Art.', pages: 'pp.', readOn: 'Read on the publisher site', abstractLabel: 'Abstract', abstractNote: '',
    related: 'Overview on the same topic', thesesLabel: 'THESES', thesesTitle: 'Theses', thesesDesc: 'The doctoral and master’s theses, in full.', openPdf: 'Open PDF',
    scholarLabel: 'FULL LIST', scholarTitle: 'Full publication list', scholarText: 'Citations and the complete list on Google Scholar.', scholarCta: 'Google Scholar',
    ctaLabel: 'NEXT', ctaTitle: 'Discuss a research collaboration.', ctaText: 'Simulation studies, policy evaluation and methods for strategic transport models.', ctaButton: 'Get in touch',
  },
  he: {
    metaTitle: 'מחקר ופרסומים',
    metaDescription: 'פרסומים שפיטים של ד״ר גולן בן-דור על סימולציה תחבורתית מבוססת סוכנים: אגרת גודש בירושלים, מסגרת MATSim מקבילית בקנה מידה גדול והקטנת אוכלוסייה — וכן עבודות הדוקטורט והתזה.',
    eyebrow: 'מחקר', title: 'מחקר',
    intro: 'מאמרים שפיטים על סימולציה תחבורתית מבוססת סוכנים: איך מעריכים מדיניות בתנאי אי־ודאות, איך מריצים מודלים בקנה מידה גדול, וכמה מהאוכלוסייה סימולציה באמת צריכה.',
    papersLabel: 'פרסומים', papersTitle: 'פרסומים', papersDesc: 'שלושה מאמרים בכתבי עת ושישה מאמרי כנס, 2018–2024.',
    authors: 'מחברים', publishedIn: 'פורסם ב־', volume: 'Vol.', article: 'Art.', pages: 'pp.', readOn: 'לקריאה באתר המוציא לאור', abstractLabel: 'תקציר', abstractNote: 'התקציר באנגלית',
    related: 'סקירה באותו נושא', thesesLabel: 'עבודות גמר', thesesTitle: 'עבודות גמר', thesesDesc: 'עבודת הדוקטורט ועבודת התזה, במלואן.', openPdf: 'לפתיחת ה־PDF',
    scholarLabel: 'הרשימה המלאה', scholarTitle: 'רשימת הפרסומים המלאה', scholarText: 'ציטוטים והרשימה המלאה ב־Google Scholar.', scholarCta: 'Google Scholar',
    ctaLabel: 'הצעד הבא', ctaTitle: 'נדבר על שיתוף פעולה מחקרי.', ctaText: 'מחקרי סימולציה, הערכת מדיניות ושיטות למודלים תחבורתיים אסטרטגיים.', ctaButton: 'לשיחה',
  },
};

// ---- Publication records (language-neutral) ----
// Bibliographic facts fetched from Crossref (https://api.crossref.org/works/<doi>) on 2026-09-08.
// Crossref holds no abstract for any of these DOIs, so `abstract` is left undefined and the
// pages fall back to the one-line description in siteContent.ts. Never invent one.
export interface Publication {
  doi: string;
  title: string;          // original English title as registered with Crossref
  authors: string[];      // given + family, in published order
  journal: string;        // container-title
  volume: string;
  article?: string;       // article number (Elsevier journals have no page range)
  pages?: string;         // page range (conference proceedings)
  year: number;
  month: number;
  cover: string;          // image in /public, referenced with asset()
  abstract?: string;      // English, plain text (JATS tags stripped) — only when Crossref provides it
}

export const publications: Publication[] = [
  {
    doi: '10.1016/j.tra.2024.104061',
    title: 'Simulation-based policy evaluation of monetary car driving disincentives in Jerusalem',
    authors: ['Golan Ben-Dor', 'Aleksey Ogulenko', 'Ido Klein', 'Eran Ben-Elia', 'Itzhak Benenson'],
    journal: 'Transportation Research Part A: Policy and Practice',
    volume: '183', article: '104061', year: 2024, month: 5,
    cover: 'paper 1.webp',
  },
  {
    doi: '10.1016/j.simpat.2023.102775',
    title: 'PATRIC: A high performance parallel urban transport simulation framework based on traffic clustering',
    authors: ['Lin Wan', 'Ganmin Yin', 'Jiahao Wang', 'Golan Ben-Dor', 'Aleksey Ogulenko', 'Zhou Huang'],
    journal: 'Simulation Modelling Practice and Theory',
    volume: '126', article: '102775', year: 2023, month: 7,
    cover: 'paper 2.webp',
  },
  {
    doi: '10.1016/j.simpat.2020.102233',
    title: 'Population downscaling in multi-agent transportation simulations: A review and case study',
    authors: ['Golan Ben-Dor', 'Eran Ben-Elia', 'Itzhak Benenson'],
    journal: 'Simulation Modelling Practice and Theory',
    volume: '108', article: '102233', year: 2021, month: 4,
    cover: 'paper 3.webp',
  },
  // The two conference papers: facts from the first page of the published PDFs.
  {
    doi: '10.1016/j.procs.2019.04.121',
    title: 'Determining an Optimal Fleet Size for a Reliable Shared Automated Vehicle Ride-Sharing Service',
    authors: ['Golan Ben-Dor', 'Eran Ben-Elia', 'Itzhak Benenson'],
    journal: 'Procedia Computer Science',
    volume: '151', pages: '878–883', year: 2019, month: 4,
    cover: 'paper 4.webp',
  },
  {
    doi: '10.1016/j.procs.2018.04.071',
    title: 'Assessing the Impacts of Dedicated Bus Lanes on Urban Traffic Congestion and Modal Split with an Agent-Based Model',
    authors: ['Golan Ben-Dor', 'Eran Ben-Elia', 'Itzhak Benenson'],
    journal: 'Procedia Computer Science',
    volume: '130', pages: '824–829', year: 2018, month: 5,
    cover: 'paper 5.webp',
  },
];

// Conference papers listed on /research only (the five above also have a scene on the home page).
// Records from Crossref, 2027-01-01; the one-line descriptions follow each paper's own abstract.
export const conferencePapers: (Omit<Publication, 'cover' | 'month'> & { copy: Record<Language, { title: string; desc: string }>; related?: string })[] = [
  {
    doi: '10.1016/j.procs.2023.03.098',
    title: 'Possible Congestion-Mitigating Carrot-and-Stick Transport Policies for Jerusalem',
    authors: ['Golan Ben-Dor', 'Aleksey Ogulenko', 'Itzhak Benenson'],
    journal: 'Procedia Computer Science', volume: '220', pages: '741–746', year: 2023,
    related: 'jerusalem-congestion-pricing',
    copy: {
      en: { title: 'Carrot and stick for Jerusalem’s congestion', desc: 'Shared on-demand transport works when it comes together with a congestion charge or parking prices. The effect of a charge depends on the size of the area; parking prices work equally well in an area of any size.' },
      he: { title: 'גזר ומקל מול הפקקים בירושלים', desc: 'תחבורה שיתופית לפי דרישה יעילה כשהיא מגיעה יחד עם אגרת גודש או תמחור חניה. השפעת האגרה תלויה בגודל האזור, ומחירי החניה יעילים באותה מידה באזור בכל גודל.' },
    },
  },
  {
    doi: '10.1016/j.procs.2022.03.075',
    title: 'Modal Shift and Shared Automated Demand-Responsive Transport: A Case Study of Jerusalem',
    authors: ['Golan Ben-Dor', 'Aleksey Ogulenko', 'Ido Klein', 'Itzhak Benenson'],
    journal: 'Procedia Computer Science', volume: '201', pages: '581–586', year: 2022,
    related: 'jerusalem-congestion-pricing',
    copy: {
      en: { title: 'Who switches to shared automated vehicles?', desc: 'In a calibrated model of the Jerusalem area, shared rides mostly attract public transport passengers and far fewer car drivers. Parking prices and congestion charges are tested as a way to change that balance.' },
      he: { title: 'מי עובר לרכב אוטונומי שיתופי?', desc: 'במודל מכויל של מטרופולין ירושלים, נסיעות שיתופיות מושכות בעיקר נוסעי תחבורה ציבורית, והרבה פחות נהגים. מחירי חניה ואגרת גודש נבחנים כדרך לשנות את האיזון.' },
    },
  },
  {
    doi: '10.5194/agile-giss-3-26-2022',
    title: 'Modeling the Effect of Congestion Charge and Parking Pricing on Urban Traffic: Example of Jerusalem',
    authors: ['Golan Ben-Dor', 'Aleksey Ogulenko', 'Ido Klein', 'Itzhak Benenson'],
    journal: 'AGILE: GIScience Series', volume: '3', article: '26', year: 2022,
    related: 'jerusalem-congestion-pricing',
    copy: {
      en: { title: 'Congestion charge or parking prices?', desc: 'In the model, a charge of €7–12 for entering the centre of Jerusalem cuts car arrivals by 25%. The two tools act differently: the charge reduces arrivals, and parking prices shorten the stay.' },
      he: { title: 'אגרת גודש או מחירי חניה?', desc: 'במודל, אגרה של 7–12 אירו על כניסה למרכז ירושלים מפחיתה את הגעת הרכבים ב־25%. שני הכלים פועלים אחרת: האגרה מפחיתה הגעות, ומחירי החניה מקצרים את השהייה.' },
    },
  },
  {
    doi: '10.1016/j.procs.2020.03.165',
    title: 'Spatiotemporal Implications of Population Downscaling: A MATSim Study of Sioux Falls Morning Peak Traffic',
    authors: ['Golan Ben-Dor', 'Eran Ben-Elia', 'Itzhak Benenson'],
    journal: 'Procedia Computer Science', volume: '170', pages: '720–725', year: 2020,
    related: 'population-downscaling',
    copy: {
      en: { title: 'The morning peak with fewer simulated people', desc: 'The same morning in Sioux Falls with a full population and with samples. A quarter of the travellers keeps the main traffic statistics; below 10%, the results can drift far from the full model.' },
      he: { title: 'שעת השיא של הבוקר, עם פחות אנשים בסימולציה', desc: 'אותו בוקר בסו פולס, עם אוכלוסייה מלאה ועם מדגמים. רבע מהנוסעים שומר על נתוני התנועה העיקריים, ומתחת ל־10% התוצאות עלולות להתרחק מהמודל המלא.' },
    },
  },
];

export const publicationByDoi = (doi: string) => publications.find(p => p.doi === doi);

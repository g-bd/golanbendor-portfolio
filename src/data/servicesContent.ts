// The two service pages (/services/...), in both languages. Every example points to work shown elsewhere on the site.
import type { Language } from './translations';

export type ServiceSlug = 'transport-simulation' | 'ai-workshops';
interface Example { question: string; text: string; link: string; href: string }
export interface ServiceCopy {
    name: string; metaTitle: string; metaDescription: string; title: string; intro: string; cta: string; subject: string;
    examplesTitle: string; examples: Example[]; coversTitle: string; covers: [string, string][];
    faqTitle: string; faq: { q: string; a: string; link?: [string, string] }[]; closing: string; closingText: string;
}
export const serviceSlugs: ServiceSlug[] = ['transport-simulation', 'ai-workshops'];
export const serviceImages: Record<ServiceSlug, string> = { 'transport-simulation': 'city/projects/paper-5-share.jpg', 'ai-workshops': 'city/projects/story-share.jpg' };

export const servicesContent: Record<ServiceSlug, Record<Language, ServiceCopy>> = {
    'transport-simulation': {
        en: {
            name: 'Transport consulting', metaTitle: 'Transport Simulation & MATSim Consulting',
            metaDescription: 'Transport simulation consulting in Israel: agent-based MATSim models, policy scenarios, traffic count planning and independent checks of model results.',
            title: 'Transport simulation consulting', intro: 'Try the change in a model first, and see what it does to the way people travel before anything is built.',
            cta: 'Discuss a transport project', subject: 'Transport project',
            examplesTitle: 'Questions I have worked on',
            examples: [
                { question: 'What happens if we charge for driving in?', text: 'In the published Jerusalem study, a daily charge of about €10 cut car arrivals in the model by roughly a quarter.', link: 'The Jerusalem study', href: '/work/jerusalem/' },
                { question: 'What would a new bus corridor change?', text: 'A simulation of the Pink Line, with Replan and Netivei Ayalon, looks at demand and at how people choose to travel.', link: 'The Pink Line', href: '/work/brt/' },
                { question: 'Where should we count traffic?', text: 'A method that picks the roads worth counting, applied to four metropolitan models.', link: 'Traffic count sampling', href: '/work/counts/' },
                { question: 'Can we trust this model’s report?', text: '22 report tables of the Be’er Sheva model, rebuilt from the raw output and laid over the official ones.', link: 'The Be’er Sheva checks', href: '/work/beersheva/' },
                { question: 'Who is on the train and the bus?', text: 'Passenger surveys brought into one format, with two public viewers anyone can open.', link: 'Passenger surveys', href: '/work/transit/' },
            ],
            coversTitle: 'What the work can include',
            covers: [
                ['Agent-based models in MATSim', 'Simulated people with a full day of trips, who react to prices, lanes and new lines.'],
                ['Comparing policies', 'The same morning with the change and without it, side by side.'],
                ['Planning surveys', 'Where to count, how to count, and one format for what comes back.'],
                ['Checking models', 'An independent look at the results before anyone relies on them.'],
            ],
            faqTitle: 'Good to know',
            faq: [
                { q: 'What is MATSim?', a: 'An open-source framework that simulates whole days of travel, person by person, on a shared road and transit network.', link: ['What MATSim actually models', '/notes/what-matsim-models/'] },
                { q: 'Does a simulation predict the future?', a: 'No. It compares scenarios under assumptions that are written down. That is why the model is first checked against real counts.' },
                { q: 'Who have you worked with?', a: 'The Ministry of Transport, Netivei Ayalon, Netivei Israel, the Jerusalem Transportation Master Plan Team and the Central Bureau of Statistics.' },
            ],
            closing: 'Which decision are you facing?', closingText: 'Write a few words about it, in Hebrew or in English.',
        },
        he: {
            name: 'ייעוץ תחבורה', metaTitle: 'ייעוץ וסימולציית תחבורה, MATSim',
            metaDescription: 'ייעוץ וסימולציית תחבורה בישראל: מודלים מבוססי סוכנים ב־MATSim, השוואת מדיניות ותרחישים, תכנון ספירות תנועה ובקרה עצמאית של תוצאות מודלים.',
            title: 'ייעוץ וסימולציית תחבורה', intro: 'קודם מנסים את השינוי במודל, ורואים איך הוא ישפיע על הדרך שבה אנשים נוסעים. רק אחר כך בונים.',
            cta: 'נדבר על פרויקט תחבורה', subject: 'פרויקט תחבורה',
            examplesTitle: 'שאלות שכבר עבדתי עליהן',
            examples: [
                { question: 'מה יקרה אם הכניסה ברכב תעלה כסף?', text: 'במחקר שפורסם על ירושלים, אגרה של כ־10 אירו ביום הורידה במודל בערך רבע מההגעות ברכב.', link: 'מחקר ירושלים', href: '/work/jerusalem/' },
                { question: 'מה ישנה מסדרון אוטובוסים חדש?', text: 'סימולציה של הקו הוורוד, עם Replan ונתיבי איילון, בוחנת את הביקוש ואת הדרך שבה אנשים בוחרים לנסוע.', link: 'הקו הוורוד', href: '/work/brt/' },
                { question: 'איפה כדאי לספור תנועה?', text: 'שיטה שבוחרת את הדרכים ששווה לספור בהן, והופעלה על ארבעה מודלים מטרופוליניים.', link: 'דגימת ספירות תנועה', href: '/work/counts/' },
                { question: 'אפשר לסמוך על הדוח של המודל?', text: '22 טבלאות דוח של מודל באר שבע נבנו מחדש מהפלט הגולמי והונחו על הטבלאות הרשמיות.', link: 'הבקרה בבאר שבע', href: '/work/beersheva/' },
                { question: 'מי נוסע ברכבת ובאוטובוס?', text: 'סקרי נוסעים אוחדו לפורמט אחד, עם שני אתרים ציבוריים שכל אחד יכול לפתוח.', link: 'סקרי הנוסעים', href: '/work/transit/' },
            ],
            coversTitle: 'מה העבודה יכולה לכלול',
            covers: [
                ['מודלים מבוססי סוכנים ב־MATSim', 'אנשים מדומים עם יום שלם של נסיעות, שמגיבים למחירים, לנתיבים ולקווים חדשים.'],
                ['השוואה בין מדיניות', 'אותו בוקר עם השינוי ובלעדיו, זה מול זה.'],
                ['תכנון סקרים', 'איפה סופרים, איך סופרים, ופורמט אחד לכל מה שחוזר מהשטח.'],
                ['בקרת מודלים', 'מבט עצמאי על התוצאות, לפני שמישהו מסתמך עליהן.'],
            ],
            faqTitle: 'כדאי לדעת',
            faq: [
                { q: 'מה זה MATSim?', a: 'מערכת בקוד פתוח שמדמה ימים שלמים של נסיעות, אדם אחרי אדם, על רשת משותפת של דרכים ותחבורה ציבורית.', link: ['מה MATSim בעצם מדמה?', '/notes/what-matsim-models/'] },
                { q: 'האם סימולציה חוזה את העתיד?', a: 'לא. היא משווה בין תרחישים לפי הנחות שכתובות במפורש. לכן בודקים קודם את המודל מול ספירות אמיתיות.' },
                { q: 'עם מי עבדת?', a: 'משרד התחבורה, נתיבי איילון, נתיבי ישראל, צוות תכנית אב לתחבורה ירושלים והלשכה המרכזית לסטטיסטיקה.' },
            ],
            closing: 'איזו החלטה עומדת על הפרק?', closingText: 'אפשר לכתוב כמה מילים, בעברית או באנגלית.',
        },
    },
    'ai-workshops': {
        en: {
            name: 'AI workshops', metaTitle: 'AI Workshops & Workflow Consulting',
            metaDescription: 'Hands-on AI workshops and workflow consulting for organizations: automation, data analysis and AI-assisted development, taught from systems already in use.',
            title: 'AI workshops for teams', intro: 'Start from a task your team repeats, and build a better way to do it with AI. A person still makes the decision.',
            cta: 'Plan an AI workshop', subject: 'AI workshop',
            examplesTitle: 'Built with the method I teach',
            examples: [
                { question: 'From raw output to a checked report', text: 'A system for the Be’er Sheva model. The calculations, the tests and the interface were all built with AI.', link: 'The Be’er Sheva system', href: '/work/beersheva/' },
                { question: 'Answers that show their page', text: 'A knowledge base over 5,971 pages of the Ministry of Transport’s planning guidelines.', link: 'See an answer arrive', href: '/#library' },
                { question: 'Documentation that checks itself', text: 'AI skills that write, check and package the documentation of transport data.', link: 'Open the kit', href: 'https://mot-metadata-kit.pages.dev' },
                { question: 'A street map checked road by road', text: 'The data processing, the review screen and the tests were built with AI.', link: 'The road network basemap', href: '/work/google/' },
            ],
            coversTitle: 'What we can work on',
            covers: [
                ['Workflow design and automation', 'Which steps suit AI, which stay with people, and how they connect.'],
                ['Data analysis with AI', 'Reading, sorting and checking data, with a source kept for every number.'],
                ['AI-assisted development', 'From an idea to a small working tool, with tests.'],
                ['Hands-on workshops and talks', 'For a team, a department or a conference audience.'],
            ],
            faqTitle: 'Good to know',
            faq: [
                { q: 'Which tools do you teach?', a: 'Claude, GPT and Gemini. The way of working matters more than the tool.' },
                { q: 'Is it only for transport people?', a: 'No. It suits researchers, data analysts and business teams. The examples here come from transport because that is my field.' },
                { q: 'What about mistakes?', a: 'They are part of the lesson: keep the source of every value, flag what looks odd, and let a person decide.', link: ['Put validation inside the workflow', '/notes/validation-before-automation/'] },
            ],
            closing: 'Which task would you hand over first?', closingText: 'Write a few words about it, in Hebrew or in English.',
        },
        he: {
            name: 'סדנאות AI', metaTitle: 'סדנאות AI לארגונים וייעוץ לתהליכי עבודה',
            metaDescription: 'סדנאות AI מעשיות לארגונים וייעוץ לתהליכי עבודה: אוטומציה, ניתוח נתונים ופיתוח בעזרת AI, על בסיס מערכות שכבר נמצאות בשימוש.',
            title: 'סדנאות AI לארגונים', intro: 'מתחילים ממשימה שהצוות חוזר עליה שוב ושוב, ובונים דרך טובה יותר לעשות אותה עם AI. ההחלטה נשארת אצל אדם.',
            cta: 'נתכנן סדנת AI', subject: 'סדנת AI',
            examplesTitle: 'נבנה בשיטה שאני מלמד',
            examples: [
                { question: 'מפלט גולמי לדוח בדוק', text: 'מערכת למודל באר שבע. החישובים, הבדיקות והממשק נבנו כולם עם AI.', link: 'המערכת בבאר שבע', href: '/work/beersheva/' },
                { question: 'תשובות שמראות את העמוד שלהן', text: 'מאגר ידע על 5,971 עמודים של הנחיות התכנון של משרד התחבורה.', link: 'לראות איך מגיעה תשובה', href: '/#library' },
                { question: 'תיעוד שבודק את עצמו', text: 'כלי AI שכותבים, בודקים ואורזים תיעוד של נתוני תחבורה.', link: 'לפתיחת הערכה', href: 'https://mot-metadata-kit.pages.dev' },
                { question: 'מפת רחובות שנבדקה דרך אחר דרך', text: 'עיבוד הנתונים, מסך הבקרה והבדיקות נבנו עם AI.', link: 'מפת הבסיס של רשת הכבישים', href: '/work/google/' },
            ],
            coversTitle: 'על מה אפשר לעבוד',
            covers: [
                ['תכנון תהליכי עבודה ואוטומציה', 'אילו שלבים מתאימים ל־AI, מה נשאר אצל אנשים, ואיך הכול מתחבר.'],
                ['ניתוח נתונים עם AI', 'לקרוא, לסדר ולבדוק נתונים, ולשמור את המקור של כל מספר.'],
                ['פיתוח בעזרת AI', 'מרעיון לכלי קטן שעובד, כולל בדיקות.'],
                ['סדנאות מעשיות והרצאות', 'לצוות, למחלקה או לקהל בכנס.'],
            ],
            faqTitle: 'כדאי לדעת',
            faq: [
                { q: 'אילו כלים לומדים?', a: 'Claude, GPT ו־Gemini. דרך העבודה חשובה יותר מהכלי.' },
                { q: 'זה רק לאנשי תחבורה?', a: 'לא. זה מתאים לחוקרים, לאנליסטים ולצוותים עסקיים. הדוגמאות כאן באות מתחבורה כי זה התחום שלי.' },
                { q: 'ומה עם טעויות?', a: 'הן חלק מהסדנה: שומרים את המקור של כל ערך, מסמנים מה שנראה חריג, ואדם מחליט.', link: ['להכניס את הבקרה לתוך התהליך', '/notes/validation-before-automation/'] },
            ],
            closing: 'איזו משימה הייתם מעבירים ראשונה?', closingText: 'אפשר לכתוב כמה מילים, בעברית או באנגלית.',
        },
    },
};

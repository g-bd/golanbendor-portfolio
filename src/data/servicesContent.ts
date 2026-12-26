// The service pages (/services/...), in both languages. The first two are the main ones (home page, footer); the rest each answer one narrower request. Every example points to work shown elsewhere on the site.
import type { Language } from './translations';
import type { ProjectSlug } from './siteLinks';

export type ServiceSlug = 'transport-simulation' | 'ai-workshops' | 'matsim-consulting' | 'traffic-count-planning' | 'transport-model-review' | 'ai-for-planning-teams';
interface Example { question: string; text: string; link: string; href: string }
export interface ServiceCopy {
    name: string; metaTitle: string; metaDescription: string; title: string; intro: string; cta: string; subject: string;
    examplesTitle: string; examples: Example[]; coversTitle: string; covers: [string, string][];
    stepsTitle?: string; steps?: [string, string][];
    faqTitle: string; faq: { q: string; a: string; link?: [string, string] }[]; closing: string; closingText: string;
}
export const mainServices: ServiceSlug[] = ['transport-simulation', 'ai-workshops'];
export const serviceSlugs: ServiceSlug[] = ['transport-simulation', 'matsim-consulting', 'traffic-count-planning', 'transport-model-review', 'ai-workshops', 'ai-for-planning-teams'];
/** Each service's picture in /city/projects: `-share.jpg` when shared, `-dark-sm` / `-light-sm.webp` in lists. */
export const serviceStills: Record<ServiceSlug, string> = { 'transport-simulation': 'paper-5', 'matsim-consulting': 'matsim', 'traffic-count-planning': 'note-counts', 'transport-model-review': 'note-beersheva', 'ai-workshops': 'story', 'ai-for-planning-teams': 'google' };
/** The picture in the list of services, where it has to sit on the page's own background. */
export const listStill = (slug: ServiceSlug) => slug === 'ai-for-planning-teams' ? 'bus' : serviceStills[slug];
export const relatedServices: Record<ServiceSlug, ServiceSlug[]> = {
    'transport-simulation': ['matsim-consulting', 'traffic-count-planning', 'transport-model-review'],
    'matsim-consulting': ['transport-simulation', 'transport-model-review'],
    'traffic-count-planning': ['transport-model-review', 'transport-simulation'],
    'transport-model-review': ['traffic-count-planning', 'matsim-consulting'],
    'ai-workshops': ['ai-for-planning-teams', 'transport-simulation'],
    'ai-for-planning-teams': ['ai-workshops', 'transport-model-review'],
};
/** The service that does the same kind of work as each project. */
export const projectService: Record<ProjectSlug, ServiceSlug> = { transit: 'traffic-count-planning', cordon: 'traffic-count-planning', counts: 'traffic-count-planning', jerusalem: 'matsim-consulting', brt: 'transport-simulation', google: 'ai-for-planning-teams', beersheva: 'transport-model-review' };
export const servicesIndex: Record<Language, { title: string; metaTitle: string; metaDescription: string; intro: string; more: string }> = {
    en: { title: 'Services', metaTitle: 'Transport Consulting & AI Workshops', metaDescription: 'Transport simulation and MATSim consulting, traffic count planning, model review, and AI workshops for teams, by Dr. Golan Ben-Dor in Israel.', intro: 'Transport models and the data behind them, and AI for the teams that do the work.', more: 'All services' },
    he: { title: 'שירותים', metaTitle: 'ייעוץ תחבורה וסדנאות AI', metaDescription: 'ייעוץ וסימולציית תחבורה ב־MATSim, תכנון ספירות תנועה, בקרת מודלים תחבורתיים וסדנאות AI לארגונים. ד״ר גולן בן־דור.', intro: 'מודלים תחבורתיים והנתונים שמאחוריהם, ו־AI לצוותים שעושים את העבודה.', more: 'לכל השירותים' },
};

export const servicesContent: Record<ServiceSlug, Record<Language, ServiceCopy>> = {
    'transport-simulation': {
        en: {
            name: 'Transport consulting', metaTitle: 'Transport Simulation Consulting',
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
            name: 'ייעוץ תחבורה', metaTitle: 'ייעוץ תחבורה וסימולציית תנועה',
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
            name: 'AI workshops', metaTitle: 'AI Workshops & Talks for Teams',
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
            stepsTitle: 'How a workshop works',
            steps: [
                ['Before', 'We pick one or two tasks your team repeats, with real examples of them.'],
                ['Together', 'We work through the task itself, step by step.'],
                ['Checking', 'We compare with an answer we already know, and mark where the tool goes wrong.'],
                ['After', 'The team keeps a written process it can repeat.'],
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
            name: 'סדנאות AI', metaTitle: 'סדנאות והרצאות AI לארגונים',
            metaDescription: 'סדנאות והרצאות AI מעשיות לארגונים, עם Claude, GPT ו־Gemini: אוטומציה, ניתוח נתונים ופיתוח, על בסיס מערכות שכבר נמצאות בשימוש.',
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
            stepsTitle: 'איך עובדת סדנה',
            steps: [
                ['לפני', 'בוחרים משימה או שתיים שהצוות חוזר עליהן, עם דוגמאות אמיתיות.'],
                ['במפגש', 'עובדים על המשימה עצמה, צעד אחר צעד.'],
                ['בודקים', 'משווים לתשובה שכבר ידועה, ומסמנים איפה הכלי טועה.'],
                ['אחרי', 'לצוות נשאר תהליך כתוב שאפשר לחזור עליו.'],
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
    'matsim-consulting': {
        en: {
            name: 'MATSim consulting', metaTitle: 'MATSim Consultant: Build, Calibrate, Review',
            metaDescription: 'MATSim consulting by a researcher whose PhD is built on it: building, calibrating and reviewing agent-based models for pricing, bus lanes and shared fleets.',
            title: 'MATSim consulting', intro: 'Build a model, get an existing one to behave, or find out whether MATSim suits your question at all.',
            cta: 'Discuss a MATSim project', subject: 'MATSim project',
            examplesTitle: 'Models I have built and tested',
            examples: [
                { question: 'A whole metropolitan area', text: 'Jerusalem, with 450,000 simulated people and 336 transit lines. Calibration raised the fit to traffic counts from an R² of 0.67 to 0.83.', link: 'The Jerusalem model', href: '/work/jerusalem/' },
                { question: 'How small can the sample be?', text: 'The same network at different population sizes, ten runs each. Down to about 20%, the picture of congestion held.', link: 'The downscaling study', href: '/research/population-downscaling/' },
                { question: 'What if a shared fleet replaced private cars?', text: 'Fleets of 50,000 to 150,000 shared cars, compared in a model of the Tel Aviv area.', link: 'The shared fleet study', href: '/research/shared-automated-fleet/' },
                { question: 'Add a bus lane, or convert one?', text: 'Three versions of the same road network, with travellers free to change route, time and mode.', link: 'The bus lane study', href: '/research/dedicated-bus-lanes/' },
            ],
            coversTitle: 'Where I can help',
            covers: [
                ['Building a model', 'The road network, the transit timetable, a population with daily plans, and the places people go.'],
                ['Calibration and validation', 'Matching counts and mode shares, with some data kept aside to test the result.'],
                ['Scenarios', 'Road pricing, parking, bus lanes, BRT, and shared or on-demand services.'],
                ['Review and training', 'A second look at a model you already have, or help for a team that is starting out.'],
            ],
            stepsTitle: 'From question to comparison',
            steps: [
                ['The question', 'Which decision the model has to support, and what result would change it.'],
                ['The data', 'What you already have: network, surveys, counts, ticketing. And what is missing.'],
                ['The baseline', 'Today’s situation, checked against real counts before any scenario runs.'],
                ['The comparison', 'Each scenario against the baseline, with the assumptions written beside the numbers.'],
            ],
            faqTitle: 'Good to know',
            faq: [
                { q: 'When is MATSim the wrong tool?', a: 'When the question is about one junction or the timing of a signal. A microscopic traffic model fits better there. MATSim suits questions about how people change their route, their timing or their way of travelling.' },
                { q: 'Does it need data on every resident?', a: 'No. The population is usually synthetic, built from census and travel survey data, and a sample can stand for everyone. The size of that sample has to be checked.', link: ['How much of a population is enough?', '/research/population-downscaling/'] },
                { q: 'How does the simulation work?', a: 'Each simulated person has a plan for the day. They all travel on the same network, see how it went, and adjust. This repeats until the plans settle.', link: ['What MATSim actually models', '/notes/what-matsim-models/'] },
            ],
            closing: 'What would you like to test?', closingText: 'Write a few words about it, in Hebrew or in English.',
        },
        he: {
            name: 'ייעוץ MATSim', metaTitle: 'ייעוץ MATSim ומודלים מבוססי סוכנים',
            metaDescription: 'ייעוץ MATSim מחוקר שהדוקטורט שלו נבנה עליו: בנייה, כיול ובקרה של מודלים תחבורתיים מבוססי סוכנים, לאגרות גודש, נתיבי תחבורה ציבורית וצי משותף.',
            title: 'ייעוץ MATSim', intro: 'לבנות מודל, לייצב מודל קיים, או לבדוק אם MATSim בכלל מתאים לשאלה שלכם.',
            cta: 'נדבר על פרויקט MATSim', subject: 'פרויקט MATSim',
            examplesTitle: 'מודלים שבניתי ובדקתי',
            examples: [
                { question: 'מטרופולין שלם', text: 'ירושלים, עם 450,000 אנשים מדומים ו־336 קווי תחבורה ציבורית. הכיול שיפר את ההתאמה לספירות התנועה מ־R² של 0.67 ל־0.83.', link: 'מודל ירושלים', href: '/work/jerusalem/' },
                { question: 'כמה קטן יכול להיות המדגם?', text: 'אותה רשת בגודלי אוכלוסייה שונים, עשר ריצות לכל גודל. עד כ־20% מהאוכלוסייה, תמונת הגודש נשמרה.', link: 'מחקר הקטנת האוכלוסייה', href: '/research/population-downscaling/' },
                { question: 'ומה אם צי משותף יחליף את הרכב הפרטי?', text: 'ציים של 50,000 עד 150,000 מכוניות משותפות, זה מול זה, במודל של אזור תל אביב.', link: 'מחקר הצי המשותף', href: '/research/shared-automated-fleet/' },
                { question: 'להוסיף נתיב לאוטובוסים, או להסב אחד?', text: 'שלוש גרסאות של אותה רשת דרכים, עם נוסעים שיכולים לשנות מסלול, שעה ואמצעי נסיעה.', link: 'מחקר נתיבי האוטובוסים', href: '/research/dedicated-bus-lanes/' },
            ],
            coversTitle: 'איפה אני יכול לעזור',
            covers: [
                ['בניית מודל', 'רשת הדרכים, לוחות הזמנים של התחבורה הציבורית, אוכלוסייה עם תכניות יומיות, והמקומות שאליהם נוסעים.'],
                ['כיול ותיקוף', 'התאמה לספירות ולפיצול הנסיעות, עם נתונים שנשמרים בצד כדי לבחון את התוצאה.'],
                ['תרחישים', 'אגרות גודש, חניה, נתיבי אוטובוסים, BRT ושירותים משותפים או לפי דרישה.'],
                ['בקרה והדרכה', 'מבט נוסף על מודל שכבר יש לכם, או עזרה לצוות שמתחיל.'],
            ],
            stepsTitle: 'מהשאלה להשוואה',
            steps: [
                ['השאלה', 'באיזו החלטה המודל צריך לתמוך, ואיזו תוצאה תשנה אותה.'],
                ['הנתונים', 'מה כבר יש: רשת, סקרים, ספירות, תיקופים. ומה חסר.'],
                ['תרחיש הבסיס', 'המצב היום, אחרי בדיקה מול ספירות אמיתיות ולפני שמריצים תרחישים.'],
                ['ההשוואה', 'כל תרחיש מול הבסיס, וההנחות כתובות ליד המספרים.'],
            ],
            faqTitle: 'כדאי לדעת',
            faq: [
                { q: 'מתי MATSim הוא לא הכלי הנכון?', a: 'כשהשאלה היא על צומת אחד או על תזמון של רמזור. שם מתאים יותר מודל תנועה מיקרוסקופי. MATSim מתאים לשאלות על האופן שבו אנשים משנים מסלול, שעה או אמצעי נסיעה.' },
                { q: 'צריך נתונים על כל תושב?', a: 'לא. האוכלוסייה בדרך כלל סינתטית, ונבנית ממפקד ומסקרי הרגלי נסיעה, ומדגם יכול לייצג את כולם. את גודל המדגם צריך לבדוק.', link: ['כמה מהאוכלוסייה מספיק?', '/research/population-downscaling/'] },
                { q: 'איך הסימולציה עובדת?', a: 'לכל אדם מדומה יש תכנית ליום. כולם נוסעים על אותה רשת, רואים איך היה ומתאימים את עצמם. כך שוב ושוב, עד שהתכניות מתייצבות.', link: ['מה MATSim בעצם מדמה?', '/notes/what-matsim-models/'] },
            ],
            closing: 'מה הייתם רוצים לבחון?', closingText: 'אפשר לכתוב כמה מילים, בעברית או באנגלית.',
        },
    },
    'traffic-count-planning': {
        en: {
            name: 'Traffic count planning', metaTitle: 'Traffic Count & Survey Planning',
            metaDescription: 'Planning traffic counts and transport surveys: choosing locations, cordons and screenlines, field rules and data checks, from a 355-station national survey.',
            title: 'Traffic count and survey planning', intro: 'Where to count, when, and how much is enough, before anyone goes out to the field.',
            cta: 'Plan a survey', subject: 'Traffic count planning',
            examplesTitle: 'Surveys I have planned and organised',
            examples: [
                { question: 'A whole country on one map', text: '28 lines and 355 planned stations, for five strategic models, agreed with three authorities.', link: 'The national survey', href: '/work/cordon/' },
                { question: 'Which roads are worth counting?', text: '3,551 suitable road segments in four metropolitan areas, narrowed down to 774.', link: 'Traffic count sampling', href: '/work/counts/' },
                { question: 'Many survey files, one format', text: 'Rail and bus passenger surveys, converted, checked and opened to the public.', link: 'Passenger surveys', href: '/work/transit/' },
            ],
            coversTitle: 'What the work can include',
            covers: [
                ['Choosing locations', 'By the structure of the network and the spread between zones, with a reason for every point.'],
                ['Cordons and screenlines', 'Closed rings and crossing lines, with a station on every road that crosses them.'],
                ['Rules for the field', 'Dates, hours and vehicle classes, so that one count can be compared with another.'],
                ['Checking what comes back', 'One table format, tests against the source files, and a list of what does not add up.'],
            ],
            stepsTitle: 'From purpose to plan',
            steps: [
                ['Purpose', 'Checking a model, following a corridor, or measuring before and after. Each needs different points.'],
                ['Candidates', 'Which roads can be counted at all, by road class, segment length and access.'],
                ['Selection', 'Rank the candidates, spread them out, and stop where the budget ends.'],
                ['Agreement', 'One shared map that everyone involved reviews before the fieldwork.'],
            ],
            faqTitle: 'Good to know',
            faq: [
                { q: 'Do you do the counting yourself?', a: 'No. I plan the survey and check the data that comes back. The fieldwork is done by survey contractors.' },
                { q: 'What is the difference between a cordon and a screenline?', a: 'A cordon is a closed ring around an area. A screenline cuts across it, often along a river, a railway or a highway. In both, every road that crosses the line is counted.' },
                { q: 'How many locations are enough?', a: 'It depends on the purpose and the budget. In the four metropolitan areas, the target was 20% of the suitable segments in each zone.', link: ['Where should we count traffic?', '/notes/where-to-count-traffic/'] },
            ],
            closing: 'What do you need to measure?', closingText: 'Write a few words about it, in Hebrew or in English.',
        },
        he: {
            name: 'תכנון ספירות תנועה', metaTitle: 'תכנון ספירות תנועה וסקרי תחבורה',
            metaDescription: 'תכנון ספירות תנועה וסקרי תחבורה: בחירת מיקומים, חגורות וקווי חיץ, כללי שטח ובדיקת נתונים. מהניסיון בסקר ארצי של 355 תחנות.',
            title: 'תכנון ספירות תנועה וסקרים', intro: 'איפה סופרים, מתי, וכמה מספיק. לפני שמישהו יוצא לשטח.',
            cta: 'נתכנן סקר', subject: 'תכנון ספירות תנועה',
            examplesTitle: 'סקרים שתכננתי וארגנתי',
            examples: [
                { question: 'מדינה שלמה על מפה אחת', text: '28 קווים ו־355 תחנות מתוכננות, לחמישה מודלים אסטרטגיים, בתיאום עם שלושה גופים.', link: 'הסקר הארצי', href: '/work/cordon/' },
                { question: 'באילו דרכים שווה לספור?', text: '3,551 מקטעי דרך מתאימים בארבעה מטרופולינים, שהצטמצמו ל־774.', link: 'דגימת ספירות תנועה', href: '/work/counts/' },
                { question: 'הרבה קובצי סקר, פורמט אחד', text: 'סקרי נוסעים ברכבת ובאוטובוס, שהומרו, נבדקו ונפתחו לציבור.', link: 'סקרי הנוסעים', href: '/work/transit/' },
            ],
            coversTitle: 'מה העבודה יכולה לכלול',
            covers: [
                ['בחירת מיקומים', 'לפי מבנה הרשת והפיזור בין האזורים, עם סיבה לכל נקודה.'],
                ['חגורות וקווי חיץ', 'טבעות סגורות וקווים חוצים, עם תחנה על כל דרך שחוצה אותם.'],
                ['כללים לשטח', 'תאריכים, שעות וסוגי כלי רכב, כדי שאפשר יהיה להשוות ספירה לספירה.'],
                ['בדיקה של מה שחוזר', 'פורמט אחד לטבלאות, בדיקות מול קובצי המקור, ורשימה של מה שלא מסתדר.'],
            ],
            stepsTitle: 'מהמטרה לתכנית',
            steps: [
                ['המטרה', 'בדיקת מודל, מעקב אחרי ציר, או מדידה לפני ואחרי. לכל אחת מתאימות נקודות אחרות.'],
                ['המועמדים', 'באילו דרכים בכלל אפשר לספור, לפי סיווג הדרך, אורך המקטע והגישה.'],
                ['הבחירה', 'מדרגים, מפזרים, ועוצרים איפה שהתקציב נגמר.'],
                ['ההסכמה', 'מפה אחת משותפת, שכל הגופים עוברים עליה לפני היציאה לשטח.'],
            ],
            faqTitle: 'כדאי לדעת',
            faq: [
                { q: 'אתה מבצע את הספירות בעצמך?', a: 'לא. אני מתכנן את הסקר ובודק את הנתונים שחוזרים. את עבודת השטח מבצעים קבלני סקרים.' },
                { q: 'מה ההבדל בין חגורה לקו חיץ?', a: 'חגורה (קורדון) היא טבעת סגורה סביב אזור. קו חיץ חוצה אותו, הרבה פעמים לאורך נחל, מסילה או כביש מהיר. בשניהם סופרים בכל דרך שחוצה את הקו.' },
                { q: 'כמה נקודות מספיקות?', a: 'תלוי במטרה ובתקציב. בארבעת המטרופולינים היעד היה 20% מהמקטעים המתאימים בכל אזור.', link: ['איפה כדאי לספור תנועה?', '/notes/where-to-count-traffic/'] },
            ],
            closing: 'מה צריך למדוד?', closingText: 'אפשר לכתוב כמה מילים, בעברית או באנגלית.',
        },
    },
    'transport-model-review': {
        en: {
            name: 'Transport model review', metaTitle: 'Transport Model Review & Validation',
            metaDescription: 'Independent review of transport models: rebuilding report tables from raw output, comparing with counts and surveys, and questioning the assumptions.',
            title: 'Transport model review', intro: 'An independent look at a model’s numbers, before a decision rests on them.',
            cta: 'Discuss a model review', subject: 'Transport model review',
            examplesTitle: 'Checks I have done',
            examples: [
                { question: 'Do the report’s numbers follow from the model?', text: '22 report tables of the Be’er Sheva model, rebuilt from the raw output and laid over the official ones.', link: 'The Be’er Sheva checks', href: '/work/beersheva/' },
                { question: 'Does the model match the street?', text: 'In Jerusalem, simulated traffic was compared with real counts before and after calibration.', link: 'The Jerusalem model', href: '/work/jerusalem/' },
                { question: 'Is the road network itself right?', text: 'Streets compared with real driving routes: 4,145 matched and 114 rejected.', link: 'The road network basemap', href: '/work/google/' },
                { question: 'What should the model be tested against?', text: 'A national plan of traffic counts, built for checking five strategic models together.', link: 'The national survey', href: '/work/cordon/' },
            ],
            coversTitle: 'What the review can include',
            covers: [
                ['Rebuilding the report', 'The same tables, calculated again from the raw output and the specification.'],
                ['Comparing with reality', 'Traffic counts, mode shares and boardings, by area and by hour.'],
                ['Questioning the assumptions', 'Population, prices, sample size, and what the model cannot see.'],
                ['A check you keep', 'Scripts and a review screen that let your team run it again.'],
            ],
            stepsTitle: 'What we need to start',
            steps: [
                ['The specification', 'How each number in the report is supposed to be calculated.'],
                ['The raw output', 'The files the model wrote, before anyone processed them.'],
                ['The report', 'The version that was submitted or is about to be.'],
                ['The decision', 'What the numbers will be used for, so that the check goes where it matters.'],
            ],
            faqTitle: 'Good to know',
            faq: [
                { q: 'Does a difference mean the model is wrong?', a: 'Not by itself. It can come from the model, from the report or from the specification. It marks where to look.' },
                { q: 'Is calibration the same as validation?', a: 'No. Calibration adjusts the model until it fits the data. Validation asks whether it also fits data it was not adjusted to.' },
                { q: 'Can our team repeat the check?', a: 'Yes. In Be’er Sheva the inputs, scripts, interface and documentation were handed over together.', link: ['Put validation inside the workflow', '/notes/validation-before-automation/'] },
            ],
            closing: 'Which model needs a second look?', closingText: 'Write a few words about it, in Hebrew or in English.',
        },
        he: {
            name: 'בקרת מודלים תחבורתיים', metaTitle: 'בקרה ותיקוף של מודלים תחבורתיים',
            metaDescription: 'בקרה עצמאית של מודלים תחבורתיים: שחזור טבלאות הדוח מהפלט הגולמי, השוואה לספירות ולסקרים, ובחינת ההנחות. לפני שמקבלים החלטה.',
            title: 'בקרת מודלים תחבורתיים', intro: 'מבט עצמאי על המספרים של המודל, לפני שהחלטה נשענת עליהם.',
            cta: 'נדבר על בקרת מודל', subject: 'בקרת מודל תחבורתי',
            examplesTitle: 'בדיקות שכבר עשיתי',
            examples: [
                { question: 'המספרים בדוח באמת יוצאים מהמודל?', text: '22 טבלאות דוח של מודל באר שבע נבנו מחדש מהפלט הגולמי והונחו על הטבלאות הרשמיות.', link: 'הבקרה בבאר שבע', href: '/work/beersheva/' },
                { question: 'המודל דומה למה שקורה ברחוב?', text: 'בירושלים הושוותה התנועה בסימולציה לספירות אמיתיות, לפני הכיול ואחריו.', link: 'מודל ירושלים', href: '/work/jerusalem/' },
                { question: 'רשת הדרכים עצמה נכונה?', text: 'רחובות שהושוו למסלולי נסיעה אמיתיים: 4,145 הותאמו ו־114 נדחו.', link: 'מפת הבסיס של רשת הכבישים', href: '/work/google/' },
                { question: 'מול מה כדאי לבחון את המודל?', text: 'תכנית ארצית של ספירות תנועה, שנבנתה כדי לבדוק חמישה מודלים אסטרטגיים יחד.', link: 'הסקר הארצי', href: '/work/cordon/' },
            ],
            coversTitle: 'מה הבקרה יכולה לכלול',
            covers: [
                ['שחזור הדוח', 'אותן טבלאות, בחישוב חדש מהפלט הגולמי ולפי המפרט.'],
                ['השוואה למציאות', 'ספירות תנועה, פיצול נסיעות ועליות לתחבורה הציבורית, לפי אזור ולפי שעה.'],
                ['בחינת ההנחות', 'אוכלוסייה, מחירים, גודל המדגם, ומה המודל לא יכול לראות.'],
                ['בדיקה שנשארת אצלכם', 'סקריפטים ומסך בקרה, כדי שהצוות יוכל להריץ אותה שוב.'],
            ],
            stepsTitle: 'מה צריך כדי להתחיל',
            steps: [
                ['המפרט', 'איך כל מספר בדוח אמור להיות מחושב.'],
                ['הפלט הגולמי', 'הקבצים שהמודל כתב, לפני שמישהו עיבד אותם.'],
                ['הדוח', 'הגרסה שהוגשה, או זו שעומדת להיות מוגשת.'],
                ['ההחלטה', 'למה ישמשו המספרים, כדי שהבדיקה תתמקד במה שחשוב.'],
            ],
            faqTitle: 'כדאי לדעת',
            faq: [
                { q: 'אם נמצא פער, המודל שגוי?', a: 'לא בהכרח. הפער יכול לבוא מהמודל, מהדוח או מהמפרט. הוא מסמן איפה לחפש.' },
                { q: 'כיול ותיקוף הם אותו דבר?', a: 'לא. בכיול משנים את המודל עד שהוא מתאים לנתונים. בתיקוף שואלים אם הוא מתאים גם לנתונים שלא כוונן לפיהם.' },
                { q: 'הצוות שלנו יוכל לחזור על הבדיקה?', a: 'כן. בבאר שבע נמסרו יחד הקלטים, הסקריפטים, הממשק והתיעוד.', link: ['להכניס את הבקרה לתוך התהליך', '/notes/validation-before-automation/'] },
            ],
            closing: 'איזה מודל צריך מבט נוסף?', closingText: 'אפשר לכתוב כמה מילים, בעברית או באנגלית.',
        },
    },
    'ai-for-planning-teams': {
        en: {
            name: 'AI for planning teams', metaTitle: 'AI for Planning & Engineering Teams',
            metaDescription: 'AI for planning, engineering and transport teams: answers from guidelines with the page shown, GIS and data checks, and small tools, from systems in use.',
            title: 'AI for planning and engineering teams', intro: 'Guidelines, survey files, model output and maps: work where AI can save time, and where a mistake is expensive.',
            cta: 'Talk about your team', subject: 'AI for a planning team',
            examplesTitle: 'Tasks I have built for',
            examples: [
                { question: 'What do the guidelines say about this?', text: 'A knowledge base over 5,971 pages of Ministry of Transport planning guidelines. Every answer shows its page.', link: 'See an answer arrive', href: '/#library' },
                { question: 'Does the map match the road?', text: 'A system that compares every street with a real driving route and sends the doubtful ones to a person.', link: 'The road network basemap', href: '/work/google/' },
                { question: 'Do the numbers in the report hold?', text: '22 tables of a transport model, rebuilt from the raw output and compared cell by cell.', link: 'The Be’er Sheva system', href: '/work/beersheva/' },
                { question: 'Will another office understand our data?', text: 'AI skills that write, check and package the documentation of transport data.', link: 'Open the kit', href: 'https://mot-metadata-kit.pages.dev' },
            ],
            coversTitle: 'What we can work on',
            covers: [
                ['Long documents', 'Guidelines, specifications and tenders you can ask, with the source page beside the answer.'],
                ['Data and GIS', 'Cleaning, joining and checking tables and map layers.'],
                ['Small tools', 'A review screen or a calculation that fits one job in your office.'],
                ['Training the team', 'On the kind of files you really work with.'],
            ],
            stepsTitle: 'A small start',
            steps: [
                ['One task', 'Something that repeats, takes time and has a clear result.'],
                ['A known answer', 'A finished example, so that we can tell whether the AI got it right.'],
                ['A first version', 'Tried by the people who do the work today.'],
                ['A check that stays', 'What the tool verifies by itself, and what a person signs off.'],
            ],
            faqTitle: 'Good to know',
            faq: [
                { q: 'What about confidential files?', a: 'We settle that before anything is uploaded: which tools your organisation allows, what stays inside, and what can be tried on sample data.' },
                { q: 'Do we need programmers?', a: 'Not to start. For a tool that will be used every day, it helps to have one person who looks after it.' },
                { q: 'Can the answers be trusted?', a: 'Only when they can be checked. That is why each system here keeps the source, marks what looks odd and leaves the decision to a person.', link: ['Put validation inside the workflow', '/notes/validation-before-automation/'] },
            ],
            closing: 'Which task takes your team the longest?', closingText: 'Write a few words about it, in Hebrew or in English.',
        },
        he: {
            name: 'AI לצוותי תכנון', metaTitle: 'AI למשרדי תכנון והנדסה',
            metaDescription: 'AI לצוותי תכנון, הנדסה ותחבורה: תשובות מתוך הנחיות עם מספר העמוד, בדיקת נתונים ושכבות GIS וכלים קטנים, מניסיון במערכות שבשימוש.',
            title: 'AI לצוותי תכנון והנדסה', intro: 'הנחיות, קובצי סקר, פלט של מודלים ומפות: עבודה ש־AI יכול לקצר, ושבה טעות עולה ביוקר.',
            cta: 'נדבר על הצוות שלכם', subject: 'AI לצוות תכנון',
            examplesTitle: 'משימות שכבר בניתי להן פתרון',
            examples: [
                { question: 'מה ההנחיות אומרות על זה?', text: 'מאגר ידע על 5,971 עמודים של הנחיות התכנון של משרד התחבורה. כל תשובה מראה את העמוד שלה.', link: 'לראות איך מגיעה תשובה', href: '/#library' },
                { question: 'המפה מתאימה לדרך?', text: 'מערכת שמשווה כל רחוב למסלול נסיעה אמיתי, ומעבירה את המקרים המסופקים לאדם.', link: 'מפת הבסיס של רשת הכבישים', href: '/work/google/' },
                { question: 'המספרים בדוח מחזיקים?', text: '22 טבלאות של מודל תחבורתי, שנבנו מחדש מהפלט הגולמי והושוו תא אחר תא.', link: 'המערכת בבאר שבע', href: '/work/beersheva/' },
                { question: 'משרד אחר יבין את הנתונים שלנו?', text: 'כלי AI שכותבים, בודקים ואורזים תיעוד של נתוני תחבורה.', link: 'לפתיחת הערכה', href: 'https://mot-metadata-kit.pages.dev' },
            ],
            coversTitle: 'על מה אפשר לעבוד',
            covers: [
                ['מסמכים ארוכים', 'הנחיות, מפרטים ומכרזים שאפשר לשאול אותם, כשעמוד המקור מופיע ליד התשובה.'],
                ['נתונים ו־GIS', 'ניקוי, חיבור ובדיקה של טבלאות ושכבות מפה.'],
                ['כלים קטנים', 'מסך בקרה או חישוב שמתאימים למשימה אחת במשרד שלכם.'],
                ['הדרכת הצוות', 'על סוג הקבצים שאיתם אתם באמת עובדים.'],
            ],
            stepsTitle: 'מתחילים בקטן',
            steps: [
                ['משימה אחת', 'משהו שחוזר על עצמו, לוקח זמן ויש לו תוצאה ברורה.'],
                ['תשובה ידועה', 'דוגמה גמורה, כדי שנדע אם ה־AI צדק.'],
                ['גרסה ראשונה', 'בידיים של מי שעושה את העבודה היום.'],
                ['בדיקה שנשארת', 'מה הכלי בודק לבד, ועל מה חותם אדם.'],
            ],
            faqTitle: 'כדאי לדעת',
            faq: [
                { q: 'ומה עם קבצים חסויים?', a: 'את זה סוגרים לפני שמעלים משהו: אילו כלים מותרים בארגון, מה נשאר בפנים, ומה אפשר לנסות על נתונים לדוגמה.' },
                { q: 'צריך מתכנתים?', a: 'לא כדי להתחיל. לכלי שישמש כל יום, כדאי שיהיה אדם אחד שאחראי עליו.' },
                { q: 'אפשר לסמוך על התשובות?', a: 'רק כשאפשר לבדוק אותן. לכן כל מערכת כאן שומרת את המקור, מסמנת מה שנראה חריג ומשאירה את ההחלטה לאדם.', link: ['להכניס את הבקרה לתוך התהליך', '/notes/validation-before-automation/'] },
            ],
            closing: 'איזו משימה לוקחת לצוות הכי הרבה זמן?', closingText: 'אפשר לכתוב כמה מילים, בעברית או באנגלית.',
        },
    },
};

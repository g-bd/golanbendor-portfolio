// Copy that exists only in the "living city" home page. Everything else still comes from siteContent.ts.
import { Language } from './translations';

export interface LivingContent {
    hero: [string, string]; role: string; clockUnit: string; timeline: string; play: string; pause: string; roadCount: string;
    source: string; sources: string; stillAlt: string;
    questionHint: string; partners: string;
    acts: { place: string; note: string }[]; times: string; expertise: string;
    report: { title: string; steps: { name: string; line: string }[]; note: string };
    library: { title: string; text: string; ask: string; note: string };
    papers: { scenes: string[]; read: string; note: string }; crowd: { choose: string; missed: string; note: string; steps: { name: string; missed: string }[] };
    lanes: { choose: string; split: string; modes: string[]; bus: string; car: string; note: string; steps: { name: string; split: [number, number, number]; bus: string; car: string }[] };
    shared: { title: string; text: string; choose: string; riding: [string, string, string]; note: string; link: string; cities: string[]; steps: { name: string; number: string; unit: string; line: string; facts: [string, string][] }[] };
    people: string; peopleNote: string;
    projects: Record<'google' | 'counts' | 'beersheva', { text: string; hint: string }>; again: string;
    day: { title: string; text: string; alt: string; note: string };
    transit: { title: string; text: string; open: string; note: string } & Record<'rail' | 'bus', { title: string; text: string; unit: string; alt: string }>;
    tools: { title: string; items: { name: string; text: string; href: string }[] };
    talks: { title: string; text: string; map: string; km: string; from: string; cities: string; farthest: string };
}

export const living: Record<Language, LivingContent> = {
    en: {
        hero: ['Simulating', 'the future'],
        role: 'Urban mobility scientist and AI workflow consultant',
        clockUnit: 'car entries onto road links in 15 minutes', timeline: 'Time of day', play: 'Play the day', pause: 'Pause the day', roadCount: 'car entries here',
        source: 'Jerusalem in one of my MATSim runs. Wall height is simulated traffic.', sources: 'About the data',
        stillAlt: 'Three-dimensional model of Jerusalem’s road network; each wall’s height is the simulated traffic at 07:45.',
        questionHint: 'Scroll through the day. Point at any road.', partners: 'In collaboration with',
        acts: [
            { place: 'Israel', note: 'Survey lines, model regions and proposed count locations.' },
            { place: 'Jerusalem', note: 'Simulated car entries per road link, MATSim run 22.' },
            { place: 'Tel Aviv', note: 'The model road network around the corridor. The wave of light is an illustration.' },
        ],
        times: 'See the network at', expertise: 'What I do',
        report: {
            title: 'From survey forms to a planning report', note: 'Illustration built on 96 real totals from the Jerusalem simulation. The forms and the three flagged values are examples.',
            steps: [
                { name: 'Collect', line: 'It starts as a pile of field forms.' },
                { name: 'Extract', line: 'AI reads every number and remembers which page it came from.' },
                { name: 'Organize', line: 'Stations and hours fall into one table.' },
                { name: 'Validate', line: 'Odd values stand out. A person decides.' },
                { name: 'Report', line: 'And the day becomes a curve you can plan with.' },
            ],
        },
        papers: { scenes: ['Entering the centre costs money, and traffic there falls.', 'The city splits into parts that run side by side.', 'Fewer simulated people, each standing for more of the city.', 'The ring is the wait. Over 12 minutes, the request is turned down.', 'The same avenue, with and without a bus lane.'], read: 'About the paper', note: 'For the first three papers, the network and its 08:00 traffic come from my Jerusalem model, and the changes illustrate each method. The last two streets are drawn to explain the idea, and the figures beside them are the papers’ own.' },
        crowd: { choose: 'Choose a fleet size', missed: 'of ride requests are turned down', note: 'The rates are from the paper. The street grid is an illustration, with five cars for the smaller fleet and up to ten for the larger one.', steps: [{ name: '50,000 cars', missed: '6%' }, { name: '100,000 cars', missed: '1.66%' }] },
        lanes: { choose: 'Choose a version', split: 'How people travel at peak hours', modes: ['Car', 'Bus', 'Walk'], bus: 'Bus, end to end', car: 'Average car trip', note: 'The figures are from the paper: the Sioux Falls test network with a doubled population, at peak hours. The avenue is an illustration, and the number of cars on it follows the paper’s car share.', steps: [
            { name: 'No bus lane', split: [58, 18, 24], bus: '45 min', car: '19 min' }, { name: 'Add a lane', split: [49, 36, 14], bus: '12 min', car: '18 min' }, { name: 'Convert a lane', split: [35, 47, 18], bus: '12 min', car: '24 min' },
        ] },
        shared: {
            riding: ['Waiting', 'On board', 'Arrived'],
            title: 'Tel Aviv without private cars.', text: 'What if one shared, self-driving fleet replaced every private car in the metropolitan area?', choose: 'Move through the story',
            note: 'From my MATSim runs with 10% of the population: one dot stands for ten cars. The shared fleet also carries today’s bus and train passengers. Buses, trucks and traffic from outside the area are not shown. Building outlines and heights: Tel Aviv-Yafo Municipality, slightly adapted. Facades, greenery, the coast line, and the people and bicycles in the streets are drawn.', link: 'About the study', cities: ['Tel Aviv', 'Netanya', 'Rehovot', 'Ashdod', 'Mediterranean'],
            steps: [
                { name: 'One ride', number: '4', unit: 'people share one car', line: 'One real trip from the simulation. Lines side by side are the stretches they share.', facts: [] },
                { name: 'Streets', number: '2', unit: 'people in a car on average', line: 'Today the average is 1.1.', facts: [] },
                { name: 'Whole area', number: '100,000', unit: 'shared cars carry everyone', line: 'Every dot is a shared car on the move at 08:00.', facts: [['Moving at 08:00', '38,000'], ['Driven in a day', '20.1M km'], ['Average wait', '12 min']] },
                { name: 'Today', number: '696,000', unit: 'private cars on the same day', line: 'Seven private cars for every shared one.', facts: [['Moving at 08:00', '63,000'], ['Driven in a day', '21.4M km']] },
                { name: 'Stops', number: '75,000', unit: 'shared cars, picking up at stops', line: 'People get on at stops. The fleet shrinks, and so does the wait.', facts: [['Moving at 08:00', '29,000'], ['Driven in a day', '17.8M km'], ['Average wait', '8 min']] },
            ],
        },
        people: 'Every dot is a person on the move.', peopleNote: 'An illustration on the road network of my Jerusalem model.',
        library: { title: 'Every answer shows its page.', text: 'A knowledge base over 5,971 pages of Ministry of Transport planning guidelines. Each tower is a document. Ask, and the answer brings its pages along.', ask: 'Show an answer', note: 'Tower heights are the real page counts. The pages that light up are an example.' },
        projects: {
            google: { text: 'Every street checked against a real driving route: 4,145 matched, 114 rejected.', hint: 'Move across the map to run the check.' },
            counts: { text: 'The higher a road stands, the more routes need it. Pins mark where to count around Haifa.', hint: 'Drag to turn it.' },
            beersheva: { text: '22 report tables rebuilt from raw model output. Whatever doesn’t match the official ones stays in the air.', hint: 'Drag to turn it. The flagged cells are an example.' },
        },
        again: 'Drive it again',
        day: { title: 'A day in the city, as an object.', text: 'Every wall is a road, as high as its traffic. At 07:45 the whole city stands up.', alt: 'Architectural model of Jerusalem’s roads rising and falling with traffic over 24 hours', note: 'Rendered from the same simulation: both directions of each road combined, unexpanded counts.' },
        transit: {
            title: 'Who is on board?', text: 'I brought scattered passenger surveys together in two public viewers. Pick a station or a bus line and see who travels.',
            open: 'Open the live viewer', note: 'Trains and moving dots are an illustration, and one bead is not one passenger: the height of the stack is the count. Stations were surveyed on different dates between 2021 and 2025, so the columns do not add up to one day. Rail: 26,640 questionnaires. Buses: 221,642 questionnaires, 2020 to 2025.',
            rail: { title: 'Rail stations', text: '32 stations. Each column is the boardings counted there on its survey date.', unit: 'boardings', alt: 'Three-dimensional map of Israel’s railway with a column of counted boardings at each of the 32 surveyed stations' },
            bus: { title: 'Buses in the Tel Aviv area', text: '20,618 surveyed trips. The higher the stack, the more passengers were counted along that street.', unit: 'passengers counted on board', alt: 'Three-dimensional street map of the Tel Aviv area with beads stacked along the streets; stack height is the number of bus passengers counted on board' },
        },
        tools: { title: 'Also live', items: [
            { name: 'Metadata kit', text: 'AI skills that write, check and package transport-data documentation.', href: 'https://mot-metadata-kit.pages.dev' },
            { name: 'From Data to Planning 2026', text: 'The conference website, with an agenda you travel through.', href: 'https://mot-data-conference-2026.pages.dev' },
        ] },
        talks: { title: 'Every line starts in Tel Aviv.', text: 'Pick a city and the globe turns to it.', map: 'Map of conference and research cities centred on Tel Aviv', km: 'km', from: 'from Tel Aviv', cities: 'cities', farthest: 'The farthest is' },
    },
    he: {
        hero: ['מדע שמניע', 'ערים קדימה'],
        role: 'חוקר תחבורה, נתונים ו־AI ויועץ לתהליכי עבודה',
        clockUnit: 'כניסות של כלי רכב למקטעי דרך ב־15 דקות', timeline: 'שעה ביום', play: 'הפעלת היום', pause: 'עצירת היום', roadCount: 'כניסות רכב כאן',
        source: 'ירושלים באחת מריצות ה־MATSim שלי. גובה הקיר הוא התנועה בסימולציה.', sources: 'על הנתונים',
        stillAlt: 'מודל תלת־ממדי של רשת הדרכים בירושלים; גובה כל קיר הוא התנועה המדומה בשעה 07:45.',
        questionHint: 'גללו לאורך היום. הצביעו על כל דרך.', partners: 'בשיתוף פעולה עם',
        acts: [
            { place: 'ישראל', note: 'קווי הסקר, אזורי המודלים ומיקומי הספירה המוצעים.' },
            { place: 'ירושלים', note: 'כניסות רכב מדומות לכל מקטע דרך, ריצת MATSim מספר 22.' },
            { place: 'תל אביב', note: 'רשת הדרכים של המודל סביב המסדרון. גל האור הוא המחשה.' },
        ],
        times: 'הרשת בשעה', expertise: 'מה אני עושה',
        report: {
            title: 'מטופסי הסקר לדוח תכנון', note: 'המחשה שבנויה על 96 סיכומים אמיתיים מסימולציית ירושלים. הטפסים ושלושת הערכים המסומנים הם דוגמה.',
            steps: [
                { name: 'איסוף', line: 'הכול מתחיל בערימה של טופסי שטח.' },
                { name: 'חילוץ', line: 'ה־AI קורא כל מספר וזוכר מאיזה עמוד הוא הגיע.' },
                { name: 'ארגון', line: 'תחנות ושעות מסתדרות בטבלה אחת.' },
                { name: 'בקרה', line: 'ערכים חריגים בולטים. אדם מחליט.' },
                { name: 'דיווח', line: 'והיום הופך לעקומה שאפשר לתכנן איתה.' },
            ],
        },
        papers: { scenes: ['הכניסה למרכז עולה כסף, והתנועה בו יורדת.', 'העיר מתחלקת לחלקים שרצים במקביל.', 'פחות אנשים בסימולציה, וכל אחד מייצג חלק גדול יותר מהעיר.', 'הטבעת היא זמן ההמתנה. אחרי 12 דקות הבקשה נדחית.', 'אותה שדרה, עם נתיב לאוטובוסים ובלעדיו.'], read: 'על המאמר', note: 'בשלושת המאמרים הראשונים, הרשת והתנועה בשעה 08:00 לקוחות ממודל ירושלים שלי, והשינויים ממחישים את השיטה. שני הרחובות האחרונים מצוירים כדי להסביר את הרעיון, והמספרים שלצידם לקוחים מהמאמרים.' },
        crowd: { choose: 'בחירת גודל הצי', missed: 'מהבקשות לנסיעה נדחות', note: 'השיעורים לקוחים מהמאמר. רשת הרחובות היא המחשה, עם חמישה רכבים לצי הקטן ועד עשרה לצי הגדול.', steps: [{ name: '50,000 מכוניות', missed: '6%' }, { name: '100,000 מכוניות', missed: '1.66%' }] },
        lanes: { choose: 'בחירת גרסה', split: 'איך אנשים נוסעים בשעות השיא', modes: ['רכב', 'אוטובוס', 'הליכה'], bus: 'אוטובוס, מקצה לקצה', car: 'נסיעה ממוצעת ברכב', note: 'המספרים לקוחים מהמאמר: רשת המבחן סו פולס עם אוכלוסייה כפולה, בשעות השיא. השדרה היא המחשה, ומספר המכוניות בה הוא לפי חלקו של הרכב במאמר.', steps: [
            { name: 'בלי נתיבים', split: [58, 18, 24], bus: '45 דק׳', car: '19 דק׳' }, { name: 'נתיב נוסף', split: [49, 36, 14], bus: '12 דק׳', car: '18 דק׳' }, { name: 'נתיב שהוסב', split: [35, 47, 18], bus: '12 דק׳', car: '24 דק׳' },
        ] },
        shared: {
            riding: ['בהמתנה', 'ברכב', 'ביעד'],
            title: 'תל אביב בלי רכב פרטי.', text: 'מה אם צי אחד, משותף ואוטונומי, היה מחליף את כל המכוניות הפרטיות במטרופולין?', choose: 'מעבר בין שלבי הסיפור',
            note: 'מתוך הרצות ה־MATSim שלי עם 10% מהאוכלוסייה: כל נקודה מייצגת עשר מכוניות. הצי המשותף מסיע גם את מי שנוסעים היום באוטובוס וברכבת. אוטובוסים, משאיות ותנועה מחוץ לאזור אינם מוצגים. מתאר הבניינים וגובהם: עיריית תל אביב־יפו, בהתאמות קלות. החזיתות, הירק, קו החוף והאנשים והאופניים ברחובות מצוירים.', link: 'על המחקר', cities: ['תל אביב', 'נתניה', 'רחובות', 'אשדוד', 'הים התיכון'],
            steps: [
                { name: 'נסיעה', number: '4', unit: 'אנשים ברכב אחד', line: 'נסיעה אמיתית אחת מהסימולציה. קווים זה לצד זה הם הקטעים המשותפים.', facts: [] },
                { name: 'רחובות', number: '2', unit: 'אנשים ברכב בממוצע', line: 'היום הממוצע הוא 1.1.', facts: [] },
                { name: 'כל האזור', number: '100,000', unit: 'מכוניות משותפות מסיעות את כולם', line: 'כל נקודה היא רכב משותף שנמצא בדרך ב־08:00.', facts: [['בדרך ב־08:00', '38,000'], ['נסועה ביום', '20.1 מיליון ק״מ'], ['המתנה ממוצעת', '12 דק׳']] },
                { name: 'היום', number: '696,000', unit: 'מכוניות פרטיות באותו יום', line: 'שבע מכוניות פרטיות על כל רכב משותף.', facts: [['בדרך ב־08:00', '63,000'], ['נסועה ביום', '21.4 מיליון ק״מ']] },
                { name: 'עם תחנות', number: '75,000', unit: 'מכוניות משותפות, עם איסוף בתחנות', line: 'עולים בתחנות. הצי קטן יותר, וההמתנה קצרה יותר.', facts: [['בדרך ב־08:00', '29,000'], ['נסועה ביום', '17.8 מיליון ק״מ'], ['המתנה ממוצעת', '8 דק׳']] },
            ],
        },
        people: 'כל נקודה היא אדם בדרך.', peopleNote: 'המחשה על רשת הדרכים של מודל ירושלים שלי.',
        library: { title: 'כל תשובה מראה את העמוד שלה.', text: 'מאגר ידע על 5,971 עמודים של הנחיות תכנון של משרד התחבורה. כל מגדל הוא מסמך. שואלים, והתשובה מגיעה עם העמודים שלה.', ask: 'הצגת תשובה', note: 'גובה המגדלים הוא מספר העמודים האמיתי. העמודים שנדלקים הם דוגמה.' },
        projects: {
            google: { text: 'כל רחוב נבדק מול מסלול נסיעה אמיתי: 4,145 הותאמו, 114 נדחו.', hint: 'הזיזו את העכבר על המפה כדי להריץ את הבדיקה.' },
            counts: { text: 'ככל שהדרך גבוהה יותר, יותר מסלולים צריכים אותה. הסיכות מסמנות איפה לספור סביב חיפה.', hint: 'גררו כדי לסובב.' },
            beersheva: { text: '22 טבלאות דוח שוחזרו מפלט גולמי של המודל. מה שלא תואם לטבלאות הרשמיות נשאר באוויר.', hint: 'גררו כדי לסובב. התאים המסומנים הם דוגמה.' },
        },
        again: 'עוד סיבוב',
        day: { title: 'יום אחד בעיר, כחפץ.', text: 'כל קיר הוא דרך, בגובה התנועה שעליה. ב־07:45 כל העיר נעמדת.', alt: 'מודל אדריכלי של דרכי ירושלים שעולה ויורד עם התנועה לאורך 24 שעות', note: 'עובד מאותה סימולציה: שני כיווני הנסיעה מאוחדים, ספירות לא מנופחות.' },
        transit: {
            title: 'מי נוסע כאן?', text: 'ריכזתי סקרי נוסעים מפוזרים בשני אתרים ציבוריים. בוחרים תחנה או קו ורואים מי נוסע.',
            open: 'לאתר הפעיל', note: 'הרכבות והנקודות הנעות הן המחשה, וחרוז אחד אינו נוסע אחד: גובה הערימה הוא מספר הנוסעים. התחנות נסקרו בתאריכים שונים בין 2021 ל־2025, ולכן העמודות אינן מסתכמות ליום אחד. רכבת: 26,640 שאלונים. אוטובוסים: 221,642 שאלונים, 2020 עד 2025.',
            rail: { title: 'תחנות הרכבת', text: '32 תחנות. כל עמודה היא מספר העולים שנספרו בה בתאריך הסקר.', unit: 'עולים', alt: 'מפה תלת־ממדית של מסילות ישראל, ובכל אחת מ־32 התחנות שנסקרו עמודה של מספר העולים שנספרו' },
            bus: { title: 'אוטובוסים בגוש דן', text: '20,618 נסיעות שנסקרו. ככל שהערימה גבוהה יותר, נספרו יותר נוסעים ברחוב הזה.', unit: 'נוסעים שנספרו באוטובוסים', alt: 'מפת רחובות תלת־ממדית של גוש דן, עם חרוזים שנערמים לאורך הרחובות; גובה הערימה הוא מספר נוסעי האוטובוס שנספרו' },
        },
        tools: { title: 'כלים נוספים באוויר', items: [
            { name: 'ערכת מטא־דאטה', text: 'כלי AI שכותבים, בודקים ואורזים תיעוד של נתוני תחבורה.', href: 'https://mot-metadata-kit.pages.dev' },
            { name: 'מנתונים לתכנון 2026', text: 'אתר הכנס, עם סדר יום שנוסעים לאורכו.', href: 'https://mot-data-conference-2026.pages.dev' },
        ] },
        talks: { title: 'כל קו מתחיל בתל אביב.', text: 'בחרו עיר, והגלובוס יסתובב אליה.', map: 'מפת ערי הכנסים והמחקר, שמרכזה תל אביב', km: 'ק״מ', from: 'מתל אביב', cities: 'ערים', farthest: 'הרחוקה ביותר היא' },
    },
};

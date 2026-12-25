// Copy that exists only in the "living city" home page. Everything else still comes from siteContent.ts.
import { Language } from './translations';

export interface LivingContent {
    hero: [string, string]; role: string; clockUnit: string; timeline: string; play: string; pause: string; roadCount: string;
    source: string; stillAlt: string;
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
        source: 'This is Jerusalem in one of my MATSim runs. Wall height is simulated traffic.',
        stillAlt: 'Three-dimensional model of Jerusalem’s road network; each wall’s height is the simulated traffic at 07:45.',
        questionHint: 'Scroll through the day. Point at any road.', partners: 'In collaboration with',
        acts: [
            { place: 'Israel', note: 'Survey lines, model regions and proposed count locations.' },
            { place: 'Jerusalem', note: 'Simulated car entries per road link, MATSim run 22.' },
            { place: 'Tel Aviv', note: 'The model road network around the corridor. Brighter links were selected for traffic counts.' },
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
        papers: { scenes: ['A charge ring rises around the centre, and traffic inside it falls.', 'The network splits into clusters that run side by side.', 'Fewer people are simulated, and each stands for more of the city.', 'The ring around each person is their wait. Whoever waits over 12 minutes is turned down.', 'One avenue, three ways. The yellow buses queue with the cars until they get a lane of their own.'], read: 'Read the paper', note: 'For the first three papers, the network and its 08:00 traffic come from my Jerusalem model, and the changes illustrate each method. The last two streets are drawn to explain the idea, and the figures beside them are the papers’ own.' },
        crowd: { choose: 'Choose a fleet size', missed: 'of ride requests are turned down', note: 'The rates are from the paper. The street grid is an illustration, with five cars for the smaller fleet and up to ten for the larger one.', steps: [{ name: '50,000 cars', missed: '6%' }, { name: '100,000 cars', missed: '1.66%' }] },
        lanes: { choose: 'Choose a version', split: 'How people travel at peak hours', modes: ['Car', 'Bus', 'Walk'], bus: 'Bus, end to end', car: 'Average car trip', note: 'The figures are from the paper: the Sioux Falls test network with a doubled population, at peak hours. The avenue is an illustration, and the number of cars on it follows the paper’s car share.', steps: [
            { name: 'No bus lane', split: [58, 18, 24], bus: '45 min', car: '19 min' }, { name: 'Add a lane', split: [49, 36, 14], bus: '12 min', car: '18 min' }, { name: 'Convert a lane', split: [35, 47, 18], bus: '12 min', car: '24 min' },
        ] },
        shared: {
            riding: ['Waiting', 'On board', 'Arrived'],
            title: 'Tel Aviv without private cars.', text: 'What if one shared, self-driving fleet replaced every private car in the metropolitan area?', choose: 'Move through the story',
            note: 'From my MATSim runs with 10% of the population: one dot stands for ten cars. The shared fleet also carries today’s bus and train passengers. Buses, trucks and traffic from outside the area are not shown. Building outlines and heights: Tel Aviv-Yafo Municipality, slightly adapted. Facades, greenery and the coast line are drawn.', link: 'About the study', cities: ['Tel Aviv', 'Netanya', 'Rehovot', 'Ashdod', 'Mediterranean'],
            steps: [
                { name: 'One ride', number: '4', unit: 'people share one car', line: 'This is one real trip from the simulation. Each passenger leaves a line of their own colour, so lines side by side are the stretches they share.', facts: [] },
                { name: 'Streets', number: '2', unit: 'people in a car on average', line: 'Now every car around it is shared too. Today the average is 1.1.', facts: [] },
                { name: 'Whole area', number: '100,000', unit: 'shared cars carry everyone', line: 'Every dot is a shared car on the move at 08:00, picking people up at their door.', facts: [['Moving at 08:00', '38,000'], ['Driven in a day', '20.1M km'], ['Average wait', '12 min']] },
                { name: 'Today', number: '696,000', unit: 'private cars on the same day', line: 'The same morning with everyone in their own car. That is seven cars for every shared one.', facts: [['Moving at 08:00', '63,000'], ['Driven in a day', '21.4M km']] },
                { name: 'Stops', number: '75,000', unit: 'shared cars, if people walk', line: 'When the cars collect people at stops, the fleet shrinks and the wait is shorter. The price is walking.', facts: [['Moving at 08:00', '29,000'], ['Driven in a day', '17.8M km'], ['Average wait', '8 min'], ['Walk at each end', '19 min']] },
            ],
        },
        people: 'Each dot stands for a person on the move. Together they make the traffic.', peopleNote: 'An illustration on the road network of my Jerusalem model.',
        library: { title: 'Every answer shows its page.', text: 'A knowledge base I built over the Ministry of Transport’s planning guidelines. Each tower is a document, and each sheet is one of its 5,971 pages. Ask a question, and the answer arrives with the pages it came from.', ask: 'Show an answer', note: 'Tower heights are the real page counts. The pages that light up are an example.' },
        projects: {
            google: { text: 'Every street checked against a real driving route. In the Tel Aviv area, 4,145 links matched and 114 were rejected.', hint: 'Move across the map to run the check.' },
            counts: { text: 'The higher the wall, the more shortest routes depend on that road. Pins mark the roads chosen for counting around Haifa.', hint: 'Drag to turn it.' },
            beersheva: { text: '22 report tables, rebuilt from raw model output and laid over the official ones. Whatever doesn’t match stays in the air.', hint: 'Drag to turn it. The flagged cells are an example.' },
        },
        again: 'Drive it again',
        day: { title: 'A day in the city, as an object.', text: 'Every wall is a road. Its height is the traffic on it. At 07:45 the whole city stands up.', alt: 'Architectural model of Jerusalem’s roads rising and falling with traffic over 24 hours', note: 'Rendered from the same simulation: both directions of each road combined, unexpanded counts.' },
        transit: {
            title: 'Who is on board?', text: 'Passenger surveys used to sit in separate files. I put them into one format and built two public viewers, so anyone can open a station or a bus line and see who travels.',
            open: 'Open the live viewer', note: 'Trains and moving dots are an illustration. Stations were surveyed on different dates between 2021 and 2025, so the columns do not add up to one day.',
            rail: { title: 'Rail stations', text: '32 stations and 26,640 questionnaires. Each column is the number of passengers counted boarding at that station on its survey date.', unit: 'boardings', alt: 'Three-dimensional map of Israel’s railway with a column of counted boardings at each of the 32 surveyed stations' },
            bus: { title: 'Buses in the Tel Aviv area', text: '20,618 surveyed trips and 221,642 questionnaires, 2020 to 2025. The higher the wall, the more passengers were counted on board along that street.', unit: 'passengers counted on board', alt: 'Three-dimensional street map of the Tel Aviv area; wall height is the number of bus passengers counted on board' },
        },
        tools: { title: 'Also live', items: [
            { name: 'Metadata kit', text: 'AI skills that write, check and package transport-data documentation.', href: 'https://mot-metadata-kit.pages.dev' },
            { name: 'From Data to Planning 2026', text: 'The conference website, with an agenda you travel through.', href: 'https://mot-data-conference-2026.pages.dev' },
        ] },
        talks: { title: 'Every line starts in Tel Aviv.', text: 'Conferences, workshops and research visits. Pick a city and the globe turns to it.', map: 'Map of conference and research cities centred on Tel Aviv', km: 'km', from: 'from Tel Aviv', cities: 'cities', farthest: 'The farthest is' },
    },
    he: {
        hero: ['מדע שמניע', 'ערים קדימה'],
        role: 'חוקר תחבורה, נתונים ו־AI ויועץ לתהליכי עבודה',
        clockUnit: 'כניסות של כלי רכב למקטעי דרך ב־15 דקות', timeline: 'שעה ביום', play: 'הפעלת היום', pause: 'עצירת היום', roadCount: 'כניסות רכב כאן',
        source: 'זו ירושלים באחת מריצות ה־MATSim שלי. גובה הקיר הוא נפח התנועה בסימולציה.',
        stillAlt: 'מודל תלת־ממדי של רשת הדרכים בירושלים; גובה כל קיר הוא התנועה המדומה בשעה 07:45.',
        questionHint: 'גללו לאורך היום. הצביעו על כל דרך.', partners: 'בשיתוף פעולה עם',
        acts: [
            { place: 'ישראל', note: 'קווי הסקר, אזורי המודלים ומיקומי הספירה המוצעים.' },
            { place: 'ירושלים', note: 'כניסות רכב מדומות לכל מקטע דרך, ריצת MATSim מספר 22.' },
            { place: 'תל אביב', note: 'רשת הדרכים של המודל סביב המסדרון. המקטעים הבהירים נבחרו לספירות תנועה.' },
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
        papers: { scenes: ['טבעת אגרה עולה סביב המרכז, והתנועה בתוכה יורדת.', 'הרשת מתחלקת לאשכולות שרצים במקביל.', 'מדמים פחות אנשים, וכל אחד מייצג חלק גדול יותר מהעיר.', 'הטבעת סביב כל אדם היא זמן ההמתנה שלו. מי שמחכה יותר מ־12 דקות נדחה.', 'שדרה אחת, שלוש גרסאות. האוטובוסים הצהובים עומדים בתור עם המכוניות, עד שהם מקבלים נתיב משלהם.'], read: 'למאמר', note: 'בשלושת המאמרים הראשונים, הרשת והתנועה בשעה 08:00 לקוחות ממודל ירושלים שלי, והשינויים ממחישים את השיטה. שני הרחובות האחרונים מצוירים כדי להסביר את הרעיון, והמספרים שלצידם לקוחים מהמאמרים.' },
        crowd: { choose: 'בחירת גודל הצי', missed: 'מהבקשות לנסיעה נדחות', note: 'השיעורים לקוחים מהמאמר. רשת הרחובות היא המחשה, עם חמישה רכבים לצי הקטן ועד עשרה לצי הגדול.', steps: [{ name: '50,000 מכוניות', missed: '6%' }, { name: '100,000 מכוניות', missed: '1.66%' }] },
        lanes: { choose: 'בחירת גרסה', split: 'איך אנשים נוסעים בשעות השיא', modes: ['רכב', 'אוטובוס', 'הליכה'], bus: 'אוטובוס, מקצה לקצה', car: 'נסיעה ממוצעת ברכב', note: 'המספרים לקוחים מהמאמר: רשת המבחן סו פולס עם אוכלוסייה כפולה, בשעות השיא. השדרה היא המחשה, ומספר המכוניות בה הוא לפי חלקו של הרכב במאמר.', steps: [
            { name: 'בלי נתיבים', split: [58, 18, 24], bus: '45 דק׳', car: '19 דק׳' }, { name: 'נתיב נוסף', split: [49, 36, 14], bus: '12 דק׳', car: '18 דק׳' }, { name: 'נתיב שהוסב', split: [35, 47, 18], bus: '12 דק׳', car: '24 דק׳' },
        ] },
        shared: {
            riding: ['בהמתנה', 'ברכב', 'ביעד'],
            title: 'תל אביב בלי רכב פרטי.', text: 'מה אם צי אחד, משותף ואוטונומי, היה מחליף את כל המכוניות הפרטיות במטרופולין?', choose: 'מעבר בין שלבי הסיפור',
            note: 'מתוך הרצות ה־MATSim שלי עם 10% מהאוכלוסייה: כל נקודה מייצגת עשר מכוניות. הצי המשותף מסיע גם את מי שנוסעים היום באוטובוס וברכבת. אוטובוסים, משאיות ותנועה מחוץ לאזור אינם מוצגים. מתאר הבניינים וגובהם: עיריית תל אביב־יפו, בהתאמות קלות. החזיתות, הירק וקו החוף מצוירים.', link: 'על המחקר', cities: ['תל אביב', 'נתניה', 'רחובות', 'אשדוד', 'הים התיכון'],
            steps: [
                { name: 'נסיעה', number: '4', unit: 'אנשים ברכב אחד', line: 'זו נסיעה אמיתית אחת מתוך הסימולציה. כל נוסע משאיר קו בצבע שלו, וקווים זה לצד זה הם הקטעים שהם חולקים.', facts: [] },
                { name: 'רחובות', number: '2', unit: 'אנשים ברכב בממוצע', line: 'עכשיו גם כל המכוניות מסביב משותפות. היום הממוצע הוא 1.1.', facts: [] },
                { name: 'כל האזור', number: '100,000', unit: 'מכוניות משותפות מסיעות את כולם', line: 'כל נקודה היא רכב משותף שנמצא בדרך בשעה 08:00 ואוסף אנשים מפתח הבית.', facts: [['בדרך ב־08:00', '38,000'], ['נסועה ביום', '20.1 מיליון ק״מ'], ['המתנה ממוצעת', '12 דק׳']] },
                { name: 'היום', number: '696,000', unit: 'מכוניות פרטיות באותו יום', line: 'אותו בוקר, כשכל אחד ברכב שלו. אלה שבע מכוניות על כל רכב משותף.', facts: [['בדרך ב־08:00', '63,000'], ['נסועה ביום', '21.4 מיליון ק״מ']] },
                { name: 'עם תחנות', number: '75,000', unit: 'מכוניות משותפות, אם הולכים ברגל', line: 'כשהמכוניות אוספות אנשים בתחנות, הצי קטן יותר וההמתנה קצרה יותר. המחיר הוא הליכה.', facts: [['בדרך ב־08:00', '29,000'], ['נסועה ביום', '17.8 מיליון ק״מ'], ['המתנה ממוצעת', '8 דק׳'], ['הליכה בכל קצה', '19 דק׳']] },
            ],
        },
        people: 'כל נקודה מייצגת אדם בדרך. יחד הם יוצרים את התנועה.', peopleNote: 'המחשה על רשת הדרכים של מודל ירושלים שלי.',
        library: { title: 'כל תשובה מראה את העמוד שלה.', text: 'מאגר ידע שבניתי על הנחיות התכנון של משרד התחבורה. כל מגדל הוא מסמך, וכל דף הוא אחד מ־5,971 העמודים. שואלים שאלה, והתשובה מגיעה עם העמודים שמהם נלקחה.', ask: 'הצגת תשובה', note: 'גובה המגדלים הוא מספר העמודים האמיתי. העמודים שנדלקים הם דוגמה.' },
        projects: {
            google: { text: 'כל רחוב נבדק מול מסלול נסיעה אמיתי. באזור תל אביב הותאמו 4,145 מקטעים ו־114 נדחו.', hint: 'הזיזו את העכבר על המפה כדי להריץ את הבדיקה.' },
            counts: { text: 'ככל שהקיר גבוה יותר, כך יותר מסלולים קצרים תלויים בדרך הזאת. הסיכות מסמנות את הדרכים שנבחרו לספירה סביב חיפה.', hint: 'גררו כדי לסובב.' },
            beersheva: { text: '22 טבלאות דוח שוחזרו מפלט גולמי של המודל והונחו על הטבלאות הרשמיות. מה שלא תואם נשאר באוויר.', hint: 'גררו כדי לסובב. התאים המסומנים הם דוגמה.' },
        },
        again: 'עוד סיבוב',
        day: { title: 'יום אחד בעיר, כחפץ.', text: 'כל קיר הוא דרך. הגובה הוא התנועה שעליה. ב־07:45 כל העיר נעמדת.', alt: 'מודל אדריכלי של דרכי ירושלים שעולה ויורד עם התנועה לאורך 24 שעות', note: 'עובד מאותה סימולציה: שני כיווני הנסיעה מאוחדים, ספירות לא מנופחות.' },
        transit: {
            title: 'מי נוסע כאן?', text: 'סקרי נוסעים היו מפוזרים בקבצים נפרדים. איחדתי אותם לפורמט אחד ובניתי שני אתרים ציבוריים, כך שכל אחד יכול לפתוח תחנה או קו אוטובוס ולראות מי נוסע.',
            open: 'לאתר הפעיל', note: 'הרכבות והנקודות הנעות הן המחשה. התחנות נסקרו בתאריכים שונים בין 2021 ל־2025, ולכן העמודות אינן מסתכמות ליום אחד.',
            rail: { title: 'תחנות הרכבת', text: '32 תחנות ו־26,640 שאלונים. כל עמודה היא מספר הנוסעים שנספרו עולים בתחנה בתאריך הסקר שלה.', unit: 'עולים', alt: 'מפה תלת־ממדית של מסילות ישראל, ובכל אחת מ־32 התחנות שנסקרו עמודה של מספר העולים שנספרו' },
            bus: { title: 'אוטובוסים בגוש דן', text: '20,618 נסיעות שנסקרו ו־221,642 שאלונים, 2020 עד 2025. ככל שהקיר גבוה יותר, כך נספרו יותר נוסעים באוטובוסים שעברו ברחוב הזה.', unit: 'נוסעים שנספרו באוטובוסים', alt: 'מפת רחובות תלת־ממדית של גוש דן; גובה הקיר הוא מספר נוסעי האוטובוס שנספרו' },
        },
        tools: { title: 'כלים נוספים באוויר', items: [
            { name: 'ערכת מטא־דאטה', text: 'כלי AI שכותבים, בודקים ואורזים תיעוד של נתוני תחבורה.', href: 'https://mot-metadata-kit.pages.dev' },
            { name: 'מנתונים לתכנון 2026', text: 'אתר הכנס, עם סדר יום שנוסעים לאורכו.', href: 'https://mot-data-conference-2026.pages.dev' },
        ] },
        talks: { title: 'כל קו מתחיל בתל אביב.', text: 'כנסים, סדנאות וביקורי מחקר. בחרו עיר, והגלובוס יסתובב אליה.', map: 'מפת ערי הכנסים והמחקר, שמרכזה תל אביב', km: 'ק״מ', from: 'מתל אביב', cities: 'ערים', farthest: 'הרחוקה ביותר היא' },
    },
};

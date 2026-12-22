// Copy that exists only in the "living city" home page. Everything else still comes from siteContent.ts.
import { Language } from './translations';

export interface LivingContent {
    hero: [string, string]; role: string; clockUnit: string; timeline: string; play: string; pause: string; roadCount: string;
    source: string; stillAlt: string;
    questionHint: string; partners: string;
    acts: { place: string; note: string }[]; times: string; expertise: string;
    report: { title: string; steps: { name: string; line: string }[]; note: string };
    library: { title: string; text: string; ask: string; note: string };
    papers: { scenes: [string, string, string]; read: string; note: string };
    projects: Record<'google' | 'counts' | 'beersheva', { text: string; hint: string }>; again: string;
    day: { title: string; text: string; alt: string; note: string };
    talks: { title: string; text: string; map: string; km: string; from: string; note: string };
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
        papers: { scenes: ['A charge ring rises around the centre, and traffic inside it falls.', 'The network splits into clusters that run side by side.', 'Fewer people are simulated, and each stands for more of the city.'], read: 'Read the paper', note: 'The network and its 08:00 traffic come from my Jerusalem model. The changes illustrate each method; they are not results from the papers.' },
        library: { title: 'Every answer shows its page.', text: 'A knowledge base I built over the Ministry of Transport’s planning guidelines. Each tower is a document, and each sheet is one of its 5,971 pages. Ask a question, and the answer arrives with the pages it came from.', ask: 'Show an answer', note: 'Tower heights are the real page counts. The pages that light up are an example.' },
        projects: {
            google: { text: 'Every street checked against a real driving route. In the Tel Aviv area, 4,145 links matched and 114 were rejected.', hint: 'Move across the map to run the check.' },
            counts: { text: 'The higher the wall, the more shortest routes depend on that road. Pins mark the roads chosen for counting around Haifa.', hint: 'Drag to turn it.' },
            beersheva: { text: '22 report tables, rebuilt from raw model output and laid over the official ones. Whatever doesn’t match stays in the air.', hint: 'Drag to turn it. The flagged cells are an example.' },
        },
        again: 'Drive it again',
        day: { title: 'A day in the city, as an object.', text: 'Every wall is a road. Its height is the traffic on it. At 07:45 the whole city stands up.', alt: 'Architectural model of Jerusalem’s roads rising and falling with traffic over 24 hours', note: 'Rendered from the same simulation: both directions of each road combined, unexpanded counts.' },
        talks: { title: 'Every line starts in Tel Aviv.', text: 'Conferences, workshops and research visits, at their true direction from home.', map: 'Map of conference and research cities centred on Tel Aviv', km: 'km', from: 'from Tel Aviv', note: 'Azimuthal map centred on Tel Aviv. Distances are compressed toward the edge so Europe stays readable.' },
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
        papers: { scenes: ['טבעת אגרה עולה סביב המרכז, והתנועה בתוכה יורדת.', 'הרשת מתחלקת לאשכולות שרצים במקביל.', 'מדמים פחות אנשים, וכל אחד מייצג חלק גדול יותר מהעיר.'], read: 'למאמר', note: 'הרשת והתנועה בשעה 08:00 לקוחות ממודל ירושלים שלי. השינויים ממחישים את השיטה של כל מאמר, ואינם תוצאות מתוכו.' },
        library: { title: 'כל תשובה מראה את העמוד שלה.', text: 'מאגר ידע שבניתי על הנחיות התכנון של משרד התחבורה. כל מגדל הוא מסמך, וכל דף הוא אחד מ־5,971 העמודים. שואלים שאלה, והתשובה מגיעה עם העמודים שמהם נלקחה.', ask: 'הצגת תשובה', note: 'גובה המגדלים הוא מספר העמודים האמיתי. העמודים שנדלקים הם דוגמה.' },
        projects: {
            google: { text: 'כל רחוב נבדק מול מסלול נסיעה אמיתי. באזור תל אביב הותאמו 4,145 מקטעים ו־114 נדחו.', hint: 'הזיזו את העכבר על המפה כדי להריץ את הבדיקה.' },
            counts: { text: 'ככל שהקיר גבוה יותר, כך יותר מסלולים קצרים תלויים בדרך הזאת. הסיכות מסמנות את הדרכים שנבחרו לספירה סביב חיפה.', hint: 'גררו כדי לסובב.' },
            beersheva: { text: '22 טבלאות דוח שוחזרו מפלט גולמי של המודל והונחו על הטבלאות הרשמיות. מה שלא תואם נשאר באוויר.', hint: 'גררו כדי לסובב. התאים המסומנים הם דוגמה.' },
        },
        again: 'עוד סיבוב',
        day: { title: 'יום אחד בעיר, כחפץ.', text: 'כל קיר הוא דרך. הגובה הוא התנועה שעליה. ב־07:45 כל העיר נעמדת.', alt: 'מודל אדריכלי של דרכי ירושלים שעולה ויורד עם התנועה לאורך 24 שעות', note: 'עובד מאותה סימולציה: שני כיווני הנסיעה מאוחדים, ספירות לא מנופחות.' },
        talks: { title: 'כל קו מתחיל בתל אביב.', text: 'כנסים, סדנאות וביקורי מחקר, בכיוון האמיתי שלהם מהבית.', map: 'מפת ערי הכנסים והמחקר, שמרכזה תל אביב', km: 'ק״מ', from: 'מתל אביב', note: 'מפה אזימוטלית שמרכזה תל אביב. המרחקים נדחסים לקראת השוליים כדי שאירופה תישאר קריאה.' },
    },
};

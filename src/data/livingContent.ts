// Copy that exists only in the "living city" home page. Everything else still comes from siteContent.ts.
import { Language } from './translations';

export interface LivingContent {
    hero: [string, string]; role: string; clockUnit: string; timeline: string; play: string; pause: string; roadCount: string;
    source: string; stillAlt: string;
    questionHint: string; partners: string;
    acts: { place: string; note: string }[]; times: string; expertise: string;
    report: { title: string; intro: string; steps: { name: string; hand: string; ai: string }[]; hand: string; ai: string; note: string; chart: string };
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
            title: 'From survey forms to a planning report', intro: 'What an AI-assisted workflow changes, shown with 96 real numbers: every quarter hour of the Jerusalem day.',
            hand: 'By hand', ai: 'With AI', note: 'Illustration. The forms and the three flagged values are examples; the 96 numbers are the simulation’s own totals.', chart: 'Ninety-six values moving from scattered forms to a finished daily traffic chart',
            steps: [
                { name: 'Collect', hand: 'Open each field sheet.', ai: 'Index the source files.' },
                { name: 'Extract', hand: 'Copy counts into a table.', ai: 'Read counts and retain source references.' },
                { name: 'Organize', hand: 'Group records by station and hour.', ai: 'Match station names and standardize times.' },
                { name: 'Validate', hand: 'Check totals against the originals.', ai: 'Flag discrepancies for human review.' },
                { name: 'Report', hand: 'Build the charts and write the summary.', ai: 'Draft charts and a report for approval.' },
            ],
        },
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
            title: 'מטופסי הסקר לדוח תכנון', intro: 'מה משתנה בתהליך עבודה בסיוע AI, דרך 96 מספרים אמיתיים: כל רבע שעה ביממה הירושלמית.',
            hand: 'ידני', ai: 'בסיוע AI', note: 'המחשה. הטפסים ושלושת הערכים המסומנים הם דוגמה; 96 המספרים הם הסיכומים של הסימולציה עצמה.', chart: 'תשעים ושישה ערכים שעוברים מטפסים מפוזרים לתרשים תנועה יומי',
            steps: [
                { name: 'איסוף', hand: 'פותחים כל טופס שטח.', ai: 'יוצרים אינדקס של קובצי המקור.' },
                { name: 'חילוץ', hand: 'מעתיקים את הספירות לטבלה.', ai: 'מחלצים ספירות ושומרים הפניה למקור.' },
                { name: 'ארגון', hand: 'מקבצים לפי תחנה ושעה.', ai: 'מתאימים שמות תחנות ומאחדים שעות.' },
                { name: 'בקרה', hand: 'משווים את הסכומים לטפסי המקור.', ai: 'מסמנים חריגות לבדיקה אנושית.' },
                { name: 'דיווח', hand: 'מכינים תרשימים וכותבים סיכום.', ai: 'מכינים טיוטת דוח ותרשימים לאישור.' },
            ],
        },
        day: { title: 'יום אחד בעיר, כחפץ.', text: 'כל קיר הוא דרך. הגובה הוא התנועה שעליה. ב־07:45 כל העיר נעמדת.', alt: 'מודל אדריכלי של דרכי ירושלים שעולה ויורד עם התנועה לאורך 24 שעות', note: 'עובד מאותה סימולציה: שני כיווני הנסיעה מאוחדים, ספירות לא מנופחות.' },
        talks: { title: 'כל קו מתחיל בתל אביב.', text: 'כנסים, סדנאות וביקורי מחקר, בכיוון האמיתי שלהם מהבית.', map: 'מפת ערי הכנסים והמחקר, שמרכזה תל אביב', km: 'ק״מ', from: 'מתל אביב', note: 'מפה אזימוטלית שמרכזה תל אביב. המרחקים נדחסים לקראת השוליים כדי שאירופה תישאר קריאה.' },
    },
};

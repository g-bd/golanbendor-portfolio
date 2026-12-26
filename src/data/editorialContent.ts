import type { Language } from './translations';
import type { ProjectSlug } from './siteLinks';

type Section = { title: string; text: string };
type Story = { title: string; intro: string; sections: Section[] };
export const editorialWords = {
  en: { notes: 'Field notes', intro: 'Short explanations of the methods behind the work.', read: 'Read the overview', context: 'In plain language', related: 'Explore the project', about: 'Field notes by Dr. Golan Ben-Dor: what MATSim models, where to count traffic, and how to build validation into an AI-assisted workflow.', research: 'All research', sources: 'Sources & further reading', thesis: 'The doctoral thesis (PDF)' },
  he: { notes: 'מבט מהשטח', intro: 'הסברים קצרים על השיטות שמאחורי העבודה.', read: 'לסקירת המחקר', context: 'במילים פשוטות', related: 'לפרויקט המלא', about: 'מבט מהשטח מאת ד״ר גולן בן־דור: מה MATSim מדמה, איפה כדאי לספור תנועה, ואיך מכניסים בקרה לתהליכי עבודה עם AI.', research: 'לכל המחקרים', sources: 'מקורות וקריאה נוספת', thesis: 'עבודת הדוקטורט (PDF)' },
};

export const researchStories: { slug: string; doi: string; project?: ProjectSlug; thesis?: boolean; copy: Record<Language, Story> }[] = [
  { slug: 'jerusalem-congestion-pricing', doi: '10.1016/j.tra.2024.104061', project: 'jerusalem', thesis: true, copy: {
    en: { title: 'Testing congestion pricing in Jerusalem', intro: 'How can a city compare congestion charges and parking prices before changing policy?', sections: [
      { title: 'The question', text: 'A transport policy changes the choices available to individual travelers. This study examines monetary disincentives to car use in Jerusalem, including their interaction with shared automated cars and public transport.' },
      { title: 'The approach', text: 'Agent-based simulation compares travel choices across policy scenarios. The model represents individual daily journeys, allowing the analysis to connect a pricing decision with changes in how people travel.' },
      { title: 'How to read the result', text: 'In the study scenario, a daily charge of about €10 reduced car arrivals by roughly 25%. This is a modeled result under the study’s assumptions. It is useful evidence for comparing options, rather than a measured change after a policy was implemented.' },
      { title: "The model behind it", text: "The Jerusalem model described in my doctoral thesis has about 450,000 simulated people, standing for 30% of the metropolitan population, and 336 transit lines. It was calibrated against traffic counts from 2017 to 2020, which raised the fit from an R² of 0.67 to 0.83. Light rail boardings were kept out of the calibration and used as a separate test." },
      { title: "An entry charge and a parking price do different things", text: "In the thesis runs, an entry charge lowered the number of cars arriving, but those who came still stayed about 2 hours and 15 minutes. A parking price of €5 an hour lowered arrivals and also cut the average stay to about 1 hour and 15 minutes. An entry charge weighs most on short visits, and a parking price on long ones." },
      { title: "Where higher prices stop helping", text: "The effect was strong up to a total payment of about €8 to €10 per visit, and then faded: revenue kept growing while congestion hardly changed. The two tools can also be combined, for example €4 to €5 to enter and €4 to €5 for each hour of parking." },
      { title: "What the model does not show", text: "All travellers in the model have the same income, so it cannot say who would find the charge hardest to pay. It also treats work and shopping trips alike, although in reality people give up one more easily than the other. Both matter when a real policy is designed." },
    ] },
    he: { title: 'בחינת אגרת גודש בירושלים', intro: 'איך משווים אגרות גודש ומחירי חניה לפני שמשנים מדיניות?', sections: [
      { title: 'השאלה', text: 'מדיניות תחבורה משנה את האפשרויות שעומדות בפני כל נוסע. המחקר בוחן תמריצים כספיים להפחתת השימוש ברכב בירושלים, לצד ההשפעות של רכבים אוטונומיים משותפים ותחבורה ציבורית.' },
      { title: 'הגישה', text: 'סימולציה מבוססת סוכנים משווה בחירות נסיעה בין תרחישי מדיניות. המודל מייצג מסעות יומיים של נוסעים בודדים ומקשר בין החלטת תמחור לשינוי באופן שבו אנשים נוסעים.' },
      { title: 'איך לקרוא את התוצאה', text: 'בתרחיש המחקר, אגרה יומית של כ־10 אירו הפחיתה את מספר ההגעות ברכב בכ־25%. זו תוצאה של מודל, תחת הנחות המחקר. היא מספקת בסיס להשוואת חלופות, ואינה שינוי שנמדד לאחר יישום המדיניות בפועל.' },
      { title: "המודל שמאחורי התוצאה", text: "במודל ירושלים שמתואר בעבודת הדוקטורט שלי יש כ־450,000 אנשים מדומים, שמייצגים 30% מאוכלוסיית המטרופולין, ו־336 קווי תחבורה ציבורית. הוא כויל לפי ספירות תנועה מהשנים 2017 עד 2020, וההתאמה עלתה מ־R² של 0.67 ל־0.83. נתוני העליות לרכבת הקלה נשארו מחוץ לכיול ושימשו כמבחן נפרד." },
      { title: "אגרת כניסה ומחיר חניה עושים דברים שונים", text: "בהרצות של הדוקטורט, אגרת כניסה הורידה את מספר המכוניות שמגיעות, אבל מי שהגיע עדיין נשאר בערך שעתיים ורבע. מחיר חניה של 5 אירו לשעה הוריד את מספר ההגעות וגם קיצר את השהייה הממוצעת לכשעה ורבע. אגרת כניסה מכבידה בעיקר על ביקורים קצרים, ומחיר חניה על ביקורים ארוכים." },
      { title: "איפה מחיר גבוה יותר מפסיק לעזור", text: "ההשפעה הייתה חזקה עד תשלום כולל של 8 עד 10 אירו לביקור, ואז דעכה: ההכנסות המשיכו לגדול, והגודש כמעט לא השתנה. אפשר גם לשלב בין הכלים, למשל 4 עד 5 אירו בכניסה ועוד 4 עד 5 אירו לכל שעת חניה." },
      { title: "מה המודל לא מראה", text: "לכל הנוסעים במודל יש אותה הכנסה, ולכן הוא לא יכול לומר למי יהיה הכי קשה לשלם. הוא גם מתייחס באותה צורה לנסיעה לעבודה ולנסיעה לקניות, אף שבמציאות קל יותר לוותר על אחת מהן. שני הדברים חשובים כשמתכננים מדיניות אמיתית." },
    ] },
  } },
  { slug: 'patric-parallel-simulation', doi: '10.1016/j.simpat.2023.102775', copy: {
    en: { title: 'Running transport simulations at scale', intro: 'PATRIC explores a parallel simulation framework based on traffic clustering.', sections: [
      { title: 'The question', text: 'Large transport simulations require substantial computing resources. As models grow, the challenge is to distribute the work while maintaining a useful representation of the transport system.' },
      { title: 'The contribution', text: 'This collaborative paper presents PATRIC, a high-performance parallel urban transport simulation framework based on traffic clustering. It addresses the computational side of running large simulation models.' },
      { title: 'Why it matters', text: 'Computational capacity affects which scenarios a research team can examine. The publication provides the technical framework and evaluation; the publisher’s version is the reference for its benchmarks and implementation details.' },
    ] },
    he: { title: 'להריץ סימולציות תחבורה בקנה מידה גדול', intro: 'PATRIC בוחנת מסגרת לסימולציה מקבילית המבוססת על קיבוץ תנועה.', sections: [
      { title: 'השאלה', text: 'סימולציות תחבורה גדולות דורשות משאבי מחשוב משמעותיים. ככל שהמודל גדל, האתגר הוא לחלק את עבודת החישוב תוך שמירה על ייצוג שימושי של מערכת התחבורה.' },
      { title: 'התרומה', text: 'המאמר המשותף מציג את PATRIC: מסגרת לסימולציית תחבורה עירונית מקבילית בביצועים גבוהים, המבוססת על קיבוץ תנועה. הוא עוסק בצד החישובי של הרצת מודלים גדולים.' },
      { title: 'למה זה חשוב', text: 'יכולת החישוב משפיעה על התרחישים שצוות מחקר יכול לבחון. הפרסום מציג את המסגרת הטכנית ואת הערכתה; הגרסה באתר המוציא לאור היא המקור למדדי הביצוע ולפרטי המימוש.' },
    ] },
  } },
  { slug: 'population-downscaling', doi: '10.1016/j.simpat.2020.102233', thesis: true, copy: {
    en: { title: 'How much of a population does a simulation need?', intro: 'A review and case study of population downscaling in multi-agent transport simulation.', sections: [
      { title: 'The question', text: 'Simulating a sample of a population can reduce computing requirements. The practical question is how that choice changes the behavior and results of the model.' },
      { title: 'The approach', text: 'The paper combines a review of population downscaling with a case study. It examines the trade-off between a smaller simulated population and the representation of the transport system.' },
      { title: 'The practical takeaway', text: 'Population sample size is a modeling decision that needs validation for the intended analysis. The paper is a starting point for examining that choice; a sample that works for one model should be checked before it is reused in another.' },
      { title: "The experiment", text: "The doctoral study behind the paper used the Sioux Falls test network with 168,220 simulated travellers as the full population. The same day was then simulated with smaller and smaller samples, down to 1%, and each version was repeated ten times with a different random start." },
      { title: "How far down is safe", text: "Down to about 20% to 25% of the population, the average results stayed within 10% of the full model and the pattern of congestion held. Samples of 10% to 15%, which are common in practice, gave a larger error that may still be acceptable. Below 10%, the results became risky." },
      { title: "Run it more than once", text: "A smaller sample also makes each run less stable, so a single run can mislead. Repeating a scenario shows how much of the difference is chance. In this study ten repetitions were enough." },
      { title: "Where it may not hold", text: "The experiment covered car traffic on one network. Buses that share the road with cars, and shared fleets whose size must shrink together with the population, need a check of their own." },
    ] },
    he: { title: 'כמה מהאוכלוסייה צריך להכניס לסימולציה?', intro: 'סקירה ומקרה בוחן של הקטנת אוכלוסייה בסימולציות תחבורה מרובות סוכנים.', sections: [
      { title: 'השאלה', text: 'סימולציה של מדגם מהאוכלוסייה יכולה לצמצם את דרישות המחשוב. השאלה המעשית היא כיצד הבחירה הזו משפיעה על התנהגות המודל ועל תוצאותיו.' },
      { title: 'הגישה', text: 'המאמר משלב סקירה של הקטנת אוכלוסייה עם מקרה בוחן. הוא בוחן את הפשרה בין אוכלוסייה מדומה קטנה יותר לבין ייצוג מערכת התחבורה.' },
      { title: 'המשמעות המעשית', text: 'גודל מדגם האוכלוסייה הוא החלטת מידול שדורשת תיקוף בהתאם למטרת הניתוח. המאמר הוא נקודת מוצא לבחינת ההחלטה; מדגם שמתאים למודל אחד צריך להיבדק לפני שמשתמשים בו במודל אחר.' },
      { title: "הניסוי", text: "מחקר הדוקטורט שמאחורי המאמר השתמש ברשת המבחן סו פולס, עם 168,220 נוסעים מדומים כאוכלוסייה המלאה. אותו יום נבדק שוב עם מדגמים הולכים וקטנים, עד 1%, וכל גרסה רצה עשר פעמים מנקודת פתיחה אקראית אחרת." },
      { title: "עד כמה אפשר לרדת", text: "עד כ־20% עד 25% מהאוכלוסייה, התוצאות הממוצעות נשארו בטווח של 10% מהמודל המלא ותמונת הגודש נשמרה. מדגמים של 10% עד 15%, שנפוצים בפועל, נתנו שגיאה גדולה יותר שעדיין יכולה להיות סבירה. מתחת ל־10% התוצאות כבר מסוכנות לשימוש." },
      { title: "להריץ יותר מפעם אחת", text: "מדגם קטן גם הופך כל ריצה לפחות יציבה, ולכן ריצה בודדת יכולה להטעות. חזרה על אותו תרחיש מראה כמה מההבדל הוא מקרי. במחקר הזה עשר חזרות הספיקו." },
      { title: "איפה זה אולי לא יעבוד", text: "הניסוי עסק בתנועת מכוניות ברשת אחת. אוטובוסים שחולקים את הדרך עם מכוניות, וצי משותף שגודלו צריך לקטון יחד עם האוכלוסייה, דורשים בדיקה משלהם." },
    ] },
  } },
  { slug: 'shared-automated-fleet', doi: '10.1016/j.procs.2019.04.121', copy: {
    en: { title: 'Replacing every private car in Tel Aviv', intro: 'How many shared, self-driving cars would the metropolitan area need if nobody drove their own?', sections: [
      { title: 'The question', text: 'A shared fleet is only useful if a car arrives when it is needed. This study looks for the smallest fleet of four-seat automated cars that can serve the Tel Aviv metropolitan area door to door, with people travelling the same way sharing the ride.' },
      { title: 'The approach', text: 'A MATSim model of the area, with 330,174 simulated travellers standing for a tenth of the population, was calibrated against 187 traffic counts. Every vehicle inside the area was then replaced by the shared fleet. Fleets of 50,000 to 150,000 cars were compared, with a wait of up to 12 minutes and a detour of up to one and a half times the direct trip.' },
      { title: 'What came out', text: 'With 100,000 cars, 1.66% of requests were turned down, against 6% with 50,000. Larger fleets barely improved the service. Cars carried about two people on average, compared with 1.1 today. Trips between the core and the outskirts were the hardest to serve, with more than one in five refused.' },
      { title: 'How to read it', text: 'This is a thought experiment about a city with no private cars or public transport inside it, not a forecast. It shows what fleet size and shared rides can and cannot do. The total distance driven stays close to today’s, so a smaller fleet does not empty the roads.' },
    ] },
    he: { title: 'להחליף את כל הרכבים הפרטיים בתל אביב', intro: 'כמה מכוניות אוטונומיות משותפות יידרשו למטרופולין אם אף אחד לא ינהג ברכב שלו?', sections: [
      { title: 'השאלה', text: 'צי משותף מועיל רק אם הרכב מגיע כשצריך אותו. המחקר מחפש את הצי הקטן ביותר של מכוניות אוטונומיות בנות ארבעה מושבים שיכול לשרת את מטרופולין תל אביב מדלת לדלת, כשאנשים שנוסעים באותו כיוון חולקים נסיעה.' },
      { title: 'הגישה', text: 'מודל MATSim של האזור, עם 330,174 נוסעים מדומים שמייצגים עשירית מהאוכלוסייה, כויל מול 187 ספירות תנועה. לאחר מכן הוחלפו כל כלי הרכב בתוך האזור בצי המשותף. הושוו ציים של 50,000 עד 150,000 מכוניות, עם המתנה של עד 12 דקות ומסלול ארוך עד פי אחד וחצי מהנסיעה הישירה.' },
      { title: 'מה התקבל', text: 'עם 100,000 מכוניות נדחו 1.66% מהבקשות, לעומת 6% עם 50,000. צי גדול יותר כמעט לא שיפר את השירות. בכל רכב נסעו בממוצע כשני אנשים, לעומת 1.1 היום. הנסיעות בין הגלעין לשוליים היו הקשות ביותר לשירות, ויותר מאחת מכל חמש נדחתה.' },
      { title: 'איך לקרוא את זה', text: 'זהו ניסוי מחשבתי על עיר בלי רכב פרטי ובלי תחבורה ציבורית בתוכה, ולא תחזית. הוא מראה מה גודל הצי והנסיעה המשותפת יכולים לעשות, ומה לא. הנסועה הכוללת נשארת קרובה לזו של היום, ולכן צי קטן יותר לא מרוקן את הכבישים.' },
    ] },
  } },
  { slug: 'dedicated-bus-lanes', doi: '10.1016/j.procs.2018.04.071', copy: {
    en: { title: 'What a bus lane does to a city', intro: 'Add a lane for buses, or take one from the cars? The two choices lead to different cities.', sections: [
      { title: 'The question', text: 'A bus in mixed traffic is stuck with everyone else. A dedicated lane frees it, but the lane has to come from somewhere. This study compares three versions of the same road network: no bus lanes, bus lanes added beside the road, and existing lanes converted.' },
      { title: 'The approach', text: 'The comparison runs in MATSim on Sioux Falls, a small network that transport researchers use to test ideas, with 84,440 travellers. It was repeated with the population doubled, to see what happens when roads are full. Travellers can change route, departure time and mode from one iteration to the next.' },
      { title: 'What came out', text: 'With the doubled population, a bus needed about 45 minutes from end to end at peak hours without a lane, and about 12 with one. The share of trips by car fell from 58% to 49% when lanes were added, and to 35% when they were converted. The average car trip changed from 19 minutes to 18 with added lanes and to 24 with converted ones.' },
      { title: 'How to read it', text: 'Converting a lane moves more people to the bus, and makes driving slower. Adding one helps both, but needs room that a real street may not have. Sioux Falls is a test network, so the direction of the change matters more than the exact numbers.' },
    ] },
    he: { title: 'מה נתיב לאוטובוסים עושה לעיר', intro: 'להוסיף נתיב לאוטובוסים, או לקחת אחד מהמכוניות? שתי הבחירות מובילות לערים שונות.', sections: [
      { title: 'השאלה', text: 'אוטובוס בתנועה מעורבת עומד בפקק עם כולם. נתיב ייעודי משחרר אותו, אבל הנתיב צריך לבוא ממקום כלשהו. המחקר משווה שלוש גרסאות של אותה רשת דרכים: בלי נתיבים לאוטובוסים, עם נתיבים שנוספו לצד הדרך, ועם נתיבים קיימים שהוסבו.' },
      { title: 'הגישה', text: 'ההשוואה רצה ב־MATSim על סו פולס, רשת קטנה שחוקרי תחבורה משתמשים בה לבחינת רעיונות, עם 84,440 נוסעים. היא נערכה שוב עם אוכלוסייה כפולה, כדי לראות מה קורה כשהדרכים מלאות. הנוסעים יכולים לשנות מסלול, שעת יציאה ואמצעי נסיעה מסבב לסבב.' },
      { title: 'מה התקבל', text: 'עם אוכלוסייה כפולה, אוטובוס נזקק לכ־45 דקות מקצה לקצה בשעות השיא בלי נתיב, ולכ־12 דקות עם נתיב. חלקן של הנסיעות ברכב ירד מ־58% ל־49% כשנוספו נתיבים, ול־35% כשהוסבו נתיבים קיימים. הנסיעה הממוצעת ברכב השתנתה מ־19 דקות ל־18 עם נתיבים נוספים, ול־24 עם נתיבים שהוסבו.' },
      { title: 'איך לקרוא את זה', text: 'הסבת נתיב מעבירה יותר אנשים לאוטובוס, ומאטה את הנסיעה ברכב. הוספת נתיב עוזרת לשניהם, אבל דורשת מקום שלא תמיד קיים ברחוב אמיתי. סו פולס היא רשת מבחן, ולכן כיוון השינוי חשוב יותר מהמספרים המדויקים.' },
    ] },
  } },
];

export const fieldNotes: { slug: string; project: ProjectSlug; source?: string; thesis?: boolean; copy: Record<Language, Story> }[] = [
  { slug: 'what-matsim-models', project: 'jerusalem', thesis: true, source: 'https://www.matsim.org/docs/', copy: {
    en: { title: 'What MATSim actually models', intro: 'Start with a person’s day, then watch the network emerge.', sections: [
      { title: 'A day, not just a trip', text: 'MATSim is an open-source framework for agent-based transport simulation. Travel demand is described through daily plans: activities, journeys and the choices connecting them. The simulation executes those plans on a shared transport network.' },
      { title: 'Choices meet constraints', text: 'Travelers share road capacity and transport services. A plan that looks attractive in isolation may perform differently when many other people make similar choices. Scoring and replanning allow agents to adapt their plans over successive iterations.' },
      { title: 'Ask a comparative question', text: 'For a policy study, a useful question is what changes between a baseline and an alternative. The Jerusalem project applies this way of thinking to congestion charges and parking prices. Assumptions about demand and behavior remain part of how the results should be interpreted.' },
      { title: "What goes in", text: "A model needs a road network with capacities, a transit timetable, a population with daily plans, and places for work, study and shopping. In Jerusalem that meant 9,000 road links, 336 transit lines with 2,637 stops, and more than 106,000 places where an activity can happen. The plans were built from a travel survey and spread between buildings by their size and use." },
      { title: "How the day settles", text: "The first run is usually chaotic, because everyone chooses without knowing about the others. After each run people score their day, and some of them try a different route, time or way of travelling. After hundreds of rounds the scores stop improving. Only then are the results worth reading." },
      { title: "How to know it is right", text: "Compare the baseline with things that were measured: traffic counts, the share of trips by car, bus and foot, and boardings. Keep one source out of the calibration, so that something is left to test against. If the baseline does not look like today, a scenario built on it will not tell you much." },
      { title: "When to choose another tool", text: "For one junction, a signal plan or a queue on a ramp, a microscopic traffic model shows more detail. For a quick regional estimate, a classic four-step model may be enough. MATSim is useful when people are expected to change what they do: because of a price, a new line or a lane that is taken away." },
    ] },
    he: { title: 'מה MATSim בעצם מדמה?', intro: 'מתחילים ביום של אדם אחד, ובוחנים איך נוצרת התנועה ברשת.', sections: [
      { title: 'יום שלם, ולא רק נסיעה', text: 'MATSim היא מסגרת קוד פתוח לסימולציית תחבורה מבוססת סוכנים. הביקוש לנסיעות מתואר באמצעות תכניות יומיות: פעילויות, נסיעות והבחירות שמחברות ביניהן. הסימולציה מבצעת את התכניות על רשת תחבורה משותפת.' },
      { title: 'בחירות פוגשות אילוצים', text: 'הנוסעים חולקים קיבולת כביש ושירותי תחבורה. תכנית שנראית טובה בפני עצמה עשויה לעבוד אחרת כשאנשים רבים בוחרים באופן דומה. ניקוד ותכנון מחדש מאפשרים לסוכנים להתאים את תכניותיהם לאורך סבבי הסימולציה.' },
      { title: 'לשאול שאלה השוואתית', text: 'במחקר מדיניות, שאלה שימושית היא מה משתנה בין תרחיש בסיס לחלופה. הפרויקט בירושלים מיישם את הגישה הזו על אגרות גודש ומחירי חניה. ההנחות על הביקוש ועל ההתנהגות הן חלק מפרשנות התוצאות.' },
      { title: "מה נכנס פנימה", text: "מודל צריך רשת דרכים עם קיבולות, לוחות זמנים של תחבורה ציבורית, אוכלוסייה עם תכניות יומיות, ומקומות לעבודה, ללימודים ולקניות. בירושלים אלה היו 9,000 מקטעי דרך, 336 קווי תחבורה ציבורית עם 2,637 תחנות, ויותר מ־106,000 מקומות שאפשר לעשות בהם משהו. התכניות נבנו מסקר הרגלי נסיעה ופוזרו בין הבניינים לפי הגודל והשימוש שלהם." },
      { title: "איך היום מתייצב", text: "הריצה הראשונה בדרך כלל כאוטית, כי כל אחד בוחר בלי לדעת על האחרים. אחרי כל ריצה אנשים נותנים ציון ליום שלהם, וחלקם מנסים מסלול, שעה או אמצעי נסיעה אחרים. אחרי מאות סבבים הציונים מפסיקים להשתפר. רק אז כדאי לקרוא את התוצאות." },
      { title: "איך יודעים שזה נכון", text: "משווים את תרחיש הבסיס לדברים שנמדדו: ספירות תנועה, חלקן של הנסיעות ברכב, באוטובוס וברגל, ומספר העולים לתחבורה הציבורית. מקור אחד משאירים מחוץ לכיול, כדי שיישאר מול מה לבחון. אם הבסיס לא דומה למצב היום, תרחיש שנבנה עליו לא ילמד הרבה." },
      { title: "מתי לבחור כלי אחר", text: "לצומת אחד, לתכנית רמזורים או לתור ברמפה, מודל תנועה מיקרוסקופי מראה יותר פרטים. לאומדן אזורי מהיר, מודל ארבעת השלבים הקלאסי יכול להספיק. MATSim מועיל כשמצפים שאנשים ישנו את מה שהם עושים: בגלל מחיר, קו חדש או נתיב שנלקח." },
    ] },
  } },
  { slug: 'where-to-count-traffic', project: 'counts', copy: {
    en: { title: 'Where should we count traffic?', intro: 'A limited survey budget makes the choice of locations part of the analysis.', sections: [
      { title: 'Start with the decision', text: 'Traffic counts help check and calibrate a transport model. Choosing locations only because they are convenient can leave parts of the network poorly represented. The count-location project starts with the structure of the network and the areas the survey needs to cover.' },
      { title: 'Find useful connections', text: 'The workflow scores links using betweenness centrality: how frequently shortest paths pass through a link. Paths use travel-time weights, with trip-distance constraints by road class. Eligibility rules identify suitable count locations; centrality describes network structure rather than observed traffic.' },
      { title: 'Keep the spatial balance', text: 'Selection happens within traffic analysis zones, so the result is spread across the metropolis. In this project, the configurable target is the top 20% of eligible metropolitan links by centrality in each zone. The interactive project maps show the selected links and their context.' },
      { title: "Two kinds of survey lines", text: "Single points show what happens on one road. To check a whole model, counts are also arranged along lines. A cordon is a closed ring around a city or a region. A screenline cuts across it, often along a river, a railway or a highway. Every road that crosses the line gets a station, so the total that passes can be compared with the model." },
      { title: "Rules that keep counts comparable", text: "Traffic changes with the season, the day and the school holidays. In the plan for the 2026 national survey, all the lines of one region are counted within two months, and each line within one or two days. Without that, the number of cars going in and coming out cannot be checked against each other." },
      { title: "Agree on one map", text: "The national plan has 28 lines and 355 stations, and three authorities carry it out. All of them worked on the same map file. Each one reviewed its area, moved or confirmed stations, and the agreed version became the plan for the field." },
      { title: "Before you order a survey", text: "Write down what the counts are for, which vehicle classes you need, and which hours. Mark the roads where equipment cannot be placed. Decide in advance what makes a count invalid and what happens then. These decisions cost little on paper and a lot after the fieldwork." },
    ] },
    he: { title: 'איפה כדאי לספור תנועה?', intro: 'כשתקציב הסקר מוגבל, בחירת המיקומים היא חלק מהניתוח.', sections: [
      { title: 'מתחילים בהחלטה', text: 'ספירות תנועה מסייעות לבדוק ולכייל מודל תחבורה. בחירת מיקומים רק משום שהם נוחים עלולה להשאיר חלקים מהרשת ללא ייצוג מספק. פרויקט בחירת נקודות הספירה מתחיל במבנה הרשת ובאזורים שהסקר צריך לכסות.' },
      { title: 'מזהים חיבורים חשובים', text: 'התהליך מדרג מקטעים באמצעות מרכזיות ביניים: באיזו תדירות מסלולים קצרים עוברים במקטע. המסלולים משוקללים לפי זמן נסיעה, עם מגבלות על מרחק הנסיעה לפי סיווג הדרך. כללי כשירות מזהים מיקומים המתאימים לספירה; המרכזיות מתארת את מבנה הרשת ולא נפח תנועה שנמדד.' },
      { title: 'שומרים על איזון מרחבי', text: 'הבחירה נעשית בתוך אזורי ניתוח תנועה, כך שהתוצאה פרוסה ברחבי המטרופולין. בפרויקט הזה, יעד הבחירה הניתן להגדרה הוא 20% מהמקטעים המטרופוליניים המתאימים בכל אזור, לפי מרכזיותם. מפות הפרויקט האינטראקטיביות מציגות את המקטעים שנבחרו ואת סביבתם.' },
      { title: "שני סוגים של קווי סקר", text: "נקודה בודדת מראה מה קורה בדרך אחת. כדי לבדוק מודל שלם מסדרים ספירות גם לאורך קווים. חגורה, או קורדון, היא טבעת סגורה סביב עיר או אזור. קו חיץ חוצה אותו, הרבה פעמים לאורך נחל, מסילה או כביש מהיר. כל דרך שחוצה את הקו מקבלת תחנה, וכך אפשר להשוות למודל את סך התנועה שעוברת." },
      { title: "כללים שמאפשרים להשוות", text: "התנועה משתנה עם העונה, היום וחופשות בתי הספר. בתכנית של הסקר הארצי לשנת 2026 כל הקווים של אזור אחד נספרים בתוך חודשיים, וכל קו בתוך יום או יומיים. בלי זה אי אפשר לבדוק את מספר הנכנסים מול מספר היוצאים." },
      { title: "להסכים על מפה אחת", text: "בתכנית הארצית יש 28 קווים ו־355 תחנות, ושלושה גופים מבצעים אותה. כולם עבדו על אותו קובץ מפה. כל גוף עבר על האזור שלו, הזיז תחנות או אישר אותן, והגרסה המוסכמת הפכה לתכנית העבודה בשטח." },
      { title: "לפני שמזמינים סקר", text: "כותבים למה הספירות נחוצות, אילו סוגי כלי רכב צריך ובאילו שעות. מסמנים דרכים שאי אפשר להציב בהן ציוד. מחליטים מראש מה פוסל ספירה, ומה עושים אז. ההחלטות האלה עולות מעט על הנייר, והרבה אחרי העבודה בשטח." },
    ] },
  } },
  { slug: 'validation-before-automation', project: 'beersheva', copy: {
    en: { title: 'Put validation inside the workflow', intro: 'A faster report is useful when its numbers can be checked.', sections: [
      { title: 'Make the target explicit', text: 'In the Beer Sheva model-report project, the specification defines how each table should be calculated. The workflow reconstructs those tables from raw model outputs, giving the review a concrete reference rather than relying on how a report looks.' },
      { title: 'Show the difference', text: 'The reconstructed tables are compared with the official target. Missing rows, extra rows and values outside tolerance become visible differences. An analyst can inspect a specific table and time period, then trace individual discrepancies.' },
      { title: 'Make it repeatable', text: 'The deliverable includes inputs, scripts, an interface and documentation so the customer can run the checks independently. This is a useful principle for AI-assisted work too: define the expected output, expose uncertainty and give the reviewer a clear way to verify the result.' },
      { title: "Start from a known answer", text: "Before an AI tool touches new material, give it a case you have already solved by hand. If it cannot reach the answer you know, you have learned that cheaply. Keep that example, and run it again whenever the tool or the instructions change." },
      { title: "Keep the source beside the value", text: "A number that arrives alone has to be taken on trust. A number that arrives with its file, page and row can be checked in seconds. The knowledge base on this site works the same way: every answer about the planning guidelines shows the page it came from." },
      { title: "Let the tool say it is not sure", text: "Ask for a list of what was unclear, missing or contradictory, next to the result. In the road network project, streets that did not match a real driving route were sent to a person instead of being corrected quietly. An empty list is also information, and worth a second look." },
      { title: "Decide who signs", text: "Some checks can run by themselves: totals, missing rows, values outside a range. Others need judgement. Write down which is which before the work starts, and name the person who approves the result." },
    ] },
    he: { title: 'להכניס את הבקרה לתוך התהליך', intro: 'דוח מהיר יותר מועיל כשהמספרים שלו ניתנים לבדיקה.', sections: [
      { title: 'מגדירים יעד ברור', text: 'בפרויקט בקרת דוחות המודל של באר שבע, המפרט מגדיר איך לחשב כל טבלה. התהליך משחזר את הטבלאות מפלטי המודל הגולמיים, וכך הבדיקה נשענת על בסיס מוגדר ולא על המראה של הדוח.' },
      { title: 'מציגים את ההבדל', text: 'הטבלאות המשוחזרות מושוות ליעד הרשמי. שורות חסרות, שורות עודפות וערכים מחוץ לסף הסטייה הופכים להבדלים גלויים. אנליסט יכול לבחור טבלה ותקופת זמן, ולבדוק כל פער בנפרד.' },
      { title: 'מאפשרים לחזור על הבדיקה', text: 'התוצר כולל קלטים, סקריפטים, ממשק ותיעוד כדי שהלקוח יוכל להריץ את הבדיקות עצמאית. זהו עיקרון שימושי גם בעבודה בסיוע AI: להגדיר את הפלט הרצוי, להציג אי־ודאות ולתת למבקר דרך ברורה לאמת את התוצאה.' },
      { title: "מתחילים מתשובה ידועה", text: "לפני שכלי AI נוגע בחומר חדש, נותנים לו מקרה שכבר פתרתם ידנית. אם הוא לא מגיע לתשובה שאתם מכירים, גיליתם את זה בזול. את הדוגמה הזו שומרים, ומריצים שוב בכל פעם שהכלי או ההנחיות משתנים." },
      { title: "המקור נשאר ליד הערך", text: "במספר שמגיע לבד צריך פשוט להאמין. מספר שמגיע עם הקובץ, העמוד והשורה שלו אפשר לבדוק בשניות. כך עובד גם מאגר הידע באתר הזה: כל תשובה על הנחיות התכנון מראה את העמוד שממנו היא באה." },
      { title: "נותנים לכלי לומר שהוא לא בטוח", text: "מבקשים רשימה של מה שלא היה ברור, חסר או סותר, ליד התוצאה. בפרויקט רשת הדרכים, רחובות שלא התאימו למסלול נסיעה אמיתי הועברו לאדם ולא תוקנו בשקט. גם רשימה ריקה היא מידע, ושווה מבט נוסף." },
      { title: "מחליטים מי חותם", text: "יש בדיקות שיכולות לרוץ לבד: סיכומים, שורות חסרות, ערכים מחוץ לטווח. אחרות דורשות שיקול דעת. כותבים מראש מה שייך לאן, וקובעים מי מאשר את התוצאה." },
    ] },
  } },
];

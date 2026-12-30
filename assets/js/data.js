/* B.E Beautiful – נתוני בסיס (קליניקת הבוטיק של עינת ביטון, אופקים) */
window.BE_DATA = {
  clinic: {
    name: 'B.E Beautiful',
    tag: 'Advanced Cosmetic Boutique',
    slogan: 'The best version of yourself',
    hebrewSlogan: 'הגרסה הטובה ביותר של עצמך',
    owner: 'עינת ביטון',
    city: 'אופקים',
    address: 'ברוש 3, אופקים',
    phone: '050-7391996',
    wa: '972507391996',
    instagram: 'https://www.instagram.com/be.beautiful.clinic/',
    igHandle: '@be.beautiful.clinic'
  },
  categories: ['טיפולי פנים', 'טיפולים מתקדמים', 'יופי וטיפוח'],
  catMeta: {
    'טיפולי פנים': { en: 'SKIN CARE', note: 'ניקוי, איזון והתאמה אישית לצורכי העור' },
    'טיפולים מתקדמים': { en: 'ADVANCED CARE', note: 'טכנולוגיות ופרוטוקולים מתקדמים, לאחר אבחון' },
    'יופי וטיפוח': { en: 'BEAUTY & CARE', note: 'טיפוח עדין והמראה הטבעי שלך' }
  },
  treatments: [
    { id: 'classic', cat: 'טיפולי פנים', name: 'טיפול פנים קלאסי', desc: 'טיפול פנים אישי המותאם לצורכי העור, ניקוי וטיפוח.', price: 350, duration: 75, consult: false },
    { id: 'acne', cat: 'טיפולי פנים', name: 'טיפול לעור עם אקנה', desc: 'טיפול בהתאם למצב העור ולאבחון מקצועי.', price: 400, duration: 75, consult: false },
    { id: 'pigment', cat: 'טיפולי פנים', name: 'טיפול בפיגמנטציה', desc: 'פרוטוקול מותאם לעור ולמראה גוון לא אחיד.', price: 400, duration: 75, consult: false },
    { id: 'micro', cat: 'טיפולים מתקדמים', name: 'מיקרונידלינג + בוסטרים', desc: 'שילוב טכנולוגיה מתקדמת ובוסטרים בהתאם להתאמה אישית.', price: 500, duration: 75, consult: false },
    { id: 'rf', cat: 'טיפולים מתקדמים', name: 'RF בשילוב בוסטרים', desc: 'טכנולוגיית גלי רדיו כחלק מפרוטוקול מותאם.', price: 500, duration: 75, consult: false },
    { id: 'pdrn', cat: 'טיפולים מתקדמים', name: 'טיפול PDRN', desc: 'טיפול מתקדם לאחר בחינת התאמה אישית.', price: 600, duration: 75, consult: false },
    { id: 'exo', cat: 'טיפולים מתקדמים', name: 'טיפול אקסוזומים', desc: 'פרוטוקול מותאם אישית לאחר היוועצות.', price: 1000, duration: 90, consult: false },
    { id: 'ger', cat: 'טיפולים מתקדמים', name: 'GERnétic – טיפול חידוש', desc: 'טיפול בודד 900 ₪; בסדרה של 3 טיפולים ומעלה – 800 ₪ לטיפול. לפי הפלייר נדרש קרם ייעודי בעלות 350 ₪. מחיר ותנאים לאישור עינת.', price: 900, duration: 90, consult: false },
    { id: 'peel', cat: 'טיפולים מתקדמים', name: 'פילינגים מתקדמים', desc: 'התאמה לפי אבחון העור.', price: null, duration: 60, consult: true },
    { id: 'plasma', cat: 'טיפולים מתקדמים', name: 'פלזמה קרה', desc: 'כחלק מפרוטוקול טיפול מותאם לעור עם סימני פוסט־אקנה.', price: null, duration: 60, consult: true },
    { id: 'plasma-hot', cat: 'טיפולים מתקדמים', name: 'פלזמה חמה', desc: 'היוועצות לגבי הסרת נגעי עור או כתמים מתאימים, לאחר בדיקת רופא עור ואישור התאמה.', price: null, duration: 60, consult: true },
    { id: 'lash', cat: 'יופי וטיפוח', name: 'הרמת ריסים', desc: 'הדגשת הריסים הטבעיים.', price: 200, duration: 45, consult: false },
    { id: 'brow', cat: 'יופי וטיפוח', name: 'הרמת גבות', desc: 'עיצוב המותאם למראה האישי.', price: 200, duration: 30, consult: false },
    { id: 'wax', cat: 'יופי וטיפוח', name: 'שעוות פנים וגוף', desc: 'מחיר משתנה בהתאם לאזור הטיפול.', price: 50, priceMax: 100, duration: 30, consult: false },
    { id: 'massage', cat: 'יופי וטיפוח', name: 'רפלקסולוגיית פנים ועיסוי', desc: 'טיפוח ומגע אישי.', price: 350, duration: 60, consult: false }
  ],
  brands: [
    { name: 'Hava Zingboim', file: 'hava.svg' },
    { name: 'GERnétic International', file: 'gernetic.png' },
    { name: 'KB Pure', file: 'kb.png' },
    { name: 'Juliette Armand', file: 'juliette.svg' },
    { name: 'PRECISE', file: 'precise.png' },
    { name: 'Dr. Klein', file: 'klein.png' }
  ],
  faq: [
    { q: 'איך קובעים תור?', a: 'לקוחות הקליניקה מתחברות לאזור האישי ומגישות בקשת תור. כל בקשה נשלחת לאישור עינת, והתור נקבע סופית רק לאחר אישורה. לקוחה חדשה? כתבי לעינת בוואטסאפ ונפתח לך כרטיס לקוחה אישי.' },
    { q: 'למה צריך אישור לכל תור?', a: 'הקליניקה עובדת בטיפולים אישיים וצמודים. כל בקשה משוריינת ביומן עד למתן respuesta — עינת מאשרת, דוחה או מציעה מועד חלופי, ולכן אין הודעת אישור לפני אישור בפועל.' },
    { q: 'מתי אפשר לבטל או לשנות תור?', a: 'עד 24 שעות לפני המועד אפשר לבטל או לבקש שינוי עצמאית מתוך האזור האישי. פחות מ־24 שעות — פנייה בוואטסאפ בלבד.' },
    { q: 'איך משלמים?', a: 'התשלום בקליניקה בלבד. אין סליקה מקוונת באפליקציה.' },
    { q: 'מה עם טיפולים שמחייבים היוועצות?', a: 'חלק מהטיפולים (למשל פילינגים, פלזמה וטיפולים מתקדמים מסוימים) מותאמים רק לאחר אבחון והיוועצות, ולכן אינם ניתנים להזמנה ישירה — אפשר לפנות בוואטסאפ או להצטרף לרשימת ההמתנה.' },
    { q: 'אפשר לקבל תזכורת?', a: 'כן. תור מאושר מקבל תזכורת יום לפני המועד, והודעה נשלחת גם על אישור, שינוי או ביטול. את ההודעות מובילה עינת מתוך מערכת הניהול.' }
  ]
};

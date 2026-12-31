/* B.E Beautiful – front-end app (vanilla SPA) */
(function () {
'use strict';
const D = window.BE_DATA, API = window.API, app = document.getElementById('app');
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const pad2 = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const parseD = ds => new Date(ds + 'T12:00:00');
const heDays = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const fmtDate = ds => parseD(ds).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtDateShort = ds => parseD(ds).toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
const fmtPrice = t => t.price == null ? 'בהיוועצות' : (t.priceMax && t.priceMax > t.price ? t.price.toLocaleString('he-IL') + '–' + t.priceMax.toLocaleString('he-IL') + ' ₪' : t.price.toLocaleString('he-IL') + ' ₪');
const fmtDur = m => m ? m + ' דקות' : '';
const wa = (text, phone) => API.waLink(text, phone);
const truthy = v => v === 1 || v === true || v === '1';
const addDaysStr = (ds, n) => { const x = parseD(ds); x.setDate(x.getDate() + n); return dstr(x); };

const ST = {
  treatments: null, settings: null, sms: false, loadError: null,
  me: null, meLoading: false,
  login: { step: 'phone', phone: '', demo: '', err: '', busy: false, next: 'personal' },
  wiz: { step: 1, tid: null, date: null, time: null, note: '', days: null, cal: null, loading: false, err: null, done: null },
  filter: 'הכל', q: '',
  admin: { token: API.adminToken(), tab: 'overview', data: {}, busy: false, err: null, clientId: null, date: dstr(new Date()) }
};

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(window.__toastT); window.__toastT = setTimeout(() => t.classList.remove('show'), 3600); }

function openModal(html) { const m = $('#modal'); m.innerHTML = '<div class="modal-card"><button class="modal-close" data-act="close-modal" aria-label="סגירה">✕</button>' + html + '</div>'; m.hidden = false; document.body.style.overflow = 'hidden'; }
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; document.body.style.overflow = ''; }

function route() {
  const h = (location.hash || '#/').replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  return { name: path || 'home', q: new URLSearchParams(qs || '') };
}
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

/* ---------- icons ---------- */
const IC = {
  spark: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg>',
  leaf: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Z"/><path d="M5 19c3-4 6-7 10-9"/></svg>',
  heart: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-9-8.5C1.2 8 3 4.8 6.3 4.8c2 0 3.4 1.1 4.2 2.2.8-1.1 2.2-2.2 4.2-2.2C18 4.8 19.8 8 18 11.5 16 15.6 12 20 12 20Z"/><path d="M12 9.5v3.2M10.4 11.1h3.2"/></svg>',
  clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
  wa: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 11.5a8.5 8.5 0 0 1-12.7 7.4L4 20l1.1-3.8A8.5 8.5 0 1 1 20.6 11.5Z"/><path d="M8.4 7.8c-.5.1-.8.7-.7 1.4.4 2.7 2.7 5 5.4 5.4.7.1 1.3-.2 1.4-.7l.2-.8-2-1-.7.8c-1.3-.5-2.1-1.3-2.6-2.6l.8-.7-1-2z"/></svg>'
};

/* ---------- data helpers ---------- */
function bookableList() { return (ST.treatments || []).filter(t => truthy(t.active) && !truthy(t.consult) && t.duration > 0 && t.price != null); }
function treatment(id) { return (ST.treatments || []).find(t => t.id === id); }
function statusHe(s) { return ({ pending: 'ממתין לאישור', approved: 'מאושר', alternative: 'הצעת מועד חלופי', change_requested: 'שינוי מבוקש', declined: 'נדחה', cancelled: 'בוטל', expired: 'פג תוקף', done: 'הושלם', noshow: 'לא הגיעה' }[s] || s); }
function badge(s) {
  const c = { pending: 'b-pending', approved: 'b-approved', alternative: 'b-alt', change_requested: 'b-change', declined: 'b-cancel', cancelled: 'b-cancel', expired: 'b-cancel', done: 'b-done', noshow: 'b-done' }[s] || 'b-done';
  return '<span class="badge ' + c + '">' + esc(statusHe(s)) + '</span>';
}

/* ---------- registration modal ---------- */
function registerModal() {
  openModal('<div class="eyebrow">JOIN THE CLINIC</div><h2 style="font-size:2rem">הרשמה לקוחות חדשות</h2><p class="muted">מלאי שם וטלפון — האזור האישי שלך ייפתח מיד, בלי המתנה לאישור. שם תוכלי לקבוע תור, לראות היסטוריה ולעקוב אחרי הטיפולים.</p><form id="regForm"><label class="field"><span>שם מלא</span><input id="regName" autocomplete="name" required placeholder="למשל: נועה לוי"></label><label class="field"><span>מספר טלפון</span><input id="regPhone" inputmode="tel" autocomplete="tel" required placeholder="05X-XXXXXXX"></label><div id="regMsg"></div><button class="btn btn-primary btn-block" type="submit">הרשמה וכניסה לאזור האישי</button></form>');
  $('#regForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#regName').value.trim(), phone = $('#regPhone').value.trim();
    const msg = $('#regMsg'); msg.innerHTML = '';
    try {
      const r = await API.post('/api/register', { name, phone }, { auth: false });
      if (r.token) {
        API.setClientToken(r.token);
        await loadMe();
        toast('ההרשמה הושלמה — האזור האישי שלך פתוח');
        closeModal();
        go('#/personal');
      } else {
        msg.innerHTML = '<div class="notice ok">' + esc(r.message || 'ההרשמה הושלמה.') + '</div>';
        $('#regForm').querySelector('button').disabled = true;
      }
    } catch (err) { msg.innerHTML = '<div class="notice bad">' + esc(err.message) + '</div>'; }
  });
}

/* ---------- HOME ---------- */
function viewHome() {
  const featured = ['classic', 'micro', 'pdrn', 'ger'].map(treatment).filter(Boolean).slice(0, 3);
  const cards = (featured.length ? featured : bookableList().slice(0, 3)).map(t => tCard(t)).join('');
  const brands = D.brands.map(b => '<div class="brand-tile"><img src="assets/brands/' + b.file + '" alt="' + esc(b.name) + '" loading="lazy"></div>').join('');
  return `
  <section class="hero"><div class="wrap hero-grid">
    <div class="hero-copy fade">
      <span class="eyebrow">B.E BEAUTIFUL · ${esc(D.clinic.city)}</span>
      <h1>הגרסה הטובה<br>ביותר <em>של עצמך.</em></h1>
      <p class="hero-lead">קליניקת בוטיק לקוסמטיקה מתקדמת, שבה מקצועיות, טכנולוגיה וטיפוח אישי נפגשים — בדיוק מול העור שלך.</p>
      <div class="hero-actions"><a class="btn btn-primary" href="#/booking">${IC.cal} לקביעת תור</a><a class="btn btn-ghost" href="#/treatments">לטיפולים ומחירים</a></div>
      <div class="hero-slogan">The best version of yourself</div>
    </div>
    <div class="hero-visual fade">
      <div class="arch"><img src="assets/einat-real.webp" alt="עינת ביטון בקליניקת B.E Beautiful" fetchpriority="high"></div>
      <div class="float-card fc-1"><b>עינת ביטון</b><span>קוסמטיקאית מקצועית · מייסדת הקליניקה</span></div>
      <div class="float-card fc-2"><b>${D.clinic.address}</b><span>${esc(D.clinic.city)} · לפי תיאום מראש</span></div>
    </div>
  </div>
  <div class="wrap strip">
    <div class="fcard"><span class="ic">${IC.leaf}</span><div><b>התאמה אישית</b><span>כל עור ייחודי — הפרוטוקול נבנה אחרי אבחון.</span></div></div>
    <div class="fcard"><span class="ic">${IC.spark}</span><div><b>טכנולוגיה מתקדמת</b><span>מיקרונידלינג, RF, PDRN, אקסוזומים ועוד.</span></div></div>
    <div class="fcard"><span class="ic">${IC.heart}</span><div><b>ליווי והקשבה</b><span>תהליך טיפוח שמתקדמים בו יחד, צעד אחרי צעד.</span></div></div>
  </div></section>

  <section><div class="wrap">
    <div class="sec-head center"><div class="eyebrow">THE TREATMENT MENU</div><h2>הטיפול שמתאים לך</h2><p>מפגש ראשון או שגרת טיפוח מתמשכת — כאן מתחיל הטיפול שלך.</p></div>
    <div class="t-grid">${cards}</div>
    <div style="text-align:center;margin-top:36px"><a class="btn btn-dark" href="#/treatments">לכל הטיפולים והמחירים</a></div>
  </div></section>

  <section style="padding-top:0"><div class="wrap about">
    <div class="about-img fade"><img src="assets/einat.webp" alt="איור של עינת ביטון בקליניקת B.E Beautiful" loading="lazy"></div>
    <div class="fade">
      <div class="eyebrow">MEET EINAT</div>
      <h2 style="font-size:clamp(2.2rem,4vw,3.2rem)">נעים להכיר,<br>אני עינת.</h2>
      <p>אני עינת ביטון, אשת חינוך וקוסמטיקאית מקצועית. במשך שנים אני עוסקת בחינוך, במדע ובטכנולוגיה, ובשלב מסוים בחרתי להגשים חלום וללמוד קוסמטיקה מקצועית בבית הספר של חוה זינגבוים.</p>
      <p>הדרך האישית שלי בהתמודדות עם אקנה, והידע שלי בכימיה ובביולוגיה, מלווים אותי בכל טיפול. בקליניקה הקטנה שלי אני משלבת מקצועיות, טכנולוגיה, הקשבה ויחס אישי.</p>
      <div class="sign">עינת ביטון</div>
      <div class="stat-row">
        <div class="stat"><b>14</b><span>טיפולים במחירון</span></div>
        <div class="stat"><b>6</b><span>מיהמותגים המקצועיים</span></div>
        <div class="stat"><b>100%</b><span>יחס אישי ומותאם</span></div>
      </div>
    </div>
  </div></section>

  <section style="padding-top:20px"><div class="wrap">
    <div class="sec-head center"><div class="eyebrow">SELECTED PROFESSIONAL BRANDS</div><h2>מותגים שאני אוהבת לעבוד איתם</h2><p>מוצרים מקצועיים מחברות נבחרות בישראל ובעולם, בהתאמה אישית.</p></div>
    <div class="brands-wrap"><div class="brands-track">${brands}${brands}</div></div>
  </div></section>

  <section><div class="wrap">
    <div class="sec-head center"><div class="eyebrow">HOW IT WORKS</div><h2>הדרך שלך בקליניקה</h2></div>
    <div class="steps">
      <div class="step"><b>בקשת תור</b><span>נרשמת לאזור האישי, בוחרת טיפול ומועד — והבקשה נשלחת לאישור עינת.</span></div>
      <div class="step"><b>אישור ועדכון</b><span>עינת מאשרת או מציעה מועד חלופי. את מקבלת עדכון ומאשרת בלחיצה.</span></div>
      <div class="step"><b>הטיפול</b><span>אבחון אישי, פרוטוקול מותאם ועבודה מדויקת ומקצועית.</span></div>
      <div class="step"><b>שגרת טיפוח</b><span>בתיק הטיפוח האישי מחכות לך המלצות המשך לשגרת הבוקר והערב.</span></div>
    </div>
  </div></section>

  <section style="padding-top:20px"><div class="wrap">
    <div class="sec-head center"><div class="eyebrow">QUESTIONS</div><h2>שאלות נפוצות</h2></div>
    <div class="faq">${D.faq.map(f => '<details><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>').join('')}</div>
  </div></section>

  <section style="padding-top:10px"><div class="wrap">
    <div class="cta-band"><div><h2>בואי נעשה רגע בשבילך.</h2><p>אשמח להכיר אותך ולמצוא יחד את הטיפול הנכון עבורך.</p></div>
      <div style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn btn-light" href="#/booking">לקביעת תור</a><a class="btn btn-ghost" style="color:#fff;border-color:rgba(255,255,255,.35)" href="${wa('היי עינת, אשמח להיוועצות אישית.')}" target="_blank" rel="noopener">להיוועצות בוואטסאפ</a></div></div>
  </div></section>`;
}

function tCard(t) {
  const canBook = truthy(t.active) && !truthy(t.consult) && t.duration > 0 && t.price != null;
  return `<article class="t-card">
    <div class="t-cat">${esc(t.cat)}</div>
    <h3>${esc(t.name)}</h3>
    <p>${esc(t.desc || '')}</p>
    <div class="t-meta"><div class="price">${esc(fmtPrice(t))}<small>${t.price == null ? 'לאחר אבחון והיוועצות' : 'כולל ייעוץ והתאמה'}</small></div><div class="dur">${IC.clock} ${fmtDur(t.duration)}</div></div>
    <div class="t-actions">
      ${canBook ? `<button class="btn btn-primary btn-sm" data-act="book" data-tid="${esc(t.id)}">בקשת תור</button>` : `<a class="btn btn-primary btn-sm" href="${wa('היי עינת, אשמח לשמוע פרטים על ' + t.name)}" target="_blank" rel="noopener">להיוועצות</a>`}
      <button class="btn btn-ghost btn-sm" data-act="wait" data-tid="${esc(t.id)}">רשימת המתנה</button>
    </div>
  </article>`;
}

/* ---------- TREATMENTS ---------- */
function viewTreatments() {
  const cats = ['הכל'].concat(D.categories);
  const q = ST.q.trim();
  let list = (ST.treatments || []).filter(t => truthy(t.active));
  if (ST.filter !== 'הכל') list = list.filter(t => t.cat === ST.filter);
  if (q) list = list.filter(t => (t.name + ' ' + (t.desc || '')).includes(q));
  return `<div class="wrap page">
    <div class="crumb"><a href="#/">בית</a> / טיפולים ומחירים</div>
    <div class="page-head"><div class="eyebrow">THE TREATMENT MENU</div><h1 class="page-title">טיפולים ומחירים</h1><p class="muted" style="max-width:40rem">המחירים להמחשה ולהזנת עינת. טיפול ללא מחיר או משך מאושר מפנה להיוועצות. התשלום בקליניקה בלבד.</p></div>
    <div class="chips">${cats.map(c => `<button class="chip ${ST.filter === c ? 'on' : ''}" data-act="chip" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <input class="search" id="tSearch" placeholder="חיפוש טיפול…" value="${esc(ST.q)}" aria-label="חיפוש טיפול">
    <div class="t-grid">${list.map(tCard).join('') || '<p class="muted">לא נמצאו טיפולים מתאימים.</p>'}</div>
  </div>`;
}

/* ---------- login (phone + SMS code) ---------- */
async function sendOtp(next) {
  const el = $('#loginPhone'); if (!el) return;
  const phone = el.value.trim(); ST.login.err = ''; ST.login.busy = true; render();
  try {
    const r = await API.post('/api/otp/request', { phone }, { auth: false });
    ST.login.step = 'code'; ST.login.phone = phone; ST.login.demo = r.sent ? '' : (r.demo_code || ''); ST.login.note = r.note || ''; ST.login.next = next || ST.login.next || 'personal';
  } catch (e) { ST.login.err = e.message; }
  ST.login.busy = false; render();
}
async function verifyOtp() {
  const el = $('#loginCode'); if (!el) return;
  ST.login.err = ''; ST.login.busy = true; render();
  try {
    const r = await API.post('/api/otp/verify', { phone: ST.login.phone, code: el.value.trim() }, { auth: false });
    API.setClientToken(r.token);
    const next = ST.login.next; ST.login = { step: 'phone', phone: '', demo: '', err: '', busy: false, next: 'personal' };
    await loadMe();
    go('#/' + (next === 'booking' ? 'booking' : 'personal'));
  } catch (e) { ST.login.err = e.message; ST.login.busy = false; render(); }
}
function logout() { API.setClientToken(null); ST.me = null; ST.pushOn = false; ST.wiz = { step: 1, tid: null, date: null, time: null, note: '', days: null, cal: null, loading: false, err: null, done: null }; toast('התנתקת מהאזור האישי'); go('#/personal'); }
async function loadMe() { try { ST.me = await API.get('/api/me'); if (ST.me) pushSync(); } catch (e) { if (e.status === 401) { API.setClientToken(null); ST.me = null; ST.pushOn = false; } } }

function viewLogin(next) {
  const L = ST.login; L.next = next || L.next || 'personal';
  if (L.step === 'code') return `<div class="card fade" style="max-width:460px;margin-inline:auto">
      <h2 style="font-size:1.8rem">קוד אימות</h2>
      <p class="muted">שלחנו קוד בן 6 ספרות ב-SMS למספר <b>${esc(L.phone)}</b>.</p>
      ${L.demo ? `<div class="notice"><b>מצב הדגמה:</b> שירות ה-SMS טרם חובר. הקוד שלך הוא <b style="letter-spacing:.2em">${esc(L.demo)}</b> — בהמשך יישלח ב-SMS אמיתי.</div>` : ''}
      ${L.err ? `<div class="notice bad">${esc(L.err)}</div>` : ''}
      <label class="field"><span>קוד בן 6 ספרות</span><input id="loginCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••"></label>
      <button class="btn btn-primary btn-block" data-act="verify-otp" ${L.busy ? 'disabled' : ''}>כניסה</button>
      <p style="text-align:center;margin-top:14px"><button class="linklike" data-act="login-restart">שינוי מספר / שליחת קוד חדש</button></p>
    </div>`;
  return `<div class="card fade" style="max-width:460px;margin-inline:auto">
      <div class="eyebrow">MEMBERS ONLY</div><h2 style="font-size:1.9rem">האזור האישי</h2>
      <p class="muted">לקוחות הקליניקה מתחברות עם מספר הטלפון והקוד שמתקבל ב-SMS. לקוחה חדשה? <button class="linklike" data-act="open-register">הרשמה כאן</button> או פנייה לוואטסאפ.</p>
      ${L.err ? `<div class="notice bad">${esc(L.err)}</div>` : ''}
      <label class="field"><span>מספר טלפון</span><input id="loginPhone" inputmode="tel" autocomplete="tel" placeholder="05X-XXXXXXX" value="${esc(L.phone || '')}"></label>
      <button class="btn btn-primary btn-block" data-act="send-otp" ${L.busy ? 'disabled' : ''}>שליחת קוד ב-SMS</button>
      <p style="text-align:center;margin-top:16px"><a class="linklike" href="${wa('היי עינת, אשמח להתחבר לאזור האישי.')}" target="_blank" rel="noopener">הרשמה נתקלה בבעיה? כתבי לעינת בוואטסאפ</a></p>
    </div>`;
}

/* ---------- BOOKING ---------- */
async function loadDays(tid) {
  ST.wiz.loading = true; ST.wiz.err = null; ST.wiz.days = null; ST.wiz.cal = null; render();
  try { const r = await API.get('/api/availability?treatment=' + encodeURIComponent(tid), { auth: false }); ST.wiz.days = r.days || []; }
  catch (e) { ST.wiz.err = e.message; }
  ST.wiz.loading = false; render();
}
function calMonths(days) {
  const ms = Array.from(new Set((days || []).map(d => String(d.date).slice(0, 7)))).sort();
  if (!ms.length) return [];
  const out = []; let [y, m] = ms[0].split('-').map(Number); const [y2, m2] = ms[ms.length - 1].split('-').map(Number);
  while (y < y2 || (y === y2 && m <= m2)) { out.push(y + '-' + pad2(m)); m++; if (m > 12) { m = 1; y++; } }
  return out;
}
function calHtml(days, sel, cur) {
  const months = calMonths(days);
  if (!months.length) return '';
  const selM = sel ? String(sel).slice(0, 7) : '';
  const ym = cur && months.includes(cur) ? cur : (months.includes(selM) ? selM : months[0]);
  const idx = months.indexOf(ym);
  const yy = Number(ym.slice(0, 4)), mm = Number(ym.slice(5, 7));
  const firstDow = new Date(yy, mm - 1, 1).getDay();
  const total = new Date(yy, mm, 0).getDate();
  const avail = {}; (days || []).forEach(d => { avail[d.date] = (d.slots || []).length || 1; });
  const today = dstr(new Date());
  let cells = '';
  for (let i = 0; i < firstDow; i++) cells += '<span class="cal-day empty" aria-hidden="true"></span>';
  for (let n = 1; n <= total; n++) {
    const ds = ym + '-' + pad2(n);
    if (avail[ds]) cells += `<button type="button" class="cal-day has${sel === ds ? ' on' : ''}${ds === today ? ' today' : ''}" data-act="pick-date" data-date="${ds}" aria-label="${esc(fmtDate(ds))}" aria-pressed="${sel === ds}"><b>${n}</b><i>${avail[ds]}</i></button>`;
    else cells += `<span class="cal-day off${ds === today ? ' today' : ''}" aria-hidden="true"><b>${n}</b></span>`;
  }
  const title = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'][mm - 1] + ' ' + yy;
  return `<div class="cal" role="group" aria-label="לוח חודשי לבחירת תאריך">
      <div class="cal-head">
        <button type="button" class="cal-nav" data-act="cal-nav" data-ym="${months[idx - 1] || ''}" aria-label="חודש קודם" ${idx > 0 ? '' : 'disabled'}>›</button>
        <div class="cal-title">${esc(title)}</div>
        <button type="button" class="cal-nav" data-act="cal-nav" data-ym="${months[idx + 1] || ''}" aria-label="חודש הבא" ${idx < months.length - 1 ? '' : 'disabled'}>‹</button>
      </div>
      <div class="cal-grid cal-dow" aria-hidden="true"><span>א׳</span><span>ב׳</span><span>ג׳</span><span>ד׳</span><span>ה׳</span><span>ו׳</span><span>ש׳</span></div>
      <div class="cal-grid">${cells}</div>
      <div class="cal-legend"><span class="cal-key"></span>ימים פנויים · המספר הקטן = שעות פנויות</div>
    </div>`;
}
function viewBooking() {
  if (!API.clientToken()) return `<div class="wrap page">${viewLogin('booking')}<style>.page .card{margin-top:0}</style></div>`;
  if (!ST.me) return `<div class="loader"></div>`;
  const w = ST.wiz;
  if (w.step === 4 && w.done) {
    const d = w.done;
    return `<div class="wrap page"><div class="card fade" style="max-width:560px;margin-inline:auto"><div class="big-ok"><div class="tick">✓</div><h2>הבקשה נשלחה!</h2><p class="muted">${esc(d.treatmentName)} · ${esc(fmtDate(d.date))} בשעה ${esc(d.time)}</p></div>
      <div class="notice">הבקשה ממתינה לאישור עינת. נעדכן אותך כאן וגם בהודעה — התור ייקבע סופית רק לאחר אישורה.</div>
      <div style="display:grid;gap:10px"><a class="btn btn-primary" target="_blank" rel="noopener" href="${wa('היי עינת, שלחתי בקשת תור: ' + d.treatmentName + ', ' + fmtDate(d.date) + ' בשעה ' + d.time + '. אשמח לאישור.')}">שליחת הודעה לעינת בוואטסאפ</a>
      <a class="btn btn-ghost" href="#/personal">לאזור האישי שלי</a><button class="btn btn-ghost" data-act="wiz-restart">בקשת תור נוספת</button></div></div></div>`;
  }
  const steps = `<div class="w-steps">
      <div class="w-step ${w.step === 1 ? 'on' : 'done'}"><span class="w-num">1</span><div><b>בחירת טיפול</b><span>מה מתאים לך</span></div></div>
      <div class="w-step ${w.step === 2 ? 'on' : w.step > 2 ? 'done' : ''}"><span class="w-num">2</span><div><b>מועד ושעה</b><span>מה זמין ביומן</span></div></div>
      <div class="w-step ${w.step === 3 ? 'on' : ''}"><span class="w-num">3</span><div><b>אישור ושליחה</b><span>הבקשה לאישור עינת</span></div></div>
    </div>`;
  let main = '';
  if (w.step === 1) {
    main = `<div class="card"><h3 style="font-size:1.6rem">איזה טיפול מתאים לך?</h3><p class="muted">טיפולים המחייבים היוועצות (פילינגים, פלזמה ועוד) אינם מוזמנים ישירות.</p>
      <div style="display:grid;gap:10px;margin-top:10px">${bookableList().map(t => `<button class="adm-item" style="text-align:right;cursor:pointer;width:100%" data-act="pick-t" data-tid="${esc(t.id)}"><div class="top"><div class="who"><b>${esc(t.name)}</b><span>${esc(t.cat)} · ${fmtDur(t.duration)}</span></div><div class="price" style="font-size:1.3rem">${esc(fmtPrice(t))}</div></div></button>`).join('')}</div></div>`;
  } else if (w.step === 2) {
    const t = treatment(w.tid);
    main = `<div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px"><div><h3 style="font-size:1.6rem;margin:0">${esc(t.name)}</h3><span class="muted">${fmtDur(t.duration)} · ${esc(fmtPrice(t))}</span></div><button class="mini-btn" data-act="wiz-back">שינוי טיפול</button></div>
      ${w.loading ? '<div class="loader"></div>' : w.err ? `<div class="notice bad">${esc(w.err)}</div>` : (!w.days || !w.days.length) ? `<div class="notice">כרגע אין מועדים פנויים שפתחה עינת לטיפול הזה. אפשר לפנות בוואטסאפ או להצטרף לרשימת המתנה.</div>` : `
        <h4 style="margin-bottom:10px">בחרי יום בלוח</h4>
        ${calHtml(w.days, w.date, w.cal)}
        ${w.date ? `<h4 style="margin:18px 0 8px">בחרי שעה · ${esc(fmtDate(w.date))}</h4><div class="slots">${(w.days.find(d => d.date === w.date) || { slots: [] }).slots.map(s => `<button class="slot ${w.time === s ? 'on' : ''}" data-act="pick-time" data-time="${s}">${s}</button>`).join('')}</div>` : '<p class="muted" style="margin-top:12px">בחרי יום בלוח כדי לראות שעות פנויות.</p>'}}`}
      ${w.date && w.time ? `<div style="margin-top:20px"><button class="btn btn-primary" data-act="to-confirm">המשך לסיכום</button></div>` : ''}
    </div>`;
  } else if (w.step === 3) {
    const t = treatment(w.tid);
    main = `<div class="card"><h3 style="font-size:1.6rem">סיכום בקשת התור</h3>
      <div class="summary"><div class="line"><span>טיפול</span><span>${esc(t.name)}</span></div><div class="line"><span>תאריך</span><span>${esc(fmtDate(w.date))}</span></div><div class="line"><span>שעה</span><span>${esc(w.time)}</span></div><div class="line"><span>משך</span><span>${fmtDur(t.duration)}</span></div><div class="line"><span>מחיר</span><span>${esc(fmtPrice(t))}</span></div></div>
      <label class="field"><span>הערה לעינת (אופציונלי)</span><textarea id="wizNote" rows="2" placeholder="משהו שכדאי שהיא תדע לפני הטיפול">${esc(w.note || '')}</textarea></label>
      ${w.err ? `<div class="notice bad">${esc(w.err)}</div>` : ''}
      <div class="notice">הבקשה נשמרת ביומן כשעה זמנית וממתינה לאישור עינת. התשלום בקליניקה בלבד.</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-primary" data-act="wiz-submit">שליחת בקשת התור</button><button class="btn btn-ghost" data-act="wiz-back2">חזרה</button></div>
    </div>`;
  }
  return `<div class="wrap page"><div class="crumb"><a href="#/">בית</a> / קביעת תור</div><div class="page-head"><div class="eyebrow">BOOK A TREATMENT</div><h1 class="page-title">קביעת תור</h1></div><div class="wizard">${steps}<div>${main}</div></div></div>`;
}
async function submitBooking() {
  const w = ST.wiz; const t = treatment(w.tid);
  const noteEl = $('#wizNote'); if (noteEl) w.note = noteEl.value;
  w.err = null; w.loading = true; render();
  try {
    const r = await API.post('/api/bookings', { treatmentId: w.tid, date: w.date, time: w.time, note: w.note });
    w.done = Object.assign({ treatmentName: t.name }, r.booking); w.step = 4; await loadMe();
  } catch (e) { w.err = e.message; if (e.status === 409) { w.step = 2; w.days = null; w.loading = false; loadDays(w.tid); return; } }
  w.loading = false; render();
}

/* ---------- PERSONAL AREA ---------- */
function apptCard(b, actions) {
  const dt = parseD(b.date);
  return `<div class="appt"><div class="when"><b>${dt.getDate()}</b><span>${dt.toLocaleDateString('he-IL', { month: 'short' })} · ${heDays[dt.getDay()]}׳</span></div>
    <div class="info"><b>${esc(b.treatmentName)}</b><span>${esc(fmtDate(b.date))} · ${esc(b.time)}</span> ${badge(b.status)} ${b.altDate ? `<div class="muted" style="font-size:13.5px">מועד חלופי: ${esc(fmtDate(b.altDate))} ${esc(b.altTime)}</div>` : ''}</div>${actions ? `<div class="actions" style="display:flex;gap:8px;flex-wrap:wrap;flex-direction:column">${actions}</div>` : ''}</div>`;
}
const INTAKE_CONDS = ['הריון או הנקה', 'אפילפסיה', 'סוכרת', 'קוצב לב או התקן חשמלי', 'מחלת עור פעילה', 'הרפס פעיל', 'טיפול ברואקוטן (איזוטרטינואין)', 'מדללי דם', 'מחלה אוטואימונית', 'טיפול אונקולוגי', 'אחר'];

function pushSupported() { return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window); }
function pushKey(s) { const pad = '='.repeat((4 - (s.length % 4)) % 4); const b = (s + pad).replace(/-/g, '+').replace(/_/g, '/'); const raw = atob(b); const arr = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i); return arr; }
async function pushSync(admin) { ST.pushSupported = pushSupported(); if (!ST.pushSupported) { ST.pushOn = false; return; } try { if (Notification.permission !== 'granted') { ST.pushOn = false; return; } const st = await API.get('/api/push/status', { admin: !!admin }); ST.pushOn = Number(st.count || 0) > 0; } catch (e) { ST.pushOn = false; } if (route().name === 'personal' || route().name === 'admin') render(); }
async function pushEnable(admin) { if (!pushSupported()) { toast('הדפדפן הזה לא תומך בהתראות Push. באייפון יש להוסיף את האתר למסך הבית.'); return; } try { const perm = await Notification.requestPermission(); if (perm !== 'granted') { toast('יש לאשר התראות בדפדפן כדי לקבל עדכונים.'); return; } const cfg = await API.get('/api/push/config', { auth: false }); const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription(); if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKey(cfg.publicKey) }); await API.post('/api/push/subscribe', { subscription: sub.toJSON(), ua: String(navigator.userAgent || '').slice(0, 250) }, { admin: !!admin }); ST.pushSupported = true; ST.pushOn = true; toast('ההתראות הופעלו במכשיר הזה ✓'); render(); } catch (e) { toast(e.message || 'לא הצלחתי להפעיל התראות'); } }
async function pushDisable(admin) { try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); const endpoint = sub ? sub.endpoint : null; await API.post('/api/push/unsubscribe', { endpoint: endpoint }, { admin: !!admin }); if (sub) await sub.unsubscribe(); ST.pushOn = false; toast('ההתראות כובו במכשיר הזה'); render(); } catch (e) { toast(e.message || 'לא הצלחתי לכבות התראות'); } }
async function pushTest() { try { const r = await API.post('/api/push/test', {}, { admin: true }); toast('נשלחה התראת בדיקה ל-' + (r.sent || 0) + ' מכשירים'); } catch (e) { toast(e.message); } }
function pushBox(admin) { const on = !!ST.pushOn; const sup = ST.pushSupported !== false; return '<div class="card" style="padding:22px"><h4 style="margin-bottom:8px">' + (admin ? 'התראות ניהול למכשיר' : 'התראות למכשיר') + '</h4><p class="muted" style="font-size:15px">' + (admin ? 'קבלי התראה על בקשות תור, ביטולים, שינויים וטופסי בריאות חדשים.' : 'קבלי התראה על אישור תור, מועד חלופי, שינוי ותזכורת לפני התור — גם כשהאפליקציה סגורה.') + '</p>' + (sup ? (on ? '<button class="btn btn-ghost btn-sm btn-block" data-act="' + (admin ? 'apush-off' : 'push-off') + '">כיבוי התראות במכשיר</button>' : '<button class="btn btn-primary btn-sm btn-block" data-act="' + (admin ? 'apush-on' : 'push-on') + '">הפעלת התראות</button>') : '<p class="muted" style="font-size:13px">באייפון: הוסיפי את האתר למסך הבית ופתחי משם.</p>') + (admin && on ? '<button class="mini-btn" style="margin-top:8px" data-act="push-test">שליחת התראת בדיקה</button>' : '') + '</div>'; }

function intakeModal() {
  const it = (ST.me && ST.me.intake) || {};
  const conds = Array.isArray(it.conditions) ? it.conditions : [];
  openModal(`<div class="eyebrow">HEALTH &amp; CONSENT</div><h2 style="font-size:1.9rem">הצהרת בריאות והסכמה</h2><p class="muted">המידע נשמר בכרטיס הלקוחה ומוצג לעינת בלבד. יש למלא לפני הטיפול ולהעדכן בכל שינוי.</p><form id="intakeForm">
    <label class="field"><span>אלרגיות (לתרופות, חומרים או מוצרי קוסמטיקה)</span><textarea id="inAllergies" rows="2">${esc(it.allergies || '')}</textarea></label>
    <label class="field"><span>תרופות קבועות ותוספים</span><textarea id="inMeds" rows="2">${esc(it.medications || '')}</textarea></label>
    <div class="field"><span>מצבים רפואיים (סמני כל מה שרלוונטי)</span><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${INTAKE_CONDS.map(c => `<label style="display:flex;gap:7px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:8px 10px"><input type="checkbox" class="in-cond" value="${esc(c)}" ${conds.includes(c) ? 'checked' : ''}> ${esc(c)}</label>`).join('')}</div></div>
    <label class="field"><span>פירוט "אחר" (אם נבחר)</span><input id="inOther" value="${esc(it.otherCondition || '')}"></label>
    <label class="field"><span>טיפולים קוסמטיים קודמים (בוטוקס, פילרים, לייזר, פילינג וכו')</span><textarea id="inPrev" rows="2">${esc(it.previous || '')}</textarea></label>
    <label class="field"><span>משהו נוסף שעינת צריכה לדעת?</span><textarea id="inNotes" rows="2">${esc(it.notes || '')}</textarea></label>
    <div class="notice" style="font-size:14px">אני מצהירה שהמידע שמסרתי נכון ומלא, ידוע לי שיש לעדכן את עינת בכל שינוי במצב הבריאותי או בתרופות, ואני מסכימה לקבלת טיפול לאחר בדיקת התאמה. אני מסכימה לשמירת הפרטים בכרטיס הלקוחה שלי.</div>
    <label class="field"><span>חתימה — הקלדת שם מלא</span><input id="inConsentName" required value="${esc(it.consentName || '')}"></label>
    <label style="display:flex;gap:8px;align-items:flex-start;margin:12px 0"><input type="checkbox" id="inConsent" required ${it.consentName ? 'checked' : ''}><span style="font-size:14px">קראתי ואני מאשרת את ההצהרה וההסכמה הבריאותית.</span></label>
    <div id="inMsg"></div><button class="btn btn-primary btn-block" type="submit">שמירת הצהרת הבריאות</button></form>`);
  $('#intakeForm').addEventListener('submit', async e => {
    e.preventDefault(); const btn = e.target.querySelector('button[type="submit"]'); const msg = $('#inMsg'); msg.innerHTML = ''; btn.disabled = true;
    try { const r = await API.post('/api/me/intake', { allergies: $('#inAllergies').value, medications: $('#inMeds').value, conditions: Array.from(document.querySelectorAll('.in-cond')).filter(x => x.checked).map(x => x.value), otherCondition: $('#inOther').value, previous: $('#inPrev').value, notes: $('#inNotes').value, consentName: $('#inConsentName').value, consent: $('#inConsent').checked }); if (ST.me) ST.me.intake = r.intake; closeModal(); toast('הצהרת הבריאות נשמרה ✓'); render(); } catch (err) { btn.disabled = false; msg.innerHTML = '<div class="notice bad">' + esc(err.message) + '</div>'; }
  });
}
function intakeAdminHtml(it) {
  if (!it) return '<p class="muted">טרם מולא טופס בריאות דיגיטלי.</p>';
  const rows = [['אלרגיות', it.allergies], ['תרופות קבועות', it.medications], ['מצבים רפואיים', (it.conditions || []).join(', ') + (it.otherCondition ? ' · ' + it.otherCondition : '')], ['טיפולים קודמים', it.previous], ['הערות נוספות', it.notes]].filter(x => x[1]);
  return '<div style="display:grid;gap:10px">' + (rows.length ? rows.map(x => '<div><b>' + esc(x[0]) + ':</b> ' + esc(x[1]) + '</div>').join('') : '<p class="muted">לא דווחו נתונים מיוחדים.</p>') + '</div><p class="muted" style="font-size:13px;margin-top:10px">חתמה: ' + esc(it.consentName || '') + ' · ' + esc(String(it.consentAt || it.updatedAt || '').replace('T', ' ').slice(0, 16)) + '</p>';
}

function viewPersonal() {
  if (!API.clientToken()) return `<div class="wrap page"><div class="page-head"><div class="eyebrow">MY AREA</div><h1 class="page-title">האזור האישי</h1></div>${viewLogin('personal')}</div>`;
  if (!ST.me) return `<div class="loader"></div>`;
  const me = ST.me;
  const active = me.bookings.filter(b => ['pending', 'approved', 'alternative', 'change_requested'].includes(b.status));
  const next = active.find(b => b.status === 'approved');
  const past = me.bookings.filter(b => !active.includes(b)).slice(0, 12);
  const rt = me.routine;
  return `<div class="wrap page">
    <div class="me-hero fade"><div style="position:relative;z-index:1"><div class="eyebrow" style="color:#e9c7ac">SHALOM ${esc(me.client.name)}</div><h2>ברוכה הבאה, ${esc(me.client.name.split(' ')[0])}</h2><p>${esc(me.client.phone)} · כאן מחכים התורים, ההיסטוריה ושגרת הטיפוח שלך.</p></div></div>
    <div class="me-grid" style="margin-top:22px">
      <div>
        ${!me.intake ? `<div class="card" style="margin-bottom:18px;border:1.5px solid rgba(196,142,121,.5)"><h3 style="margin-bottom:6px">הצהרת בריאות והסכמה</h3><p class="muted" style="font-size:15px">לפני הטיפול הראשון יש למלא שאלון בריאות קצר והצהרת הסכמה דיגיטלית.</p><button class="btn btn-primary btn-sm" data-act="intake-open">מילוי הטופס</button></div>` : ''}
        ${next ? `<h3 style="font-size:1.5rem">התור הבא שלך</h3>${apptCard(next)}` : `<div class="notice">אין לך תור מאושר כרגע. <a class="linklike" href="#/booking">לקביעת תור חדש</a></div>`}
        ${me.followups && me.followups.length ? `<div class="card" style="margin-top:18px;border:1.5px solid rgba(196,142,121,.5)"><div class="eyebrow">NEXT TREATMENT</div><h3 style="margin:4px 0 6px">הטיפול הבא שלך</h3>${me.followups.map(f => { const tr = treatment(f.treatment_id); const okb = tr && truthy(tr.active) && !truthy(tr.consult) && tr.price != null; return `<div style="margin-top:10px"><b>${esc(f.treatment_name)}</b><div class="muted" style="font-size:15px;margin:4px 0 8px">מומלץ לקבוע החל מ־${esc(fmtDate(f.due_date))} · אחרי הטיפול מ־${esc(fmtDateShort(f.done_date))}</div>${okb ? `<button class="btn btn-primary btn-sm" data-act="fu-book-client" data-tid="${esc(f.treatment_id)}">לקביעת הטיפול</button>` : `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${wa('היי עינת, אשמח לתאם את הטיפול הבא: ' + f.treatment_name)}">תיאום בוואטסאפ</a>`}</div>`; }).join('')}</div>` : ''}
        ${active.filter(b => b !== next).length ? `<h3 style="font-size:1.5rem;margin-top:22px">בקשות ותורים פעילים</h3>` + active.filter(b => b !== next).map(b => {
          let acts = '';
          if (b.status === 'pending') acts += `<button class="mini-btn bad" data-act="cancel-b" data-id="${b.id}">ביטול בקשה</button>`;
          if (b.status === 'approved') acts += `<button class="mini-btn" data-act="change-b" data-id="${b.id}">בקשת שינוי</button><button class="mini-btn bad" data-act="cancel-b" data-id="${b.id}">ביטול</button>`;
          if (b.status === 'alternative') acts += `<button class="mini-btn good" data-act="accept-alt" data-id="${b.id}">אישור המועד החלופי</button><button class="mini-btn bad" data-act="decline-alt" data-id="${b.id}">ויתור</button>`;
          if (b.status === 'change_requested') acts += `<span class="muted" style="font-size:14px">ממתין לאישור עינת</span>`;
          return apptCard(b, acts);
        }).join('') : ''}
        ${me.history.length ? `<h3 style="font-size:1.5rem;margin-top:26px">היסטוריית טיפולים</h3><div class="timeline">${me.history.map(h => `<div class="tl-item"><span class="tl-dot"></span><div><b>${esc(h.treatment)}</b><span>${esc(fmtDateShort(h.date))}</span>${h.summary ? `<p style="margin:4px 0 0;color:var(--ink2);font-size:15px">${esc(h.summary)}</p>` : ''}</div></div>`).join('')}</div>` : ''}
        ${past.length ? `<h3 style="font-size:1.5rem;margin-top:26px">תורים קודמים</h3>${past.map(b => apptCard(b)).join('')}` : ''}
      </div>
      <aside style="display:grid;gap:18px">
        <div class="routine-box"><h4>שגרת טיפוח אישית</h4>${rt ? `<p><b>בוקר:</b> ${esc(rt.morning || '—')}</p><p><b>ערב:</b> ${esc(rt.evening || '—')}</p><span class="muted" style="font-size:13px">עודכן ${esc((rt.updated_at || '').slice(0, 10))}</span>` : '<p class="muted">עינת תעלה כאן את שגרת הבוקר והערב אחרי הטיפול.</p>'}</div>
        <div class="card" style="padding:22px"><h4 style="margin-bottom:8px">הצהרת בריאות</h4>${me.intake ? `<p class="muted" style="font-size:15px">הטופס עודכן ${esc(String(me.intake.updatedAt || me.intake.consentAt || '').slice(0, 10))}</p><button class="mini-btn" data-act="intake-open">עדכון הטופס</button>` : `<p class="muted" style="font-size:15px">טרם מולא טופס רפואי.</p><button class="mini-btn solid" data-act="intake-open">מילוי הטופס</button>`}</div>
        ${pushBox(false)}
        <div class="card" style="padding:22px"><h4 style="margin-bottom:8px">רשימת המתנה</h4><p class="muted" style="font-size:15px">לא מצאת מועד? הצטרפי לרשימה ונעדכן אותך כשמתפנה מקום.</p>
          ${me.waitlist.length ? `<div style="margin-bottom:12px">${me.waitlist.map(w => `<div class="adm-item" style="padding:12px 14px;margin-bottom:8px"><b>${esc(w.treatment_name || w.treatment_id)}</b><div>${badge(w.status === 'waiting' ? 'pending' : w.status === 'offered' ? 'alternative' : 'done')} ${w.offer_date ? `<span style="font-size:13.5px">— ${esc(fmtDate(w.offer_date))} ${esc(w.offer_time)}</span>` : ''}</div>${w.status !== 'cancelled' ? `<button class="mini-btn bad" style="margin-top:6px" data-act="wl-cancel" data-id="${w.id}">הסרה</button>` : ''}</div>`).join('')}</div>` : ''}
          <button class="btn btn-ghost btn-sm btn-block" data-act="open-waitlist">הצטרפות לרשימת המתנה</button></div>
        <div class="card" style="padding:22px"><h4 style="margin-bottom:8px">הודעות</h4>${me.messages.length ? `<div style="display:grid;gap:10px">${me.messages.slice(0, 6).map(x => `<div style="font-size:14px;color:var(--ink2)">${esc(x.text)}<div class="muted" style="font-size:12px">${esc((x.at || '').slice(0, 10))}</div></div>`).join('')}</div>` : '<p class="muted" style="font-size:15px">אין עדיין הודעות.</p>'}</div>
        <button class="btn btn-ghost btn-sm" data-act="logout">התנתקות</button>
      </aside>
    </div>
  </div>`;
}
function waitlistModal(preTid) {
  openModal('<div class="eyebrow">WAITING LIST</div><h2 style="font-size:1.8rem">הצטרפות לרשימת המתנה</h2><form id="wlForm"><label class="field"><span>טיפול</span><select id="wlT">' + (ST.treatments || []).filter(t => truthy(t.active)).map(t => '<option value="' + esc(t.id) + '" ' + (t.id === preTid ? 'selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select></label><div class="row2"><label class="field"><span>ממתי</span><input type="date" id="wlFrom"></label><label class="field"><span>עד מתי</span><input type="date" id="wlTo"></label></div><label class="field"><span>העדפה (אופציונלי)</span><input id="wlPref" placeholder="למשל: mornings only"></label><div id="wlMsg"></div><button class="btn btn-primary btn-block">שליחה</button></form>');
  $('#wlForm').addEventListener('submit', async e => {
    e.preventDefault();
    try { await API.post('/api/waitlist', { treatmentId: $('#wlT').value, fromDate: $('#wlFrom').value || null, toDate: $('#wlTo').value || null, pref: $('#wlPref').value }); closeModal(); toast('נוספת לרשימת ההמתנה'); await loadMe(); render(); }
    catch (err) { $('#wlMsg').innerHTML = '<div class="notice bad">' + esc(err.message) + '</div>'; }
  });
}
function changeModal(id) {
  const b = (ST.me ? ST.me.bookings : []).find(x => x.id === id); if (!b) return;
  openModal('<div class="eyebrow">CHANGE REQUEST</div><h2 style="font-size:1.8rem">בקשת שינוי מועד</h2><p class="muted">' + esc(b.treatmentName) + ' · התור הנוכחי: ' + esc(fmtDate(b.date)) + ' ' + esc(b.time) + '. התור המקורי יישמר עד לעינת.</p><form id="chForm"><div class="row2"><label class="field"><span>תאריך חדש</span><input type="date" id="chDate" value="' + esc(b.date) + '" min="' + dstr(new Date()) + '"></label><label class="field"><span>שעה חדשה</span><input type="time" id="chTime" value="' + esc(b.time) + '" step="900"></label></div><div id="chMsg"></div><button class="btn btn-primary btn-block">שליחת בקשת השינוי</button></form>');
  $('#chForm').addEventListener('submit', async e => {
    e.preventDefault();
    try { await API.post('/api/bookings/' + id + '/change', { date: $('#chDate').value, time: $('#chTime').value }); closeModal(); toast('בקשת השינוי נשלחה לאישור'); await loadMe(); render(); }
    catch (err) { $('#chMsg').innerHTML = '<div class="notice bad">' + esc(err.message) + '</div>'; }
  });
}

/* ---------- ADMIN ---------- */
const ADM_TABS = [['overview', 'סקירה'], ['reports', 'דוחות'], ['requests', 'בקשות ואישורים'], ['calendar', 'יומן'], ['clients', 'לקוחות'], ['treatments', 'מחירון'], ['waitlist', 'רשימת המתנה'], ['followups', 'הטיפול הבא'], ['broadcast', 'הודעות תפוצה'], ['messages', 'הודעות'], ['settings', 'הגדרות']];
/* ---------- BROADCAST TEMPLATES (from Einat's real messages) ---------- */
const BC_TPL = [
  { id: 'price', name: 'מחירון טיפולי פנים', subject: 'מחירון טיפולי פנים – מעודכן', body: "🤍 B.E Beautiful\nAdvanced Cosmetic Boutique\nEinat Biton\n\nמחירון טיפולי פנים – מעודכן\n\n───────────────\n\n✨ טיפול פנים קלאסי\n350 ₪\n\n✨ טיפול אקנה / פיגמנטציה\n400 ₪\n\n✨ מזותרפיה / RF\nבשילוב בוסטרים קליניים\n500 ₪\n\n✨ טיפול מתקדם בשילוב PDRN (סלמון)\n600 ₪\n\n───────────────\n\n💫 הטבות ללקוחות קבועות על בסיס חודשי\n💫 קבלות דיגיטליות\n\n🖤 הטיפולים מבוצעים בהתאמה אישית\n🖤 שימוש בתכשירים ובחומרים קליניים איכותיים\n🖤 תכשירי בית בהתאמה אישית\n\nמותגים מקצועיים בקליניקה:\nHava Zingboim | KB Pure | Juliette Armand | Precise\n\n📞 לתיאום ושריון תורים – בפרטי\n\n───────────────\nBE Beautiful – The best version of yourself" },
  { id: 'hava', name: 'מוצרי חווה זינגבוים', subject: 'רכישת מוצרי Hava Zingboim באתר – הקוד האישי שלי', body: "*לקוחות אהובות שלי*\nמוצרי חווה זינגבויים ניתנים לרכישה דרכי באתר החדש שהשיקה חווה, יש להזין את הקוד האישי שלי: HZ40282. רכישה ראשונה סבון מתנה ודגימיות. \nבאתר:\nhttps://account.havazingboim.co.il/?locale=he-IL\nכמו תמיד, אני ממשיכה ללוות אותך גם בעולם הדיגיטלי וגם בקליניקה.\nניתן להמשיך לרכוש בקליניקה.\nמוזמנות להפיץ את הרכישה דרך האתר לחברות ובנות משפחה🩷" },
  { id: 'gernetic', name: 'ערכת ג׳רנטיק', subject: 'חדש! ערכת ג׳רנטיק ממותגת', body: "*חדש🔥!!!*\n\n*ללקוחות הקפדניות שיודעות איכות מהי.✨*\n\n*🌟ערכת ג׳רנטיק:*\n🌟 1. *קרם GG עם גוון - Crème GG*\n🌟 2. *ליפט קרם - Lift Crème*\n❤️ 3. *בושם L'EXQUIS* \n✨ 4. *מראת כיס ממותגת GERNÉTIC*\n✨ 5. *4 דוגמיות Synchro*\n🕯️ 6. *נר ריחני Fleur de Coton*\n\n🎁 *ארוז בתפארת בארנק מהודר GERNÉTIC*\n\nלהזמנות ופרטים נוספים אנא בפרטי" },
  { id: 'custom', name: 'הודעה חופשית', subject: '', body: 'היי {שם} 🤍\n' }
];
function bcStored(id) { try { const raw = localStorage.getItem('be_bc_' + id); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
function bcLoad(id) { const tpl = BC_TPL.find(x => x.id === id) || BC_TPL[0]; const s = bcStored(tpl.id); return { tpl: tpl.id, subject: s && typeof s.subject === 'string' ? s.subject : tpl.subject, text: s && typeof s.text === 'string' ? s.text : tpl.body }; }
function bcNew() { const b = bcLoad('price'); b.sel = null; b.sent = {}; b.filter = 'all'; return b; }
function bcPool(A) {
  const cs = (A.data.bclients || []).filter(c => c.status === 'active');
  const f = (A.bc && A.bc.filter) || 'all';
  if (f === 'all') return cs;
  const now = Date.now();
  if (f === 'new30') return cs.filter(c => { const t = Date.parse(c.created_at || ''); return !isNaN(t) && now - t <= 30 * 86400000; });
  if (f === 'hasform') return cs.filter(c => Number(c.has_intake) > 0);
  if (f === 'noform') return cs.filter(c => !Number(c.has_intake));
  if (f === 'dormant60') return cs.filter(c => { const t = Date.parse(c.last_visit || ''); return !isNaN(t) && now - t > 60 * 86400000; });
  return cs;
}
function bcChosen(A) { const cs = bcPool(A); const bc = A.bc || {}; return cs.filter(c => bc.sel === null || bc.sel === undefined || !!bc.sel[c.id]); }
function bcPhone(p) { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '972' + d.slice(1); return d; }
function bcOpen(c) { const A = ST.admin, bc = A.bc; const text = String(bc.text || '').replace(/\{שם\}/g, String(c.name || '').split(' ')[0] || ''); bc.sent[c.id] = true; window.open(wa(text, bcPhone(c.phone)), '_blank'); render(); const cs = bcChosen(A); toast('נפתח וואטסאפ עבור ' + c.name + ' · ' + cs.filter(x => bc.sent[x.id]).length + ' מתוך ' + cs.length); }

function admSet(tab) { ST.admin.tab = tab; ST.admin.err = null; render(); admLoad(); }
async function admLoad() {
  const A = ST.admin; if (!A.token) return;
  const t = A.tab; A.loading = true;
  try {
    if (t === 'overview') A.data.ov = await API.get('/api/admin/overview', { admin: true });
    else if (t === 'reports') A.data.rp = await API.get('/api/admin/reports', { admin: true });
    else if (t === 'requests') { const r = await API.get('/api/admin/bookings', { admin: true }); A.data.req = r.bookings.filter(b => ['pending', 'alternative', 'change_requested'].includes(b.status)); }
    else if (t === 'calendar') { const r = await API.get('/api/admin/bookings?from=' + A.date + '&to=' + A.date, { admin: true }); A.data.day = r.bookings; }
    else if (t === 'clients') { A.data.clients = (await API.get('/api/admin/clients', { admin: true })).clients; }
    else if (t === 'client') { A.data.cd = await API.get('/api/admin/clients/' + A.clientId, { admin: true }); }
    else if (t === 'treatments') { A.data.tr = (await API.get('/api/admin/treatments', { admin: true })).treatments; }
    else if (t === 'waitlist') { A.data.wl = (await API.get('/api/admin/waitlist', { admin: true })).waitlist; }
    else if (t === 'followups') { A.data.fu = await API.get('/api/admin/followups', { admin: true }); if (!A.data.clients) A.data.clients = (await API.get('/api/admin/clients', { admin: true })).clients; }
    else if (t === 'broadcast') { A.data.bclients = (await API.get('/api/admin/clients', { admin: true })).clients; if (!A.bc) A.bc = bcNew(); }
    else if (t === 'messages') { A.data.msgs = (await API.get('/api/admin/messages', { admin: true })).messages; }
    else if (t === 'settings') { const r = await API.get('/api/admin/settings', { admin: true }); A.data.set = r.settings; A.data.blocks = r.blocks; A.data.sms = r.sms; A.data.pinDefault = r.pinDefault; A.data.pushAdmin = r.pushAdmin; try { A.data.cal = await API.get('/api/admin/calendar-link', { admin: true }); } catch (e) {} }
  } catch (e) { if (e.status === 401) { API.setAdminToken(null); A.token = null; } else A.err = e.message; }
  A.loading = false; if (route().name === 'admin') render(); if (t === 'settings') pushSync(true);
}
function viewAdmin() {
  const A = ST.admin;
  if (!A.token) return `<div class="wrap page"><div class="card fade" style="max-width:430px;margin-inline:auto"><div class="eyebrow">CLINIC MANAGEMENT</div><h2 style="font-size:1.9rem">כניסת עינת</h2><p class="muted">ניהול יומן, בקשות, לקוחות ומחירון.</p>${A.err ? `<div class="notice bad">${esc(A.err)}</div>` : ''}<label class="field"><span>קוד גישה</span><input id="admPin" type="password" inputmode="numeric" placeholder="••••"></label><button class="btn btn-primary btn-block" data-act="adm-login">כניסה</button></div></div>`;
  return `<div class="wrap admin-shell">
    <aside class="admin-side"><h3>B.E Beautiful</h3><div class="muted">מרכז התפעול של עינת</div>
      <div class="admin-nav">${ADM_TABS.map(t => `<button class="${A.tab === t[0] ? 'on' : ''}" data-act="adm-tab" data-tab="${t[0]}">${t[1]}</button>`).join('')}</div>
      <button class="out" data-act="adm-logout">יציאה</button></aside>
    <section class="admin-panel">${A.err ? `<div class="notice bad">${esc(A.err)}</div>` : ''}${A.loading && !A.data ? '<div class="loader"></div>' : adminPanel()}</section>
  </div>`;
}
function adminPanel() {
  const A = ST.admin, d = A.data, t = A.tab;
  if (t === 'overview') {
    const o = d.ov; if (!o) return '<div class="loader"></div>';
    return `<h2>בוקר טוב, עינת</h2><div class="kpis"><div class="kpi"><b>${o.pending.length}</b><span>בקשות ממתינות</span></div><div class="kpi"><b>${o.todayList.length}</b><span>תורים היום</span></div><div class="kpi"><b>${o.weekCount}</b><span>תורים מאושרים השבוע</span></div><div class="kpi"><b>₪${o.weekRevenue.toLocaleString('he-IL')}</b><span>צפי הכנסה השבוע</span></div></div>
      ${o.pendingClients.length ? `<div class="card" style="margin-bottom:20px"><h3>בקשות הצטרפות חדשות</h3>${o.pendingClients.map(c => `<div class="adm-item" style="margin-bottom:8px"><div class="top"><div class="who"><b>${esc(c.name)}</b><span>${esc(c.phone)}</span></div><div class="actions" style="margin:0"><button class="mini-btn good" data-act="client-approve" data-id="${c.id}">אישור כרטיס</button></div></div></div>`).join('')}</div>` : ''}
      <div class="card" style="margin-bottom:20px"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">היום ביומן · ${esc(fmtDate(o.today))}</h3><button class="mini-btn" data-act="adm-tab" data-tab="calendar">ליומן המלא</button></div>
        ${o.todayList.length ? o.todayList.map(b => `<div class="adm-item" style="margin-top:10px"><div class="top"><div class="who"><b>${esc(b.time)} · ${esc(b.clientName)}</b><span>${esc(b.treatmentName)} · ${esc(b.clientPhone)}</span></div>${badge(b.status)}</div></div>`).join('') : '<p class="muted" style="margin-top:10px">אין תורים היום.</p>'}</div>
      <div class="card"><h3>פעולות מהירות</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="mini-btn solid" data-act="m-book-open">קביעת תור ידנית</button><button class="mini-btn" data-act="rem-run">שליחת תזכורות למחר</button><button class="mini-btn" data-act="adm-tab" data-tab="clients">לקוחות (${o.clients})</button><button class="mini-btn" data-act="adm-tab" data-tab="waitlist">רשימת המתנה (${o.waitlist})</button><button class="mini-btn" data-act="adm-tab" data-tab="followups">הטיפול הבא (${o.followupsDue || 0})</button></div></div>`;
  }
  if (t === 'reports') {
    const r = d.rp; if (!r) return '<div class="loader"></div>';
    const maxRev = Math.max(1, ...r.months.map(m => m.rev));
    const maxW = Math.max(1, ...r.weekday.map(x => x.n));
    const maxH = Math.max(1, ...r.hours.map(x => x.n));
    const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
    const mLabel = ym => { const a = ym.split('-'); return new Date(Number(a[0]), Number(a[1]) - 1, 1).toLocaleDateString('he-IL', { month: 'long', year: 'numeric' }); };
    const ils = n => Number(n || 0).toLocaleString('he-IL');
    return `<h2>דוחות ותובנות</h2><p class="muted">תמונת מצב של העסק לפי הנתונים במערכת — מתעדכן אוטומטית.</p>
      <div class="kpis"><div class="kpi"><b>₪${ils(r.revenue)}</b><span>הכנסות מטיפולים שהושלמו</span></div><div class="kpi"><b>${r.doneCount}</b><span>טיפולים שהושלמו</span></div><div class="kpi"><b>₪${ils(r.avgPrice)}</b><span>ממוצע לטיפול</span></div><div class="kpi"><b>${pct(r.noShow, r.totalAll)}%</b><span>לא הגיעו (${r.noShow})</span></div></div>
      <div class="card" style="margin-top:18px"><h3>הכנסות לפי חודש</h3>${r.months.length ? r.months.map(m => `<div style="margin-top:10px"><div style="display:flex;justify-content:space-between;font-size:15px"><b>${esc(mLabel(m.ym))}</b><span>₪${ils(m.rev)} · ${m.n} טיפולים</span></div><div style="height:10px;background:#f1e6de;border-radius:6px;margin-top:4px"><div style="height:10px;border-radius:6px;background:#c48e79;width:${Math.round(m.rev * 100 / maxRev)}%"></div></div></div>`).join('') : '<p class="muted">אין עדיין טיפולים שהושלמו.</p>'}</div>
      <div class="card" style="margin-top:18px"><h3>הטיפולים המבוקשים</h3>${r.treatments.length ? r.treatments.map(x => `<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f1e6de;font-size:15px"><span>${esc(x.name)}</span><span>${x.n} טיפולים · ₪${ils(x.rev)}</span></div>`).join('') : '<p class="muted">אין נתונים.</p>'}</div>
      <div class="card" style="margin-top:18px"><h3>לפי יום בשבוע</h3><div style="display:flex;gap:8px;align-items:flex-end;height:120px">${['א','ב','ג','ד','ה','ו','ש'].map((lbl, i2) => { const x = r.weekday.find(v => v.w === i2) || { n: 0 }; return `<div style="flex:1;text-align:center"><div style="height:${Math.round(x.n * 88 / maxW)}px;background:#c48e79;border-radius:6px 6px 0 0;margin-bottom:4px"></div><span style="font-size:13px">${lbl}׳</span><div style="font-size:12px;color:#8a7a6f">${x.n || ''}</div></div>`; }).join('')}</div></div>
      <div class="card" style="margin-top:18px"><h3>שעות מבוקשות</h3>${r.hours.length ? `<div style="display:flex;gap:6px;align-items:flex-end;height:110px">${r.hours.map(x => `<div style="text-align:center"><div style="width:34px;height:${Math.round(x.n * 80 / maxH)}px;background:#c48e79;border-radius:4px 4px 0 0"></div><span style="font-size:12px">${esc(x.h)}</span></div>`).join('')}</div>` : '<p class="muted">אין נתונים.</p>'}</div>
      <div class="card" style="margin-top:18px"><h3>לקוחות</h3><div class="summary"><div class="line"><span>לקוחות עם טיפול שהושלם</span><span>${r.doneClients}</span></div><div class="line"><span>לקוחות חוזרות (2+ טיפולים)</span><span>${r.returning} · ${pct(r.returning, r.doneClients)}%</span></div><div class="line"><span>נרשמו החודש</span><span>${r.newThisMonth}</span></div><div class="line"><span>ביטולים (מבוטל, נדחה או פג תוקף)</span><span>${r.cancel}</span></div></div></div>`;
  }
  if (t === 'requests') {
    const list = d.req; if (!list) return '<div class="loader"></div>';
    if (!list.length) return '<h2>בקשות ואישורים</h2><div class="notice ok">אין בקשות שממתינות לטיפול. הכול מסודר ✨</div>';
    return `<h2>בקשות ואישורים</h2><div class="adm-list">${list.map(b => {
      let acts = '';
      if (b.status === 'pending') acts = `<button class="mini-btn good" data-act="ap-approve" data-id="${b.id}">אישור התור</button><button class="mini-btn" data-act="ap-alt" data-id="${b.id}">הצעת מועד חלופי</button><button class="mini-btn bad" data-act="ap-decline" data-id="${b.id}">דחייה</button>`;
      if (b.status === 'change_requested') acts = `<button class="mini-btn good" data-act="ap-approve-change" data-id="${b.id}">אישור השינוי</button><button class="mini-btn bad" data-act="ap-decline-change" data-id="${b.id}">דחיית השינוי</button>`;
      if (b.status === 'alternative') acts = `<span class="muted" style="font-size:14px">ממתין לתשובת הלקוחה (${esc(b.altDate || '')} ${esc(b.altTime || '')})</span>`;
      return `<div class="adm-item"><div class="top"><div class="who"><b>${esc(b.clientName)} · ${esc(b.treatmentName)}</b><span>${esc(fmtDate(b.date))} · ${esc(b.time)} · ${esc(b.clientPhone)}</span></div>${badge(b.status)}</div>${b.note ? `<div class="note">„${esc(b.note)}”</div>` : ''}<div class="actions">${acts}</div></div>`;
    }).join('')}</div>`;
  }
  if (t === 'calendar') {
    const list = d.day || [];
    return `<h2>יומן</h2><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:16px"><input type="date" id="calDate" value="${esc(A.date)}" class="search" style="margin:0;max-width:200px"><button class="mini-btn solid" data-act="m-book-open">+ תור ידני</button></div>
      <p class="muted">${esc(fmtDate(A.date))}</p>${list.length ? list.map(b => `<div class="adm-item" style="margin-bottom:10px"><div class="top"><div class="who"><b>${esc(b.time)} · ${esc(b.clientName)}</b><span>${esc(b.treatmentName)} · ${esc(b.clientPhone)} · ${fmtDur(b.duration)}</span></div>${badge(b.status)}</div><div class="actions">${b.status === 'approved' ? `<button class="mini-btn good" data-act="ap-complete" data-id="${b.id}">סימון כהושלם</button><button class="mini-btn" data-act="ap-noshow" data-id="${b.id}">לא הגיעה</button>` : ''}${b.status === 'pending' ? `<button class="mini-btn good" data-act="ap-approve" data-id="${b.id}">אישור</button>` : ''}</div></div>`).join('') : '<div class="notice">אין תורים בתאריך זה.</div>'}`;
  }
  if (t === 'clients') {
    const list = d.clients || [];
    return `<h2>לקוחות</h2><div style="display:flex;gap:10px;margin-bottom:16px"><input class="search" id="cliSearch" placeholder="חיפוש לפי שם או טלפון" style="margin:0" value="${esc(A.q || '')}"><button class="mini-btn solid" data-act="client-new">+ לקוחה חדשה</button></div>
      <div class="adm-list">${list.filter(c => !A.q || c.name.includes(A.q) || c.phone.includes(A.q)).map(c => `<div class="adm-item"><div class="top"><div class="who"><b>${esc(c.name)}</b><span>${esc(c.phone)} · ${c.visits || 0} טיפולים${c.last_visit ? ' · ביקרה ' + esc(fmtDateShort(c.last_visit)) : ''}</span></div><div style="display:flex;gap:8px;align-items:center">${Number(c.has_intake) > 0 ? '<span class="badge b-approved">טופס ✓</span>' : '<span class="badge b-pending">טופס חסר</span>'}${c.status === 'pending' ? '<span class="badge b-pending">ממתין לאישור</span>' : c.status === 'disabled' ? '<span class="badge b-cancel">מושבת</span>' : '<span class="badge b-approved">פעיל</span>'}<button class="mini-btn" data-act="client-open" data-id="${c.id}">כרטיס לקוחה</button></div></div></div>`).join('') || '<div class="notice">לא נמצאו לקוחות.</div>'}</div>`;
  }
  if (t === 'client') {
    const cd = d.cd; if (!cd) return '<div class="loader"></div>'; const c = cd.client;
    return `<button class="mini-btn" data-act="adm-tab" data-tab="clients" style="margin-bottom:14px">→ חזרה לרשימה</button><h2>${esc(c.name)}</h2><p class="muted">${esc(c.phone)} · כרטיס לקוחה</p>
      <div class="admin-nav" style="display:flex;gap:8px;margin-bottom:18px"><button class="mini-btn ${c.status === 'active' ? 'solid' : ''}" data-act="client-status" data-id="${c.id}" data-status="active">גישה פעילה</button><button class="mini-btn ${c.status === 'disabled' ? 'solid' : ''}" data-act="client-status" data-id="${c.id}" data-status="disabled">השעיית גישה</button></div>
      <div class="card" style="margin-bottom:18px"><h3>הצהרת בריאות והסכמה</h3>${intakeAdminHtml(cd.intake)}</div>
      <div class="card" style="margin-bottom:18px"><h3>היסטוריה</h3>${cd.history.length ? cd.history.map(h => `<div class="tl-item" style="margin-bottom:10px"><span class="tl-dot"></span><div><b>${esc(h.treatment)}</b> <span>${esc(h.date)}</span>${h.summary ? `<p style="margin:4px 0 0">${esc(h.summary)}</p>` : ''}${h.private_note ? `<p class="muted" style="font-size:13px">הערה פנימית: ${esc(h.private_note)}</p>` : ''}</div></div>`).join('') : '<p class="muted">אין רישומי טיפול עדיין.</p>'}
        <form id="histForm" style="margin-top:16px;border-top:1px dashed var(--line);padding-top:14px"><h4>הוספת טיפול שבוצע</h4><div class="row3"><label class="field"><span>תאריך</span><input type="date" id="histDate" value="${dstr(new Date())}"></label><label class="field"><span>טיפול</span><input id="histTreat" placeholder="לדוגמה: טיפול פנים קלאסי"></label><label class="field"><span>סיכום ללקוחה</span><input id="histSum"></label></div><label class="field"><span>הערה פנימית (לא מוצגת ללקוחה)</span><input id="histPriv"></label><button class="btn btn-primary btn-sm">שמירת רישום</button></form></div>
      <div class="card" style="margin-bottom:18px"><h3>שגרת טיפוח ביתית</h3><label class="field"><span>בוקר</span><textarea id="rtM" rows="2">${esc(cd.routine ? cd.routine.morning || '' : '')}</textarea></label><label class="field"><span>ערב</span><textarea id="rtE" rows="2">${esc(cd.routine ? cd.routine.evening || '' : '')}</textarea></label><button class="btn btn-primary btn-sm" data-act="routine-save" data-id="${c.id}">שמירת שגרה</button></div>
      <div class="card"><h3>תורים (${cd.bookings.length})</h3>${cd.bookings.map(b => apptCard(b)).join('') || '<p class="muted">אין תורים.</p>'}</div>`;
  }
  if (t === 'treatments') {
    const tr = d.tr; if (!tr) return '<div class="loader"></div>';
    return `<h2>מחירון וטיפולים</h2><div class="card" style="overflow:auto"><table class="tbl"><thead><tr><th>טיפול</th><th>קטגוריה</th><th>מחיר</th><th>עד</th><th>דקות</th><th>היוועצות</th><th>הבא (ימים)</th><th>פעיל</th><th></th></tr></thead><tbody>${tr.map(x => `<tr data-row="${esc(x.id)}"><td><input type="text" class="tr-name" value="${esc(x.name)}"></td><td><select class="tr-cat">${D.categories.map(c => `<option ${c === x.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></td><td><input type="number" class="tr-price" value="${x.price == null ? '' : x.price}" placeholder="—"></td><td><input type="number" class="tr-pmax" value="${x.price_max == null ? '' : x.price_max}"></td><td><input type="number" class="tr-dur" value="${x.duration}"></td><td><input type="checkbox" class="tr-cons" ${truthy(x.consult) ? 'checked' : ''}></td><td><input type="number" class="tr-next" min="0" style="width:72px" value="${x.next_days == null ? '' : x.next_days}" placeholder="—"></td><td><input type="checkbox" class="tr-act" ${truthy(x.active) ? 'checked' : ''}></td><td><button class="mini-btn" data-act="treat-save" data-id="${esc(x.id)}">שמירה</button></td></tr>`).join('')}</tbody></table></div>
      <div class="card" style="margin-top:18px"><h4>הוספת טיפול חדש</h4><form id="newTreatForm"><div class="row3"><label class="field"><span>שם</span><input id="ntName" required></label><label class="field"><span>קטגוריה</span><select id="ntCat">${D.categories.map(c => `<option>${c}</option>`).join('')}</select></label><label class="field"><span>מחיר (ריק = היוועצות)</span><input id="ntPrice" type="number"></label></div><div class="row2"><label class="field"><span>משך בדקות</span><input id="ntDur" type="number" value="60"></label><label class="field"><span>תיאור</span><input id="ntDesc"></label><label class="field"><span>מרווח להמלצה על הטיפול הבא (ימים)</span><input id="ntNext" type="number" min="0" placeholder="למשל 30"></label></div><button class="btn btn-primary btn-sm">הוספה</button></form></div>`;
  }
  if (t === 'followups') {
    const fu = d.fu; if (!fu) return '<div class="loader"></div>';
    const today = fu.today; const list = fu.followups || [];
    const soonUntil = addDaysStr(today, 14);
    const dueL = list.filter(x => x.due_date <= today);
    const soonL = list.filter(x => x.due_date > today && x.due_date <= soonUntil);
    const laterL = list.filter(x => x.due_date > soonUntil);
    const fuRow = x => {
      const dd = Math.round((parseD(x.due_date) - parseD(today)) / 86400000);
      const when = dd < 0 ? 'באיחור ' + (-dd) + ' ימים' : dd === 0 ? 'להיום' : 'בעוד ' + dd + ' ימים';
      return `<div class="adm-item" style="margin-bottom:10px"><div class="top"><div class="who"><b>${esc(x.client_name)} · ${esc(x.treatment_name)}</b><span>${esc(x.client_phone)} · טיפול אחרון: ${esc(fmtDateShort(x.done_date))} · מומלץ מ־${esc(fmtDateShort(x.due_date))} (${when})</span></div></div><div class="actions"><button class="mini-btn good" data-act="fu-remind" data-id="${x.id}">שליחת תזכורת</button><button class="mini-btn solid" data-act="fu-book" data-id="${x.id}">קביעת תור</button><button class="mini-btn bad" data-act="fu-dismiss" data-id="${x.id}">הסרה</button></div></div>`;
    };
    return `<h2>הטיפול הבא</h2><p class="muted">אחרי כל טיפול שסומן כהושלם, המערכת מחכה את המרווח שהוגדר לאותו טיפול ומציעה ללקוחה לקבוע את הטיפול הבא.</p>${!list.length ? '<div class="notice ok">אין מעקבים פתוחים כרגע. הכול מסודר ✨</div>' : ''}${dueL.length ? `<h3>הגיע הזמן · ${dueL.length}</h3><div class="adm-list">${dueL.map(fuRow).join('')}</div>` : ''}${soonL.length ? `<h3 style="margin-top:22px">בקרוב · 14 הימים הקרובים</h3><div class="adm-list">${soonL.map(fuRow).join('')}</div>` : ''}${laterL.length ? `<h3 style="margin-top:22px">בהמשך</h3><div class="adm-list">${laterL.map(fuRow).join('')}</div>` : ''}`;
  }
  if (t === 'waitlist') {
    const wl = d.wl; if (!wl) return '<div class="loader"></div>';
    return `<h2>רשימת המתנה</h2>${wl.length ? `<div class="adm-list">${wl.map(w => `<div class="adm-item"><div class="top"><div class="who"><b>${esc(w.client_name)} · ${esc(w.treatment_name)}</b><span>${esc(w.client_phone)} ${w.from_date ? '· מ־' + esc(w.from_date) : ''} ${w.to_date ? 'עד ' + esc(w.to_date) : ''} ${w.pref ? '· ' + esc(w.pref) : ''}</span></div>${badge(w.status === 'offered' ? 'alternative' : 'pending')}</div><div class="actions">${w.status === 'waiting' ? `<button class="mini-btn good" data-act="wl-offer" data-id="${w.id}">הצעת מועד</button>` : `<span class="muted">הוצע: ${esc(w.offer_date || '')} ${esc(w.offer_time || '')}</span>`}<button class="mini-btn bad" data-act="wl-del" data-id="${w.id}">הסרה</button></div></div>`).join('')}</div>` : '<div class="notice">רשימת ההמתנה ריקה.</div>'}`;
  }
  if (t === 'broadcast') {
    const csAll = d.bclients; if (!csAll) return '<div class="loader"></div>';
    const bc = A.bc || (A.bc = bcNew());
    const cs = bcPool(A);
    const isSel = c => bc.sel === null || bc.sel === undefined || !!bc.sel[c.id];
    const chosen = cs.filter(isSel);
    const sentCount = chosen.filter(c => bc.sent[c.id]).length;
    return `<h2>הודעות תפוצה</h2><p class="muted">שלוש דרכים פשוטות: בוחרת תבנית, עורכת כרצונך, בוחרת נמענות ולוחצת „פתיחת בוואטסאפ”. כל נמענת נפתחת עם ההודעה מוכנה לשליחה — בלי בינה מלאכותית ובלי הקלדות.</p>
      <div class="card" style="margin-bottom:18px"><h3>1. בחירת תבנית</h3><div style="display:flex;gap:8px;flex-wrap:wrap">${BC_TPL.map(x => `<button class="mini-btn ${x.id === bc.tpl ? 'solid' : ''}" data-act="bc-tpl" data-id="${x.id}">${esc(x.name)}</button>`).join('')}</div></div>
      <div class="card" style="margin-bottom:18px"><h3>2. נושא ותוכן ההודעה</h3>
        <label class="field"><span>נושא ההודעה</span><input id="bcSubject" value="${esc(bc.subject)}"></label>
        <label class="field"><span>תוכן ההודעה (אפשר לערוך)</span><textarea id="bcText" rows="16" style="font-size:15px;line-height:1.75">${esc(bc.text)}</textarea></label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="mini-btn solid" data-act="bc-copy">העתקת ההודעה</button><button class="mini-btn" data-act="bc-save">שמירת השינויים בתבנית</button><button class="mini-btn" data-act="bc-reset">איפוס התבנית למקור</button></div>
        <p class="muted" style="font-size:13px;margin-top:10px">אפשר לערוך חופשית ולשמור — השינוי יישמר במכשיר שלך. אפשר לכתוב {שם} והמערכת תחליף אותו בשם הפרטי של הלקוחה.</p></div>
      <div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">3. נמענות</h3><span class="muted">נבחרו ${chosen.length} מתוך ${cs.length} לקוחות פעילות · סומנו כנשלחו ${sentCount}</span></div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0"><span class="muted" style="font-size:14px">סינון נמענות:</span><select id="bcFilter" class="search" style="margin:0;max-width:260px"><option value="all" ${(bc.filter || 'all') === 'all' ? 'selected' : ''}>כל הלקוחות הפעילות</option><option value="new30" ${bc.filter === 'new30' ? 'selected' : ''}>נרשמו ב־30 הימים האחרונים</option><option value="hasform" ${bc.filter === 'hasform' ? 'selected' : ''}>מילאו טופס בריאות</option><option value="noform" ${bc.filter === 'noform' ? 'selected' : ''}>ללא טופס בריאות</option><option value="dormant60" ${bc.filter === 'dormant60' ? 'selected' : ''}>לא ביקרו 60+ יום</option></select></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0"><button class="mini-btn" data-act="bc-all">בחירת כל הלקוחות הפעילות</button><button class="mini-btn" data-act="bc-none">ניקוי הבחירה</button>${sentCount ? '<button class="mini-btn" data-act="bc-sent-reset">איפוס סימון „נשלח”</button>' : ''}</div>
        ${cs.length ? `<div style="max-height:330px;overflow:auto;border:1px solid var(--line);border-radius:14px;padding:4px 10px">${cs.map(c => `<label style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 2px;border-bottom:1px solid var(--line);cursor:pointer"><span style="display:flex;gap:8px;align-items:center"><input type="checkbox" class="bc-rcpt" data-id="${c.id}" ${isSel(c) ? 'checked' : ''}><b>${esc(c.name)}</b></span><span class="muted" style="font-size:13px">${esc(c.phone)}${bc.sent[c.id] ? ' · ✓ נשלח' : ''}</span></label>`).join('')}</div>` : '<div class="notice">אין עדיין לקוחות פעילות. אשרי כרטיס לקוחה או הוסיפי לקוחה חדשה.</div>'}
        <div style="margin-top:16px;display:flex;gap:12px;flex-wrap:wrap;align-items:center"><button class="btn btn-primary btn-sm" data-act="bc-next" ${chosen.length ? '' : 'disabled'}>פתיחת בוואטסאפ לנמענת הבאה · נותרו ${Math.max(0, chosen.length - sentCount)}</button><span class="muted" style="font-size:13px">נפתח חלון וואטסאפ עם ההודעה מוכנה. אחרי השליחה לוחצים שוב על הכפתור וממשיכים לנמענת הבאה.</span></div></div>`;
  }
  if (t === 'messages') {
    const ms = d.msgs; if (!ms) return '<div class="loader"></div>';
    return `<h2>הודעות שנשלחו</h2><p class="muted">כל הודעה נשמרת עם כפתור שליחה בוואטסאפ למספר הלקוחה.</p><div class="adm-list">${ms.map(m => `<div class="adm-item"><div class="top"><div class="who"><b>${esc(({ otp: 'קוד כניסה', request: 'בקשת תור', approved: 'אישור תור', alternative: 'הצעת מועד חלופי', declined: 'דחייה', cancelled: 'ביטול', reminder: 'תזכורת', changed: 'שינוי תור', wait_offer: 'הצעת מועד מרשימת המתנה', welcome: 'פתיחת כרטיס', registration: 'הרשמה חדשה', new_request: 'בקשת תור חדשה', change_request: 'בקשת שינוי', followup: 'תזכורת טיפול הבא' }[m.kind] || m.kind))}</b><span>${esc(m.to_phone)} · ${esc((m.at || '').replace('T', ' ').slice(0, 16))} · ${m.status === 'sent' ? 'נשלח' : m.status === 'failed' ? 'כשל בשליחה' : 'נשמר'} ${esc(m.provider_id || '')}</span></div><a class="mini-btn good" target="_blank" rel="noopener" href="${wa(m.text, m.to_phone)}">שלח בוואטסאפ</a></div><div class="note">${esc(m.text)}</div></div>`).join('') || '<div class="notice">אין עדיין הודעות.</div>'}</div>`;
  }
  if (t === 'settings') {
    const s = d.set; if (!s) return '<div class="loader"></div>';
    const wd = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
    return `<h2>הגדרות</h2><div class="card" style="margin-bottom:18px"><h3>ימי ושעות עבודה</h3><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">${wd.map((n, i) => `<label style="display:flex;gap:6px;align-items:center;border:1px solid var(--line);padding:8px 12px;border-radius:12px"><input type="checkbox" class="set-day" value="${i}" ${s.workDays.includes(i) ? 'checked' : ''}> ${n}</label>`).join('')}</div>
      <div class="row3"><label class="field"><span>פתיחה</span><input type="time" id="setFrom" value="${esc(s.openFrom)}"></label><label class="field"><span>סגירה</span><input type="time" id="setTo" value="${esc(s.openTo)}"></label><label class="field"><span>רווח בין תורים (דקות)</span><input type="number" id="setBuf" value="${s.buffer}"></label></div>
      <div class="row3"><label class="field"><span>מרווח פתיחת שעות (דקות)</span><input type="number" id="setStep" value="${s.slotStep}"></label><label class="field"><span>פתיחת יומן קדימה (ימים)</span><input type="number" id="setWin" value="${s.windowDays}"></label><label class="field"><span>תוקף בקשת תור (שעות)</span><input type="number" id="setTtl" value="${s.requestTtlHours}"></label></div>
      <button class="btn btn-primary btn-sm" data-act="set-save">שמירת הגדרות</button></div>
      <div class="card" style="margin-bottom:18px"><h3>חסימת ימים (חופשות)</h3><div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px"><input type="date" id="blkDate" class="search" style="margin:0;max-width:190px"><input id="blkReason" class="search" placeholder="סיבה (אופציונלי)" style="margin:0;max-width:240px"><button class="mini-btn bad" data-act="block-add">חסימת היום</button></div>${(d.blocks || []).map(b => `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)"><span>${esc(fmtDate(b.date))} ${b.reason ? '· ' + esc(b.reason) : ''}</span><button class="mini-btn" data-act="block-del" data-date="${esc(b.date)}">הסרה</button></div>`).join('') || '<p class="muted">אין ימים חסומים.</p>'}</div>
      <div class="card" style="margin-bottom:18px"><h3>קוד כניסה</h3>${d.pinDefault ? '<div class="notice bad">הקוד עדיין ברירת מחדל. מומלץ להחליף אותו מיד לקוד אישי.</div>' : '<p class="muted">הקוד האישי שלך מוגדר.</p>'}<div style="display:flex;gap:10px;flex-wrap:wrap"><input id="newPin" type="password" inputmode="numeric" class="search" placeholder="קוד חדש (4–8 ספרות)" style="margin:0;max-width:240px"><button class="mini-btn solid" data-act="pin-save">החלפת קוד</button></div></div>
      <div class="card" style="margin-bottom:18px"><h3>סנכרון ליומן גוגל</h3><p class="muted">הוסיפי את כתובת ההרשמה ליומן גוגל שלך: כל תור שייקבע, ישתנה או יתבטל באפליקציה יופיע שם אוטומטית.</p>${d.cal && d.cal.url ? `<input class="search" readonly value="${esc(d.cal.url)}" style="direction:ltr;font-size:13px;max-width:none;width:100%"><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px"><button class="mini-btn solid" data-act="cal-copy">העתקת הקישור</button><a class="mini-btn" href="${esc(d.cal.webcal || d.cal.url.replace('https://', 'webcal://'))}">פתיחה ביומן גוגל</a></div><ol class="muted" style="font-size:14px;margin-top:12px;line-height:1.9"><li>ביומן גוגל במחשב: „יומנים אחרים” ← ＋ ← „הוספה באמצעות כתובת URL”.</li><li>מדביקים את הקישור ומאשרים.</li><li>התורים יופיעו אוטומטית; גוגל מרעננת את היומן כל כמה שעות.</li></ol>` : '<p class="muted">טוען...</p>'}</div>
      <div class="card"><h3>סטטוס חיבורים</h3><p>SMS: ${d.sms && d.sms.configured ? '<span class="badge b-approved">מחובר · ' + esc(d.sms.provider) + '</span>' : '<span class="badge b-pending">לא מחובר — קוד ההדגמה מוצג במסך</span>'}</p><button class="mini-btn" data-act="rem-run">שליחת תזכורות למחר</button></div>
      ${pushBox(true)}`;
  }
  return '';
}

function bookModal(title, onSaved, pre) {
  const clients = (ST.admin.data.clients || []);
  const tr = bookableList();
  openModal('<div class="eyebrow">MANUAL BOOKING</div><h2 style="font-size:1.8rem">' + esc(title) + '</h2><form id="mbForm"><label class="field"><span>לקוחה</span><select id="mbClient">' + clients.map(c => '<option value="' + c.id + '" data-phone="' + esc(c.phone) + '"' + (pre && String(pre.clientId) === String(c.id) ? ' selected' : '') + '>' + esc(c.name) + ' · ' + esc(c.phone) + '</option>').join('') + '</select></label><label class="field"><span>טיפול</span><select id="mbTreat">' + tr.map(t => '<option value="' + esc(t.id) + '"' + (pre && String(pre.treatmentId) === String(t.id) ? ' selected' : '') + '>' + esc(t.name) + ' · ' + esc(fmtPrice(t)) + '</option>').join('') + '</select></label><div class="row2"><label class="field"><span>תאריך</span><input type="date" id="mbDate" value="' + esc((pre && pre.date) || dstr(new Date())) + '"></label><label class="field"><span>שעה</span><input type="time" id="mbTime" step="900" value="' + esc((pre && pre.time) || '10:00') + '"></label></div><div id="mbMsg"></div><button class="btn btn-primary btn-block">קביעת תור מאושר</button></form>');
  $('#mbForm').addEventListener('submit', async e => {
    e.preventDefault();
    try { await API.post('/api/admin/bookings', { clientId: Number($('#mbClient').value), treatmentId: $('#mbTreat').value, date: $('#mbDate').value, time: $('#mbTime').value }, { admin: true }); closeModal(); toast('התור נקבע'); onSaved && onSaved(); }
    catch (err) { $('#mbMsg').innerHTML = '<div class="notice bad">' + esc(err.message) + '</div>'; }
  });
}

/* ---------- EVENT HANDLING ---------- */
async function act(fn, okMsg) {
  try { await fn(); if (okMsg) toast(okMsg); } catch (e) { toast(e.message || 'שגיאה'); }
  if (route().name === 'admin') admLoad(); else { await loadMe(); render(); }
}
const ACTIONS = {
  'login-restart': () => { ST.login.step = 'phone'; ST.login.demo = ''; ST.login.err = ''; render(); },
  'send-otp': () => sendOtp(ST.login.next),
  'verify-otp': () => verifyOtp(),
  'logout': () => logout(),
  'close-modal': () => closeModal(),
  'open-register': () => registerModal(),
  'chip': el => { ST.filter = el.dataset.cat; render(); },
  'book': el => { ST.wiz = { step: 2, tid: el.dataset.tid, date: null, time: null, note: '', days: null, cal: null, loading: false, err: null, done: null }; go('#/booking'); loadDays(el.dataset.tid); },
  'wait': el => { if (!API.clientToken()) { toast('כדי להצטרף לרשימת המתנה צריך להתחבר לאזור האישי'); go('#/personal'); return; } waitlistModal(el.dataset.tid); },
  'pick-t': el => { ST.wiz.tid = el.dataset.tid; ST.wiz.step = 2; ST.wiz.date = null; ST.wiz.time = null; loadDays(el.dataset.tid); },
  'pick-date': el => { ST.wiz.date = el.dataset.date; ST.wiz.cal = String(el.dataset.date || '').slice(0, 7) || null; ST.wiz.time = null; render(); },
  'cal-nav': el => { if (el.dataset.ym) { ST.wiz.cal = el.dataset.ym; render(); } },
  'pick-time': el => { ST.wiz.time = el.dataset.time; render(); },
  'to-confirm': () => { ST.wiz.step = 3; render(); },
  'wiz-back': () => { ST.wiz.step = 1; render(); },
  'wiz-back2': () => { ST.wiz.step = 2; render(); },
  'wiz-submit': () => submitBooking(),
  'wiz-restart': () => { ST.wiz = { step: 1, tid: null, date: null, time: null, note: '', days: null, cal: null, loading: false, err: null, done: null }; render(); },
  'cancel-b': el => { if (!confirm('לבטל את הבקשה/התור? התזכורת תישלח ולא יהיה ניתן לשחזר.')) return; act(() => API.post('/api/bookings/' + el.dataset.id + '/cancel', {}), 'בוטל'); },
  'accept-alt': el => act(() => API.post('/api/bookings/' + el.dataset.id + '/accept-alternative', {}), 'המועד אושר!'),
  'decline-alt': el => act(() => API.post('/api/bookings/' + el.dataset.id + '/decline-alternative', {}), 'ההצעה נדחתה'),
  'change-b': el => changeModal(Number(el.dataset.id)),
  'open-waitlist': () => waitlistModal(null),
  'wl-cancel': el => act(() => API.post('/api/waitlist/' + el.dataset.id + '/cancel', {}), 'הוסר מרשימת ההמתנה'),
  'adm-login': async () => { const pin = ($('#admPin') || {}).value || ''; ST.admin.err = null; try { const r = await API.post('/api/admin/login', { pin }, { auth: false }); API.setAdminToken(r.token); ST.admin.token = r.token; ST.admin.tab = 'overview'; ST.admin.data = {}; render(); admLoad(); } catch (e) { ST.admin.err = e.message; render(); } },
  'adm-logout': () => { API.setAdminToken(null); ST.admin.token = null; ST.admin.data = {}; render(); },
  'adm-tab': el => admSet(el.dataset.tab),
  'ap-approve': el => act(() => API.post('/api/admin/bookings/' + el.dataset.id + '/approve', {}, { admin: true }), 'התור אושר ונשלחה הודעה'),
  'ap-decline': el => act(() => API.post('/api/admin/bookings/' + el.dataset.id + '/decline', {}, { admin: true }), 'הבקשה נדחתה'),
  'ap-approve-change': el => act(() => API.post('/api/admin/bookings/' + el.dataset.id + '/approve-change', {}, { admin: true }), 'השינוי אושר'),
  'ap-decline-change': el => act(() => API.post('/api/admin/bookings/' + el.dataset.id + '/decline-change', {}, { admin: true }), 'השינוי נדחה'),
  'ap-noshow': el => act(() => API.post('/api/admin/bookings/' + el.dataset.id + '/noshow', {}, { admin: true }), 'סומן: לא הגיעה'),
  'ap-alt': el => { const id = el.dataset.id; openModal('<h2 style="font-size:1.8rem">הצעת מועד חלופי</h2><form id="altForm"><div class="row2"><label class="field"><span>תאריך</span><input type="date" id="altDate" min="' + dstr(new Date()) + '"></label><label class="field"><span>שעה</span><input type="time" id="altTime" step="900"></label></div><div id="altMsg"></div><button class="btn btn-primary btn-block">שליחת ההצעה ללקוחה</button></form>'); $('#altForm').addEventListener('submit', async e => { e.preventDefault(); try { await API.post('/api/admin/bookings/' + id + '/alternative', { date: $('#altDate').value, time: $('#altTime').value }, { admin: true }); closeModal(); toast('ההצעה נשלחה'); admLoad(); } catch (err) { $('#altMsg').innerHTML = '<div class="notice bad">' + esc(err.message) + '</div>'; } }); },
  'ap-complete': el => { const id = el.dataset.id; openModal('<h2 style="font-size:1.8rem">סימון טיפול כהושלם</h2><form id="cmForm"><label class="field"><span>סיכום ללקוחה (יופיע באזור האישי)</span><textarea id="cmSum" rows="3"></textarea></label><button class="btn btn-primary btn-block">שמירה</button></form>'); $('#cmForm').addEventListener('submit', async e => { e.preventDefault(); try { const rr = await API.post('/api/admin/bookings/' + id + '/complete', { summary: $('#cmSum').value }, { admin: true }); closeModal(); toast('הטיפול סומן כהושלם' + (rr.followup ? ' · נקבע מעקב לטיפול הבא' : '')); admLoad(); } catch (err) { toast(err.message); } }); },
  'm-book-open': () => bookModal('קביעת תור ידנית', () => admLoad()),
  'client-approve': el => act(() => API.post('/api/admin/clients/' + el.dataset.id + '/status', { status: 'active' }, { admin: true }), 'הכרטיס אושר ונשלחה הודעה'),
  'client-status': el => act(() => API.post('/api/admin/clients/' + el.dataset.id + '/status', { status: el.dataset.status }, { admin: true }), 'עודכן'),
  'client-open': el => { ST.admin.clientId = Number(el.dataset.id); ST.admin.tab = 'client'; render(); admLoad(); },
  'client-new': () => { openModal('<h2 style="font-size:1.8rem">לקוחה חדשה</h2><form id="ncForm"><label class="field"><span>שם מלא</span><input id="ncName" required></label><label class="field"><span>טלפון</span><input id="ncPhone" required placeholder="05X-XXXXXXX"></label><div id="ncMsg"></div><button class="btn btn-primary btn-block">יצירה</button></form>'); $('#ncForm').addEventListener('submit', async e => { e.preventDefault(); try { await API.post('/api/admin/clients', { name: $('#ncName').value, phone: $('#ncPhone').value }, { admin: true }); closeModal(); toast('הלקוחה נוצרה'); admLoad(); } catch (err) { $('#ncMsg').innerHTML = '<div class="notice bad">' + esc(err.message) + '</div>'; } }); },
  'routine-save': el => act(() => API.post('/api/admin/clients/' + el.dataset.id + '/routine', { morning: $('#rtM').value, evening: $('#rtE').value }, { admin: true }), 'השגרה נשמרה'),
  'treat-save': el => { const row = el.closest('tr'); const id = el.dataset.id; act(() => API.put('/api/admin/treatments/' + id, { name: row.querySelector('.tr-name').value, cat: row.querySelector('.tr-cat').value, price: row.querySelector('.tr-price').value === '' ? null : Number(row.querySelector('.tr-price').value), priceMax: row.querySelector('.tr-pmax').value === '' ? null : Number(row.querySelector('.tr-pmax').value), duration: Number(row.querySelector('.tr-dur').value), consult: row.querySelector('.tr-cons').checked, active: row.querySelector('.tr-act').checked, nextDays: row.querySelector('.tr-next').value === '' ? null : Number(row.querySelector('.tr-next').value) }, { admin: true }), 'נשמר'); },
  'wl-offer': el => { const id = el.dataset.id; openModal('<h2 style="font-size:1.8rem">הצעת מועד מהמתנה</h2><form id="woForm"><div class="row2"><label class="field"><span>תאריך</span><input type="date" id="woDate"></label><label class="field"><span>שעה</span><input type="time" id="woTime" step="900"></label></div><div id="woMsg"></div><button class="btn btn-primary btn-block">שליחה</button></form>'); $('#woForm').addEventListener('submit', async e => { e.preventDefault(); try { await API.post('/api/admin/waitlist/' + id + '/offer', { date: $('#woDate').value, time: $('#woTime').value }, { admin: true }); closeModal(); toast('ההצעה נשלחה'); admLoad(); } catch (err) { $('#woMsg').innerHTML = '<div class="notice bad">' + esc(err.message) + '</div>'; } }); },
  'wl-del': el => act(() => API.del('/api/admin/waitlist/' + el.dataset.id, { admin: true }), 'הוסר'),
  'set-save': () => { const days = $$('.set-day').filter(x => x.checked).map(x => Number(x.value)); act(() => API.put('/api/admin/settings', { workDays: days, openFrom: $('#setFrom').value, openTo: $('#setTo').value, buffer: Number($('#setBuf').value), slotStep: Number($('#setStep').value), windowDays: Number($('#setWin').value), requestTtlHours: Number($('#setTtl').value) }, { admin: true }), 'ההגדרות נשמרו'); },
  'pin-save': () => act(() => API.post('/api/admin/pin', { pin: $('#newPin').value }, { admin: true }), 'הקוד הוחלף'),
  'block-add': () => act(() => API.post('/api/admin/blocks', { date: $('#blkDate').value, reason: $('#blkReason').value }, { admin: true }), 'היום נחסם'),
  'block-del': el => act(() => API.del('/api/admin/blocks/' + el.dataset.date, { admin: true }), 'החסימה הוסרה'),
  'cal-copy': el => { const i = el.closest('.card').querySelector('input'); const done = () => toast('הקישור הועתק'); if (navigator.clipboard) navigator.clipboard.writeText(i.value).then(done, () => toast('לא ניתן להעתיק — סמני והעתיקי ידנית')); else toast('סמני והעתיקי ידנית'); },
  'rem-run': async () => { try { const r = await API.post('/api/admin/reminders', {}, { admin: true }); toast('נשלחו ' + r.sent + ' תזכורות (דולגו ' + r.skipped + ')'); admLoad(); } catch (e) { toast(e.message); } },
  'fu-book-client': el => { ST.wiz = { step: 2, tid: el.dataset.tid, date: null, time: null, note: '', days: null, cal: null, loading: false, err: null, done: null }; go('#/booking'); loadDays(el.dataset.tid); },
  'fu-remind': el => act(() => API.post('/api/admin/followups/' + el.dataset.id + '/remind', {}, { admin: true }), 'התזכורת נשלחה'),
  'fu-dismiss': el => { if (!confirm('להסיר את המעקב?')) return; act(() => API.post('/api/admin/followups/' + el.dataset.id + '/dismiss', {}, { admin: true }), 'המעקב הוסר'); },
  'fu-book': el => { const f = ((ST.admin.data.fu || {}).followups || []).find(x => String(x.id) === String(el.dataset.id)); if (!f) return; bookModal('קביעת תור · ' + f.client_name, () => admLoad(), { clientId: f.client_id, treatmentId: f.treatment_id }); },
  'intake-open': () => intakeModal(),
  'push-on': () => pushEnable(false),
  'push-off': () => pushDisable(false),
  'apush-on': () => pushEnable(true),
  'apush-off': () => pushDisable(true),
  'push-test': () => pushTest()
};

/* ---------- BROADCAST ACTIONS ---------- */
Object.assign(ACTIONS, {
  'bc-tpl': el => { const A = ST.admin; const d = bcLoad(el.dataset.id); A.bc.tpl = d.tpl; A.bc.subject = d.subject; A.bc.text = d.text; render(); },
  'bc-copy': () => { const ta = $('#bcText'); if (!ta) return; try { ta.focus(); ta.select(); const ok = document.execCommand('copy'); toast(ok ? 'ההודעה הועתקה ללוח' : 'סימון הטקסט בוצע — העתיקי ידנית'); } catch (e) { toast('לא ניתן להעתיק אוטומטית'); } },
  'bc-save': () => { const A = ST.admin; try { localStorage.setItem('be_bc_' + A.bc.tpl, JSON.stringify({ subject: A.bc.subject, text: A.bc.text })); toast('התבנית נשמרה במכשיר'); } catch (e) { toast('השמירה נכשלה'); } },
  'bc-reset': () => { const A = ST.admin; try { localStorage.removeItem('be_bc_' + A.bc.tpl); } catch (e) {} const d = bcLoad(A.bc.tpl); A.bc.subject = d.subject; A.bc.text = d.text; render(); toast('התבנית אופסה למקור'); },
  'bc-all': () => { ST.admin.bc.sel = null; render(); },
  'bc-none': () => { ST.admin.bc.sel = {}; render(); },
  'bc-sent-reset': () => { ST.admin.bc.sent = {}; render(); },
  'bc-next': () => { const A = ST.admin, bc = A.bc; const cs = bcChosen(A); const c = cs.find(x => !bc.sent[x.id]); if (!c) { toast('כל הנמענות סומנו כנשלחו 🎉'); return; } bcOpen(c); },
  'bc-one': el => { const A = ST.admin; const c = (A.data.bclients || []).find(x => String(x.id) === String(el.dataset.id)); if (c) bcOpen(c); }
});
document.addEventListener('input', e => {
  const A = ST.admin; if (!A.bc) return;
  if (e.target.id === 'bcSubject') A.bc.subject = e.target.value;
  if (e.target.id === 'bcText') A.bc.text = e.target.value;
});
document.addEventListener('change', e => {
  const A = ST.admin; if (!A.bc) return;
  if (e.target.id === 'bcFilter') { A.bc.filter = e.target.value; A.bc.sel = null; render(); return; }
  if (e.target.classList && e.target.classList.contains('bc-rcpt')) {
    if (A.bc.sel === null || typeof A.bc.sel !== 'object') { A.bc.sel = {}; bcPool(A).forEach(c => { A.bc.sel[c.id] = true; }); }
    A.bc.sel[e.target.dataset.id] = e.target.checked;
  }
});

document.addEventListener('click', e => {
  const logo = e.target.closest('.logo');
  if (logo) {
    if (Date.now() < (ST.logoLock || 0)) { e.preventDefault(); return; }
    ST.logoTaps = (ST.logoTaps || 0) + 1;
    clearTimeout(ST.logoTimer);
    if (ST.logoTaps >= 8) {
      ST.logoTaps = 0; ST.logoLock = Date.now() + 1200; ST.admin.err = null;
      $('#mainNav').classList.remove('open');
      e.preventDefault(); go('#/admin'); return;
    }
    ST.logoTimer = setTimeout(() => { ST.logoTaps = 0; }, 2500);
  }
  const nav = e.target.closest('.main-nav a'); if (nav) { $('#mainNav').classList.remove('open'); }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACTIONS[el.dataset.act]; if (!fn) return;
  if (el.tagName === 'BUTTON' && el.type !== 'submit' && el.getAttribute('type') !== 'submit') e.preventDefault();
  fn(el);
});
document.addEventListener('submit', e => {
  if (e.target.id === 'histForm') { e.preventDefault(); const id = ST.admin.clientId; API.post('/api/admin/clients/' + id + '/history', { date: $('#histDate').value, treatment: $('#histTreat').value, summary: $('#histSum').value, privateNote: $('#histPriv').value }, { admin: true }).then(() => { toast('הרישום נשמר'); admLoad(); }).catch(err => toast(err.message)); }
  if (e.target.id === 'newTreatForm') { e.preventDefault(); API.post('/api/admin/treatments', { name: $('#ntName').value, cat: $('#ntCat').value, price: $('#ntPrice').value === '' ? null : Number($('#ntPrice').value), duration: Number($('#ntDur').value), desc: $('#ntDesc').value, nextDays: $('#ntNext').value === '' ? null : Number($('#ntNext').value) }, { admin: true }).then(() => { toast('הטיפול נוסף'); admLoad(); }).catch(err => toast(err.message)); }
});
document.addEventListener('input', e => { if (e.target.id === 'tSearch') { ST.q = e.target.value; const pos = e.target.selectionStart; render(); const el = $('#tSearch'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) {} } } if (e.target.id === 'cliSearch') { ST.admin.q = e.target.value; const pos = e.target.selectionStart; render(); const el = $('#cliSearch'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) {} } } });
document.addEventListener('change', e => { if (e.target.id === 'calDate') { ST.admin.date = e.target.value; ST.admin.data.day = null; render(); admLoad(); } });

/* ---------- ROUTER ---------- */
function render() {
  const r = route();
  const views = { home: viewHome, treatments: viewTreatments, booking: viewBooking, personal: viewPersonal, admin: viewAdmin };
  if (!ST.treatments && !ST.loadError && r.name !== 'admin') { app.innerHTML = '<div class="loader"></div>'; return; }
  if (ST.loadError && !ST.treatments) { app.innerHTML = '<div class="wrap page"><div class="notice bad">' + esc(ST.loadError) + '</div><button class="btn btn-primary" onclick="location.reload()">ניסיון חוזר</button></div>'; return; }
  app.innerHTML = (views[r.name] || viewHome)();
  $$('.main-nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === ('#/' + (r.name === 'home' ? '' : r.name))));
  if (r.name === 'admin' && ST.admin.token && !ST.admin.loading && ST.admin.data[ST.admin.tab === 'overview' ? 'ov' : ST.admin.tab === 'reports' ? 'rp' : ST.admin.tab === 'requests' ? 'req' : ST.admin.tab === 'calendar' ? 'day' : ST.admin.tab === 'clients' ? 'clients' : ST.admin.tab === 'client' ? 'cd' : ST.admin.tab === 'treatments' ? 'tr' : ST.admin.tab === 'waitlist' ? 'wl' : ST.admin.tab === 'followups' ? 'fu' : ST.admin.tab === 'messages' ? 'msgs' : ST.admin.tab === 'broadcast' ? 'bclients' : 'set'] === undefined) admLoad();
}
window.addEventListener('hashchange', () => { render(); window.scrollTo({ top: 0, behavior: 'instant' }); });
$('#burger').addEventListener('click', () => { const n = $('#mainNav'); n.classList.toggle('open'); });
window.addEventListener('scroll', () => $('#siteHeader').classList.toggle('scrolled', window.scrollY > 8));

async function init() {
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
  try {
    const cat = await API.get('/api/catalog', { auth: false });
    ST.treatments = cat.treatments; ST.settings = cat.settings; ST.sms = cat.sms;
  } catch (e) { ST.loadError = e.message; }
  if (API.clientToken()) await loadMe();
  render();
  if ('serviceWorker' in navigator) { try { navigator.serviceWorker.register('./sw.js'); } catch (e) {} }
  const r = route();
  if (r.name === 'booking' && r.q.get('t')) { ST.wiz = { step: 2, tid: r.q.get('t'), date: null, time: null, note: '', days: null, cal: null, loading: false, err: null, done: null }; if (API.clientToken()) loadDays(ST.wiz.tid); }
  if (r.name === 'admin' && ST.admin.token) admLoad();
}
init();
})();

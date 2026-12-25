// Сайт объекта для подрядчика (TECH-OM HH DESIGN) — шаблон tools/site/template, данные объекта — site.json
// (tools/site/build_site.py из <объект>/site/site.config.json).
// Вкладки: визуализации (галерея крупных карточек; нажатие — вид плавно раскрывается во весь экран, меню сверху остаётся),
// 3D-прогулка (модель грузится при первом открытии), чертежи (листы и PDF).
// Надписи — сразу на двух языках в одной ячейке (видна одна): смена языка ничего не сдвигает и не обрезает.
// Приложение: manifest.webmanifest + sw.js — «Установить» (Android, ПК) или «На экран „Домой“» (iPhone): открывается без адресной строки.
import { createWork } from './work.js?v=202612250810';
const VER = '202612250810';                       // версия сборки: браузер не берёт старые файлы из кэша

const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 11 || n % 100 > 14) ? b : c;   // 1 лист, 2 листа, 5 листов
const T = {
  ru: {
    tab_renders: 'Визуализации', tab_walk: '3D-прогулка', tab_drawings: 'Документы', tab_walk_s: '3D', tab_plan: 'План работ', tab_fin: 'Финансы',
    f_views: 'визуализаций', f_sheets: n => pl(n, 'документ', 'документа', 'документов'), m2: 'м²',
    in3d: 'Встать сюда в 3D', open: 'Открыть во весь экран',
    close: 'Закрыть', prev: 'Предыдущий', next: 'Следующий', zin: 'Увеличить', zout: 'Уменьшить',
    load_h: '3D-прогулка', loading: 'Загрузка модели', mb: 'МБ',
    m_walk: 'Прогулка', m_over: 'Сверху', auto: 'Свет по присутствию', auto_hint: 'включается, когда входите в комнату',
    points: 'Точки обзора', points_hint: 'встать, как на визуализации', points_swipe: 'листайте вбок →', start: 'Вход',
    help_h: 'Как ходить', help_ok: 'Понятно', help_btn: 'Как ходить', light_on: 'свет включён', light_off: 'свет выключен',
    help_pc: ['Осмотреться — тяните мышью, приблизить — колесо', 'Идти — ↑ ↓ или W S, повернуть — ← → или Q E', 'Нажмите на пол — пройти туда, на план — в комнату', 'Точки обзора внизу — встать, откуда снята визуализация'],
    help_doors: 'Двери открываются сами', help_light: ', свет включается при входе', help_booth: 'Zoom-кабинка: красная — занята, зелёная — свободна',
    help_touch: ['Осмотреться — ведите пальцем, приблизить — двумя пальцами', 'Идти — джойстик слева внизу или нажмите на пол', 'Точки обзора внизу — встать, откуда снята визуализация'],
    booth: (i, b) => `Zoom-кабинка ${i} · ${b ? 'занята' : 'свободна'}`,
    lightOn: r => `Свет включён · ${r}`, lightOff: r => `Свет выключен · ${r}`,
    noWebgl: 'Браузер не показывает 3D (нет WebGL). Визуализации и документы — в соседних вкладках.', fail: 'Модель не загрузилась. Обновите страницу.',
    d_h: 'Документы', d_all: 'Документы', s_floors: 'Этажи', upl: 'Загрузить', wait: 'Ждёт решения', panel: 'Открыть в панели', d_no: 'Документов пока нет', e_401: 'Вход устарел — войдите снова', e_load: 'Проект не загрузился — обновите страницу',
    d_n: n => `${n}\u00a0${pl(n, 'документ', 'документа', 'документов')}`,
    fl_n: (n, u) => [n || !u ? `${n}\u00a0${pl(n, 'чертёж', 'чертежа', 'чертежей')}` : '', u ? `${u}\u00a0${pl(u, 'файл', 'файла', 'файлов')}` : ''].filter(Boolean).join(', '),
    sheets_sub: (n, d, f) => `${n} ${pl(n, 'лист', 'листа', 'листов')}${f ? ' ' + f : ''}${d ? `, редакция ${d}` : ''}`, dl_sheet: 'Скачать лист', dl_file: 'Скачать файл',
    dsw_work: 'Рабочие чертежи', dsw_src: 'Чертежи здания', dsw_up: 'Загруженные', dsw_work_s: 'Рабочие', dsw_src_s: 'Здание', dsw_up_s: 'Загруженные', dsw_con: 'От подрядчика', dsw_con_s: 'Подрядчик', up_n: n => `${n}\u00a0${pl(n, 'файл', 'файла', 'файлов')}`, s_back: 'Назад', s_page: (i, n) => `стр.\u00a0${i}\u00a0из\u00a0${n}`,
    s_n: n => `${n}\u00a0${pl(n, 'чертёж', 'чертежа', 'чертежей')}`, s_all: (n, f) => `${n} ${pl(n, 'чертёж', 'чертежа', 'чертежей')} в ${f} ${f % 10 === 1 && f % 100 !== 11 ? 'папке' : 'папках'}`,
    sheetOf: (i, n) => `Лист ${i} / ${n}`, pdf: 'Скачать PDF', foot: d => `редакция ${d}`, gfoot: n => `${n} визуализаций`,
    install: 'Установить', fs: 'Во весь экран', fsx: 'Выйти из полноэкранного режима',
    ios_h: 'Как приложение', ok: 'Понятно',
    ios: ['Нажмите «Поделиться» в Safari (квадрат со стрелкой)', 'Выберите «На экран „Домой“»', 'Откройте значок — сайт откроется как приложение, без адресной строки'],
    and: ['Откройте меню браузера (три точки)', 'Выберите «Установить приложение» или «Добавить на главный экран»', 'Откройте значок — сайт откроется как приложение, без адресной строки']
  },
  en: {
    tab_renders: 'Renders', tab_walk: '3D walk', tab_drawings: 'Documents', tab_walk_s: '3D', tab_plan: 'Work plan', tab_fin: 'Finance',
    f_views: 'renders', f_sheets: n => n === 1 ? 'document' : 'documents', m2: 'm²',
    in3d: 'Stand here in 3D', open: 'Open full screen',
    close: 'Close', prev: 'Previous', next: 'Next', zin: 'Zoom in', zout: 'Zoom out',
    load_h: '3D walk', loading: 'Loading model', mb: 'MB',
    m_walk: 'Walk', m_over: 'Top view', auto: 'Presence lighting', auto_hint: 'turns on as you enter a room',
    points: 'Viewpoints', points_hint: 'stand where a render was taken', points_swipe: 'swipe sideways →', start: 'Entrance',
    help_h: 'How to walk', help_ok: 'Got it', help_btn: 'How to walk', light_on: 'light on', light_off: 'light off',
    help_pc: ['Look around — drag the mouse, zoom — the wheel', 'Walk — ↑ ↓ or W S, turn — ← → or Q E', 'Click the floor to go there, the plan to jump to a room', 'Viewpoints at the bottom — stand where a render was taken'],
    help_doors: 'Doors open by themselves', help_light: ', lights switch on as you enter', help_booth: 'Zoom booth: red — occupied, green — free',
    help_touch: ['Look around — slide a finger, zoom — two fingers', 'Walk — the joystick at bottom left, or tap the floor', 'Viewpoints at the bottom — stand where a render was taken'],
    booth: (i, b) => `Zoom booth ${i} · ${b ? 'occupied' : 'free'}`,
    lightOn: r => `Light on · ${r}`, lightOff: r => `Light off · ${r}`,
    noWebgl: 'This browser cannot show 3D (no WebGL). Renders and documents are in the other tabs.', fail: 'The model did not load. Please reload the page.',
    d_h: 'Documents', d_all: 'Documents', s_floors: 'Floors', upl: 'Upload', wait: 'Awaiting decision', panel: 'Open in panel', d_no: 'No documents yet', e_401: 'Session expired — sign in again', e_load: 'The project did not load — refresh the page',
    d_n: n => `${n}\u00a0${n === 1 ? 'document' : 'documents'}`,
    fl_n: (n, u) => [n || !u ? `${n}\u00a0${n === 1 ? 'drawing' : 'drawings'}` : '', u ? `${u}\u00a0${u === 1 ? 'file' : 'files'}` : ''].filter(Boolean).join(', '),
    sheets_sub: (n, d, f) => `${n} ${f ? f + ' ' : ''}${n === 1 ? 'sheet' : 'sheets'}${d ? `, revision ${d}` : ''}`, dl_sheet: 'Download sheet', dl_file: 'Download file',
    dsw_work: 'Working drawings', dsw_src: 'Building drawings', dsw_up: 'Uploaded', dsw_work_s: 'Working', dsw_src_s: 'Building', dsw_up_s: 'Uploaded', dsw_con: 'From contractor', dsw_con_s: 'Contractor', up_n: n => `${n}\u00a0${n === 1 ? 'file' : 'files'}`, s_back: 'Back', s_page: (i, n) => `page\u00a0${i}\u00a0of\u00a0${n}`,
    s_n: n => `${n}\u00a0${n === 1 ? 'drawing' : 'drawings'}`, s_all: (n, f) => `${n} ${n === 1 ? 'drawing' : 'drawings'} in ${f} ${f === 1 ? 'folder' : 'folders'}`,
    sheetOf: (i, n) => `Sheet ${i} / ${n}`, pdf: 'Download PDF', foot: d => `revision ${d}`, gfoot: n => `${n} renders`,
    install: 'Install app', fs: 'Full screen', fsx: 'Exit full screen',
    ios_h: 'As an app', ok: 'Got it',
    ios: ['Tap Share in Safari (the square with an arrow)', 'Choose “Add to Home Screen”', 'Open the icon — the site opens as an app, without the address bar'],
    and: ['Open the browser menu (three dots)', 'Choose “Install app” or “Add to Home screen”', 'Open the icon — the site opens as an app, without the address bar']
  }
};
const LANGS = ['ru', 'en'];
const $ = id => document.getElementById(id);
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } } };
let lang = (store.get('hh-lang') || store.get('mdr-lang')) === 'en' ? 'en' : 'ru';       // один ключ с галереей и загрузкой
let site = null, web = null, walk = null, tab = 'drawings', pendingView = null, started3d = false;
const tl = (L, k) => { const P = site && site.project && site.project[L]; return P && P[k] !== undefined ? P[k] : T[L][k]; };   // тексты объекта — site.json → project
const t = k => tl(lang, k);
const isTouch = matchMedia('(pointer: coarse)').matches;
if (isTouch) document.documentElement.classList.add('touch');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
// надпись на двух языках в одной ячейке: видна одна, место — по более длинной
const UNIT = /([мm]²)/;                                    // единицы — строчными, хотя надписи заглавные: «104,55 м²»
function putText(x, s) { s = String(s ?? ''); if (!UNIT.test(s)) x.textContent = s; else x.append(...s.split(UNIT).filter(Boolean).map(v => UNIT.test(v) ? el('span', 'u', v) : v)); }
function dual(host, ru, en, html) {
  const d = el('span', 'dual');
  for (const [L, s] of [['ru', ru], ['en', en]]) {
    const x = el('span'); x.dataset.l = L; x.lang = L;
    if (html) x.innerHTML = s ?? ''; else putText(x, s);
    d.append(x);
  }
  host.textContent = ''; host.append(d);
  return d;
}
const fmtA = (a, L) => L === 'en' ? String(a).replace(',', '.') : String(a).replace('.', ',');
const ICON = {
  dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 6.5h6l2 2.5h10v10H3z"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V5m0 0-4 4m4-4 4 4M4.5 15.5v4h15v-4"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/><path d="M9.5 18.5h5M10.5 21h3" fill="none"/></svg>'
};

// подсказка к прогулке: про свет и Zoom-кабинки — только там, где они есть в модели (site.json → has)
function helpList() {
  const has = site?.has || { lights: true, booths: true }, hl = $('help-list'); hl.textContent = '';
  for (const s of [...t(isTouch ? 'help_touch' : 'help_pc'), t('help_doors') + (has.lights ? t('help_light') : ''), ...(isTouch && has.booths ? [t('help_booth')] : [])]) hl.append(el('li', '', s));
  $('autolbl').hidden = !has.lights;
}

// ------------------------------------------------------------ язык
function applyLang() {
  document.documentElement.lang = lang;
  document.title = `${t('title') || document.title.split(' — ')[0]} — TECH-OM HH DESIGN`;
  for (const b of document.querySelectorAll('.lang button')) b.classList.toggle('on', b.dataset.lang === lang);
  for (const e of document.querySelectorAll('[data-t]')) {
    const ru = tl('ru', e.dataset.t), en = tl('en', e.dataset.t);
    if (typeof ru !== 'string' || typeof en !== 'string') continue;
    if (e.dataset.done === ru + '|' + en) continue;
    dual(e, ru, en, e.dataset.html); e.dataset.done = ru + '|' + en;
  }
  helpList();
  const al = $('apphint-list'); al.textContent = '';
  for (const s of t(isIOS ? 'ios' : 'and')) al.append(el('li', '', s));
  for (const [id, k] of [['lb-x', 'close'], ['lb-prev', 'prev'], ['lb-next', 'next'], ['lb-in', 'zin'], ['lb-out', 'zout'], ['install', 'install']]) $(id).setAttribute('aria-label', t(k));
  fsLabel();
  if (site) { buildGallery(); buildSheets(); renderChips(); }
  if (lb.open) LI.alt = altLB();
  if (walk) { walk.setLabels(lang); showRoom(walk.room); }
  store.set('hh-lang', lang);
}
for (const b of document.querySelectorAll('.lang button')) b.addEventListener('click', () => { if (lang !== b.dataset.lang) { lang = b.dataset.lang; applyLang(); } });

// ------------------------------------------------------------ вкладки
const TABS = ['drawings', 'plan', 'fin', 'renders', 'walk'];       // рабочее — первым, показное — в конце (Олег 24.12)
const tabOn = n => TABS.includes(n) && !$('t-' + n).hidden;
function tabRow() {                                         // больше трёх кнопок — всё равно один ряд (Олег 23.12): «3D» коротко, ширина по слову
  const many = TABS.filter(tabOn).length > 3;
  document.body.classList.toggle('many', many);
  const w = $('t-walk').querySelector('[data-t]'); w.dataset.t = many ? 'tab_walk_s' : 'tab_walk';
}
function setTab(name, fromHash) {
  if (name === 'building' || name === 'uploaded' || name === 'contractor') { dmode = { building: 'src', uploaded: 'up', contractor: 'con' }[name]; name = 'drawings'; if (site) buildSheets(); }
  if (!tabOn(name)) name = TABS.find(tabOn) || '';               // раздела ещё нет (данные идут) — пустая страница, без ошибки
  const changed = name !== tab;
  if (lb.open) closeLB(changed);                // нажали вкладку при открытом просмотре — назад к галерее
  if (!changed && !fromHash) return;
  tab = name;
  document.body.dataset.tab = name;
  for (const n of TABS) {
    const s = $('tab-' + n), on = n === name;
    s.hidden = !on;
    if (on && changed) { s.classList.remove('in'); void s.offsetWidth; s.classList.add('in'); }
    $('t-' + n).setAttribute('aria-selected', on);
  }
  if (!fromHash && location.hash !== '#' + name) history.replaceState(null, '', '#' + (name === 'drawings' ? DHASH[dmode] : name));
  if (name === 'walk') start3d();
  if (name !== 'walk') requestAnimationFrame(layoutGallery);
}
for (const b of document.querySelectorAll('.tabs button')) b.addEventListener('click', () => {
  if (lb.open && b.dataset.tab === tab) return userClose();
  setTab(b.dataset.tab);
});
$('home').addEventListener('click', e => {                   // «Назад» — на шаг: из просмотра — к плашкам, из папки — к папкам, иначе — ко всем проектам
  if (lb.open) { e.preventDefault(); userClose(); }
  else if (tab === 'drawings' && (history.state || {}).direct) { if (fromList()) { e.preventDefault(); history.back(); } }      // пришли из поиска — обратно к найденному
  else if (tab === 'drawings' && fl >= 0) { e.preventDefault(); upStep('fl'); }
  else if (tab === 'drawings' && dmode === 'src' && fold >= 0) { e.preventDefault(); upStep('fold'); }
});
addEventListener('hashchange', () => setTab(location.hash.slice(1), true));
document.fonts && document.fonts.ready.then(() => { WW.clear(); layoutGallery(); });

// ------------------------------------------------------------ визуализации: галерея крупных карточек
function area(num) { const r = web && web.rooms.find(r => r.num === num); return r ? r.area : ''; }
// «Холл · 99,18 м²» — у вида в помещении с другим названием (кухня, лаунж) площадь подписана помещением
function roomLine(v, L) {
  const r = web && web.rooms.find(r => r.num === v.room); if (!r) return '';
  const rn = L === 'en' ? r.en : r.name, vn = L === 'en' ? v.en : v.ru, m2 = L === 'en' ? 'm²' : 'м²';
  return `${vn.toLowerCase().includes(rn.toLowerCase()) ? '' : rn + ' · '}${fmtA(r.area, L)} ${m2}`;
}
let cards = null;
function buildGallery() {
  if (cards || !site) return;
  cards = [];
  const V = site.views, n = V.length;
  const rented = web ? web.rooms.filter(r => r.rented) : [];
  const sum = rented.reduce((a, r) => a + parseFloat(String(r.area).replace(',', '.')), 0);
  // цифры справа от названия
  const F = $('gfacts'); F.textContent = '';
  const fr = tl('ru', 'facts') || [], fe = tl('en', 'facts') || [];
  const facts = fr.map((f, k) => [f.v === 'area' ? (sum ? sum.toFixed(0) : '—') : String(f.v), f.label, (fe[k] || f).label]);
  facts.push([String(n), T.ru.f_views, T.en.f_views]);
  const ns = site.sheets.length + (FL().length ? srcF().reduce((q, x) => q + x.items.length, 0) : 0);       // папки этажей: рабочие и чертежи здания вместе — тот же счёт, что в «Чертежах»
  if (ns) facts.push([String(ns), T.ru.f_sheets(ns), T.en.f_sheets(ns)]);
  for (const [v, ru, en] of facts) { const d = el('div'), s = el('span'); dual(s, ru, en); d.append(el('b', '', v), s); F.append(d); if (ns && ru === T.ru.f_sheets(ns)) d.id = 'fsh'; }
  // плашки: картинка, поверх неё название и площадь
  const g = $('ggrid'); g.textContent = '';
  V.forEach((v, i) => {
    const b = el('button', 'card'); b.type = 'button';
    const ph = el('div', 'ph');
    const img = el('img'); img.src = v.file; img.width = v.w; img.height = v.h; img.alt = ''; img.decoding = 'async';
    if (i < 4) img.fetchPriority = i ? 'auto' : 'high';
    const ov = el('div', 'ov'), name = el('span', 'name'), ar = el('span', 'ar');
    dual(name, v.ru, v.en); dual(ar, roomLine(v, 'ru'), roomLine(v, 'en'));
    ov.append(name, ar);
    ph.append(img, ov);
    b.append(ph);
    b.addEventListener('click', () => openLB('views', i));
    g.append(b);
    cards.push({ b, ph, img });
  });
  layoutGallery();
}
// размер плашек: все на одном экране, как можно крупнее (перебор числа колонок); телефон стоя — визуализации по 3 в ряд,
// плашка вытягивается по высоте экрана (кадр обрезается по центру, Олег 19.12)
function fitGrid(g, n, ar) {
  if (!n || g.closest('[hidden]')) return;
  const W = g.clientWidth, H = g.clientHeight;
  if (W < 50 || H < 50) return;
  const gap = W < 600 ? 8 : 14;
  let c = 0, w = 0, h = 0;
  if (W < 600 && H > W) {
    c = 3; const r = Math.ceil(n / c);
    w = (W - gap * (c - 1)) / c;
    const hf = (H - gap * (r - 1)) / r;
    if (hf >= w / ar) h = Math.min(w * 1.45, hf); else c = 0;
  }
  if (!c) {
    let best = null;
    for (let k = 1; k <= n; k++) {
      const r = Math.ceil(n / k), ww = Math.min((W - gap * (k - 1)) / k, (H - gap * (r - 1)) / r * ar);
      if (!best || ww > best.w + 0.5) best = { c: k, w: ww };
    }
    c = best.c; w = best.w; h = w / ar;
  }
  g.style.gap = gap + 'px';
  g.style.gridTemplateColumns = `repeat(${c}, ${Math.floor(w)}px)`;
  g.style.setProperty('--ch', Math.floor(h) + 'px');
}
// плашки листов: все на одном экране, как можно крупнее; подпись — столько строк, сколько нужно самому длинному названию
const MC = document.createElement('canvas').getContext('2d'), WW = new Map();
function wordW(s, font) { const k = font + s; if (!WW.has(k)) { MC.font = font; WW.set(k, MC.measureText(s).width); } return WW.get(k); }
function lineCount(text, w, font) {
  let n = 1, x = 0; const sp = wordW(' ', font);
  for (const q of text.split(' ')) {
    const a = wordW(q, font);
    if (x && x + sp + a > w) { n++; x = a; } else x += (x ? sp : 0) + a;
    while (x > w && x === a) { n++; x -= w; if (x <= w) break; }            // слово длиннее строки — переносится
  }
  return n;
}
function fitSheets(g, n, ar, caps) {
  if (!n || g.closest('[hidden]')) return;
  const W = g.clientWidth, H = g.clientHeight; if (W < 50 || H < 50) return;
  const cs = getComputedStyle(g.querySelector('.cap')), font = `500 ${cs.fontSize} ${cs.fontFamily}`, gap = W < 600 ? 8 : 14;
  const px = parseFloat(cs.paddingLeft) * 2, py = parseFloat(cs.paddingTop) * 2, lh = parseFloat(cs.lineHeight);
  let best = null;
  for (const max of [9, 4, 3, 2, 1]) {                    // не помещается (маленький телефон) — подпись короче, с многоточием
    for (let k = 1; k <= n; k++) {
      const r = Math.ceil(n / k), col = (W - gap * (k - 1)) / k, row = (H - gap * (r - 1)) / r; if (col < 70) break;
      const w = Math.min(col, 600), N = s => lineCount(s.toUpperCase(), w - px - 2, font), cap = caps.map(s => [N(s.c), Math.min(max, N(s.t))]);
      const lines = Math.max(...cap.map(x => x[1])), c = Math.ceil(py + lh * Math.max(...cap.map(x => x[0] + x[1]))), h = Math.min(row - c, w / ar), show = Math.min(w, h * ar);   // плашка — на всю ширину колонки: края сетки всегда под переключателем и «Скачать»
      if (h >= 36 && (!best || show > best.show + 0.5 || (show > best.show - 0.5 && r < best.r))) best = { k, r, w, h, c, show, lines, row, max };   // при равном размере — меньше рядов
    }
    if (best) break;
  }
  if (!best) return;
  g.style.gap = gap + 'px';
  g.style.gridTemplateColumns = `repeat(${best.k}, ${best.w < 600 ? 'minmax(0, 1fr)' : '600px'})`;       // ровно от края до края — сетка не сдвигается между разделами
  g.style.setProperty('--ch', Math.floor(best.h) + 'px');
  g.style.setProperty('--caph', best.c + 'px');
  g.style.setProperty('--lines', best.lines);
  // сколько строк вышло на деле (переносы по слогам считает браузер) — подпись точно по тексту, остальное картинке
  const num = e => Math.round(e.scrollHeight / lh), real = [...g.querySelectorAll('.cap')].map(q => [num(q.querySelector('.code')), Math.min(best.max, Math.max(...[...q.querySelectorAll('.t .dual>span')].map(num)))]);
  const c = Math.ceil(py + lh * Math.max(...real.map(x => x[0] + x[1]))), h = Math.min(best.row - c, best.w / ar);
  if (c !== best.c && h >= 36) {
    g.style.setProperty('--lines', Math.max(...real.map(x => x[1]))); g.style.setProperty('--caph', c + 'px'); g.style.setProperty('--ch', Math.floor(h) + 'px');
  }
}
function layoutGallery() {                               // у объекта может не быть листов (ALKIRA 22.12: PDF не выпускали)
  if (cards && site && site.views.length) fitGrid($('ggrid'), cards.length, site.views[0].w / site.views[0].h);
  if (isUp() && upFit) upFit();
  else if (sheetEls && sheetEls.length) fitSheets($('sgrid'), sheetEls.length, sheetEls.ratio, sheetEls.caps);
}
new ResizeObserver(layoutGallery).observe($('ggrid'));
new ResizeObserver(layoutGallery).observe($('sgrid'));
new ResizeObserver(layoutGallery).observe($('ulist'));
function open3d(key) { pendingView = key; if (lb.open) closeLB(true); setTab('walk'); if (walk) { walk.goView(key); pendingView = null; } }

// ------------------------------------------------------------ 3D-прогулка
const stage = $('stage');
let toastT = 0;
function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 1800); }
function showRoom(r) {
  const c = $('room');
  if (!r || !walk || walk.mode !== 'walk') { c.hidden = true; return; }
  c.hidden = false; c.innerHTML = ICON.bulb;
  c.append(lang === 'en' ? r.en : r.name, el('span', 'u', `${fmtA(r.area, lang)} ${t('m2')}`));
  c.classList.toggle('on', r.target === 1);
  c.title = t(r.target === 1 ? 'light_on' : 'light_off');
}
function renderChips() {                                   // точки обзора: плашки одного размера, длинное — в две строки
  const box = $('vchips'); box.textContent = '';
  const add = (ru, en, cls, fn) => {
    const b = el('button', cls); b.type = 'button'; dual(b, ru, en);
    b.addEventListener('click', () => { fn(); $('vpanel').classList.remove('open'); $('vtoggle').setAttribute('aria-expanded', 'false'); });
    box.append(b);
  };
  add(T.ru.start, T.en.start, 'start', () => { walk && walk.setMode('walk'); walk && walk.goStart(); });
  for (const v of site.views) if (web && web.views[v.key]) add(v.ru, v.en, '', () => walk && walk.goView(v.key));
}
$('vtoggle').addEventListener('click', () => { const o = $('vpanel').classList.toggle('open'); $('vtoggle').setAttribute('aria-expanded', o); });
new ResizeObserver(() => { stage.style.setProperty('--dockh', $('dock').offsetHeight + 'px'); if (walk) walk.resize(); }).observe($('dock'));
$('helpbtn').addEventListener('click', () => { $('help').hidden = false; $('help-ok').focus(); });
function hideHelp() { $('help').hidden = true; }           // справка — только по кнопке (Олег 23.12: «кому надо, тот посмотрит»)
$('help-ok').addEventListener('click', hideHelp);
$('m-walk').addEventListener('click', () => walk && walk.setMode('walk'));
$('m-over').addEventListener('click', () => walk && walk.setMode('over'));
$('auto').addEventListener('change', e => walk && walk.setAuto(e.target.checked));
$('expand').addEventListener('click', async () => {
  const on = !stage.classList.contains('max');
  stage.classList.toggle('max', on);
  try { if (on && stage.requestFullscreen) await stage.requestFullscreen(); else if (!on && document.fullscreenElement === stage) await document.exitFullscreen(); } catch { }
});

async function fetchJSON(url, onBytes) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  if (!onBytes || !r.body) return r.json();
  const total = +r.headers.get('Content-Length') || 0, rd = r.body.getReader(), parts = [];
  let got = 0;
  for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onBytes(got, total); }
  const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  return JSON.parse(new TextDecoder().decode(buf));
}
function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
async function start3d() {
  if (started3d || !web) return;
  started3d = true;
  if (!hasWebGL()) { $('loadtxt').textContent = t('noWebgl'); $('loadbar').parentElement.hidden = true; return; }
  try {
    const EST = 7.4e6;
    $('loadtxt').textContent = t('loading') + '…';
    const model = await fetchJSON('model.json?v=' + VER, (got, total) => {
      $('loadbar').style.width = Math.min(100, got / (total || EST) * 100) + '%';
      $('loadtxt').textContent = `${t('loading')} · ${fmtA((got / 1e6).toFixed(1), lang)} ${t('mb')}`;
    });
    const { createWalk } = await import('./walk.js?v=202612250810');       // three.js — только здесь: без связи с его адресом чертежи всё равно открываются
    walk = createWalk(stage, web, model, {
      start: site.start,
      joy: $('joy'), labels: $('labels'), mini: $('mini'),
      onRoom: showRoom,
      onMode: m => { stage.dataset.mode = m; $('m-walk').classList.toggle('on', m === 'walk'); $('m-over').classList.toggle('on', m === 'over'); showRoom(walk && walk.room); },
      onLight: (r, on, why) => { if (why === 'switch' || why === 'auto') toast((on ? t('lightOn') : t('lightOff'))(lang === 'en' ? r.en : r.name)); showRoom(walk.room); },
      onBooth: (i, b) => toast(t('booth')(i, b)),
      onInteract: () => { if (!$('help').hidden) hideHelp(); }
    });
    walk.setLabels(lang);
    $('load').hidden = true;
    if (pendingView) { walk.goView(pendingView); pendingView = null; }
    else {                                                // сразу прогулка, с точки site.json → start.walk (МЕДРУМ — диван в лаунже, взгляд на кухню)
      const w = (site.start || {}).walk;
      if (w) walk.lookAt([w.pos[0], 0, -w.pos[1]], [w.look[0], w.look_z ?? 1.25, -w.look[1]]); else walk.setMode('walk');
    }
  } catch (e) {
    console.error(e);
    $('loadtxt').textContent = t('fail');
    started3d = false;
  }
}

// ------------------------------------------------------------ чертежи
function sheetTitle(s, L) {
  if (L === 'en' && s.en) return s.en;
  if (L === 'en') return `${s.kind_en} ${s.code.replace((site.code || '') + '-', '')}`;
  return s.kind === 'P' ? s.name : s.title.replace(/^[A-Z]-\d\d\. /, '');
}
let sheetEls = null;
// чертежи здания от собственника (site.json → source: папки с файлами; Олег 23.12) — второй раздел вкладки «Чертежи»
let dmode = 'work', fold = -1;
const DHASH = { work: 'drawings', src: 'building', up: 'uploaded', con: 'contractor' };
let upF = [], upFit = null;                                // загруженные чертежи — только с сервера PD, за входом (site.json → data.files; Олег 24.12)
// папки этажей (site.json → floors; Олег 24.12: «под папки первый этаж, второй и третий… чертежи должны быть рассортированы по этажам», вариант 1):
// «Чертежи» → этаж → рабочие, здание, загруженные. fl — открытая папка, −1 — список папок; у чертежа — floor, без него — «Остальные документы» (0)
let fl = -1, work = null;
const CON = { n: -1, ru: 'От подрядчика', en: 'From contractor' };        // папка подрядчика (Олег 24.12): у проекта с этажами — ещё одна папка, без этажей — кнопка в переключателе
const FL = () => { const F = (site && site.floors) || []; return F.length && upF.some(x => x.con) ? [...F, CON] : F; };
const onFl = (x, n) => (FL().some(f => f.n === x.floor) ? x.floor : 0) === n;
const inFl = x => fl < 0 || !FL().length || onFl(x, FL()[fl].n);
const workL = () => site.sheets.filter(inFl), upL = (m = dmode) => FL().length ? upF.filter(inFl) : upF.filter(x => !!x.con === (m === 'con')), srcFlat = () => srcF().flatMap(F => F.items).filter(inFl);
const dhas = m => !!site && (m === 'work' ? workL().length > 0 : m === 'src' ? srcFlat().length > 0 : m === 'con' ? !FL().length && upL('con').length > 0 : upL('up').length > 0);
const dmodes = () => ['work', 'src', 'up', 'con'].filter(dhas), isUp = () => dmode === 'up' || dmode === 'con';
const narrow = matchMedia('(max-width:900px)');
const srcF = () => (site && site.source) || [];
const srcLB = () => (FL().length ? srcFlat() : fold < 0 ? [] : srcF()[fold].items).filter(x => x.thumb);          // просмотр — только то, что есть картинкой (DWG — скачать)
const setItems = set => set === 'source' ? srcLB() : set === 'sheets' ? workL() : site[set];
const SYL = /^(.[аеёиоуыэюя]|[аеёиоуыэюя][^аеёиоуыэюя])[бвгджзклмнпрстфхцчшщ][аеёиоуыэюя]$/i;       // слог кончился: «пере-городка», «стек-лянных»
const nbh = s => s.replace(/(\d)-([а-яё]+) (?=этаж)/gi, '$1\u2011$2 ').replace(/(\d)-(?=[а-яё\d])/gi, '$1\u2011')      // «1-й» и «1-1» не разрывать, длинное слово переносить по слогам
  .replace(/[а-яё]{9,}/gi, x => [...x].map((c, i) => c + (i > 1 && i < x.length - 3 && SYL.test(x.slice(i - 1, i + 3)) ? '\u00ad' : '')).join(''));
const srcTitle = (s, L, brief) => { const n = L === 'en' ? s.en : s.ru; return nbh(brief ? n.split(': ')[0].replace(/ \((офис|office)[^)]*\)/, '') : n) + (s.pages > 1 ? ' · ' + T[L].s_page(s.page, s.pages) : ''); };   // brief — для плашки
function goDraw(mode, f) {                                 // «назад» телефона: из папки — к папкам
  if (mode === dmode && f === fold) return;
  const push = f >= 0;
  dmode = mode; fold = f;
  if (push) history.pushState({ fold: f }, ''); else history.replaceState(fl >= 0 ? history.state : null, '', '#' + DHASH[mode]);
  buildSheets();
}
function goFloor(i) {
  fl = i;
  if (i >= 0) { dmode = dmodes()[0] || 'work'; history.pushState({ fl: i }, '', '#' + DHASH[dmode]); }
  buildSheets();
}
const fromList = () => { try { return new URL(document.referrer).origin === location.origin && history.length > 1; } catch (e) { return false; } };
const upStep = k => {
  if ((history.state || {}).direct) { history.replaceState(null, '', '#' + DHASH[dmode]); if (k === 'fl') goFloor(-1); else goDraw('src', -1); return; }
  if (history.state && history.state[k] != null) history.back(); else if (k === 'fl') goFloor(-1); else goDraw('src', -1); };       // из папки — к папкам
function headFloors() {                                    // папки этажей: в списке — заголовок и счёт, внутри — «Этажи», название этажа, переключатель, PDF этажа
  const f = FL()[fl], M = f ? dmodes() : [], box = $('dinfo'), a = $('pdf'), h = $('d-h'), set = f && f[dmode];
  h.closest('.dtop').classList.toggle('infl', !!f); h.closest('.dtop').classList.toggle('fltop', !f);
  h.hidden = !!f; h.dataset.t = 'd_all'; h.dataset.done = ''; dual(h, T.ru.d_all, T.en.d_all);
  $('dsw').hidden = M.length < 2;
  for (const b of $('dsw').children) { const k = b.dataset.m, q = 'dsw_' + k + (narrow.matches ? '_s' : ''); b.hidden = !M.includes(k); b.setAttribute('aria-pressed', k === dmode); dual(b, T.ru[q], T.en[q]); }
  box.textContent = '';
  const info = el('span', f ? f.n ? 'fln' : 'fln fl0' : '');
  if (f) {
    const b = el('button', 'dback'), s = el('span'); b.type = 'button'; b.innerHTML = ICON.back; dual(s, T.ru.s_floors, T.en.s_floors); b.append(s);
    b.addEventListener('click', () => upStep('fl')); box.append(b); dual(info, f.ru, f.en);
  } else { const n = site.sheets.length + srcFlat().length; dual(info, T.ru.d_n(n + upF.length), T.en.d_n(n + upF.length)); }
  box.append(info);
  a.hidden = !(set && set.file); if (!a.hidden) pdfBtn(a, set);
}
function pdfBtn(a, f) {
  a.href = f.file; if (f.name) a.setAttribute('download', f.name); else a.setAttribute('download', '');
  a.innerHTML = ICON.dl;
  const q = el('span', 'pl'), mb = Math.max(1, Math.round(f.mb)); dual(q, `${T.ru.pdf}, ${mb} ${T.ru.mb}`, `${T.en.pdf}, ${mb} ${T.en.mb}`);
  a.append(q, el('span', 'ps', 'PDF'));
}
let UP = null;                                             // «Загрузить» — в документах проекта, а не в общем списке (Олег 24.12); только с сервером PD и правом на загрузку
function drawUp() {
  const b = $('upb'); b.hidden = !UP; if (!UP) return;
  const u = new URL(UP.url), f = FL()[fl];
  u.searchParams.set('p', UP.slug); u.searchParams.set('from', '1');
  if (UP.one || (f && f.n < 0) || dmode === 'con' && !f) u.searchParams.set('f', UP.one || 'contractor');      // можно загружать в одну папку (подрядчик) — сразу она
  else if (f && UP.dr) { u.searchParams.set('f', 'drawings'); u.searchParams.set('fl', f.n); }
  b.href = u.href; b.innerHTML = ICON.up; const s = el('span'); dual(s, T.ru.upl, T.en.upl); b.append(s); b.setAttribute('aria-label', t('upl'));
}
function drawHead() {                                      // переключатель и «Скачать» стоят на местах, меняется только текст между ними
  drawUp(); $('wait').classList.toggle('sub', fl >= 0 || fold >= 0);
  if (FL().length) return headFloors();
  const M = dmodes(), src = M.some(m => m !== 'work'), up = isUp(), on = dmode === 'src', F = fold >= 0 ? srcF()[fold] : null, box = $('dinfo'), info = el('span');
  $('dsw').hidden = !src; $('d-h').hidden = src;           // разделов нет — вместо переключателя заголовок
  for (const b of $('dsw').children) { const k = b.dataset.m, q = 'dsw_' + k + (M.length > 2 && narrow.matches ? '_s' : ''); b.hidden = !dhas(k); b.setAttribute('aria-pressed', k === dmode); dual(b, T.ru[q], T.en[q]); }      // три кнопки на телефоне — короткие слова
  box.textContent = '';
  if (F) {
    const b = el('button', 'dback'); b.type = 'button'; b.innerHTML = ICON.back;
    const s = el('span'); dual(s, T.ru.s_back, T.en.s_back); b.append(s);
    b.addEventListener('click', () => upStep('fold'));
    box.append(b);
  }
  const ymd = s => s.split('.').reverse().join('-'), n = site.sheets.length, d = site.sheets.map(s => s.date || '').sort((a, b) => ymd(a).localeCompare(ymd(b))).pop() || '';   // редакция — по самому свежему листу
  const sub = L => up ? T[L].up_n(upL().length) : F ? `${F[L]}, ${T[L].s_n(F.items.length)}` : on ? T[L].s_all(srcF().reduce((a, x) => a + x.items.length, 0), srcF().length) : T[L].sheets_sub(n, d, site.fmt);   // счёт — по листам: сколько плашек, столько и чертежей
  if (up || F || on || n) { dual(info, sub('ru'), sub('en')); box.append(info); }
  const f = up ? null : F ? F.set : on ? site.source_set : site.pdf, a = $('pdf');       // рабочие — комплект, здание — все чертежи или папка
  a.hidden = !(f && f.file); if (!a.hidden) pdfBtn(a, f);
}
const sheetShort = (s, L) => L === 'en' && s.en ? s.en : L === 'en' ? `${s.kind_en} ${s.code.replace((site.code || '') + '-', '')}` : nbh(s.kind === 'P' ? s.name.split(',')[0] : s.name.replace(': ', ' ').replace(/([A-Z])-(\d)/g, '$1\u2011$2'));   // план — коротко, до запятой; «E-05» не рвётся
const code1 = s => String(s).replace(/-/g, '\u2011').replace(/([^,]) /g, '$1\u00a0');   // код листа — целиком; два кода переносятся после запятой
const capOf = (c, ...t) => t.map(x => ({ c, t: x }));
function buildSheets() {
  if (!site) return;
  const top = FL().length > 0 && fl < 0;
  if (!top && !dhas(dmode)) { dmode = dmodes()[0] || 'work'; fold = -1; }
  $('sgrid').hidden = !top && isUp(); $('ulist').hidden = top || !isUp();
  $('sgrid').classList.toggle('fls', top);
  const key = top ? 'floors' + upF.length : `${dmode}${fold}/${fl}/${isUp() ? upL().length : ''}`;
  if (sheetEls && sheetEls.key === key) return;
  drawHead();
  if (top) return buildFloors(key);
  if (dmode === 'src') return buildSource(key);
  if (isUp()) { sheetEls = Object.assign([], { key }); upFit = work.uploaded($('ulist'), upL()); return layoutGallery(); }
  const S = workL();
  if (!S.length) { sheetEls = Object.assign([], { key }); const n = el('div', 'dnone'); dual(n, T.ru.d_no, T.en.d_no); $('sgrid').replaceChildren(n); $('sgrid').removeAttribute('style'); return; }
  sheetEls = Object.assign([], { key, ratio: S.length ? S[0].w / S[0].h : 1.41, caps: S.flatMap(s => capOf(code1(s.code), sheetShort(s, 'ru'), sheetShort(s, 'en'))) });
  const g = $('sgrid'); g.textContent = '';
  S.forEach((s, i) => {                                    // плашка: лист и короткая подпись под ним (код, название)
    const b = el('button', 'card sheetc'); b.type = 'button';
    const ph = el('div', 'ph');
    const img = el('img'); img.src = s.thumb; img.alt = s.code; img.decoding = 'async'; img.width = 640; img.height = 452;
    ph.append(img);
    const cap = el('div', 'cap'), ti = el('span', 't');
    dual(ti, sheetShort(s, 'ru'), sheetShort(s, 'en'));
    cap.append(el('span', 'code', code1(s.code)), ti);
    b.append(ph, cap);
    b.addEventListener('click', () => openLB('sheets', i));
    g.append(b);
    sheetEls.push({ b, img });
  });
  layoutGallery();
}

function buildFloors(key) {                               // список папок: этажи и остальные документы
  sheetEls = Object.assign([], { key });
  const g = $('sgrid'); g.textContent = ''; g.removeAttribute('style');
  FL().forEach((f, i) => {
    const w = site.sheets.filter(x => onFl(x, f.n)), s = srcF().flatMap(F => F.items).filter(x => onFl(x, f.n)), u = upF.filter(x => onFl(x, f.n)).length;
    if (!f.n && !w.length && !s.length && !u) return;      // общих чертежей нет — папки нет
    const b = el('button', 'card sheetc flc'), ph = el('span', 'ph'), c = el('span', 'cap'), h = el('b'), n = el('span'), k = el('span', 'fli'), pic = [...w, ...s].find(x => x.thumb); b.type = 'button';
    if (pic) { const m = el('img'); m.src = pic.thumb; m.alt = ''; m.decoding = 'async'; ph.append(m); }
    else { const m = el('span', 'noimg'); m.innerHTML = ICON.folder; ph.append(m); }
    dual(h, f.ru, f.en); const q = w.length + s.length; dual(n, f.n ? T.ru.fl_n(q, u) : T.ru.d_n(q + u), f.n ? T.en.fl_n(q, u) : T.en.d_n(q + u));       // этажи — чертежи, последняя папка — остальные документы (Олег 24.12)
    c.append(h, n); k.innerHTML = ICON.folder;
    b.append(ph, c, k); b.addEventListener('click', () => goFloor(i)); g.append(b);
  });
}
function buildSource(key) {                               // папки → файлы: плашки того же вида, что и листы
  const flat = FL().length > 0, items = flat ? srcFlat() : fold < 0 ? null : srcF()[fold].items;
  sheetEls = Object.assign([], { key, ratio: 1.41, caps: !items ? srcF().flatMap(F => capOf(T.ru.s_n(F.items.length), F.ru, F.en)) : items.flatMap(s => capOf(code1(s.code), srcTitle(s, 'ru', true), srcTitle(s, 'en', true))) });
  const g = $('sgrid'); g.textContent = '';
  const tile = (tag, thumb, code, ru, en) => {
    const b = el(tag, 'card sheetc'); if (tag === 'button') b.type = 'button';
    const ph = el('div', 'ph'); let img = null;
    if (thumb) { img = el('img'); img.src = thumb; img.alt = ru; img.decoding = 'async'; img.width = 640; img.height = 452; ph.append(img); }
    else ph.append(el('span', 'noimg', 'DWG'));
    const cap = el('div', 'cap'), c = el('span', 'code'), ti = el('span', 't');
    dual(c, code[0], code[1]); dual(ti, ru, en); cap.append(c, ti); b.append(ph, cap); g.append(b);
    return { b, img: img || ph, ph };
  };
  if (!items) {
    srcF().forEach((F, i) => {
      const n = F.items.length, x = tile('button', (F.items.find(q => q.thumb) || {}).thumb, [T.ru.s_n(n), T.en.s_n(n)], F.ru, F.en);
      x.b.classList.add('foldc'); const k = el('span', 'fic'); k.innerHTML = ICON.folder; x.ph.append(k);
      x.b.addEventListener('click', () => goDraw('src', i)); sheetEls.push(x);
    });
  } else {
    let k = 0;
    for (const s of items) {
      const x = tile(s.thumb ? 'button' : 'a', s.thumb, [code1(s.code), code1(s.code)], srcTitle(s, 'ru', true), srcTitle(s, 'en', true));
      if (s.thumb) { const i = k++; x.b.addEventListener('click', () => openLB('source', i)); sheetEls.splice(i, 0, x); }
      else { if (s.pdf) { x.b.href = s.pdf; x.b.setAttribute('download', s.name); } sheetEls.push(x); }
    }
  }
  layoutGallery();
}
for (const b of $('dsw').children) b.addEventListener('click', () => goDraw(b.dataset.m, -1));
narrow.addEventListener('change', () => { if (site) drawHead(); });

// ------------------------------------------------------------ просмотр во весь экран: раскрывается из карточки, назад — в неё
// (колесо, щипок, двойной щелчок — увеличение; перетаскивание — сдвиг; свайп, стрелки и ‹ › — соседний вид)
const lb = { open: false, set: 'views', i: 0, s: 1, x: 0, y: 0, fit: 1, ptr: new Map(), last: null, down: null, busy: 0, pushed: false };
const LB = $('lb'), LV = $('lb-view'), LI = $('lb-img'), LBG = $('lb-blur');
const DUR = reduce ? 0 : 580;
const itemLB = () => setItems(lb.set)[lb.i];
const altLB = () => { const it = itemLB(); return lb.set === 'views' ? (lang === 'en' ? it.en : it.ru) : lbName(it, lang); };
const lbName = (it, L) => `${it.code} — ${lb.set === 'source' ? srcTitle(it, L) : sheetTitle(it, L)}`;
const radius = e => { const c = e && e.closest('.card'); return c ? parseFloat(getComputedStyle(c.classList.contains('sheetc') ? c : e).borderTopLeftRadius) || 0 : 0; };
function thumbEl(set, i) { return set === 'views' ? cards && cards[i] && cards[i].ph : sheetEls && sheetEls[i] && sheetEls[i].img; }
function firstSrc(set, it) { return set === 'views' ? it.file : it.thumb; }   // уже показанная картинка — без ожидания
function fitState(it) {
  const w = LV.clientWidth, h = LV.clientHeight;
  const p = lb.set !== 'views' ? { t: $('lb-top').offsetHeight, r: 14, b: 82, l: 14 } : { t: 0, r: 0, b: 0, l: 0 };   // снизу — «Скачать лист»
  if (lb.set === 'views') {                                // телефон стоя: картинка выше подписи, если обе помещаются
    const I = $('lb-info'), ih = I.offsetHeight - parseFloat(getComputedStyle(I).paddingTop) + 12;
    if (h - ih - 64 >= w * it.h / it.w) { p.b = ih; p.t = 64; }
  }
  const s = Math.min((w - p.l - p.r) / it.w, (h - p.t - p.b) / it.h);
  return { s, x: p.l + (w - p.l - p.r - it.w * s) / 2, y: p.t + (h - p.t - p.b - it.h * s) / 2 };
}
function rectState(it, e) {                              // плашка может быть обрезана по центру: картинка по «cover» + маска по краям плашки
  const r = e.getBoundingClientRect(), v = LV.getBoundingClientRect();
  const s = Math.max(r.width / it.w, r.height / it.h), cx = (it.w * s - r.width) / 2 / s, cy = (it.h * s - r.height) / 2 / s;
  return { s, x: r.left - v.left - cx * s, y: r.top - v.top - cy * s, clip: [cy, cx, cy, cx] };
}
// картинка просмотра — лёгкий слой размером «во весь экран» (lb.base — его пикселей на пиксель файла), а не файл 3400 px:
// иначе каждый кадр раскрытия перерисовывался огромный лист — рывки «как стробоскоп» (Олег 19.12)
function sizeLB(it, base) { lb.base = base; LI.style.width = it.w * base + 'px'; LI.style.height = it.h * base + 'px'; }
function drawLB() {
  LI.style.transform = `translate(${lb.x}px,${lb.y}px) scale(${lb.s / lb.base})`;
  LB.classList.toggle('zoomed', lb.s > lb.fit * 1.03);
}
const cropped = st => !!st.clip && st.clip.some(v => v * lb.base > 0.5);
function clipCss(c, rad) { const k = lb.s / lb.base; return `inset(${c.map(v => (v * lb.base).toFixed(2) + 'px').join(' ')} round ${((rad || 0) / k).toFixed(2)}px)`; }
function put(st, rad) {                                  // маска — только у обрезанной плашки (телефон), иначе без неё
  lb.s = st.s; lb.x = st.x; lb.y = st.y;
  LI.style.clipPath = st.clip ? clipCss(st.clip, rad) : 'none';
  drawLB();
}
function animTo(st, rad, done) {
  LI.classList.add('anim'); put(st, rad);
  clearTimeout(lb.busy);
  lb.busy = setTimeout(() => { LI.classList.remove('anim'); lb.busy = 0; done && done(); }, DUR + 30);
}
function fullSrc(it) {                                   // после превью — полный файл (листы 3400 px)
  if (LI.getAttribute('src') === it.file) return;
  const im = new Image(); im.src = it.file;
  im.decode().then(() => { if (lb.open && itemLB() === it) LI.src = it.file; }, () => { });
}
function fillInfo() {
  const it = itemLB(), n = setItems(lb.set).length, src = lb.set === 'source';
  LB.dataset.set = lb.set === 'views' ? 'views' : 'sheets';
  if (lb.set === 'views') {
    const rl = L => { const x = roomLine(it, L); return `${lb.i + 1} / ${n}${x ? ' · ' + x : ''}`; };
    dual($('lbi-kick'), rl('ru'), rl('en'));
    dual($('lbi-h'), it.ru, it.en);
    dual($('lbi-p'), it.d_ru || '', it.d_en || '');
    $('lbi-3d').hidden = !(web && web.views[it.key]);
    LBG.src = it.thumb;
  } else {
    const cap = $('lb-cap'); cap.textContent = '';
    const a = el('span'), b = el('small');
    dual(a, nbh(lbName(it, 'ru')), lbName(it, 'en'));
    const tail = [it.scale, it.date].filter(Boolean).map(x => ' · ' + x).join('');
    dual(b, T.ru.sheetOf(lb.i + 1, n) + tail, T.en.sheetOf(lb.i + 1, n) + tail);
    cap.append(a, b);
    const dl = $('lb-dl'); dl.style.display = src && !it.pdf ? 'none' : ''; dl.href = it.pdf || site.pdf?.file || '#';
    dl.setAttribute('download', src ? it.name : (it.pdf ? it.code.replace(/[^\w.-]+/g, '_') : (site.pdf?.file || 'sheets')) + (it.pdf ? '.pdf' : ''));
    dual($('lb-dl-t'), T.ru[src ? 'dl_file' : 'dl_sheet'], T.en[src ? 'dl_file' : 'dl_sheet']);
  }
  LI.alt = altLB();
}
function openLB(set, i) {
  if (lb.open || !site) return;
  Object.assign(lb, { open: true, set, i });
  const it = itemLB(), te = thumbEl(set, i);
  LB.classList.remove('open', 'clean', 'zoomed');
  LB.hidden = false;
  fillInfo();
  LI.classList.remove('anim'); LI.style.opacity = 1;
  LI.removeAttribute('width'); LI.removeAttribute('height');
  LI.src = firstSrc(set, it);
  const f = fitState(it); lb.fit = f.s; sizeLB(it, f.s);
  if (te && DUR) {
    const st0 = rectState(it, te), crop = cropped(st0);
    if (!crop) st0.clip = null;
    put(st0, crop ? radius(te) : 0);
    te.style.visibility = 'hidden';
    void LI.offsetWidth;
    requestAnimationFrame(() => {
      LB.classList.add('open');
      animTo(crop ? { ...f, clip: [0, 0, 0, 0] } : f, 0, () => { te.style.visibility = ''; LI.style.clipPath = 'none'; fullSrc(it); });
    });
  } else { put(f, 0); LB.classList.add('open'); fullSrc(it); }
  history.pushState({ lb: 1, ...(fl >= 0 ? { fl } : {}), ...(fold >= 0 ? { fold } : {}) }, ''); lb.pushed = true;      // «назад» на телефоне закрывает просмотр
  $('lb-x').focus({ preventScroll: true });
}
function closeLB(instant) {
  if (!lb.open) return;
  lb.open = false; lb.pushed = false;
  const it = itemLB(), te = thumbEl(lb.set, lb.i), was = document.activeElement;
  LB.classList.remove('open', 'clean', 'zoomed');
  const end = () => { LB.hidden = true; LI.removeAttribute('src'); LBG.removeAttribute('src'); if (te) te.style.visibility = ''; };
  if (!instant && te && DUR && !$('tab-' + (lb.set === 'views' ? 'renders' : 'drawings')).hidden) {
    te.scrollIntoView({ block: 'nearest' });
    te.style.visibility = 'hidden';
    const st = rectState(it, te);
    if (cropped(st)) {                                   // обрезанная плашка: маску включить без анимации, потом сжать к плашке
      LI.classList.remove('anim'); LI.style.clipPath = clipCss([0, 0, 0, 0], 0); void LI.offsetWidth;
      animTo(st, radius(te), end);
    } else { st.clip = null; animTo(st, 0, end); }
    const card = lb.set === 'views' ? cards[lb.i].b : sheetEls[lb.i].b;
    if (was && LB.contains(was)) card.focus({ preventScroll: true });
  } else end();
}
function userClose() { if (lb.pushed && history.state && history.state.lb) history.back(); else closeLB(false); }
addEventListener('popstate', () => {
  if (lb.open) { if (!(history.state && history.state.lb)) closeLB(false); return; }
  if (!$('apphint').hidden) hideHint();
  const { fold: f = -1, fl: e = -1 } = history.state || {};
  if (tab === 'drawings' && FL().length ? e !== fl : tab === 'drawings' && dmode === 'src' && f !== fold) { fold = f; fl = e; buildSheets(); }
});
function stepLB(d) {
  const n = setItems(lb.set).length; if (n < 2 || !lb.open) return;
  const old = thumbEl(lb.set, lb.i); if (old) old.style.visibility = '';
  lb.i = (lb.i + d + n) % n;
  const it = itemLB();
  fillInfo();
  LI.classList.add('anim'); LI.style.opacity = 0; lb.x -= d * 80; drawLB();          // уходит в сторону свайпа
  clearTimeout(lb.busy);
  lb.busy = setTimeout(() => {
    LI.classList.remove('anim');
    const f = fitState(it); lb.fit = f.s; sizeLB(it, f.s);
    put({ s: f.s, x: f.x + d * 80, y: f.y }, 0);
    LI.src = firstSrc(lb.set, it);
    const show = () => { if (itemLB() !== it) return; void LI.offsetWidth; LI.classList.add('anim'); LI.style.opacity = 1; put(f, 0); lb.busy = setTimeout(() => { LI.classList.remove('anim'); lb.busy = 0; fullSrc(it); }, DUR); };
    LI.decode().then(show, show);
  }, reduce ? 0 : 200);
}
function zoomLB(k, cx, cy) {
  if (lb.busy) return;
  const r = LV.getBoundingClientRect();
  cx = cx == null ? r.width / 2 : cx - r.left; cy = cy == null ? r.height / 2 : cy - r.top;
  const s = Math.max(lb.fit, Math.min(lb.fit * 8, lb.s * k)), f = s / lb.s;
  lb.x = cx - (cx - lb.x) * f; lb.y = cy - (cy - lb.y) * f; lb.s = s;
  if (s <= lb.fit * 1.001) { const F = fitState(itemLB()); lb.x = F.x; lb.y = F.y; }
  drawLB();
}
$('lb-x').addEventListener('click', userClose);
$('lb-in').addEventListener('click', () => zoomLB(1.6));
$('lb-out').addEventListener('click', () => zoomLB(1 / 1.6));
$('lb-prev').addEventListener('click', () => stepLB(-1));
$('lb-next').addEventListener('click', () => stepLB(1));
$('lbi-3d').addEventListener('click', () => open3d(itemLB().key));
LV.addEventListener('wheel', e => { e.preventDefault(); zoomLB(Math.exp(-e.deltaY * 0.0018), e.clientX, e.clientY); }, { passive: false });
LV.addEventListener('dblclick', e => { lb.s > lb.fit * 1.05 ? animTo(fitState(itemLB()), 0) : zoomLB(3, e.clientX, e.clientY); });
LV.addEventListener('pointerdown', e => {
  if (lb.busy) return;
  try { LV.setPointerCapture(e.pointerId); } catch { } lb.ptr.set(e.pointerId, [e.clientX, e.clientY]); lb.last = null;
  lb.down = lb.ptr.size === 1 ? { x: e.clientX, y: e.clientY, moved: false, fit: lb.s <= lb.fit * 1.03 } : null;
});
LV.addEventListener('pointermove', e => {
  if (!lb.ptr.has(e.pointerId)) return;
  const prev = lb.ptr.get(e.pointerId);
  lb.ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (lb.ptr.size === 1) {
    if (lb.down && Math.hypot(e.clientX - lb.down.x, e.clientY - lb.down.y) > 8) lb.down.moved = true;
    lb.x += e.clientX - prev[0];
    if (!(lb.down && lb.down.fit)) lb.y += e.clientY - prev[1];     // целиком — только в сторону (свайп)
    drawLB();
  } else if (lb.ptr.size === 2) {
    if (lb.down) lb.down = null;
    const [a, b] = [...lb.ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (lb.last) zoomLB(d / lb.last, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    lb.last = d;
  }
});
const lbUp = e => {
  if (!lb.ptr.has(e.pointerId)) return;
  lb.ptr.delete(e.pointerId); if (lb.ptr.size < 2) lb.last = null;
  const D = lb.down; lb.down = null;
  if (!D || lb.ptr.size) return;
  const dx = e.clientX - D.x, dy = e.clientY - D.y;
  if (!D.moved) { if (e.type === 'pointerup') LB.classList.toggle('clean'); return; }   // касание — спрятать или показать кнопки
  if (D.fit) { if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) stepLB(dx < 0 ? 1 : -1); else animTo(fitState(itemLB()), 0); }
};
LV.addEventListener('pointerup', lbUp); LV.addEventListener('pointercancel', lbUp);
new ResizeObserver(() => { if (lb.open && !lb.busy) { const it = itemLB(), f = fitState(it); lb.fit = f.s; sizeLB(it, f.s); put(f, 0); } }).observe(LV);

document.addEventListener('keydown', e => {
  if (!$('apphint').hidden && e.key === 'Escape') return hideHint();
  if (!lb.open) return;
  if (e.key === 'Escape') userClose();
  else if (e.key === 'ArrowLeft') stepLB(-1);
  else if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); stepLB(1); }
  else if (e.key === '+' || e.key === '=') zoomLB(1.6);
  else if (e.key === '-') zoomLB(1 / 1.6);
});

// ------------------------------------------------------------ как приложение: установка, полный экран
const standalone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
if (standalone) document.documentElement.classList.add('app');
let installEv = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { installEv = null; $('install').hidden = true; });
const phone = isIOS || /Android/i.test(navigator.userAgent);              // на телефоне кнопка есть всегда, пока сайт открыт в браузере (Олег 23.12); браузер сам не предложил — подсказка
if (phone && !standalone) $('install').hidden = false;
function hideHint() { $('apphint').hidden = true; $('scrim').hidden = true; }
$('install').addEventListener('click', async () => {
  if (installEv) { installEv.prompt(); try { await installEv.userChoice; } catch { } installEv = null; $('install').hidden = !phone; }
  else { $('apphint').hidden = false; $('scrim').hidden = false; $('apphint-ok').focus(); }
});
$('apphint-ok').addEventListener('click', hideHint);
$('scrim').addEventListener('click', hideHint);
const fsBtn = $('fs');
fsBtn.hidden = !(document.fullscreenEnabled && !standalone && !isIOS);
function fsLabel() { const on = document.fullscreenElement === document.documentElement; fsBtn.classList.toggle('on', on); fsBtn.setAttribute('aria-label', t(on ? 'fsx' : 'fs')); fsBtn.title = t(on ? 'fsx' : 'fs'); }
fsBtn.addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen().catch(() => { }) : document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); });
document.addEventListener('fullscreenchange', () => { fsLabel(); if (document.fullscreenElement !== stage) stage.classList.remove('max'); });
if (!document.documentElement.classList.contains('noinst') && 'serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) navigator.serviceWorker.register('sw.js').catch(() => { });

// ------------------------------------------------------------ варианты планировки (site.json → variants): переключатель в шапке
function variants() {
  const box = $('variants'), V = (site && site.variants) || [];
  if (V.length < 2) return;
  box.textContent = '';
  for (const v of V) {
    const a = el('a', v.on ? 'on' : '');
    a.href = v.href; if (v.on) a.setAttribute('aria-current', 'page');
    const n = (String(v.ru).match(/\d+\s*$/) || [''])[0].trim();
    const f = el('span', 'vfull'), sh = el('span', 'vshort');
    dual(f, v.ru, v.en); dual(sh, 'В' + n, 'V' + n);
    a.append(f, sh);
    a.addEventListener('click', e => { if (v.on) { e.preventDefault(); return; } a.href = v.href + (location.hash || ''); });   // та же вкладка
    box.append(a);
  }
  box.hidden = false;
}

// ------------------------------------------------------------ старт: сразу документы (Олег 24.12)
const H0 = history.state || {};                              // обновили страницу: просмотр закрыт — шаг истории под ним снять, открытую папку вернуть
fold = H0.fold ?? -1; fl = H0.fl ?? -1;
if (H0.lb) history.back();
applyLang();
setTab(location.hash.slice(1) || 'drawings', true);
function failed(e) {                                       // нет данных проекта (вход устарел, нет связи) — надпись, а не пустой экран с кнопками
  console.warn(e.message);
  const k = / 401$/.test(e.message) ? 'e_401' : 'e_load', m = el('div', 'sfail'); dual(m, T.ru[k], T.en[k]);
  for (const n of TABS) { $('t-' + n).hidden = true; $('tab-' + n).hidden = true; }
  document.querySelector('.tabs').hidden = true; document.body.append(m);
}
// ?doc=s-3 (рабочий лист) или b-12 (чертёж здания) — ссылка из поиска документов в списке проектов: сразу открыть лист
const DOC = (() => { const u = new URL(location.href), m = /^([sb])-(\d+)$/.exec(u.searchParams.get('doc') || ''); if (u.searchParams.has('doc')) { u.searchParams.delete('doc'); history.replaceState(history.state, '', u.pathname + u.search + '#drawings'); } return m && { set: m[1] === 's' ? 'work' : 'src', i: +m[2] }; })();
function openDoc() {
  if (!DOC) return;
  const all = DOC.set === 'work' ? site.sheets : srcF().flatMap(F => F.items).filter(x => x.thumb), it = all[DOC.i]; if (!it) return;
  if (tab !== 'drawings') setTab('drawings', true);
  dmode = DOC.set; fl = FL().length ? FL().findIndex(f => onFl(it, f.n)) : -1; fold = fl < 0 && dmode === 'src' ? srcF().findIndex(F => F.items.includes(it)) : -1;
  history.replaceState({ direct: 1, ...(fl >= 0 ? { fl } : {}), ...(fold >= 0 ? { fold } : {}) }, '', '#' + DHASH[dmode]);
  buildSheets();
  const set = dmode === 'work' ? 'sheets' : 'source'; openLB(set, setItems(set).indexOf(it), true);
}
addEventListener('pageshow', e => { if (e.persisted && site && site.data) location.reload(); });       // вернулись после загрузки файла — список свежий
(async () => {
  const want = location.hash.slice(1);
  try {
    const S = await fetchJSON('site.json?v=' + VER);
    if (S.model !== false) web = await fetchJSON('web.json?v=' + VER);
    site = S;
  } catch (e) { return failed(e); }
  if (fl >= FL().length) fl = -1;
  if (fold >= srcF().length || FL().length) fold = -1;
  // технический проект — без визуализаций и 3D; кнопки — только у тех разделов, где есть что показать
  $('t-renders').hidden = !site.views.length; $('t-walk').hidden = site.model === false; $('t-drawings').hidden = !(site.sheets.length || srcF().length);
  if (!tabOn(tab)) setTab(want, true);
  variants();
  applyLang();
  if (tab === 'walk') start3d();
  openDoc();
  const D = site.data || {}; work = createWork({ el, dual, icon: ICON });
  const get = async (n, url) => {
    if (!url) return null;
    try { const r = await fetch(url, { credentials: 'include', cache: 'no-store' }); return r.ok ? await r.json() : null; }      // не вошёл или нет права — кнопки просто нет
    catch (e) { console.warn(n, e.message); return null; }
  };
  const own = u => { try { const x = new URL(u, location.href); return x.origin === location.origin && /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
  const filesOf = (F, k) => (F && F.folders && F.folders[k] && F.folders[k].files || []).map(x => ({ ...x, url: own(x.url) }));
  const show = (n, draw, d) => { try { if (draw($('tab-' + n), d)) $('t-' + n).hidden = false; } catch (e) { console.warn(n, e.message); } };
  const files = get('files', D.files), slug = (String(D.files || '').match(/\/([^/]+)\/files$/) || [])[1];
  const hub = D.files ? get('hub', new URL('hub.json', $('home').href).href) : null;
  await Promise.all([
    get('plan', D.plan).then(d => show('plan', work.plan, d)),
    Promise.all([get('fin', D.finance), files]).then(([d, F]) => { const up = filesOf(F, 'finance'); show('fin', work.finance, up.length ? { ...d, docs: [...up, ...(d && d.docs || [])] } : d); }),
    files.then(F => {
      let D0 = filesOf(F, 'drawings');                         // чертежи здания лежат на сервере за входом: сопоставление — по src, имени файла на прежнем сайте; нет в списке: перенос ещё не выполнен (moved не true) — прежняя ссылка, выполнен — лист без ссылки, убран нарочно (gone_src) — листа нет
      const base = p => decodeURIComponent(String(p || '').split(/[?#]/)[0].split('/').pop()), by = new Map(D0.filter(x => x.src && x.url).map(x => [x.src, x])), used = new Set(), moved = new Set();
      const done = !!F && F.moved === true, gone = new Set(F && Array.isArray(F.gone_src) ? F.gone_src : []), now = lb.open && lb.set === 'source' ? itemLB() : null;
      if (by.size || done || gone.size) {
        for (const G of srcF()) G.items = G.items.filter(it => { if (!gone.has(base(it.pdf))) return true; moved.add(it.floor ?? 0); it.pdf = ''; return it === now; });      // открытый сейчас лист не выдёргиваем: останется без ссылки до выхода
        for (const it of srcF().flatMap(q => q.items)) {
          const f = by.get(base(it.pdf)); if (!f) { if (done) it.pdf = ''; continue; }
          used.add(f.src); it.pdf = f.url;
          if ((site.floors || []).some(q => q.n === f.floor) && f.floor !== (it.floor ?? 0)) { moved.add(f.floor).add(it.floor ?? 0); it.floor = f.floor; }
        }
        for (const q of [...(site.floors || []).map(f => f.src), ...srcF().map(f => f.set), site.source_set]) { const f = q && by.get(base(q.file)); if (f) { used.add(f.src); q.file = f.url; } else if (q && (done || gone.has(base(q.file)))) q.file = ''; }
        for (const f of site.floors || []) if (moved.has(f.n)) f.src = null;      // лист перенесли на другой этаж или убрали — прежний общий PDF этажа уже не тот
        D0 = D0.filter(x => !used.has(x.src));
        sheetEls = null; buildSheets(); drawHead();
        const fs = gone.size && FL().length && $('fsh'); if (fs) { const n = site.sheets.length + srcF().flatMap(q => q.items).length; fs.firstChild.textContent = n; dual(fs.lastChild, T.ru.f_sheets(n), T.en.f_sheets(n)); }
        if (now) { lb.i = Math.max(0, setItems('source').indexOf(now)); fillInfo(); }
      }
      upF = [...D0, ...filesOf(F, 'contractor').map(x => ({ ...x, con: true, floor: -1 }))]; if (!upF.length) return;
      $('t-drawings').hidden = false; buildSheets(); drawHead();
    }),
    Promise.all([hub, files]).then(([h, F]) => {              // право на загрузку — из ответа files, решение — hub.json → projects[].wait
      const p = h && (h.projects || []).find(q => q.slug === slug), L = F && F.folders || {}, u = h && h.upload && own(h.upload.url); if (!p) return;
      if (u && Object.values(L).some(q => q && q.can_upload)) { UP = { url: u, slug, dr: !!(L.drawings && L.drawings.can_upload), one: (k => k.length === 1 ? k[0] : '')(Object.keys(L).filter(k => L[k] && L[k].can_upload)) }; $('t-drawings').hidden = false; buildSheets(); drawHead(); }
      const b = h.back && own(h.back.url), w = $('wait');
      if (p.wait && b && p.pd) { const k = new URL(b); k.searchParams.set('p', p.pd); w.href = k.href; const s = el('span'), g = el('span', 'go'); dual(s, T.ru.wait, T.en.wait); dual(g, T.ru.panel, T.en.panel); w.append(s, g); w.insertAdjacentHTML('beforeend', ICON.back); w.hidden = false; layoutGallery(); }
    })
  ]);
  tabRow(); applyLang();
  if (!tabOn(tab) || want !== tab && tabOn(want) || want === 'uploaded' && dhas('up') && location.hash === '#uploaded') setTab(want, true);
})();

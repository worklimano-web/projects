// Общий сайт проектов TECH-OM HH DESIGN — шаблон tools/site/gallery, данные — hub.json
// Сразу галерея проектов слева направо (Олег 23.12: без заставки) и поиск; у карточки — свои кадры стрелками; просмотр проекта.
'use strict';
const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let H = null, P = {}, lang = 'ru', instOn = false;
try { lang = localStorage.getItem('hh-lang') === 'en' ? 'en' : 'ru'; } catch (e) { }

const pl = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k >= 2 && k <= 4 ? b : c; };
const T = {
  ru: {
    projects: n => pl(n, 'проект', 'проекта', 'проектов'), views: n => pl(n, 'визуализация', 'визуализации', 'визуализаций'),
    sheets: n => pl(n, 'документ', 'документа', 'документов'), area: 'м² в проектах',
    works: n => pl(n, 'работа', 'работы', 'работ'), end: 'окончание',
    found: (n, all) => n === all ? `<b>${n}</b> ${pl(n, 'проект', 'проекта', 'проектов')}` : `найдено <b>${n}</b> из ${all}`,
    docs: (p, d) => `${p ? `<b>${p}</b> ${pl(p, 'проект', 'проекта', 'проектов')}, ` : ''}<b>${d}</b> ${pl(d, 'документ', 'документа', 'документов')}`,
    ph: 'Введите ключевое слово для поиска', open: 'Открыть проект', look: 'Просмотр', renders: 'Визуализации', walk: '3D-прогулка',
    drawings: 'Документы', updated: 'обновлено', year: 'год', close: 'Закрыть', prev: 'Назад', next: 'Вперёд',
    nviews: 'визуализаций', nsheets: 'листов', search: 'Поиск по проектам'
  },
  en: {
    projects: n => n === 1 ? 'project' : 'projects', views: n => n === 1 ? 'render' : 'renders',
    sheets: n => n === 1 ? 'document' : 'documents', area: 'm² designed',
    works: n => n === 1 ? 'job' : 'jobs', end: 'completion',
    found: (n, all) => n === all ? `<b>${n}</b> ${n === 1 ? 'project' : 'projects'}` : `<b>${n}</b> of ${all} found`,
    docs: (p, d) => `${p ? `<b>${p}</b> ${p === 1 ? 'project' : 'projects'}, ` : ''}<b>${d}</b> ${d === 1 ? 'document' : 'documents'}`,
    ph: 'Enter a keyword to search', open: 'Open project', look: 'Preview', renders: 'Renders', walk: '3D walk',
    drawings: 'Documents', updated: 'updated', year: 'year', close: 'Close', prev: 'Back', next: 'Next',
    nviews: 'renders', nsheets: 'sheets', search: 'Search projects'
  }
};
const t = k => T[lang][k];
const unit = x => String(x).replace(/[мm]²/g, '<span class="u">$&</span>');      // надписи заглавные, единицы — строчные
const dual = (ru, en, tag = 'span', cls = 'dual') => `<${tag} class="${cls}"><span data-l="ru">${unit(ru)}</span><span data-l="en">${unit(en == null ? ru : en)}</span></${tag}>`;
const L = o => (o && (o[lang] || o.ru)) || '';
const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/<[^>]+>/g, ' ').replace(/[^\p{L}\p{N}²]+/gu, ' ').trim();
const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ');

// ------------------------------------------------------------------ язык
function setLang(l) {
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem('hh-lang', l); } catch (e) { }
  for (const b of document.querySelectorAll('.lang button')) b.classList.toggle('on', b.dataset.lang === l);
  document.title = `${l === 'en' ? 'Projects' : 'Проекты'} — TECH-OM HH DESIGN`;
  $('q').placeholder = t('ph');
  $('q').setAttribute('aria-label', t('search'));
  if (H) apply(false);
}
for (const b of document.querySelectorAll('.lang button')) b.addEventListener('click', () => setLang(b.dataset.lang));

// ------------------------------------------------------------------ шапка, переходы
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });

// «Назад» — туда, откуда открыли галерею (Олег 23.12: на каждой странице). Адрес даёт сервер: hub.json → "back": {"url": "/…"}; только свой, нет поля — нет кнопки
const ownUrl = b => {
  const s = b && typeof b.url === 'string' ? b.url : '';
  try { const u = new URL(s, location.origin); return s[0] === '/' && u.origin === location.origin ? u.pathname + u.search + u.hash : ''; } catch (e) { return ''; }
};
const goUrl = u => { try { const x = new URL(String(u || ''), location.href); return x.origin === location.origin || x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; } };       // адреса проектов — свои или https
function backBtn(b) {
  const u = ownUrl(b);
  if (!u) return;
  const a = el('a', 'back', `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>${dual(T.ru.prev, T.en.prev)}`);
  a.href = u;
  $('hdr').prepend(a);
}

// ------------------------------------------------------------------ галерея проектов слева направо
const track = $('track');
function factsHTML(p) {
  const f = p.facts.map(x => [x.v, x.ru, x.en]);
  if (p.n_views) f.push([p.n_views, T.ru.views(p.n_views), T.en.views(p.n_views)]);
  if (p.n_sheets) f.push([p.n_sheets, T.ru.sheets(p.n_sheets), T.en.sheets(p.n_sheets)]);
  if (p.works) f.push([p.works, T.ru.works(p.works), T.en.works(p.works)]);                // технический проект: работы и срок
  if (p.end) f.push([String(p.end).slice(0, 10).split('-').reverse().join('.'), T.ru.end, T.en.end]);
  return f.map(([v, r, e]) => `<div><b>${esc(v)}</b>${dual(esc(r), esc(e))}</div>`).join('');
}
function kick(p) {
  const r = [p.kind.ru, p.floor.ru, p.place.ru].filter(Boolean).join(' · ');
  const e = [p.kind.en, p.floor.en, p.place.en].filter(Boolean).join(' · ');
  return dual((p.wait ? 'Ждёт решения · ' : '') + esc(r), (p.wait ? 'Awaiting decision · ' : '') + esc(e));
}
function cards() {
  for (const p of H.projects) {
    const a = el('article', 'pc rv' + (p.wait ? ' wait' : ''));
    a.dataset.slug = p.slug;
    const cov = p.views.find(v => v.key === p.cover) || p.views[0];
    a.innerHTML = `<div class="media">
        <img src="${esc(cov ? cov.m : 'icons/icon-512.png')}" alt="${esc(p.title.ru)}" decoding="async" draggable="false">
        ${p.views.length > 1 ? `<span class="glass n"></span>
        <button class="arr vp" type="button" aria-label="${T.ru.prev}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
        <button class="arr vn" type="button" aria-label="${T.ru.next}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>` : ''}
      </div>
      <div class="body">
        <div class="k">${kick(p)}</div>
        <h3>${dual(esc(p.h.ru), esc(p.h.en))}</h3>
        ${p.desc.ru ? dual(esc(p.desc.ru), esc(p.desc.en), 'p') : ''}
        <div class="pfacts">${factsHTML(p)}</div>
        <div class="act">
          ${cov ? `<button class="btn" type="button" data-look>${dual(T.ru.look, T.en.look)}</button>` : ''}
          <a class="btn solid" href="${esc(p.url)}"${p.url ? '' : ' hidden'}>${dual(T.ru.open, T.en.open)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
        </div>
      </div>`;
    a.querySelector('.media').classList.toggle('none', !cov);            // чертежей ещё нет — значок компании, листать и смотреть нечего
    const media = a.querySelector('.media'), mimg = media.querySelector('img');
    let shown = p.views.indexOf(cov);
    const N = p.views.length, num = media.querySelector('.n');
    const turn = d => {                                              // кадры проекта прямо в карточке
      shown = (shown + d + N) % N;
      const v = p.views[shown], im = new Image(), k = shown;
      num.textContent = `${k + 1} / ${N}`;
      if (!d) return;
      mimg.classList.add('fade');
      im.onload = () => { if (k === shown) { mimg.src = v.m; mimg.classList.remove('fade'); } };
      im.src = v.m;
      new Image().src = p.views[(shown + d + N) % N].m;
    };
    if (N > 1) {
      turn(0);
      media.querySelector('.vp').addEventListener('click', () => turn(-1));
      media.querySelector('.vn').addEventListener('click', () => turn(1));
    }
    if (N) media.addEventListener('click', e => { if (!dragged && !e.target.closest('.arr')) open(p.slug, shown); });
    if (cov) a.querySelector('[data-look]').addEventListener('click', () => open(p.slug, shown));
    track.append(a);
    p.card = a;
    io.observe(a);
  }
  $('gprev').addEventListener('click', () => page(-1));
  $('gnext').addEventListener('click', () => page(1));
  for (const t of [track, rows]) t.addEventListener('scroll', rail, { passive: true });
  rows.addEventListener('keydown', e => { if (e.key === 'ArrowRight') page(1); if (e.key === 'ArrowLeft') page(-1); });
  addEventListener('resize', rail);
  track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') page(1); if (e.key === 'ArrowLeft') page(-1); });
  rail();
}
// ------------------------------------------------------------------ вид «строки» (рабочая панель, Олег 24.12) и найденные документы
const rows = $('rows'), SVG = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const NEXT = SVG('m9 5 7 7-7 7'), DOC = SVG('M5 3.5h10l4 4.5v12.5H5zM14.5 3.5V8H19M8.5 12.5h7M8.5 16h7', 1.7);
const sc = () => rows.hidden ? track : rows;                          // что сейчас листаем
const nDoc = n => [`${n}\u00a0${T.ru.sheets(n)}`, `${n}\u00a0${T.en.sheets(n)}`];
const line = a => a.filter(Boolean).join(' · ');
function row(href, pic, ru, en, s1, s2, cls = '') {
  const a = el('a', 'pr ' + cls, `<span class="pi">${pic}</span><span class="pt"><b>${dual(ru, en)}</b><span>${dual(s1, s2)}</span></span>${NEXT}`);
  if (href) a.href = href;
  return a;
}
function projectRow(p) {                                             // название, ждёт ли решения, сколько документов, когда обновлён
  const cov = p.views.find(v => v.key === p.cover) || p.views[0], d = p.n_sheets ? nDoc(p.n_sheets) : ['', ''];
  const w = p.works ? [`${p.works}\u00a0${T.ru.works(p.works)}`, `${p.works}\u00a0${T.en.works(p.works)}`] : ['', ''];
  return row(p.url, `<img src="${esc(cov ? cov.t : 'icons/icon-192.png')}" alt="" decoding="async">`, esc(p.h.ru), esc(p.h.en || p.h.ru),
    line([p.wait && 'Ждёт решения', d[0], w[0], !p.wait && esc(p.updated)]), line([p.wait && 'Awaiting decision', d[1], w[1], !p.wait && esc(p.updated)]), p.wait ? 'wait' : '');
}
function layoutRows() {
  if (rows.hidden) return;
  const cs = getComputedStyle(rows), g = parseFloat(cs.rowGap) || 10, H0 = rows.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), W0 = rows.clientWidth;
  const low = parseFloat(cs.getPropertyValue('--low')) || 84, n = Math.max(1, Math.floor((H0 + g) / (low + g))), c = W0 >= 1150 ? 3 : W0 >= 700 ? 2 : 1;
  rows.style.setProperty('--rh', Math.min(parseFloat(cs.getPropertyValue('--top')) || 116, Math.floor((H0 - (n - 1) * g) / n)) + 'px');
  rows.style.setProperty('--rn', n); rows.style.setProperty('--rc', c);
  rail();
}
// документы по названию во всех проектах: листы — из site.json проектов, загруженные файлы — сервер (hub.json → upload.search: true)
let DOCS = null, UP = { q: '', list: [] };
const day = s => String(s || '').slice(0, 10).split('-').reverse().join('.');
function loadDocs() {
  return DOCS = DOCS || Promise.all(H.projects.filter(p => p.url && new URL(p.url).origin === location.origin).map(async p => {
    try {
      const r = await fetch(new URL('site.json', p.url), { cache: 'no-cache', credentials: 'same-origin' }); if (!r.ok) return [];
      const s = await r.json(), F = s.floors || [], fl = x => F.find(f => f.n === (x.floor ?? 0));
      const one = (set, x, i) => { const f = fl(x), pg = x.pages > 1 ? ` · ${x.page} / ${x.pages}` : '', en = (x.en || (x.kind_en ? `${x.kind_en} ${x.code}` : x.name)) + pg; return { href: `${p.url}?doc=${set}-${i}`, ru: (set === 's' ? x.name : x.ru) + pg, en, code: x.code || '', p, f, date: x.date || '', hay: norm([x.code, set === 's' ? x.name : x.ru, en, p.h.ru, p.h.en, f && f.ru, f && f.en].join(' ')) }; };
      let k = 0;
      return [...(s.sheets || []).map((x, i) => one('s', x, i)), ...(s.source || []).flatMap(g => g.items).filter(x => x.thumb).map(x => one('b', x, k++))];
    } catch (e) { return []; }
  })).then(a => a.flat());
}
async function serverDocs(q) {
  const U = H.upload || {}, api = U.search === true ? ownUrl({ url: U.api }) : '';
  if (!api) return [];
  try { const r = await fetch(`${api.replace(/\/$/, '')}/files?q=${encodeURIComponent(q)}`, { credentials: 'same-origin', cache: 'no-store' }); if (!r.ok) return []; const d = await r.json(); return Array.isArray(d) ? d : d.files || []; } catch (e) { return []; }
}
const docRow = x => { const s = L => line([x.code, x.p.h[L] || x.p.h.ru, x.f && x.f[L], x.date].map(esc)); return row(x.href, DOC, esc(x.ru), esc(x.en), s('ru'), s('en'), 'doc'); };
function fileRow(x) {
  const p = P[x.slug], u = ownUrl(x); if (!p || !u) return null;
  const f = (p.floors || []).find(q => q.n === x.floor), s = L => line([p.h[L] || p.h.ru, x.folder === 'finance' ? (L === 'ru' ? 'Финансовые документы' : 'Financial documents') : f && f[L], day(x.date), x.by].map(esc));
  const a = row(u, DOC, esc(x.name), esc(x.name), s('ru'), s('en'), 'doc'); a.setAttribute('download', ''); return a;
}
let turnNo = 0;
async function drawRows(words, q) {
  const me = ++turnNo, list = H.projects.filter(p => !p.card.hidden).map(projectRow);
  rows.replaceChildren(...list); rows.scrollTo({ left: 0 }); layoutRows();
  if (!words.length || norm(q).length < 2) return 0;
  const [D, S] = await Promise.all([loadDocs(), serverDocs(q)]);
  if (me !== turnNo) return 0;                                        // уже набрали другое
  const nq = norm(q).trim(), whole = x => x.hay.includes(nq), all = D.filter(x => words.every(w => x.hay.includes(w))), code = !/\s/.test(q.trim()) && all.some(whole);      // набран код листа — только он; иначе точные совпадения первыми
  const hit = code ? all.filter(whole) : [...all.filter(whole), ...all.filter(x => !whole(x))];
  const found = [...hit.slice(0, 60).map(docRow), ...S.slice(0, 50).map(fileRow).filter(Boolean)];
  rows.append(...found); layoutRows();
  return found.length;
}
document.addEventListener('hh-list', () => H && apply(false));
new ResizeObserver(layoutRows).observe(rows);
function page(d) {
  if (!rows.hidden) return rows.scrollBy({ left: d * (rows.clientWidth - 2 * parseFloat(getComputedStyle(rows).paddingLeft) + 10), behavior: reduce ? 'auto' : 'smooth' });
  const c = [...track.children].find(x => !x.hidden);
  const step = c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 24) : track.clientWidth * .8;
  track.scrollBy({ left: d * step, behavior: reduce ? 'auto' : 'smooth' });
}
function rail() {
  const t = sc(), max = t.scrollWidth - t.clientWidth;
  const w = t.scrollWidth ? Math.min(1, t.clientWidth / t.scrollWidth) : 1;
  const r = $('rail');
  r.style.width = (w * 100) + '%';
  r.style.left = (max > 0 ? (t.scrollLeft / max) * (1 - w) * 100 : 0) + '%';
  $('gnav').hidden = max < 4;                                        // все проекты уже видны — листать нечего
  $('gprev').disabled = t.scrollLeft < 4;
  $('gnext').disabled = t.scrollLeft > max - 4;
}
// перетаскивание мышью
let dragged = false;
(function () {
  let x0 = 0, s0 = 0, on = false;
  track.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('a,button')) return;
    on = true; dragged = false; x0 = e.clientX; s0 = track.scrollLeft;
  });
  addEventListener('pointermove', e => {
    if (!on) return;
    const dx = e.clientX - x0;
    if (!dragged && Math.abs(dx) > 6) { dragged = true; track.classList.add('drag'); }
    if (dragged) track.scrollLeft = s0 - dx;
  });
  addEventListener('pointerup', () => {
    if (!on) return;
    on = false;
    if (dragged) {
      track.classList.remove('drag');                                 // привязка карточек снова включена — доводит сама
      setTimeout(() => { dragged = false; }, 50);
    }
  });
})();

// ------------------------------------------------------------------ поиск по ключевым словам
let qt = 0;
$('q').addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(apply, 120); });
$('qx').addEventListener('click', () => { $('q').value = ''; apply(); $('q').focus(); });
$('reset').addEventListener('click', () => { $('q').value = ''; apply(); });
function apply(url = true) {
  const words = norm($('q').value).split(' ').filter(Boolean);
  $('qx').hidden = !$('q').value;
  let n = 0;
  for (const p of H.projects) {
    const ok = words.every(w => p.hay.includes(w));
    p.card.hidden = !ok;
    if (ok) { n++; p.card.classList.add('in'); }
  }
  const rowsOn = document.documentElement.dataset.list !== 'cards' || words.length > 0;       // поиск — всегда строками: проекты, за ними документы
  const total = (k, q) => {
    $('count').innerHTML = k ? T[lang].docs(q, k) : T[lang].found(q, H.projects.length);
    $('empty').hidden = q + k > 0 || !H.projects.length; $('none').hidden = H.projects.length > 0;
    rows.hidden = !rowsOn || !(q + k); track.hidden = rowsOn || !q; layoutRows(); rail();
  };
  total(0, n);
  track.scrollTo({ left: 0 });
  if (rowsOn) drawRows(words, $('q').value).then(k => { if (k) total(k, n); });
  if (url) {
    const u = new URL(location.href);
    if ($('q').value) u.searchParams.set('q', $('q').value); else u.searchParams.delete('q');
    history.replaceState(history.state, '', u);
  }
}

// ------------------------------------------------------------------ просмотр проекта
let pv = null, pvi = 0, pushed = false, lastFocus = null;
function open(slug, i = 0, push = true) {
  const p = P[slug];
  if (!p || !p.views.length) return;
  pv = p;
  lastFocus = document.activeElement;
  const info = $('pv-info');
  const lnk = h => `${esc(p.url)}${h}`, go = p.url ? '' : ' hidden';
  $('pv-u').innerHTML = p.updated ? dual(`${T.ru.updated} ${esc(p.updated)}`, `${T.en.updated} ${esc(p.updated)}`) : '';       // дата — сбоку на кадре, без отдельной строки (Олег 24.12)
  info.innerHTML = `<div class="k">${kick(p)}</div>
    <h2 id="pv-h">${dual(esc(p.h.ru), esc(p.h.en))}</h2>
    ${p.status && p.status.ru ? `<div class="k" style="color:var(--ink)">${dual(esc(p.status.ru), esc(p.status.en))}</div>` : ''}
    <p>${dual(esc(p.desc.ru), esc(p.desc.en))}</p>
    <div class="pfacts">${factsHTML(p)}</div>
    <div class="pv-go">
      <a class="btn solid" href="${lnk('')}"${go}>${dual(T.ru.open, T.en.open)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
      <div class="two"${go}>
        ${p.n_sheets ? `<a class="btn" href="${lnk('#drawings')}">${dual(T.ru.drawings, T.en.drawings)}</a>` : ''}
        ${p.n_views ? `<a class="btn" href="${lnk('#renders')}">${dual(T.ru.renders, T.en.renders)}</a>` : ''}
        ${p.n_views && p.walk !== false ? `<a class="btn" href="${lnk('#walk')}">${dual(T.ru.walk, T.en.walk)}</a>` : ''}
      </div>
      ${(p.links || []).map(l => `<a class="btn" href="${esc(l.href)}">${dual(esc(l.ru), esc(l.en))}</a>`).join('')}
    </div>`;
  info.scrollTop = 0;
  const th = $('pv-thumbs');
  th.textContent = '';
  p.views.forEach((v, k) => {
    const b = el('button', '', `<img src="${esc(v.t)}" alt="" loading="lazy" decoding="async">`);
    b.type = 'button';
    b.setAttribute('aria-label', v.ru);
    b.addEventListener('click', () => show(k));
    th.append(b);
  });
  $('pv-stage').classList.toggle('doc', !p.n_views);                  // чертёж — целиком, не обрезать
  $('pv').hidden = false;
  show(i, true);
  $('pv-x').focus({ preventScroll: true });
  if (push) {
    const u = new URL(location.href);
    u.searchParams.set('p', slug);
    history.pushState({ pv: slug }, '', u);
    pushed = true;
  }
}
function show(i, first) {
  const p = pv, n = p.views.length;
  pvi = (i + n) % n;
  const v = p.views[pvi], img = $('pv-img');
  const set = () => { img.src = v.l; img.alt = `${p.title.ru} — ${v.ru}`; };
  if (first || reduce) set();
  else {
    img.classList.add('fade');
    const im = new Image();
    im.onload = () => { set(); requestAnimationFrame(() => img.classList.remove('fade')); };
    im.src = v.l;
  }
  if (first) img.classList.remove('fade');
  $('pv-n').textContent = `${String(pvi + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
  $('pv-vt').innerHTML = dual(esc(v.ru), esc(v.en));
  $('pv-vd').innerHTML = v.d_ru ? dual(esc(v.d_ru), esc(v.d_en)) : '';
  [...$('pv-thumbs').children].forEach((b, k) => b.classList.toggle('on', k === pvi));
  const b = $('pv-thumbs').children[pvi];
  if (b) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: first || reduce ? 'auto' : 'smooth' });
  new Image().src = p.views[(pvi + 1) % n].l;                       // соседний кадр — заранее
}
function hide() {
  $('pv').hidden = true;
  pv = null;
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
function close() {
  if (pushed && history.state && history.state.pv) history.back();      // «назад» телефона и кнопка закрытия — одно и то же
  else {
    hide();
    const u = new URL(location.href);
    u.searchParams.delete('p');
    history.replaceState(null, '', u);
  }
}
addEventListener('popstate', e => {
  if (!$('pv').hidden && !(e.state && e.state.pv)) { pushed = false; hide(); }
  else if (e.state && e.state.pv && $('pv').hidden) open(e.state.pv, 0, false);
});
$('pv-x').addEventListener('click', close);
$('pv-bg').addEventListener('click', close);
$('pv-prev').addEventListener('click', e => { e.stopPropagation(); show(pvi - 1); });
$('pv-next').addEventListener('click', e => { e.stopPropagation(); show(pvi + 1); });
$('pv-stage').addEventListener('click', e => { if (!e.target.closest('button')) show(pvi + 1); });
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('apphint').hidden) return hint(false);
  if ($('pv').hidden) return;
  if (e.key === 'Escape') close();
  else if (e.key === 'ArrowRight') show(pvi + 1);
  else if (e.key === 'ArrowLeft') show(pvi - 1);
});
(function () {                                                       // свайп в просмотре
  let x0 = null;
  const st = $('pv-stage');
  st.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') x0 = e.clientX; }, { passive: true });
  st.addEventListener('pointerup', e => {
    if (x0 != null && Math.abs(e.clientX - x0) > 45) { e.preventDefault(); show(pvi + (e.clientX < x0 ? 1 : -1)); }
    x0 = null;
  });
})();

// ------------------------------------------------------------------ старт
setLang(lang);
fetch('hub.json', { cache: 'no-cache', credentials: 'same-origin' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(h => {
  if (!Array.isArray(h.projects)) throw new Error('hub.json');
  H = h;
  backBtn(H.back);
  instOn = !H.back || H.install === true;                            // на сервере PD установка — только когда он её включит
  instShow();
  for (const p of H.projects) {
    for (const k of ['kind', 'place', 'status', 'floor', 'desc', 'title']) p[k] = p[k] || {};       // у проекта из панели части полей может не быть
    p.h = p.h || p.title; p.facts = p.facts || []; p.views = p.views || []; p.links = (p.links || []).map(l => ({ ...l, href: goUrl(l.href) })).filter(l => l.href); p.url = goUrl(p.url);
    p.tags = p.tags && p.tags.ru ? p.tags : { ru: [], en: [] };
    p.hay = norm([p.code, p.slug, p.title.ru, p.title.en, p.h.ru, p.h.en, p.desc.ru, p.desc.en, p.floor.ru, p.floor.en,
      p.kind.ru, p.kind.en, p.place.ru, p.place.en, p.status.ru, p.status.en, p.year, ...p.tags.ru, ...p.tags.en,
      ...p.views.flatMap(v => [v.ru, v.en, v.d_ru, v.d_en])].join(' '));
    P[p.slug] = p;
  }
  const when = p => String(p.updated || '').split('.').reverse().join('');          // ждут решения — первыми, дальше свежие сверху
  H.projects.forEach((p, i) => { p.i = i; });
  H.projects.sort((a, b) => !!b.wait - !!a.wait || when(b).localeCompare(when(a)) || a.i - b.i);
  cards();
  const u = new URL(location.href);
  if (u.searchParams.get('q')) $('q').value = u.searchParams.get('q');
  apply(false);
  const ps = u.searchParams.get('p');
  if (ps && P[ps]) { history.replaceState({ pv: ps }, '', u); pushed = false; open(ps, 0, false); }
}).catch(err => {
  console.warn(err.message);
  $('count').textContent = ''; track.hidden = true; $('none').hidden = false;
  $('none').innerHTML = `<b>${err.message === '401' ? dual('Вход устарел — войдите снова', 'Session expired — sign in again') : dual('Список проектов не загрузился — обновите страницу', 'The project list did not load — refresh the page')}</b>`;
});

// ------------------------------------------------------------------ как приложение: установка (то же, что на сайтах объектов)
const standalone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const phone = isIOS || /Android/i.test(navigator.userAgent);           // на телефоне кнопка есть всегда, пока сайт открыт в браузере
const HOW = isIOS
  ? [['Нажмите «Поделиться» в Safari (квадрат со стрелкой)', 'Tap Share in Safari (the square with an arrow)'], ['Выберите «На экран „Домой“»', 'Choose “Add to Home Screen”']]
  : [['Откройте меню браузера (три точки)', 'Open the browser menu (three dots)'], ['Выберите «Установить приложение» или «Добавить на главный экран»', 'Choose “Install app” or “Add to Home screen”']];
HOW.push(['Откройте значок — сайт откроется как приложение, без адресной строки', 'Open the icon — the site opens as an app, without the address bar']);
for (const [r, e] of HOW) $('apphint-list').append(el('li', '', dual(r, e)));
let installEv = null, installed = standalone;
function instShow() { $('install').hidden = !instOn || installed || !(phone || installEv); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; instShow(); });
addEventListener('appinstalled', () => { installEv = null; installed = true; instShow(); });
const hint = on => { $('apphint').hidden = $('scrim').hidden = !on; if (on) $('apphint-ok').focus(); };
$('install').addEventListener('click', async () => {
  if (!installEv) return hint(true);
  installEv.prompt();
  try { await installEv.userChoice; } catch { }
  installEv = null; instShow();
});
$('apphint-ok').addEventListener('click', () => hint(false));
$('scrim').addEventListener('click', () => hint(false));

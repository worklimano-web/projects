// Общий сайт проектов TECH-OM HH DESIGN — шаблон tools/site/hub, данные — hub.json (tools/site/build_hub.py)
// Карусель кадров проектов, поиск по ключевым словам и тегам, галерея проектов слева направо, просмотр проекта.
'use strict';
const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DUR = 7000;                                   // кадр карусели, мс
let H = null, P = {}, lang = 'ru';
try { lang = localStorage.getItem('hh-lang') === 'en' ? 'en' : 'ru'; } catch (e) { }

const pl = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k >= 2 && k <= 4 ? b : c; };
const T = {
  ru: {
    projects: n => pl(n, 'проект', 'проекта', 'проектов'), views: n => pl(n, 'визуализация', 'визуализации', 'визуализаций'),
    sheets: n => pl(n, 'лист чертежей', 'листа чертежей', 'листов чертежей'), area: 'м² в проектах',
    found: (n, all) => n === all ? `<b>${n}</b> ${pl(n, 'проект', 'проекта', 'проектов')}` : `найдено <b>${n}</b> из ${all}`,
    ph: 'Поиск: офис, клиника, ГКЛ, терраса…', open: 'Открыть проект', look: 'Просмотр', renders: 'Визуализации', walk: '3D-прогулка',
    drawings: 'Чертежи', updated: 'обновлено', year: 'год', all: 'Все', close: 'Закрыть', prev: 'Назад', next: 'Вперёд',
    nviews: 'визуализаций', nsheets: 'листов', search: 'Поиск по проектам'
  },
  en: {
    projects: n => n === 1 ? 'project' : 'projects', views: n => n === 1 ? 'render' : 'renders',
    sheets: n => n === 1 ? 'drawing sheet' : 'drawing sheets', area: 'm² designed',
    found: (n, all) => n === all ? `<b>${n}</b> ${n === 1 ? 'project' : 'projects'}` : `<b>${n}</b> of ${all} found`,
    ph: 'Search: office, clinic, drywall, terrace…', open: 'Open project', look: 'Preview', renders: 'Renders', walk: '3D walk',
    drawings: 'Drawings', updated: 'updated', year: 'year', all: 'All', close: 'Close', prev: 'Back', next: 'Next',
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
  $('q').placeholder = t('ph');
  $('q').setAttribute('aria-label', t('search'));
  if (H) { chips(); apply(false); }
}
for (const b of document.querySelectorAll('.lang button')) b.addEventListener('click', () => setLang(b.dataset.lang));

// ------------------------------------------------------------------ шапка, переходы
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 30), { passive: true });
const toFind = () => { $('find').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); setTimeout(() => $('q').focus({ preventScroll: true }), reduce ? 0 : 500); };
$('sbtn').addEventListener('click', toFind);
$('hfind').addEventListener('click', toFind);
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });

// ------------------------------------------------------------------ карусель
let slides = [], cur = -1;
function hero() {
  slides = H.slides.map(s => ({ p: P[s.p], v: P[s.p].views.find(v => v.key === s.v) })).filter(s => s.p && s.v);
  const S = $('slides'), B = $('bars');
  slides.forEach((s, i) => {
    const d = el('div', 'slide');
    const im = el('img');
    im.alt = `${s.p.title.ru} — ${s.v.ru}`;
    im.decoding = 'async';
    if (i === 0) { im.src = s.v.l; im.fetchPriority = 'high'; } else im.dataset.src = s.v.l;
    d.append(im);
    S.append(d);
    s.el = d;
    s.img = im;
    const b = el('button');
    b.type = 'button';
    b.setAttribute('aria-label', `${i + 1} / ${slides.length}`);
    b.append(el('i'));
    b.addEventListener('click', () => go(i));
    B.append(b);
    s.bar = b;
  });
  B.style.setProperty('--dur', DUR + 'ms');
  $('hprev').addEventListener('click', () => go(cur - 1));
  $('hnext').addEventListener('click', () => go(cur + 1));
  const hr = $('top');
  hr.addEventListener('mouseenter', () => hr.classList.add('paused'));
  hr.addEventListener('mouseleave', () => hr.classList.remove('paused'));
  document.addEventListener('visibilitychange', () => hr.classList.toggle('paused', document.hidden));
  B.addEventListener('animationend', e => { if (!reduce && e.target.parentElement === slides[cur].bar) go(cur + 1); }, true);
  let x0 = null;                                                     // свайп по карусели
  hr.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') x0 = e.clientX; }, { passive: true });
  hr.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 50) go(cur + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  go(0);
}
function load(s) { if (s && s.img.dataset.src) { s.img.src = s.img.dataset.src; delete s.img.dataset.src; } }
function go(i) {
  if (!slides.length) return;
  i = (i + slides.length) % slides.length;
  const prev = slides[cur];
  if (prev) prev.el.classList.remove('on');
  cur = i;
  const s = slides[i];
  load(s);
  load(slides[(i + 1) % slides.length]);                             // следующий кадр — заранее
  s.el.classList.add('on');
  slides.forEach((x, k) => { x.bar.classList.toggle('done', k < i); x.bar.classList.remove('on'); });
  void s.bar.offsetWidth;                                            // полоска заново
  s.bar.classList.add('on');
  const c = $('cap');
  c.classList.remove('swap');
  void c.offsetWidth;
  c.classList.add('swap');
  c.innerHTML = `<div class="row"><span class="chipc">${esc(s.p.code)}</span><span class="glass">${dual(esc(s.p.kind.ru || s.p.floor.ru), esc(s.p.kind.en || s.p.floor.en))}</span></div>
    <div class="t">${dual(s.p.h.ru, s.p.h.en)}</div>
    <div class="v">${dual(esc(s.v.ru), esc(s.v.en))}</div>
    <div class="btns"><button class="btn sm" type="button" data-look>${dual(T.ru.look, T.en.look)}</button><a class="btn sm solid" href="${esc(s.p.url)}">${dual(T.ru.open, T.en.open)}</a></div>`;
  c.querySelector('[data-look]').addEventListener('click', () => open(s.p.slug, s.p.views.indexOf(s.v)));
}

// ------------------------------------------------------------------ цифры
function stats() {
  const ps = H.projects, nv = ps.reduce((a, p) => a + p.n_views, 0), ns = ps.reduce((a, p) => a + p.n_sheets, 0);
  const sq = ps.reduce((a, p) => a + (p.area || 0), 0);
  const items = [[ps.length, T.ru.projects(ps.length), T.en.projects(ps.length)], [nv, T.ru.views(nv), T.en.views(nv)],
                 [ns, T.ru.sheets(ns), T.en.sheets(ns)]];
  if (sq) items.push([fmt(sq), T.ru.area, T.en.area]);
  $('stats').innerHTML = items.map(([v, r, e]) => `<div><b>${v}</b>${dual(r, e)}</div>`).join('');
  $('fcount').innerHTML = dual(`${ps.length} ${T.ru.projects(ps.length)} · ${nv} ${T.ru.views(nv)}`, `${ps.length} ${T.en.projects(ps.length)} · ${nv} ${T.en.views(nv)}`);
  $('fupd').innerHTML = dual(`${T.ru.updated} ${esc(H.updated)}`, `${T.en.updated} ${esc(H.updated)}`);
}

// ------------------------------------------------------------------ галерея проектов слева направо
const track = $('track');
function factsHTML(p) {
  const f = p.facts.map(x => [x.v, x.ru, x.en]);
  f.push([p.n_views, T.ru.views(p.n_views), T.en.views(p.n_views)]);
  if (p.n_sheets) f.push([p.n_sheets, T.ru.sheets(p.n_sheets), T.en.sheets(p.n_sheets)]);
  return f.map(([v, r, e]) => `<div><b>${esc(v)}</b>${dual(esc(r), esc(e))}</div>`).join('');
}
function kick(p) {
  const r = [p.kind.ru, p.floor.ru, p.place.ru].filter(Boolean).join(' · ');
  const e = [p.kind.en, p.floor.en, p.place.en].filter(Boolean).join(' · ');
  return dual(esc(r), esc(e));
}
function cards() {
  for (const p of H.projects) {
    const a = el('article', 'pc rv');
    a.dataset.slug = p.slug;
    const cov = p.views.find(v => v.key === p.cover) || p.views[0];
    const strip = p.views.slice(0, 5).map((v, i) => `<span data-i="${p.views.indexOf(v)}" class="${v === cov ? 'on' : ''}"><img src="${esc(v.t)}" alt="" loading="lazy" decoding="async"></span>`).join('');
    a.innerHTML = `<button class="media" type="button" aria-label="${esc(p.title.ru)}">
        <img src="${esc(cov.m)}" alt="${esc(p.title.ru)}" loading="lazy" decoding="async">
        <span class="chipc">${esc(p.code)}</span>
        <span class="glass">${dual(`${p.n_views} ${T.ru.nviews}`, `${p.n_views} ${T.en.nviews}`)}</span>
        <span class="strip">${strip}</span>
      </button>
      <div class="body">
        <div class="k">${kick(p)}</div>
        <h3>${dual(p.h.ru, p.h.en)}</h3>
        ${dual(esc(p.desc.ru), esc(p.desc.en), 'p')}
        <div class="pfacts">${factsHTML(p)}</div>
        <div class="tags">${p.tags.ru.map((g, i) => `<button class="tag" type="button" data-tag="${esc(g)}">${dual(esc(g), esc(p.tags.en[i]))}</button>`).join('')}</div>
        <div class="act">
          <button class="btn" type="button" data-look>${dual(T.ru.look, T.en.look)}</button>
          <a class="btn solid" href="${esc(p.url)}">${dual(T.ru.open, T.en.open)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
        </div>
      </div>`;
    const media = a.querySelector('.media'), mimg = media.querySelector('img');
    let shown = p.views.indexOf(cov);
    media.addEventListener('click', e => {
      if (dragged) return;
      const s = e.target.closest('.strip span');
      open(p.slug, s ? +s.dataset.i : shown);
    });
    for (const s of a.querySelectorAll('.strip span')) {
      s.addEventListener('mouseenter', () => {                         // быстрый просмотр: кадр под курсором — в карточку
        const v = p.views[+s.dataset.i];
        shown = +s.dataset.i;
        a.querySelectorAll('.strip span').forEach(x => x.classList.toggle('on', x === s));
        mimg.classList.add('fade');
        const im = new Image();
        im.onload = () => { mimg.src = v.m; mimg.classList.remove('fade'); };
        im.src = v.m;
      });
    }
    a.querySelector('[data-look]').addEventListener('click', () => open(p.slug, shown));
    for (const g of a.querySelectorAll('.tag')) g.addEventListener('click', () => toggleTag(g.dataset.tag));
    track.append(a);
    p.card = a;
    io.observe(a);
  }
  $('gprev').addEventListener('click', () => page(-1));
  $('gnext').addEventListener('click', () => page(1));
  track.addEventListener('scroll', rail, { passive: true });
  addEventListener('resize', rail);
  track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') page(1); if (e.key === 'ArrowLeft') page(-1); });
  rail();
}
function page(d) {
  const c = [...track.children].find(x => !x.hidden);
  const step = c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 24) : track.clientWidth * .8;
  track.scrollBy({ left: d * step, behavior: reduce ? 'auto' : 'smooth' });
}
function rail() {
  const max = track.scrollWidth - track.clientWidth;
  const w = track.scrollWidth ? Math.min(1, track.clientWidth / track.scrollWidth) : 1;
  const r = $('rail');
  r.style.width = (w * 100) + '%';
  r.style.left = (max > 0 ? (track.scrollLeft / max) * (1 - w) * 100 : 0) + '%';
  $('gprev').disabled = track.scrollLeft < 4;
  $('gnext').disabled = track.scrollLeft > max - 4;
}
// перетаскивание мышью
let dragged = false;
(function () {
  let x0 = 0, s0 = 0, on = false;
  track.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('a,.act button,.tag')) return;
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

// ------------------------------------------------------------------ поиск по ключевым словам и тегам
const sel = new Set();
let pairs = [];
function chips() {
  const cnt = new Map();
  for (const p of H.projects) p.tags.ru.forEach((g, i) => { const k = g; if (!cnt.has(k)) cnt.set(k, { ru: g, en: p.tags.en[i], n: 0 }); cnt.get(k).n++; });
  pairs = [...cnt.values()].sort((a, b) => b.n - a.n || a.ru.localeCompare(b.ru, 'ru'));
  const C = $('chips');
  C.textContent = '';
  const all = el('button', 'chip' + (sel.size ? '' : ' on'), esc(t('all')));
  all.type = 'button';
  all.addEventListener('click', () => { sel.clear(); apply(); chips(); });
  C.append(all);
  for (const g of pairs) {
    const b = el('button', 'chip' + (sel.has(g.ru) ? ' on' : ''), esc(lang === 'en' ? g.en : g.ru));
    b.type = 'button';
    b.addEventListener('click', () => toggleTag(g.ru));
    C.append(b);
  }
}
function toggleTag(g) {
  if (sel.has(g)) sel.delete(g); else sel.add(g);
  chips();
  apply();
  if (!$('pv').hidden) close();
  $('find').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}
let qt = 0;
$('q').addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(apply, 120); });
$('qx').addEventListener('click', () => { $('q').value = ''; apply(); $('q').focus(); });
$('reset').addEventListener('click', () => { $('q').value = ''; sel.clear(); chips(); apply(); });
function apply(url = true) {
  const words = norm($('q').value).split(' ').filter(Boolean);
  $('qx').hidden = !$('q').value;
  let n = 0;
  for (const p of H.projects) {
    const ok = words.every(w => p.hay.includes(w)) && [...sel].every(g => p.tags.ru.includes(g));
    p.card.hidden = !ok;
    p.card.querySelectorAll('.tag').forEach(x => x.classList.toggle('on', sel.has(x.dataset.tag)));
    if (ok) { n++; p.card.classList.add('in'); }
  }
  $('count').innerHTML = T[lang].found(n, H.projects.length);
  $('empty').hidden = n > 0;
  track.hidden = n === 0;
  track.scrollTo({ left: 0 });
  rail();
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
  if (!p) return;
  pv = p;
  lastFocus = document.activeElement;
  const info = $('pv-info');
  const lnk = h => `${esc(p.url)}${h}`;
  const year = p.year ? `<span class="glass">${esc(p.year)}</span>` : '';
  info.innerHTML = `<div class="row"><span class="chipc">${esc(p.code)}</span>${year}<span class="glass">${dual(`${T.ru.updated} ${esc(p.updated)}`, `${T.en.updated} ${esc(p.updated)}`)}</span></div>
    <div class="k">${kick(p)}</div>
    <h2 id="pv-h">${dual(p.h.ru, p.h.en)}</h2>
    ${p.status && p.status.ru ? `<div class="k" style="color:var(--mute)">${dual(esc(p.status.ru), esc(p.status.en))}</div>` : ''}
    <p>${dual(esc(p.desc.ru), esc(p.desc.en))}</p>
    <div class="pfacts">${factsHTML(p)}</div>
    <div class="tags">${p.tags.ru.map((g, k) => `<button class="tag${sel.has(g) ? ' on' : ''}" type="button" data-tag="${esc(g)}">${dual(esc(g), esc(p.tags.en[k]))}</button>`).join('')}</div>
    <div class="pv-go">
      <a class="btn solid" href="${lnk('')}">${dual(T.ru.open, T.en.open)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
      <div class="two">
        <a class="btn" href="${lnk('#renders')}">${dual(T.ru.renders, T.en.renders)}</a>
        <a class="btn" href="${lnk('#walk')}">${dual(T.ru.walk, T.en.walk)}</a>
        <a class="btn" href="${lnk('#drawings')}">${dual(T.ru.drawings, T.en.drawings)}</a>
      </div>
      ${(p.links || []).map(l => `<a class="btn" href="${esc(l.href)}">${dual(esc(l.ru), esc(l.en))}</a>`).join('')}
    </div>`;
  info.querySelectorAll('.tag').forEach(g => g.addEventListener('click', () => toggleTag(g.dataset.tag)));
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
  $('pv').hidden = false;
  document.documentElement.style.overflow = 'hidden';
  $('top').classList.add('paused');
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
  document.documentElement.style.overflow = '';
  $('top').classList.remove('paused');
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
fetch('hub.json', { cache: 'no-cache' }).then(r => r.json()).then(h => {
  H = h;
  for (const p of H.projects) {
    p.kind = p.kind || {}; p.place = p.place || {}; p.status = p.status || {};
    p.tags = p.tags && p.tags.ru ? p.tags : { ru: [], en: [] };
    p.hay = norm([p.code, p.slug, p.title.ru, p.title.en, p.h.ru, p.h.en, p.desc.ru, p.desc.en, p.floor.ru, p.floor.en,
      p.kind.ru, p.kind.en, p.place.ru, p.place.en, p.status.ru, p.status.en, p.year, ...p.tags.ru, ...p.tags.en,
      ...p.views.flatMap(v => [v.ru, v.en, v.d_ru, v.d_en])].join(' '));
    P[p.slug] = p;
  }
  stats();
  hero();
  cards();
  const u = new URL(location.href);
  if (u.searchParams.get('q')) $('q').value = u.searchParams.get('q');
  chips();
  apply(false);
  document.querySelectorAll('.gal-top, .foot').forEach(x => { x.classList.add('rv'); io.observe(x); });
  const ps = u.searchParams.get('p');
  if (ps && P[ps]) { history.replaceState({ pv: ps }, '', u); pushed = false; open(ps, 0, false); }
}).catch(err => { $('stats').textContent = 'hub.json: ' + err.message; });

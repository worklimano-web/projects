// «Оформление» — кнопка-кружок в шапке: фон «Песочный» (sand) или «Морской» (sea), в списке проектов — ещё вид: строки или карточки
// (Олег 24.12: «Сделаем 2 варианта, вместе с оформлением опция так или так»). Грузится в <head> до отрисовки: страница не мигает. Выбор помнит устройство;
// на другой наш адрес (alkira.prime1.cy ↔ projects.prime1.cy) он переходит в ссылке: ?skin=sea.
(function () {
  'use strict';
  const KEY = 'hh-skin', BG = { sand: '#F3EEE3', sea: '#E6EBF2' }, root = document.documentElement, u = new URL(location.href), q = u.searchParams.get('skin');
  let skin = 'sand';
  try { skin = localStorage.getItem(KEY) || skin; } catch (e) { }
  if (BG[q]) { skin = q; save(); }
  if (u.searchParams.has('skin')) { u.searchParams.delete('skin'); history.replaceState(history.state, '', u); }
  if (!BG[skin]) skin = 'sand';
  function save() { try { localStorage.setItem(KEY, skin); } catch (e) { } }
  // вид списка проектов: rows — строки, cards — карточки; кнопки — только там, где есть список (<html data-list>)
  const LIST = 'hh-list';
  let dlg = null, was = null;
  function mark() { if (!dlg) return; for (const b of dlg.querySelectorAll('[data-skin]')) b.setAttribute('aria-pressed', b.dataset.skin === skin); for (const b of dlg.querySelectorAll('[data-list]')) b.setAttribute('aria-pressed', b.dataset.list === root.dataset.list); }
  const two = (ru, en) => `<span class="dual"><span data-l="ru" lang="ru">${ru}</span><span data-l="en" lang="en">${en}</span></span>`;
  function shut() { if (!dlg || dlg.hidden) return; dlg.hidden = dlg.previousSibling.hidden = true; if (was) was.focus({ preventScroll: true }); }
  function panel() {
    if (!dlg) {
      const sc = document.createElement('div'); sc.className = 'skd-bg'; sc.addEventListener('click', shut);
      dlg = document.createElement('div'); dlg.className = 'skd'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', 'Оформление');
      const g = (h, bs) => `<div class="skd-h">${h}</div><div class="skd-g">${bs}</div>`, b = (k, v, x) => `<button type="button" data-${k}="${v}">${x}</button>`;
      dlg.innerHTML = g(two('Фон', 'Background'), b('skin', 'sand', two('Песочный', 'Sand')) + b('skin', 'sea', two('Морской', 'Sea')))
        + (root.dataset.list ? g(two('Список проектов', 'Project list'), b('list', 'rows', two('Строки', 'Rows')) + b('list', 'cards', two('Карточки', 'Cards'))) : '')
        + `<button type="button" class="skd-ok">${two('Готово', 'Done')}</button>`;
      dlg.addEventListener('click', e => {
        const x = e.target.closest('button'); if (!x) return;
        if (x.dataset.skin) { skin = x.dataset.skin; save(); paint(); }
        else if (x.dataset.list) { root.dataset.list = x.dataset.list; try { localStorage.setItem(LIST, x.dataset.list); } catch (z) { } mark(); document.dispatchEvent(new Event('hh-list')); }
        else shut();
      });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden) { e.stopImmediatePropagation(); shut(); } }, true);
      document.body.append(sc, dlg);
    }
    was = document.activeElement; dlg.hidden = dlg.previousSibling.hidden = false; mark(); dlg.querySelector('.skd-ok').focus({ preventScroll: true });
  }
  if (root.hasAttribute('data-list')) { let v = ''; try { v = localStorage.getItem(LIST); } catch (e) { } root.dataset.list = v === 'cards' ? 'cards' : 'rows'; }
  function paint() {
    root.dataset.skin = skin;
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = BG[skin];
    const b = document.querySelector('.skinb');
    if (b) { b.setAttribute('aria-label', 'Оформление'); b.setAttribute('aria-haspopup', 'dialog'); }
    mark();
  }
  paint();
  // подписи для экранных читалок — на языке страницы (html lang)
  const EN = { 'Назад': 'Back', 'Вперёд': 'Next', 'Закрыть': 'Close', 'Загрузить': 'Upload', 'Скачать': 'Download', 'Повторить': 'Retry', 'Разделы': 'Sections', 'Вариант': 'Option', 'Проекты': 'Projects', 'План': 'Plan', 'Очистить': 'Clear', 'Установить': 'Install', 'Оформление': 'Appearance' };
  const RU = Object.fromEntries(Object.entries(EN).map(([r, e]) => [e, r]));
  let raf = 0;
  const aria = () => { raf = 0; const D = root.lang === 'en' ? EN : RU; for (const e of document.querySelectorAll('[aria-label]')) { const x = D[e.getAttribute('aria-label')]; if (x) e.setAttribute('aria-label', x); } };
  new MutationObserver(() => { raf = raf || requestAnimationFrame(aria); }).observe(root, { attributes: true, attributeFilter: ['lang'], childList: true, subtree: true });
  addEventListener('storage', e => { if (e.key === KEY && BG[e.newValue]) { skin = e.newValue; paint(); } if (e.key === LIST && root.dataset.list && e.newValue) { root.dataset.list = e.newValue; mark(); document.dispatchEvent(new Event('hh-list')); } });
  addEventListener('pageshow', e => { if (!e.persisted) return; try { skin = BG[localStorage.getItem(KEY)] ? localStorage.getItem(KEY) : skin; } catch (x) { } paint(); });
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    try { const x = new URL(a.href); if (x.origin !== location.origin && x.hostname.endsWith('.prime1.cy') && x.hostname !== 'pd.prime1.cy') { x.searchParams.set('skin', skin); a.href = x; } } catch (x) { }
  }, true);
  document.addEventListener('DOMContentLoaded', () => {
    const r = document.querySelector('.hdr .right'), l = r && r.querySelector('.lang:not(.var)');
    if (!l) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'skinb';
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0 0 20z" fill="#EBD9AE"/><path d="M12 2a10 10 0 0 1 0 20z" fill="#8DB4E2"/><circle cx="12" cy="12" r="10" fill="none" stroke="#fff" stroke-width="1.6"/></svg>';
    b.addEventListener('click', panel);
    l.before(b);
    paint();
  });
})();

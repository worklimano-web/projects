// Скин «Песочный» (sand) или «Морской» (sea) — Олег 24.12. Грузится в <head> до отрисовки: страница не мигает. Выбор помнит устройство;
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
  function paint() {
    root.dataset.skin = skin;
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = BG[skin];
    const b = document.querySelector('.skinb');
    if (b) b.setAttribute('aria-label', skin === 'sand' ? 'Оформление: песочное / Skin: sand' : 'Оформление: морское / Skin: sea');
  }
  paint();
  // подписи для экранных читалок — на языке страницы (html lang)
  const EN = { 'Назад': 'Back', 'Вперёд': 'Next', 'Закрыть': 'Close', 'Загрузить': 'Upload', 'Скачать': 'Download', 'Повторить': 'Retry', 'Разделы': 'Sections', 'Вариант': 'Option', 'Проекты': 'Projects', 'План': 'Plan', 'Очистить': 'Clear', 'Установить': 'Install' };
  const RU = Object.fromEntries(Object.entries(EN).map(([r, e]) => [e, r]));
  let raf = 0;
  const aria = () => { raf = 0; const D = root.lang === 'en' ? EN : RU; for (const e of document.querySelectorAll('[aria-label]')) { const x = D[e.getAttribute('aria-label')]; if (x) e.setAttribute('aria-label', x); } };
  new MutationObserver(() => { raf = raf || requestAnimationFrame(aria); }).observe(root, { attributes: true, attributeFilter: ['lang'], childList: true, subtree: true });
  addEventListener('storage', e => { if (e.key === KEY && BG[e.newValue]) { skin = e.newValue; paint(); } });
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
    b.addEventListener('click', () => { skin = skin === 'sand' ? 'sea' : 'sand'; save(); paint(); });
    l.before(b);
    paint();
  });
})();

// «План работ» и «Финансы» — макет утверждён Олегом 23.12 («Подходит»). Данные в сборку не входят: их отдаёт PD после входа,
// адреса — site.json → data: {plan, finance}; нет ответа или пусто — кнопки в шапке нет (кнопки — только у того, что есть).
// plan:    {end:'2027-01-31', works:[{kind, name, who, due:'2026-12-31', done:'2026-09-03'|null, pct:60}]}
// finance: {budget, done, paid, due, next:{who, month:'2027-01', sum}, payments:[{month:'2027-01'|null, who, sum}]|null,
//           invoices:[{no, date, sum, url}], docs:[{name, date, url, by}]}
// files:   {folders:{drawings:{files:[{id, name, size, date, url, by}]}, finance:{…}}} — загруженное (Олег 24.12): чертежи — во вкладке «Документы»,
//           финансовые — в «Документах» финансов; by — кто загрузил, ярлычок у файла; нет папки — нет права, на экране ничего
// Надписи kind, name, who — строка или {ru, en}. Суммы — в целых евро (правило Олега для управленческой отчётности).
const MON = { ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const pair = v => v && typeof v === 'object' ? [v.ru ?? v.en ?? '', v.en ?? v.ru ?? ''] : [v ?? '', v ?? ''];
const day = s => String(s || '').slice(0, 10).split('-').reverse().join('.');
const month = s => { const [y, m] = String(s || '').split('-'); return m ? [`${MON.ru[m - 1]} ${y}`, `${MON.en[m - 1]} ${y}`] : ['Без срока', 'No date']; };
const eur = n => { const s = String(Math.abs(Math.round(+n || 0))).replace(/\B(?=(\d{3})+$)/g, '\u00a0'); return (Math.round(+n || 0) < 0 ? '−' : '') + s + '\u00a0€'; };
const safe = u => { if (typeof u !== 'string' || !u) return ''; try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };       // нет адреса — нет кнопки «Скачать»
const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 11 || n % 100 > 14) ? b : c;

const size = n => { const mb = n / 1048576, k = Math.max(1, Math.round(n / 1024)), f = x => x < 10 ? x.toFixed(1) : String(Math.round(x)); return mb >= .1 ? [f(mb).replace('.', ',') + '\u00a0МБ', f(mb) + '\u00a0MB'] : [k + '\u00a0КБ', k + '\u00a0KB']; };
const WHO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6"/></svg>';

export function createWork({ el, dual, icon }) {
  const two = (tag, cls, ru, en) => { const e = el(tag, cls); dual(e, ru, en ?? ru); return e; };
  const head = (ru, en, sub) => { const h = el('div', 'mkh'); h.append(two('h1', '', ru, en)); if (sub) h.append(sub); return h; };
  const page = (host, ...parts) => { const b = el('div', 'mk'); b.append(...parts.filter(Boolean)); host.textContent = ''; host.append(b); };
  const load = it => { const u = safe(it.url); if (!u) return el('span'); const a = el('a', 'btn dl'); a.href = u; a.setAttribute('download', ''); a.innerHTML = icon.dl; a.append(two('span', '', 'Скачать', 'Download')); return a; };

  const who = by => { const w = el('span', 'who'), b = el('span'); w.innerHTML = WHO; b.textContent = by; w.append(b); return w; };

  function uploaded(host, files) {                          // список загруженного: без прокрутки, лишнее — стрелками; возвращает пересчёт под размер экрана
    let page = 0;
    const list = el('div', 'ul'), pg = el('div', 'upg'), num = el('span'), arr = (d, ru) => { const b = el('button', 'uarr'); b.type = 'button'; b.setAttribute('aria-label', ru); b.innerHTML = icon.back; if (d > 0) b.classList.add('nx'); b.addEventListener('click', () => { page += d; fit(); }); return b; };
    const a = arr(-1, 'Назад'), z = arr(1, 'Вперёд'); pg.append(a, num, z);
    const rows = files.map(x => {
      const r = el('div', 'ur'), t = el('div'), n = el('span', 'nm'), i = el('span', 'in'), s = x.size != null ? size(+x.size) : ['', ''], d = day(x.date);
      n.textContent = x.name; i.append(two('span', '', [d, s[0]].filter(Boolean).join(' · '), [d, s[1]].filter(Boolean).join(' · '))); if (x.by) i.append(who(x.by));
      t.append(n, i); r.append(t);
      if (x.url) { const l = el('a', 'uic'); l.href = x.url; l.setAttribute('download', ''); l.setAttribute('aria-label', 'Скачать'); l.innerHTML = icon.dl; r.append(l); }
      return r;
    });
    host.textContent = ''; host.append(list, pg);
    function fit() {
      if (!host.clientHeight) return;
      const cs = getComputedStyle(list), rh = parseFloat(cs.getPropertyValue('--rh')) || 62, gap = parseFloat(cs.rowGap) || 10, per = () => Math.max(1, Math.floor((list.clientHeight + gap) / (rh + gap)));
      pg.hidden = true; let k = per(); if (rows.length > k) { pg.hidden = false; k = per(); }
      const N = Math.ceil(rows.length / k); page = Math.max(0, Math.min(N - 1, page));
      list.replaceChildren(...rows.slice(page * k, page * k + k));
      a.disabled = page === 0; z.disabled = page === N - 1; num.textContent = `${page + 1} / ${N}`;
    }
    return fit;
  }

  function plan(host, D) {
    const W = D && D.works || []; if (!W.length) return false;
    const n = W.length, ok = W.filter(w => w.done).length, sub = el('div', 'sub'), list = el('div', 'mkl');
    sub.append(two('span', '', `${n} ${pl(n, 'работа', 'работы', 'работ')} · ${ok} окончено`, `${n} ${n === 1 ? 'job' : 'jobs'} · ${ok} completed`));
    if (D.end) sub.append(two('b', '', `Окончание ${day(D.end)}`, `Completion ${day(D.end)}`));
    for (const w of W) {                                    // вида работ может не быть: пустая ячейка — исполнитель встаёт на её место
      const p = w.done ? 100 : Math.max(0, Math.min(100, Math.round(+w.pct || 0))), r = el('div', 'wr'), bar = el('span', 'b'), i = el('i');
      i.style.width = p + '%'; bar.append(i);
      r.append(w.kind ? two('span', 'k', ...pair(w.kind)) : el('span', 'k'), two('span', 'n', ...pair(w.name)), two('span', 'w', ...pair(w.who)),
        w.done ? two('span', 'd', `Окончено ${day(w.done)}`, `Completed ${day(w.done)}`) : w.due ? two('span', 'd', `До ${day(w.due)}`, `By ${day(w.due)}`) : el('span', 'd'),
        w.done ? el('span', 's') : p ? two('span', 's', 'Идёт', 'In progress') : two('span', 's', 'Не начато', 'Not started'), bar, el('span', 'p', p + '\u00a0%'));
      list.append(r);
    }
    page(host, head('План работ', 'Work plan', sub), list);
    return true;
  }

  function finance(host, D) {
    const bare = !D || D.budget == null;                    // бюджета ещё нет, а документы уже загружены — показать их
    if (bare && !(D && (D.docs || []).length)) return false;
    let sub = null;
    if (D.next) { sub = el('div', 'sub'); const m = month(D.next.month), w = pair(D.next.who); sub.append(two('span', '', 'Ближайший платёж:', 'Next payment:'), two('b', '', `${w[0]} · ${m[0]} · ${eur(D.next.sum)}`, `${w[1]} · ${m[1]} · ${eur(D.next.sum)}`)); }
    const fg = el('div', 'fg');
    for (const [k, ru, en] of [['budget', 'Бюджет', 'Budget'], ['done', 'Выполнено', 'Work done'], ['paid', 'Оплачено', 'Paid'], ['due', 'К оплате', 'To pay']]) { const c = el('div'); c.append(two('span', '', ru, en), el('b', '', eur(D[k]))); fg.append(c); }
    const box = (k, ru, en, rows) => { const b = el('div', 'bx'); b.dataset.k = k; b.append(two('h2', '', ru, en)); const l = el('div', 'rs'); l.append(...rows); b.append(l); return b; };
    const docName = x => { const c = el('div', 'dn'); c.append(two('span', '', ...pair(x.name))); if (x.by) c.append(who(x.by)); return c; };
    const row = (cls, ...c) => { const r = el('div', 'r ' + cls); r.append(...c); return r; };
    const P = [...(D.payments || [])].sort((a, b) => (a.month || '9999').localeCompare(b.month || '9999')), B = [];   // «без срока» — последней
    if (P.length) B.push(box('pay', 'Платежи по месяцам', 'Payments by month', [...P.map(x => row('', two('span', '', ...month(x.month)), two('span', '', ...pair(x.who)), el('b', '', eur(x.sum)))),
      row('t', two('span', '', 'Итого', 'Total'), el('span'), el('b', '', eur(P.reduce((a, x) => a + (+x.sum || 0), 0))))]));
    else if (+D.due > 0) B.push(box('pay', 'Платежи по месяцам', 'Payments by month', [row('q', two('span', '', 'Разбивка уточняется', 'Breakdown to be confirmed'), el('b', '', eur(D.due)))]));   // долг есть, помесячно не разложен
    if ((D.invoices || []).length) B.push(box('inv', 'Инвойсы', 'Invoices', D.invoices.map(x => row('i', el('span', '', x.no), el('span', '', day(x.date)), el('b', '', eur(x.sum)), load(x)))));
    if ((D.docs || []).length) B.push(box('doc', 'Документы по ходу работ', 'Work documents', D.docs.map(x => row('o', docName(x), el('span', '', day(x.date)), load(x)))));
    const long = Math.max(0, ...P.map(x => eur(x.sum).length), eur(P.reduce((a, x) => a + (+x.sum || 0), 0)).length);     // столбец сумм одной ширины: имена — ровно друг под другом
    const fc = el('div', 'fc'), sw = el('div', 'dsw fsw'); fc.append(...B); fc.style.setProperty('--sum', `calc(${long} * .62em)`);
    const pick = k => { for (const b of fc.children) b.classList.toggle('on', b.dataset.k === k); for (const b of sw.children) b.setAttribute('aria-pressed', b.dataset.k === k); };
    const N = { pay: ['Платежи', 'Payments'], inv: ['Инвойсы', 'Invoices'], doc: ['Документы', 'Documents'] };
    for (const b of B) { const x = two('button', '', ...N[b.dataset.k]); x.type = 'button'; x.dataset.k = b.dataset.k; x.addEventListener('click', () => pick(b.dataset.k)); sw.append(x); }
    if (B.length) pick(B[0].dataset.k);
    page(host, head('Финансы', 'Finance', sub), bare ? null : fg, B.length > 1 ? sw : null, fc);
    return true;
  }
  return { plan, finance, uploaded };
}

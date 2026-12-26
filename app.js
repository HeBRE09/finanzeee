(() => {
  'use strict';

  const STORE_KEY = 'finanzeee.entries.v1';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const TYPES = {
    in: { name: 'Income', cls: 'pos', color: 'var(--pos)', radio: 'typeIn' },
    out: { name: 'Expense', cls: 'neg', color: 'var(--neg)', radio: 'typeOut' },
    inv: { name: 'Investment', cls: 'inv', color: 'var(--inv)', radio: 'typeInv' }
  };
  // Entries saved before the English version keep their Spanish category; translate on display only
  const OLD_CATS = {
    Comida: 'Food', Vivienda: 'Housing', Transporte: 'Transportation', Servicios: 'Utilities', Salud: 'Health',
    Entretenimiento: 'Entertainment', Compras: 'Shopping', Suscripciones: 'Subscriptions', Deudas: 'Debt', 'Educación': 'Education',
    Salario: 'Salary', Negocio: 'Business', Regalo: 'Gift', Reembolso: 'Refund', Inversiones: 'Investments', Otros: 'Other'
  };
  const catName = (c) => OLD_CATS[c] || c;
  // Hand-typed names: "Credit card" and "credit  CARD" are the same category
  const textKey = (t) => String(t || '').trim().replace(/\s+/g, ' ').toUpperCase();
  const catKey = (c) => textKey(catName(c));

  const $ = (id) => document.getElementById(id);
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const compact = (n) => {
    const a = Math.abs(n);
    if (a >= 1e6) return '$' + (a / 1e6).toFixed(1) + 'M';
    if (a >= 1e4) return '$' + (a / 1e3).toFixed(1) + 'k';
    return money.format(a);
  };

  // Day cells: the $ goes in its own span so phones can hide it and fit the full amount
  const cellMoney = (n) => compact(n).replace('$', '<span class="cur">$</span>');

  // ---------- Data ----------
  let entries = load();

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter(validEntry) : [];
    } catch { return []; }
  }
  function save() { localStorage.setItem(STORE_KEY, JSON.stringify(entries)); }
  function validEntry(e) {
    return e && typeof e.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
      ['in', 'out', 'inv'].includes(e.type) && Number.isFinite(e.amount) && e.amount > 0;
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const round2 = (n) => Math.round(n * 100) / 100;

  function sumFor(list) {
    const t = { in: 0, out: 0, inv: 0 };
    for (const e of list) t[e.type] += e.amount;
    // Invested money leaves the available balance
    return { inc: round2(t.in), out: round2(t.out), inv: round2(t.inv), net: round2(t.in - t.out - t.inv) };
  }

  // ---------- State ----------
  const now = new Date();
  let viewY = now.getFullYear();
  let viewM = now.getMonth();
  let selectedKey = null;
  let editingId = null;

  // ---------- Calendar ----------
  function render() {
    $('monthTitle').textContent = `${MONTHS[viewM]} ${viewY}`;

    const byDay = {};
    for (const e of entries) (byDay[e.date] ||= []).push(e);

    const prefix = `${viewY}-${String(viewM + 1).padStart(2, '0')}-`;
    const monthTotals = sumFor(entries.filter((e) => e.date.startsWith(prefix)));
    $('tIn').textContent = money.format(monthTotals.inc);
    $('tOut').textContent = money.format(monthTotals.out);
    $('tInv').textContent = money.format(monthTotals.inv);
    const tNet = $('tNet');
    tNet.textContent = (monthTotals.net < 0 ? '−' : '') + money.format(Math.abs(monthTotals.net));
    tNet.className = monthTotals.net > 0 ? 'pos' : monthTotals.net < 0 ? 'neg' : '';

    fitTotals();
    renderCharts();

    const first = new Date(viewY, viewM, 1);
    const offset = first.getDay(); // Sunday first
    const start = new Date(viewY, viewM, 1 - offset);
    const daysInMonth = new Date(viewY, viewM + 1, 0).getDate();
    const cells = Math.ceil((offset + daysInMonth) / 7) * 7;
    const todayKey = keyOf(new Date());

    const grid = $('grid');
    grid.innerHTML = '';
    for (let i = 0; i < cells; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const k = keyOf(d);
      const list = byDay[k] || [];
      const s = sumFor(list);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day';
      if (d.getMonth() !== viewM) btn.classList.add('other');
      if (k === todayKey) btn.classList.add('today');
      if (list.length) btn.classList.add('has');
      btn.dataset.key = k;

      let label = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
      let html = `<span class="num">${d.getDate()}</span>`;
      if (s.inc) { html += `<span class="line pos">${cellMoney(s.inc)}</span>`; label += `, income ${money.format(s.inc)}`; }
      if (s.out) { html += `<span class="line neg">${cellMoney(s.out)}</span>`; label += `, expenses ${money.format(s.out)}`; }
      if (s.inv) { html += `<span class="line inv">${cellMoney(s.inv)}</span>`; label += `, invested ${money.format(s.inv)}`; }
      if (list.length > 1) html += `<span class="net">${list.length} transactions</span>`;
      btn.innerHTML = html;
      btn.setAttribute('aria-label', label);
      btn.addEventListener('click', () => openDay(k, btn));
      grid.appendChild(btn);
    }
  }

  // Shrink the month totals together, only when one of them does not fit
  function fitTotals() {
    const els = [$('tIn'), $('tOut'), $('tInv'), $('tNet')];
    els.forEach((el) => { el.style.fontSize = ''; });
    const range = document.createRange();
    let ratio = 1;
    for (const el of els) {
      range.selectNodeContents(el);
      const width = range.getBoundingClientRect().width;
      if (width) ratio = Math.min(ratio, (el.clientWidth - 1) / width);
    }
    if (ratio >= 1) return;
    const size = Math.floor(parseFloat(getComputedStyle(els[0]).fontSize) * ratio * 10) / 10;
    els.forEach((el) => { el.style.fontSize = size + 'px'; });
  }

  function shiftMonth(delta) {
    viewM += delta;
    if (viewM < 0) { viewM = 11; viewY--; }
    if (viewM > 11) { viewM = 0; viewY++; }
    render();
  }

  // ---------- Charts ----------
  const axisMoney = (n) => n >= 1e6 ? `$${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${+(n / 1e3).toFixed(1)}k` : `$${+n.toFixed(2)}`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const pct = (part, whole) => { const p = part / whole * 100; return p > 0 && p < 1 ? '<1%' : `${Math.round(p)}%`; };
  function niceMax(n) {
    if (!(n > 0)) return 1;
    const p = 10 ** Math.floor(Math.log10(n));
    return [1, 2, 4, 5, 6, 8, 10].find((s) => s * p >= n) * p;
  }
  const emptyMsg = (text) => `<p class="chart-empty">${text}</p>`;

  // ---------- Charts period: one choice drives the four charts ----------
  const PERIOD_MONTHS = { month: 1, m3: 3, m6: 6, m12: 12 };
  let period = 'month';
  let dayPick = keyOf(now);
  let customFrom = keyOf(new Date(now.getFullYear(), now.getMonth(), 1));
  let customTo = keyOf(now);

  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const lastDay = (y, m) => new Date(y, m + 1, 0).getDate();
  const shortDate = (d) => `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
  const slashDate = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
  const spanText = (a, b) => {
    const end = `${shortDate(b)}, ${b.getFullYear()}`;
    if (keyOf(a) === keyOf(b)) return end;
    return `${shortDate(a)}${a.getFullYear() === b.getFullYear() ? '' : `, ${a.getFullYear()}`} – ${end}`;
  };
  const between = (a, b) => { const x = keyOf(a), y = keyOf(b); return entries.filter((e) => e.date >= x && e.date <= y); };

  function getRange() {
    const months = PERIOD_MONTHS[period];
    let from, to;
    if (months) {
      from = new Date(viewY, viewM - months + 1, 1);
      to = new Date(viewY, viewM + 1, 0);
    } else if (period === 'day') from = to = parseKey(dayPick);
    else [from, to] = [customFrom, customTo].sort().map(parseKey);
    const days = Math.round((to - from) / 864e5) + 1;
    // Same point of the previous period: same date N months back, or the same number of days back
    const back = (d) => {
      if (!months) return addDays(d, -days);
      const y = d.getFullYear(), m = d.getMonth(), t = new Date(y, m - months, 1);
      const last = lastDay(t.getFullYear(), t.getMonth());
      t.setDate(d.getDate() === lastDay(y, m) ? last : Math.min(d.getDate(), last));
      return t;
    };
    const prevName = months === 1 ? 'last month' : months ? `previous ${months} months` : days === 1 ? 'previous day' : `previous ${days} days`;
    return { months, from, to, days, back, prevName };
  }

  function renderCharts() {
    hideTip();
    const r = getRange();
    const list = between(r.from, r.to);
    const spent = list.filter((e) => e.type === 'out');
    $('rangeText').textContent = spanText(r.from, r.to);
    renderFlow(sumFor(list));
    renderPace(spent, r);
    renderCats(spent);
    renderBars(r);
  }

  // Of the income received in the period: how much was spent, invested and is still left
  function renderFlow(s) {
    const box = $('flow');
    if (!s.inc) { box.innerHTML = emptyMsg('Add your income to see where it goes.'); return; }
    const over = s.net < 0;
    const parts = [['Spent', s.out, '--neg'], ['Invested', s.inv, '--inv']];
    if (!over) parts.push(['Left', s.net, '--pos']);
    box.innerHTML =
      `<div class="flow-bar" aria-hidden="true">${parts.filter((p) => p[1] > 0).map((p) => `<i style="flex:${p[1]} 1 0;background:var(${p[2]})"></i>`).join('')}</div>` +
      `<div class="flow-key">${parts.map((p) => `<div><span><i style="background:var(${p[2]})"></i>${p[0]} <small>${pct(p[1], s.inc)}</small></span><b>${money.format(p[1])}</b></div>`).join('')}` +
      (over ? `<div><span>Over income</span><b>${money.format(-s.net)}</b></div>` : '') + '</div>';
  }

  // Running total of expenses, one value per day of the period
  function runningTotal(list, days, dateAt) {
    const sorted = [...list].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const out = [0];
    let i = 0, total = 0;
    for (let d = 1; d <= days; d++) {
      const key = keyOf(dateAt(d));
      while (i < sorted.length && sorted[i].date <= key) total += sorted[i++].amount;
      out.push(round2(total));
    }
    return out;
  }

  function renderPace(list, r) {
    const box = $('pace'), note = $('paceNote');
    const { days } = r;
    const dateAt = (d) => addDays(r.from, d - 1);
    const prevAt = (d) => r.back(dateAt(d));
    const prevList = between(prevAt(1), prevAt(days)).filter((e) => e.type === 'out');
    const cur = runningTotal(list, days, dateAt), prev = runningTotal(prevList, days, prevAt);
    const dayOf = (key) => Math.round((parseKey(key) - r.from) / 864e5) + 1;
    const lastEntry = list.reduce((n, e) => Math.max(n, dayOf(e.date)), 0);
    const today = dayOf(keyOf(new Date()));
    // A period in progress stops today; it never draws days that have not happened
    const upTo = today >= days ? days : Math.max(0, today, lastEntry);

    $('paceTitle').textContent = `Spending vs ${r.prevName}`;
    $('paceTotal').textContent = money.format(cur[upTo]);
    if (!prevList.length) note.textContent = `No expenses in the ${r.prevName.replace('last', 'previous')}`;
    else if (!upTo) note.textContent = `Previous: ${money.format(prev[days])}`;
    else {
      const diff = round2(cur[upTo] - prev[upTo]);
      const when = upTo < days ? ` by ${shortDate(dateAt(upTo))}` : '';
      note.textContent = diff === 0 ? `Same as before${when}` : `${money.format(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'}${when}`;
    }
    box.onpointermove = box.onpointerdown = box.onpointerleave = null;
    if (!list.length && !prevList.length) { box.innerHTML = emptyMsg('No expenses yet.'); return; }
    if (days === 1) {
      const top = Math.max(cur[1], prev[1]);
      box.innerHTML = '<ul class="cat-rows day-rows">' + [[shortDate(r.from), cur[1], '--neg'], [shortDate(prevAt(1)), prev[1], '--muted']].map(([name, v, color]) =>
        `<li><span class="cat-name">${name}</span><span class="cat-track"><i style="width:${v / top * 100}%;background:var(${color})"></i></span><b>${money.format(v)}</b></li>`).join('') + '</ul>';
      return;
    }

    const W = box.clientWidth, H = box.clientHeight;
    const L = 42, R = 8, T = 8, B = 18;
    const max = niceMax(Math.max(cur[upTo], prev[days]));
    const x = (d) => L + (d - 1) / (days - 1) * (W - L - R);
    const y = (v) => H - B - v / max * (H - T - B);
    const path = (arr, n) => arr.slice(1, n + 1).map((v, i) => `${i ? 'L' : 'M'}${x(i + 1).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    let ticks;
    if (r.months === 1) ticks = [1, 10, 20, days].map((d) => [d, d]);
    else if (r.months) {
      ticks = [];
      for (let m = 0; m < r.months; m += r.months > 6 ? 2 : 1) {
        const d = new Date(r.from.getFullYear(), r.from.getMonth() + m, 1);
        ticks.push([dayOf(keyOf(d)), MONTHS[d.getMonth()].slice(0, 3)]);
      }
    } else ticks = [...new Set([1, Math.ceil(days / 2), days])].map((d) => [d, shortDate(dateAt(d))]);
    box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Expenses ${money.format(cur[upTo])}. ${esc(note.textContent)}">` +
      yAxis(max, y, L, W - R) +
      ticks.map(([d, label]) => `<text x="${x(d)}" y="${H - 3}" text-anchor="${d === 1 ? 'start' : d === days ? 'end' : 'middle'}">${label}</text>`).join('') +
      (prevList.length ? `<path d="${path(prev, days)}" class="ln prev"/>` : '') +
      (upTo ? `<path d="${path(cur, upTo)}" class="ln cur"/><circle cx="${x(upTo)}" cy="${y(cur[upTo])}" r="4" class="end"/>` : '') +
      `<line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/></svg>`;

    const cross = box.querySelector('.cross');
    box.onpointermove = box.onpointerdown = (ev) => {
      const px = ev.clientX - box.getBoundingClientRect().left;
      const d = Math.min(days, Math.max(1, Math.round((px - L) / (W - L - R) * (days - 1)) + 1));
      cross.setAttribute('x1', x(d)); cross.setAttribute('x2', x(d)); cross.setAttribute('visibility', 'visible');
      const rows = [];
      if (d <= upTo) rows.push([`By ${shortDate(dateAt(d))}`, cur[d], '--neg']);
      if (prevList.length) rows.push([`By ${shortDate(prevAt(d))}`, prev[d], '--muted']);
      showTip(ev, 'Total spent', rows);
    };
    box.onpointerleave = () => { cross.setAttribute('visibility', 'hidden'); hideTip(); };
  }

  function yAxis(max, y, x1, x2) {
    return [0, max / 2, max].map((v) =>
      `<line class="gridl" x1="${x1}" x2="${x2}" y1="${y(v)}" y2="${y(v)}"/><text x="${x1 - 6}" y="${y(v) + 3.5}" text-anchor="end">${axisMoney(v)}</text>`).join('');
  }

  function renderCats(list) {
    const box = $('cats');
    if (!list.length) { box.innerHTML = emptyMsg('No expenses in this period.'); return; }
    const sums = {};
    for (const e of list) {
      const c = catKey(e.cat) || 'NO CATEGORY';
      sums[c] = (sums[c] || 0) + e.amount;
    }
    const total = sumFor(list).out;
    const sorted = Object.entries(sums).sort((a, b) => b[1] - a[1]);
    const rows = sorted.length > 5 ? sorted.slice(0, 4) : sorted;
    if (sorted.length > 5) rows.push([`${sorted.length - 4} others`, sorted.slice(4).reduce((n, r) => n + r[1], 0)]);
    const max = Math.max(...rows.map((r) => r[1]));
    box.innerHTML = '<ul class="cat-rows">' + rows.map(([name, v]) =>
      `<li><span class="cat-name">${esc(name)}</span><span class="cat-track"><i style="width:${v / max * 100}%"></i></span><b>${money.format(v)}</b><small>${pct(v, total)}</small></li>`).join('') + '</ul>';
  }

  // Splits the period in days, weeks, months or years, whichever fits its length
  function getBuckets(r) {
    const { from, to, days, months } = r, list = [];
    const touched = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth() + 1;
    const unit = days === 1 ? 'day' : months === 1 ? 'week' : months ? 'month' : days <= 10 ? 'day' : days <= 62 ? 'week' : touched <= 13 ? 'month' : 'year';
    for (let a = from; a <= to;) {
      let b = a;
      if (unit === 'week') b = addDays(a, 6);
      if (unit === 'month') b = new Date(a.getFullYear(), a.getMonth() + 1, 0);
      if (unit === 'year') b = new Date(a.getFullYear(), 11, 31);
      if (b > to) b = to;
      const label = unit === 'month' ? MONTHS[a.getMonth()].slice(0, 3) : unit === 'year' ? a.getFullYear() : months ? `${a.getDate()}-${b.getDate()}` : slashDate(a);
      list.push({ label, name: spanText(a, b), ...sumFor(between(a, b)) });
      a = addDays(b, 1);
    }
    return { unit, list };
  }

  function renderBars(r) {
    const box = $('months');
    const { unit, list: data } = getBuckets(r);
    $('barsTitle').textContent = r.days === 1 ? 'Day totals' : `By ${unit}`;
    box.onpointermove = box.onpointerdown = box.onpointerleave = null;
    const top = Math.max(...data.flatMap((m) => [m.inc, m.out, m.inv]));
    if (!top) { box.innerHTML = emptyMsg('No transactions in this period.'); return; }
    const W = box.clientWidth, H = box.clientHeight, L = 42, R = 8, T = 8, B = 18;
    const max = niceMax(top), gw = (W - L - R) / data.length;
    const bw = Math.max(1, Math.min(data.length === 1 ? 40 : 16, Math.floor((gw * .76 - 4) / 3)));
    const y = (v) => H - B - v / max * (H - T - B);
    const bar = (v, bx, color) => {
      if (!v) return '';
      const h = Math.max(1, y(0) - y(v)), r = Math.min(4, h, bw / 2);
      return `<path fill="var(${color})" d="M${bx} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>`;
    };
    box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${data.map((m) => `${m.name}: income ${money.format(m.inc)}, expenses ${money.format(m.out)}, invested ${money.format(m.inv)}`).join('. ')}">` +
      yAxis(max, y, L, W - R) + data.map((m, i) => {
        const x0 = L + gw * i + (gw - bw * 3 - 4) / 2;
        return `<rect class="hit" data-i="${i}" x="${L + gw * i}" y="0" width="${gw}" height="${H}"/>` +
          `<g pointer-events="none">${bar(m.inc, x0, '--pos')}${bar(m.out, x0 + bw + 2, '--neg')}${bar(m.inv, x0 + 2 * bw + 4, '--inv')}</g>` +
          `<text x="${L + gw * (i + .5)}" y="${H - 3}" text-anchor="middle" pointer-events="none">${unit === 'month' && gw < 28 ? m.label[0] : m.label}</text>`;
      }).join('') + '</svg>';
    box.onpointermove = box.onpointerdown = (ev) => {
      const hit = ev.target.closest('.hit');
      if (!hit) { hideTip(); return; }
      const m = data[hit.dataset.i];
      showTip(ev, m.name, [['Income', m.inc, '--pos'], ['Expenses', m.out, '--neg'], ['Invested', m.inv, '--inv']]);
    };
    box.onpointerleave = hideTip;
  }

  function showTip(ev, title, rows) {
    const tip = $('tip');
    if (!rows.length) { hideTip(); return; }
    tip.innerHTML = `<p>${title}</p>` + rows.map((r) => `<div><i style="background:var(${r[2]})"></i>${r[0]}<b>${money.format(r[1])}</b></div>`).join('');
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const left = ev.clientX + 14 + w > innerWidth - 8 ? ev.clientX - w - 14 : ev.clientX + 14;
    tip.style.left = Math.max(8, left) + 'px';
    tip.style.top = Math.max(8, ev.clientY - h - 12) + 'px';
  }
  function hideTip() { $('tip').hidden = true; }

  const periodBtns = [...document.querySelectorAll('#periods button')];
  function setPeriod(next) {
    period = next;
    periodBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.period === period)));
    $('dayBox').hidden = period !== 'day';
    $('customBox').hidden = period !== 'custom';
    renderCharts();
  }
  periodBtns.forEach((b) => b.addEventListener('click', () => setPeriod(b.dataset.period)));
  $('dayPick').value = dayPick; $('customFrom').value = customFrom; $('customTo').value = customTo;
  // While a year is being typed the field holds dates like 0002-01-01; wait for a real one
  const onDate = (id, set) => $(id).addEventListener('change', (e) => {
    if (!/^20\d\d-/.test(e.target.value)) return;
    set(e.target.value);
    renderCharts();
  });
  onDate('dayPick', (v) => { dayPick = v; });
  onDate('customFrom', (v) => { customFrom = v; });
  onDate('customTo', (v) => { customTo = v; });

  // Charts are drawn at their real size, and the calendar page starts right under the fixed header
  let chartW = 0, chartH = 0;
  new ResizeObserver(() => {
    const w = $('pace').clientWidth, h = $('pace').clientHeight;
    if (w === chartW && h === chartH) return;
    chartW = w; chartH = h;
    renderCharts();
  }).observe($('pace'));
  const head = document.querySelector('.top');
  const setHead = () => document.documentElement.style.setProperty('--head', head.offsetHeight + 'px');
  setHead();
  new ResizeObserver(setHead).observe(head);
  $('toCalendar').addEventListener('click', () => $('calPage').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  window.addEventListener('scroll', hideTip, { passive: true });
  // Always open on the same page: charts on a computer, calendar on a phone
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  // ---------- Day sheet ----------
  let lastFocus = null;

  function openDay(k, fromEl) {
    selectedKey = k;
    lastFocus = fromEl || document.activeElement;
    const d = parseKey(k);
    $('sheetSub').textContent = `${WEEKDAYS[d.getDay()]}`;
    $('sheetTitle').textContent = `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    resetForm();
    renderDay();
    $('overlay').hidden = false;
    $('sheet').hidden = false;
    setTimeout(() => $('amount').focus(), 50);
  }

  function closeDay() {
    $('overlay').hidden = true;
    $('sheet').hidden = true;
    selectedKey = null;
    editingId = null;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  function renderDay() {
    renderPicks();
    const list = entries.filter((e) => e.date === selectedKey);
    const s = sumFor(list);
    $('daySum').innerHTML =
      `<div><p>Income</p><b class="pos">${money.format(s.inc)}</b></div>` +
      `<div><p>Expenses</p><b class="neg">${money.format(s.out)}</b></div>` +
      `<div><p>Invested</p><b class="inv">${money.format(s.inv)}</b></div>` +
      `<div><p>Net</p><b class="${s.net > 0 ? 'pos' : s.net < 0 ? 'neg' : ''}">${money.format(Math.abs(s.net))}</b></div>`;

    const ul = $('entries');
    ul.innerHTML = '';
    if (!list.length) {
      ul.innerHTML = '<li class="empty">No transactions on this day yet.</li>';
      return;
    }
    for (const e of list) {
      const li = document.createElement('li');
      li.className = 'entry';
      const type = TYPES[e.type];
      const cat = catName(e.cat);
      const title = e.note || cat || type.name;
      const sub = [type.name, e.note && cat ? cat : ''].filter(Boolean).join(' · ');
      li.innerHTML = `
        <span class="dot" style="background:${type.color}"></span>
        <div class="info"><p></p><small></small></div>
        <span class="amt ${type.cls}">${money.format(e.amount)}</span>
        <div class="acts">
          <button type="button" data-act="edit" aria-label="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg></button>
          <button type="button" data-act="del" aria-label="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button>
        </div>`;
      li.querySelector('.info p').textContent = title;
      li.querySelector('.info small').textContent = sub;
      li.querySelector('[data-act="edit"]').addEventListener('click', () => startEdit(e.id));
      li.querySelector('[data-act="del"]').addEventListener('click', () => removeEntry(e.id));
      ul.appendChild(li);
    }
  }

  // Saved categories and comments the user removed from the lists; the transactions keep theirs
  function hiddenList(storeKey) {
    let keys = new Set();
    try { keys = new Set(JSON.parse(localStorage.getItem(storeKey) || '[]')); } catch {}
    return {
      has: (key) => keys.has(key),
      set(key, hide) {
        if (keys.has(key) === hide) return;
        if (hide) keys.add(key); else keys.delete(key);
        localStorage.setItem(storeKey, JSON.stringify([...keys]));
      }
    };
  }
  const hiddenCats = hiddenList('finanzeee.hiddenCategories.v1');
  const hiddenComments = hiddenList('finanzeee.hiddenComments.v1');

  function renderPicks() {
    renderPickList($('cat'), $('catPicks'), (e) => catName(e.cat), hiddenCats);
    renderPickList($('note'), $('notePicks'), (e) => e.note, hiddenComments);
  }

  function removePick(input, hidden, key, name) {
    hidden.set(key, true);
    if (textKey(input.value) === key) input.value = '';
    renderPicks();
    toast(`"${name}" removed · tap to undo`, () => { hidden.set(key, false); renderPicks(); });
  }

  // Texts already used for this type of entry, most used first, ready to pick again
  function renderPickList(input, box, textOf, hidden) {
    const used = new Map();
    for (const e of entries) {
      const key = textKey(textOf(e));
      if (e.type !== currentType() || !key || hidden.has(key)) continue;
      const u = used.get(key) || { name: String(textOf(e)).trim(), count: 0 };
      u.count++;
      used.set(key, u);
    }
    const typed = textKey(input.value);
    const picks = [...used].sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
      .filter(([key]) => !typed || used.has(typed) || key.includes(typed)).slice(0, 12);
    box.innerHTML = '';
    box.hidden = !picks.length;
    for (const [key, u] of picks) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = u.name;
      b.setAttribute('aria-pressed', String(key === typed));
      b.addEventListener('click', () => { input.value = key === typed ? '' : u.name; renderPicks(); });
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'pick-x';
      x.textContent = '×';
      x.setAttribute('aria-label', `Remove ${u.name} from the list`);
      x.addEventListener('click', () => removePick(input, hidden, key, u.name));
      const pair = document.createElement('span');
      pair.className = 'pick-pair';
      pair.append(b, x);
      box.appendChild(pair);
    }
  }

  function currentType() { return Object.keys(TYPES).find((t) => $(TYPES[t].radio).checked) || 'out'; }

  function resetForm() {
    editingId = null;
    $('entryForm').reset();
    $('typeOut').checked = true;
    $('saveBtn').textContent = 'Add';
    $('cancelEdit').hidden = true;
    renderPicks();
  }

  function startEdit(id) {
    const e = entries.find((x) => x.id === id);
    if (!e) return;
    editingId = id;
    $(TYPES[e.type].radio).checked = true;
    $('cat').value = catName(e.cat) || '';
    $('amount').value = String(e.amount);
    $('note').value = e.note || '';
    renderPicks();
    $('saveBtn').textContent = 'Save changes';
    $('cancelEdit').hidden = false;
    $('amount').focus();
  }

  function parseAmount(str) {
    const clean = String(str).replace(/[^\d.,]/g, '');
    // Acepta 1,234.56 o 1234,56
    let n;
    if (clean.includes('.') && clean.includes(',')) n = Number(clean.replace(/,/g, ''));
    else if (clean.includes(',') && !clean.includes('.')) {
      const parts = clean.split(',');
      n = parts[parts.length - 1].length === 3 && parts.length > 1 ? Number(clean.replace(/,/g, '')) : Number(clean.replace(',', '.'));
    } else n = Number(clean);
    return Number.isFinite(n) ? round2(n) : NaN;
  }

  function onSubmit(ev) {
    ev.preventDefault();
    const amount = parseAmount($('amount').value);
    if (!(amount > 0)) { toast('Enter a valid amount'); $('amount').focus(); return; }
    const data = { type: currentType(), amount, cat: $('cat').value.trim(), note: $('note').value.trim() };

    if (editingId) {
      const e = entries.find((x) => x.id === editingId);
      if (e && catKey(e.cat) !== catKey(data.cat)) hiddenCats.set(catKey(data.cat), false);
      if (e && textKey(e.note) !== textKey(data.note)) hiddenComments.set(textKey(data.note), false);
      if (e) Object.assign(e, data);
      toast('Transaction updated');
    } else {
      // Used again, so they are saved again
      hiddenCats.set(catKey(data.cat), false);
      hiddenComments.set(textKey(data.note), false);
      entries.push({ id: uid(), date: selectedKey, ...data, createdAt: Date.now() });
      toast(`${TYPES[data.type].name} added`);
    }
    save();
    const keepType = data.type;
    resetForm();
    $(TYPES[keepType].radio).checked = true;
    renderDay();
    render();
    $('amount').focus();
  }

  let undoTimer = null;
  function removeEntry(id) {
    const idx = entries.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const [removed] = entries.splice(idx, 1);
    if (editingId === id) resetForm();
    save(); renderDay(); render();
    toast('Transaction deleted · tap to undo', () => {
      entries.splice(idx, 0, removed);
      save(); render(); if (selectedKey) renderDay();
    });
  }

  // ---------- Toast ----------
  let toastTimer = null;
  function toast(msg, onClick) {
    const t = $('toast');
    t.textContent = msg;
    t.style.pointerEvents = onClick ? 'auto' : 'none';
    t.style.cursor = onClick ? 'pointer' : 'default';
    t.onclick = onClick ? () => { onClick(); t.classList.remove('show'); } : null;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), onClick ? 5000 : 2000);
  }

  // ---------- Backup ----------
  function exportData() {
    const blob = new Blob([JSON.stringify({ app: 'finanzeee', version: 1, exportedAt: new Date().toISOString(), entries }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `finanzeee-backup-${keyOf(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Backup downloaded');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const list = (Array.isArray(parsed) ? parsed : parsed.entries || []).filter(validEntry);
        if (!list.length) { toast('The file has no valid transactions'); return; }
        const ids = new Set(entries.map((e) => e.id));
        let added = 0;
        for (const e of list) if (!ids.has(e.id)) { entries.push(e); added++; }
        save(); render();
        toast(`${added} ${added === 1 ? 'transaction' : 'transactions'} imported`);
      } catch { toast('Could not read the file'); }
    };
    reader.readAsText(file);
  }

  // ---------- Theme ----------
  function setTheme(theme) {
    const light = theme === 'light';
    if (light) document.documentElement.dataset.theme = 'light';
    else delete document.documentElement.dataset.theme;
    $('themeBtn').setAttribute('aria-pressed', String(!light));
    document.querySelector('meta[name="theme-color"]').content = light ? '#F2F2F7' : '#0B0F14';
  }
  setTheme(document.documentElement.dataset.theme);
  $('themeBtn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try { localStorage.setItem('finanzeee.theme', next); } catch {}
  });

  // ---------- Events ----------
  window.addEventListener('resize', fitTotals);
  if (document.fonts) document.fonts.ready.then(fitTotals);
  $('prev').addEventListener('click', () => shiftMonth(-1));
  $('next').addEventListener('click', () => shiftMonth(1));
  $('today').addEventListener('click', () => { const d = new Date(); viewY = d.getFullYear(); viewM = d.getMonth(); render(); });
  $('closeSheet').addEventListener('click', closeDay);
  $('overlay').addEventListener('click', closeDay);
  $('entryForm').addEventListener('submit', onSubmit);
  $('cancelEdit').addEventListener('click', resetForm);
  $('cat').addEventListener('input', renderPicks);
  $('note').addEventListener('input', renderPicks);
  Object.values(TYPES).forEach((t) => $(t.radio).addEventListener('change', renderPicks));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('sheet').hidden) closeDay();
  });

  const menuBtn = $('menuBtn'), menuList = $('menuList');
  menuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    menuList.hidden = !menuList.hidden;
    menuBtn.setAttribute('aria-expanded', String(!menuList.hidden));
  });
  document.addEventListener('click', (e) => {
    if (!menuList.hidden && !menuList.contains(e.target)) { menuList.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
  });
  $('exportBtn').addEventListener('click', () => { menuList.hidden = true; exportData(); });
  $('importInput').addEventListener('change', (e) => {
    menuList.hidden = true;
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = '';
  });

  // Deslizar para cambiar de mes en móvil
  let touchX = null;
  const cal = document.querySelector('.calendar');
  cal.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  cal.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60) shiftMonth(dx < 0 ? 1 : -1);
    touchX = null;
  });

  // App instalable / offline
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  render();

  // On phones the charts wait above: scroll up to see them
  if (matchMedia('(max-width: 720px)').matches) {
    let touched = false;
    ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach((t) => window.addEventListener(t, () => { touched = true; }, { once: true, passive: true }));
    const toCalendar = () => { if (!touched) $('calPage').scrollIntoView({ behavior: 'instant' }); };
    toCalendar();
    // Fonts can change heights while loading
    if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(toCalendar));
    window.addEventListener('load', toCalendar);
  }
})();

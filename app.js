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

  // ---------- Category icons ----------
  // The name decides icon and color, in English or Spanish; any other name gets its first letter and a color of its own
  const CAT_ICONS = [
    ['#FFB020', 'GROCERY|GROCERIE|SUPERMARKET|SUPERMERCADO|MERCADO|WALMART|COSTCO|ALDI|PUBLIX', 'M3 4h2l2.5 11h10l2-8H6M9 20h.01M17 20h.01'],
    ['#D9A066', 'COFFEE|CAFE|STARBUCK', 'M4 9h12v6a5 5 0 01-5 5H9a5 5 0 01-5-5zM16 10h2a2.5 2.5 0 010 5h-2M8 3v2M12 3v2'],
    ['#FF9147', 'FOOD|COMIDA|RESTAURANT|RESTAURANTE|LUNCH|DINNER|BREAKFAST|ALMUERZO|CENA|DESAYUNO|EATING OUT', 'M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-2.5 1-4 4-4 7 0 2 1 3 4 3'],
    ['#FF7A6B', 'GAS|GASOLINA|GASOLINE|FUEL|DIESEL|COMBUSTIBLE', 'M5 21V4h9v17M3 21h13M5 10h9M14 8l4 3v6a1.5 1.5 0 003 0V9l-3-3'],
    ['#C9B458', 'TRUCK|CAMION|TRAILER|LOAD|CARGA', 'M2 6h12v11H2zM14 10h4l4 4v3h-8M6 20h.01M18 20h.01'],
    ['#8FA8FF', 'HOUSING|HOUSE|HOME|RENT|RENTA|MORTGAGE|HIPOTECA|CASA|VIVIENDA|ALQUILER', 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6'],
    ['#4FD1C5', 'CAR|AUTO|CARRO|COCHE|TRANSPORT|TRANSPORTE|TRANSPORTATION|UBER|LYFT|TAXI|BUS|PARKING|TOLL|PEAJE', 'M4 16v-4l2-6h12l2 6v4zM4 12h16M7 16v3M17 16v3'],
    ['#7FD3FF', 'PHONE|CELL|CELULAR|TELEFONO|INTERNET|WIFI', 'M7 2h10v20H7zM11 18h2'],
    ['#FFE14D', 'UTILITY|UTILITIE|SERVICIO|ELECTRICITY|ELECTRIC|LIGHT|LUZ|POWER|WATER|AGUA|BILL', 'M13 2L5 14h6l-1 8 8-12h-6z'],
    ['#FF7FA8', 'HEALTH|SALUD|DOCTOR|MEDICAL|MEDICINE|MEDICINA|PHARMACY|FARMACIA|DENTIST|DENTISTA|GYM|GIMNASIO', 'M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z'],
    ['#9FC3B0', 'INSURANCE|SEGURO', 'M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5z'],
    ['#C08BFF', 'SUBSCRIPTION|SUSCRIPCION|SUSCRIPCIONE|NETFLIX|SPOTIFY', 'M20 11a8 8 0 00-14-4L3 10M3 4v6h6M4 13a8 8 0 0014 4l3-3M21 20v-6h-6'],
    ['#E07BFF', 'ENTERTAINMENT|ENTRETENIMIENTO|MOVIE|CINE|GAME|JUEGO|FUN|PARTY|FIESTA', 'M3 5h18v14H3zM10 9l5 3-5 3z'],
    ['#FF8AD8', 'SHOPPING|COMPRA|CLOTHE|CLOTHING|ROPA|SHOE|ZAPATO|AMAZON', 'M5 8h14l1 13H4zM9 8V6a3 3 0 016 0v2'],
    ['#FFC48A', 'CREDIT CARD|CARD|TARJETA', 'M3 8h18v12H3zM3 8l13-5v5M21 12h-6v4h6'],
    ['#B8C0CC', 'DEBT|DEUDA', 'M2 6h20v13H2zM2 10h20M6 15h4'],
    ['#8A5CF6', 'LOAN|PRESTAMO', 'M3 9l9-6 9 6zM5 9v8M10 9v8M14 9v8M19 9v8M3 21h18'],
    ['#6FB7FF', 'EDUCATION|EDUCACION|SCHOOL|ESCUELA|COURSE|CURSO|BOOK|LIBRO', 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5'],
    ['#6BE585', 'SALARY|SALARIO|PAY|PAYCHECK|PAGO|WAGE|SUELDO|INCOME|CASH', 'M2 6h20v12H2zM12 9a3 3 0 100 6 3 3 0 000-6'],
    ['#A6DB4F', 'BUSINESS|NEGOCIO|WORK|TRABAJO|JOB|CLIENT|CLIENTE', 'M3 8h18v12H3zM9 8V5h6v3M3 13h18'],
    ['#FF9E9E', 'GIFT|REGALO', 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C9 7 7 3 9.5 3S12 7 12 7s0-4 2.5-4S15 7 12 7'],
    ['#7BE0B0', 'REFUND|REEMBOLSO', 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3'],
    ['#5CCBFF', 'INVESTMENT|INVERSION|INVERSIONE|STOCK|CRYPTO|BITCOIN|ETF|SAVING|AHORRO', 'M3 17l6-6 4 4 8-9M15 6h6v6'],
    ['#63D8E8', 'TRAVEL|VIAJE|FLIGHT|VUELO|HOTEL|TRIP|VACATION|VACACIONE', 'M21 3L3 10l7 3 3 7z']
  ].map(([color, words, path]) => ({ color, path, test: new RegExp(`\\b(?:${words})S?\\b`) }));
  const OWN_COLORS = ['#FFC46B', '#8FE3A8', '#8CC8FF', '#D7A6FF', '#FFA3B5', '#7FE0DA', '#DAD36B', '#B9B4FF'];
  const catLooks = new Map();
  function catLook(cat) {
    const key = catKey(cat);
    if (!catLooks.has(key)) {
      const plain = key.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const known = CAT_ICONS.find((c) => c.test.test(plain));
      let sum = 0;
      for (const ch of key) sum = (sum * 31 + ch.codePointAt(0)) % 9973;
      catLooks.set(key, known || { color: key ? OWN_COLORS[sum % OWN_COLORS.length] : '#9AA7B4', letter: ([...key].find((c) => /[\p{L}\p{N}]/u.test(c)) || '•') });
    }
    return catLooks.get(key);
  }
  function catIcon(cat) {
    const { color, path, letter } = catLook(cat);
    return `<span class="ci" style="background:${color}" aria-hidden="true">${path ? `<svg viewBox="0 0 24 24"><path d="${path}"/></svg>` : esc(letter)}</span>`;
  }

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

  // ---------- Profiles ----------
  // Each profile has its own data. The first one (id '') keeps the keys used before profiles existed
  const PROFILES_KEY = 'finanzeee.profiles.v1', PROFILE_KEY = 'finanzeee.profile';
  const HIDDEN_KEYS = ['finanzeee.hiddenCategories.v1', 'finanzeee.hiddenComments.v1'];
  const profileStore = (key, id) => id ? `${key}.${id}` : key;
  const cleanName = (n) => String(n || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  let profiles = loadProfiles();
  let profile = profiles.find((p) => p.id === localStorage.getItem(PROFILE_KEY)) || null;

  function loadProfiles() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter((p) => p && typeof p.id === 'string' && cleanName(p.name)) : [];
    } catch { return []; }
  }
  function addProfile(name, id) {
    const p = { id, name };
    saveProfiles([...profiles, p]);
    return p;
  }
  function saveProfiles(list) {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(list));
    profiles = list;
    changed();
  }

  // ---------- Data ----------
  let entries = profile || !profiles.length ? load() : [];

  function load(id = profile ? profile.id : '') {
    try {
      const raw = JSON.parse(localStorage.getItem(profileStore(STORE_KEY, id)) || '[]');
      return Array.isArray(raw) ? raw.filter(validEntry) : [];
    } catch { return []; }
  }
  function save(list = entries, id = profile.id) { localStorage.setItem(profileStore(STORE_KEY, id), JSON.stringify(list)); changed(); }
  // Another window can have saved something: every change starts from what is stored now.
  // False when this profile is gone and the page is loading again
  function refresh() {
    // The same objects stay in use: the profiles window works with them
    profiles = loadProfiles().map((p) => { const own = profiles.find((o) => o.id === p.id); return own ? Object.assign(own, p) : p; });
    if (!profile) return true;
    if (!profiles.includes(profile)) { location.reload(); return false; } // deleted or replaced in the other window
    entries = load();
    return true;
  }
  // Keeps the change only if the device could save it
  function commit(next) {
    try { save(next); } catch { toast('Not enough space on this device. Nothing was saved'); return false; }
    entries = next;
    return true;
  }
  // Tells the cloud backup that there is something new to save
  function changed() { window.dispatchEvent(new Event('finanzeee:change')); }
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
    $('calTitle').textContent = $('monthTitle').textContent = `${MONTHS[viewM]} ${viewY}`;

    const byDay = {};
    for (const e of entries) (byDay[e.date] ||= []).push(e);

    const prefix = `${viewY}-${String(viewM + 1).padStart(2, '0')}-`;
    const monthTotals = sumFor(entries.filter((e) => e.date.startsWith(prefix)));
    const tNet = $('tNet');
    const finals = { tIn: monthTotals.inc, tOut: monthTotals.out, tInv: monthTotals.inv, tNet: monthTotals.net };
    for (const id in finals) $(id).textContent = $(id).dataset.final = signed(finals[id]);
    tNet.className = monthTotals.net > 0 ? 'pos' : monthTotals.net < 0 ? 'neg' : '';

    // Every month together, so moving between months never hides the full picture
    const showTotals = (p, s) => {
      $(p + 'In').textContent = money.format(s.inc);
      $(p + 'Out').textContent = money.format(s.out);
      $(p + 'Inv').textContent = money.format(s.inv);
      $(p + 'Net').textContent = (s.net < 0 ? '−' : '') + money.format(Math.abs(s.net));
    };
    showTotals('a', sumFor(entries));
    // The year on screen starts from zero every January
    document.querySelectorAll('.stat .yr').forEach((el) => { el.textContent = viewY; });
    showTotals('y', sumFor(entries.filter((e) => e.date.startsWith(`${viewY}-`))));

    fitTotals();
    renderCharts();
    renderInsights();

    const first = new Date(viewY, viewM, 1);
    const offset = first.getDay(); // Sunday first
    const start = new Date(viewY, viewM, 1 - offset);
    const daysInMonth = new Date(viewY, viewM + 1, 0).getDate();
    const cells = Math.ceil((offset + daysInMonth) / 7) * 7;
    const todayKey = keyOf(new Date());
    const heat = heatLevels();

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
      if (list.length) btn.classList.add('has', s.inc ? 'd-in' : s.out ? 'd-out' : 'd-inv');
      btn.dataset.key = k;
      const level = heat(s.out);
      if (level) btn.classList.add('heat', 'h' + level);

      let label = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
      let html = `<span class="num">${d.getDate()}</span>`;
      if (s.inc) { html += `<span class="line pos">${cellMoney(s.inc)}</span>`; label += `, income ${money.format(s.inc)}`; }
      if (s.out) { html += `<span class="line neg">${cellMoney(s.out)}</span>`; label += `, expenses ${money.format(s.out)}`; }
      if (s.inv) { html += `<span class="line inv">${cellMoney(s.inv)}</span>`; label += `, invested ${money.format(s.inv)}`; }
      if (list.length > 1) html += `<span class="net">${list.length} transactions</span>`;
      // Corner: the biggest categories of the day
      const marks = [];
      const cats = ['out', 'in', 'inv'].flatMap((t) => categoryTotals(list.filter((e) => e.type === t && catKey(e.cat))).map((c) => c.name));
      for (const name of new Set(cats)) marks.push(catIcon(name));
      if (marks.length) html += `<span class="marks">${marks.slice(0, 3).join('')}</span>`;
      if (list.length && !cats.length) html += `<span class="dot" style="background:var(${s.inc ? '--pos' : s.out ? '--neg' : '--inv'})"></span>`;
      btn.innerHTML = html;
      btn.setAttribute('aria-label', label);
      btn.addEventListener('click', () => openDay(k, btn));
      grid.appendChild(btn);
    }
    fitHome();
    countTotals(finals);
    slideMonth(grid);
  }

  const signed = (n) => (n < 0 ? '−' : '') + money.format(Math.abs(n));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // The month totals count from the number on screen to the new one
  const shown = { tIn: 0, tOut: 0, tInv: 0, tNet: 0 };
  let countFrame = 0;
  function countTotals(finals) {
    cancelAnimationFrame(countFrame);
    const from = { ...shown }, start = performance.now();
    if (calm.matches || document.hidden) { Object.assign(shown, finals); return; }
    const step = (t) => {
      const p = Math.min(1, Math.max(0, (t - start) / 500)), ease = 1 - (1 - p) ** 3;
      for (const id in finals) {
        shown[id] = p === 1 ? finals[id] : round2(from[id] + (finals[id] - from[id]) * ease);
        $(id).textContent = signed(shown[id]);
      }
      if (p < 1) countFrame = requestAnimationFrame(step);
    };
    step(start);
  }

  // The new month comes in from the side it belongs to
  let shownMonth = null;
  function slideMonth(grid) {
    const month = viewY * 12 + viewM, side = shownMonth === null ? 0 : Math.sign(month - shownMonth);
    shownMonth = month;
    if (!side || calm.matches) return;
    [grid, $('calTitle')].forEach((el, i) => el.animate(
      [{ transform: `translateX(${side * (i ? 14 : 48)}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }));
  }

  // Four levels of spending. A day is compared with the other days with expenses of this month and the 3 before,
  // by position and not by amount, so one big payment does not leave the rest without color
  function heatLevels() {
    const from = keyOf(new Date(viewY, viewM - 3, 1)), to = keyOf(new Date(viewY, viewM + 1, 0)), days = {};
    for (const e of entries) if (e.type === 'out' && e.date >= from && e.date <= to) days[e.date] = (days[e.date] || 0) + e.amount;
    const sorted = Object.values(days).map(round2).sort((a, b) => a - b);
    return (v) => {
      if (!v) return 0;
      if (sorted.length < 4) return 2;
      return Math.min(4, 1 + Math.floor(sorted.filter((n) => n < v).length / sorted.length * 4));
    };
  }

  // The calendar screen stays still. It gets more compact step by step until everything fits,
  // and only scrolls if the window is too short even for that
  function fitHome() {
    const root = document.documentElement.classList;
    const home = document.querySelector('.app').dataset.tab === 'home';
    root.toggle('still', home);
    if (!home) return;
    const fits = () => document.querySelector('.legend').getBoundingClientRect().bottom <= document.querySelector('.tabs').getBoundingClientRect().top + 1;
    root.remove('tight', 'tighter');
    if (!fits()) root.add('tight');
    if (!fits()) root.add('tighter');
    if (!fits()) root.remove('still');
    fitTotals();
  }

  // Shrink the month totals together, only when one of them does not fit
  function fitTotals() {
    const els = [$('tIn'), $('tOut'), $('tInv'), $('tNet')];
    // Measured with the final number, also while it is still counting
    els.forEach((el) => { el.style.fontSize = ''; if (el.dataset.final) el.textContent = el.dataset.final; });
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
    return makeRange(from, to, months);
  }

  function makeRange(from, to, months) {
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
    if (!$('months').clientWidth) return; // hidden tab: drawn when it opens
    const r = getRange();
    const list = between(r.from, r.to);
    const spent = list.filter((e) => e.type === 'out');
    $('rangeText').textContent = spanText(r.from, r.to);
    renderFlow(sumFor(list));
    renderCats(spent);
    renderBars(r);
  }

  // Of the income received in the period: how much was spent, invested and is still left
  function renderFlow(s) {
    const box = $('flow');
    if (!s.inc) { box.innerHTML = emptyMsg('Add your income to see where it goes.'); return; }
    const over = s.net < 0, share = (v) => `${+(v / s.inc * 100).toFixed(1)}%`;
    const parts = [['Spent', s.out, '--neg'], ['Invested', s.inv, '--inv']];
    if (!over) parts.push(['Left', s.net, '--pos']);
    box.innerHTML = `<p class="lead"><b>${money.format(s.inc)}</b> total income</p>` +
      `<div class="flow-bar" aria-hidden="true">${parts.filter((p) => p[1] > 0).map((p) => `<i style="flex:${p[1]} 1 0;background:var(${p[2]})"></i>`).join('')}</div>` +
      `<div class="flow-key">${parts.map((p) => `<div><span><i style="background:var(${p[2]})"></i>${p[0]}</span><b>${share(p[1])}</b><small>${money.format(p[1])}</small></div>`).join('')}` +
      (over ? `<div><span>Over income</span><b>${share(-s.net)}</b><small>${money.format(-s.net)}</small></div>` : '') + '</div>';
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

  function getPace(list, r) {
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

    let note;
    if (!prevList.length) note = `No expenses in the ${r.prevName.replace('last', 'previous')}`;
    else if (!upTo) note = `Previous: ${money.format(prev[days])}`;
    else {
      const diff = round2(cur[upTo] - prev[upTo]);
      const when = upTo < days ? ` by ${shortDate(dateAt(upTo))}` : '';
      note = diff === 0 ? `Same as before${when}` : `${money.format(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'}${when}`;
    }
    return { cur, prev, upTo, note, hasPrev: prevList.length > 0, dateAt, prevAt };
  }

  function paceTicks(r) {
    if (r.months === 1) return [1, 10, 20, r.days].map((d) => [d, d]);
    const dateAt = (d) => addDays(r.from, d - 1);
    if (!r.months) return [...new Set([1, Math.ceil(r.days / 2), r.days])].map((d) => [d, shortDate(dateAt(d))]);
    const ticks = [];
    for (let m = 0; m < r.months; m += Math.ceil(r.months / 6)) {
      const d = new Date(r.from.getFullYear(), r.from.getMonth() + m, 1);
      ticks.push([Math.round((d - r.from) / 864e5) + 1, MONTHS[d.getMonth()].slice(0, 3)]);
    }
    return ticks;
  }

  function yAxis(max, y, x1, x2) {
    return [0, max / 2, max].map((v) =>
      `<line class="gridl" x1="${x1}" x2="${x2}" y1="${y(v)}" y2="${y(v)}"/><text x="${x1 - 6}" y="${y(v) + 3.5}" text-anchor="end">${axisMoney(v)}</text>`).join('');
  }

  function categoryTotals(list) {
    const sums = {};
    for (const e of list) {
      const name = catKey(e.cat) || 'NO CATEGORY';
      const c = sums[name] ||= { name, total: 0, count: 0 };
      c.total += e.amount;
      c.count++;
    }
    return Object.values(sums).sort((a, b) => b.total - a.total);
  }

  // Inside a category: one line per comment, so each credit card shows its own total
  const openCats = new Set();
  function commentRows(list, cat, color) {
    const sums = {};
    for (const e of list) {
      if ((catKey(e.cat) || 'NO CATEGORY') !== cat) continue;
      const key = textKey(e.note);
      const c = sums[key] ||= { key, name: key ? String(e.note).trim() : 'No comment', total: 0 };
      c.total += e.amount;
    }
    const all = Object.values(sums);
    if (!all.some((c) => c.key)) return '';
    const sum = all.reduce((n, c) => n + c.total, 0);
    const named = all.filter((c) => c.key).sort((a, b) => b.total - a.total);
    const rows = named.length > 10 ? named.slice(0, 9) : named;
    if (named.length > 10) rows.push({ name: `${named.length - 9} others`, total: named.slice(9).reduce((n, c) => n + c.total, 0) });
    rows.push(...all.filter((c) => !c.key));
    return rows.map((c) => `<li class="cat-sub"><span class="cat-name">${esc(c.name)}</span><span class="cat-track"><i style="width:${c.total / sum * 100}%;background:${color}"></i></span><b>${money.format(c.total)}</b><small>${pct(c.total, sum)}</small></li>`).join('');
  }

  function renderCats(list) {
    const box = $('cats');
    if (!list.length) { box.innerHTML = emptyMsg('No expenses in this period.'); return; }
    const total = sumFor(list).out;
    const sorted = categoryTotals(list).map((c) => [c.name, c.total]);
    const rows = sorted.length > 5 ? sorted.slice(0, 4) : sorted;
    if (sorted.length > 5) rows.push([`${sorted.length - 4} others`, sorted.slice(4).reduce((n, r) => n + r[1], 0), true]);
    const max = Math.max(...rows.map((r) => r[1]));
    const row = document.activeElement.matches(':focus-visible') && document.activeElement.closest('#cats .cat-open'), focused = row && row.dataset.cat;
    box.innerHTML = '<ul class="cat-rows">' + rows.map(([name, v, others]) => {
      const look = others || name === 'NO CATEGORY' ? '' : name, color = catLook(look).color;
      const inside = others ? '' : commentRows(list, name, color), open = inside && openCats.has(name);
      const label = catIcon(look) + esc(name);
      return `<li${inside ? ` class="cat-open" data-cat="${esc(name)}"` : ''}>${inside ? `<button type="button" class="cat-name" aria-expanded="${!!open}">${label}</button>` : `<span class="cat-name">${label}</span>`}<span class="cat-track"><i style="width:${v / max * 100}%;background:${color}"></i></span><b>${money.format(v)}</b><small>${pct(v, total)}</small></li>` + (open ? inside : '');
    }).join('') + '</ul>';
    // Drawing the list again must not lose the keyboard's place
    const again = focused && [...box.querySelectorAll('.cat-open')].find((li) => li.dataset.cat === focused);
    if (again) again.querySelector('button').focus({ preventScroll: true });
    box.onclick = (ev) => {
      const row = ev.target.closest('.cat-open');
      if (!row) return;
      const name = row.dataset.cat;
      if (!openCats.delete(name)) openCats.add(name);
      renderCats(list);
    };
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
    const w = $('months').clientWidth, h = $('months').clientHeight;
    if (w === chartW && h === chartH) return;
    chartW = w; chartH = h;
    renderCharts();
  }).observe($('months'));
  const head = document.querySelector('.top');
  const setHead = () => document.documentElement.style.setProperty('--head', head.offsetHeight + 'px');
  setHead();
  new ResizeObserver(setHead).observe(head);
  ['simIn', 'simOut'].forEach((id) => $(id).addEventListener('input', renderProjection));
  $('costCut').addEventListener('input', renderCost);
  $('costRows').addEventListener('click', (e) => {
    const row = e.target.closest('tr');
    if (!row) return;
    costPick = row.querySelector('button').dataset.cost;
    renderCost();
    $('costRows').querySelector('.on button').focus({ preventScroll: true });
  });
  $('simReset').addEventListener('click', () => { $('simIn').value = 0; $('simOut').value = 0; renderProjection(); });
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
    document.documentElement.classList.add('day-open');
    placeSheet();
    setTimeout(() => $('amount').focus(), 50);
  }

  function closeDay() {
    $('overlay').hidden = true;
    $('sheet').hidden = true;
    document.documentElement.classList.remove('day-open');
    selectedKey = null;
    editingId = null;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  // While the day window is open nothing behind it moves; only its own content scrolls, when it does not fit
  let dragY = 0;
  document.addEventListener('touchstart', (e) => { dragY = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if ($('sheet').hidden || !e.cancelable) return;
    const y = e.touches[0].clientY, down = y > dragY;
    dragY = y;
    for (let el = e.target; $('sheet').contains(el); el = el.parentElement) {
      if (!/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
      if (down ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return;
    }
    e.preventDefault();
  }, { passive: false });

  // Keeps the day window above the phone's keyboard, so every field and button stays in reach
  function placeSheet() {
    const v = window.visualViewport;
    if (!v || $('sheet').hidden) return;
    const gap = document.documentElement.clientHeight - v.height, keyboard = v.scale < 1.05 && gap > 80;
    const set = (name, px) => { if (keyboard) $('sheet').style.setProperty(name, Math.round(px) + 'px'); else $('sheet').style.removeProperty(name); };
    set('--seen', v.height);
    set('--seen-top', v.offsetTop);
    set('--keys', Math.max(0, gap - v.offsetTop));
    // On phones it goes to the top of the free space, below the clock, so the keyboard never covers the form
    const top = 'max(8px, env(safe-area-inset-top))';
    Object.assign($('sheet').style, keyboard && matchMedia('(max-width:720px)').matches
      ? { top: `calc(${Math.round(v.offsetTop)}px + ${top})`, bottom: 'auto', maxHeight: `calc(${Math.round(v.height)}px - ${top} - 8px)`, borderRadius: '20px' }
      : { top: '', bottom: '', maxHeight: '', borderRadius: '' });
  }
  // The phone may still be moving the page when the keyboard appears, so the place is checked again
  $('sheet').addEventListener('focusin', () => [150, 400, 800].forEach((ms) => setTimeout(placeSheet, ms)));
  if (window.visualViewport) ['resize', 'scroll'].forEach((t) => window.visualViewport.addEventListener(t, placeSheet));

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
        ${cat ? catIcon(cat) : `<span class="dot" style="background:${type.color}"></span>`}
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
        try { localStorage.setItem(storeKey, JSON.stringify([...keys])); } catch {}
      }
    };
  }
  const hiddenCats = hiddenList(profileStore(HIDDEN_KEYS[0], profile && profile.id));
  const hiddenComments = hiddenList(profileStore(HIDDEN_KEYS[1], profile && profile.id));

  // Category and comment fields: type something new, or open the list and choose
  const pickers = [
    { input: $('cat'), box: $('catPicks'), textOf: (e) => catName(e.cat), hidden: hiddenCats },
    { input: $('note'), box: $('notePicks'), textOf: (e) => e.note, hidden: hiddenComments }
  ];
  for (const p of pickers) {
    p.root = p.input.closest('.pick');
    p.arrow = p.root.querySelector('.pick-arrow');
    p.open = false;
    const openList = (all) => { closePicks(p); p.open = true; p.all = all; renderPickList(p); };
    p.arrow.addEventListener('click', () => p.open ? closePicks() : openList(true));
    p.input.addEventListener('focus', () => { if (!p.open) openList(true); });
    p.input.addEventListener('input', () => openList(false));
    p.root.addEventListener('focusout', (e) => { if (e.relatedTarget && !p.root.contains(e.relatedTarget)) closePicks(); });
  }
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pick, .toast')) closePicks(); });

  function closePicks(except) {
    for (const p of pickers) if (p.open && p !== except) { p.open = false; renderPickList(p); }
  }
  function renderPicks() { pickers.forEach(renderPickList); }

  function removePick(p, key, name) {
    p.hidden.set(key, true);
    if (textKey(p.input.value) === key) p.input.value = '';
    renderPicks();
    toast(`"${name}" removed · tap to undo`, () => { p.hidden.set(key, false); renderPicks(); });
  }

  // Texts already used for this type of entry, in alphabetical order
  function renderPickList(p) {
    const { input, box, textOf, hidden } = p;
    const used = new Map();
    for (const e of entries) {
      const key = textKey(textOf(e));
      if (e.type !== currentType() || !key || hidden.has(key) || used.has(key)) continue;
      used.set(key, { name: String(textOf(e)).trim() });
    }
    const typed = textKey(input.value);
    const picks = [...used].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }))
      .filter(([key]) => p.all || !typed || used.has(typed) || key.includes(typed));
    if (!used.size) p.open = false;
    p.arrow.hidden = !used.size;
    p.arrow.setAttribute('aria-expanded', String(p.open));
    box.innerHTML = '';
    box.hidden = !p.open || !picks.length;
    if (box.hidden) return;
    for (const [key, u] of picks) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pick-name';
      b.textContent = u.name;
      if (input === $('cat')) b.insertAdjacentHTML('afterbegin', catIcon(u.name));
      b.setAttribute('aria-pressed', String(key === typed));
      b.addEventListener('click', () => { input.value = key === typed ? '' : u.name; closePicks(); });
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'pick-x';
      x.textContent = '×';
      x.setAttribute('aria-label', `Remove ${u.name} from the list`);
      x.addEventListener('click', () => removePick(p, key, u.name));
      const row = document.createElement('div');
      row.className = 'pick-row';
      row.append(b, x);
      box.appendChild(row);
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

  // 1,234.56 or 1.234,56 or 12,50. Anything that is not clear is refused instead of guessed
  function parseAmount(str) {
    const t = String(str).replace(/[\s$]|usd/gi, '');
    let n = NaN;
    if (/^\d{1,3}(,\d{3})+(\.\d{0,2})?$/.test(t)) n = Number(t.replace(/,/g, ''));
    else if (/^\d{1,3}((\.\d{3})+,\d{1,2}|(\.\d{3}){2,})$/.test(t)) n = Number(t.replace(/\./g, '').replace(',', '.'));
    else if (/^(\d+[.,]?\d{0,2}|[.,]\d{1,2})$/.test(t)) n = Number(t.replace(',', '.'));
    return Number.isFinite(n) ? round2(n) : NaN;
  }

  function onSubmit(ev) {
    ev.preventDefault();
    const amount = parseAmount($('amount').value);
    if (!(amount > 0)) { toast('Enter a valid amount'); $('amount').focus(); return; }
    const data = { type: currentType(), amount, cat: $('cat').value.trim(), note: $('note').value.trim() };

    if (!refresh()) return;
    if (editingId) {
      const e = entries.find((x) => x.id === editingId);
      if (!e) { toast('This transaction was already deleted'); resetForm(); renderDay(); render(); return; }
      if (!commit(entries.map((x) => x === e ? { ...e, ...data } : x))) return;
      if (catKey(e.cat) !== catKey(data.cat)) hiddenCats.set(catKey(data.cat), false);
      if (textKey(e.note) !== textKey(data.note)) hiddenComments.set(textKey(data.note), false);
      toast('Transaction updated');
    } else {
      if (!commit([...entries, { id: uid(), date: selectedKey, ...data, createdAt: Date.now() }])) return;
      // Used again, so they are saved again
      hiddenCats.set(catKey(data.cat), false);
      hiddenComments.set(textKey(data.note), false);
      toast(`${TYPES[data.type].name} added`);
    }
    const keepType = data.type;
    resetForm();
    $(TYPES[keepType].radio).checked = true;
    renderDay();
    render();
    $('amount').focus();
  }

  let undoTimer = null;
  function removeEntry(id) {
    if (!refresh()) return;
    const idx = entries.findIndex((x) => x.id === id), removed = entries[idx];
    if (idx < 0) { renderDay(); render(); return; }
    if (!commit(entries.filter((x) => x !== removed))) return;
    if (editingId === id) resetForm();
    renderDay(); render();
    toast('Transaction deleted · tap to undo', () => {
      if (!refresh() || entries.some((x) => x.id === id) || !commit([...entries.slice(0, idx), removed, ...entries.slice(idx)])) return;
      render(); if (selectedKey) renderDay();
    });
  }

  // ---------- Toast ----------
  let toastTimer = null;
  function toast(msg, onClick) {
    const t = $('toast');
    t.textContent = msg;
    t.style.pointerEvents = onClick ? 'auto' : 'none';
    t.style.cursor = onClick ? 'pointer' : 'default';
    t.onclick = onClick ? () => { t.classList.remove('show'); onClick(); } : null;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), onClick ? 5000 : 2000);
  }

  // ---------- Backup ----------
  function exportData() {
    const name = profile.name.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase();
    download({ profile: profile.name, entries }, `backup-${name}`);
    toast('Backup downloaded');
  }

  function download(data, name) {
    const blob = new Blob([JSON.stringify({ app: 'finanzeee', version: 1, exportedAt: new Date().toISOString(), ...data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `finanzeee-${name}-${keyOf(new Date())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000); // phones can still be reading it
  }

  // Valid transactions of a file, each one only once
  const realDate = (e) => keyOf(parseKey(e.date)) === e.date;
  const cleanEntries = (list) => [...new Map(list.filter((e) => validEntry(e) && realDate(e)).map((e) => [e.id, e])).values()];

  // A file with profiles takes the place of everything saved before. Returns a message only when nothing was imported
  function importProfiles(list) {
    const found = new Map();
    for (const item of list) {
      const name = cleanName(item && item.name);
      if (!name || !Array.isArray(item.entries)) continue;
      const key = textKey(name), same = found.get(key);
      found.set(key, { name: same ? same.name : name, entries: cleanEntries([...(same ? same.entries : []), ...item.entries]) });
    }
    if (!found.size) return 'The file has no valid profiles';
    const fresh = [...found.values()].map((p) => ({ ...p, id: uid() }));
    const old = profiles;
    const describe = (n, t) => `${n} ${n === 1 ? 'profile' : 'profiles'} · ${countText(t)}`;
    const total = (lists) => lists.reduce((sum, l) => sum + l.length, 0);
    if (old.length && !confirm(`Replace everything with this file?\n\nDeleted: ${describe(old.length, total(old.map((p) => load(p.id))))}\nImported: ${describe(fresh.length, total(fresh.map((p) => p.entries)))}\n\nThis cannot be undone.`)) return 'Import canceled';
    // The old data is deleted only after all the new data is saved
    try {
      for (const p of fresh) save(p.entries, p.id);
      saveProfiles(fresh.map(({ id, name }) => ({ id, name })));
    } catch {
      for (const p of fresh) localStorage.removeItem(profileStore(STORE_KEY, p.id));
      return 'Not enough space to import. Your data was not changed';
    }
    for (const p of old) [STORE_KEY, ...HIDDEN_KEYS].forEach((key) => localStorage.removeItem(profileStore(key, p.id)));
    // Stay in the profile with the same name; without it, the app asks which one to open
    const next = profile && profiles.find((p) => textKey(p.name) === textKey(profile.name));
    if (next) localStorage.setItem(PROFILE_KEY, next.id); else localStorage.removeItem(PROFILE_KEY);
    location.reload();
    return '';
  }
  const countText = (n) => `${n} ${n === 1 ? 'transaction' : 'transactions'}`;

  function openProfiles() {
    if (!refresh()) return;
    renderProfiles();
    $('profileInfo').textContent = '';
    $('profileName').value = '';
    $('profileDialog').classList.toggle('must', !profile);
    $('profileDialog').showModal();
  }

  function renderProfiles() {
    const first = !profiles.length, old = first && entries.length;
    $('profileTitle').textContent = first ? 'Create your profile' : 'Choose your profile';
    $('profileSub').textContent = old ? `Your ${countText(entries.length)} will be saved in it` : first ? 'You will stay in it until you change it' : 'Each profile has its own data';
    $('profileLabel').textContent = first ? 'Your name' : 'New profile';
    $('profileClose').hidden = !profile;
    $('exportAll').hidden = first;
    // Old data needs an owner before other profiles arrive
    $('profileFiles').hidden = $('profileCloud').hidden = !!old;
    const box = $('profileList');
    box.innerHTML = '';
    box.hidden = first;
    for (const p of profiles) {
      const row = document.createElement('div');
      row.className = 'profile-row';
      row.innerHTML = `<button type="button" class="profile-go"><i aria-hidden="true"></i><span><b></b><small></small></span></button>
        <button type="button" class="profile-act"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg></button>
        <button type="button" class="profile-act"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button>`;
      const [b, edit, del] = row.children;
      edit.setAttribute('aria-label', `Rename ${p.name}`);
      del.setAttribute('aria-label', `Delete ${p.name}`);
      edit.addEventListener('click', () => renameProfile(p, row));
      del.addEventListener('click', () => deleteProfile(p));
      b.querySelector('i').textContent = [...p.name][0];
      b.querySelector('b').textContent = p.name;
      b.querySelector('small').textContent = countText(load(p.id).length);
      if (p === profile) { b.setAttribute('aria-current', 'true'); row.classList.add('current'); }
      b.addEventListener('click', () => enterProfile(p));
      box.appendChild(row);
    }
  }

  function showProfile() {
    $('profileNow').textContent = profile.name;
    $('profileFace').textContent = [...profile.name][0];
  }

  function renameProfile(p, row) {
    row.innerHTML = '<input maxlength="24" autocomplete="off" aria-label="Profile name"><button type="button" class="primary-btn">Save</button>';
    const [input, ok] = row.children;
    input.value = p.name;
    const apply = () => {
      const name = cleanName(input.value);
      const error = nameError(name, p);
      $('profileInfo').textContent = error || 'Profile renamed';
      if (error) return;
      p.name = name;
      saveProfiles(profiles);
      if (p === profile) showProfile();
      renderProfiles();
    };
    ok.addEventListener('click', apply);
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== 'Escape') return;
      e.preventDefault();
      if (e.key === 'Enter') apply(); else renderProfiles();
    });
    input.select();
  }

  function deleteProfile(p) {
    if (!confirm(`Delete "${p.name}" and its ${countText(load(p.id).length)}? This cannot be undone.`)) return;
    saveProfiles(profiles.filter((x) => x !== p));
    [STORE_KEY, ...HIDDEN_KEYS].forEach((key) => localStorage.removeItem(profileStore(key, p.id)));
    if (p === profile) { localStorage.removeItem(PROFILE_KEY); location.reload(); return; }
    renderProfiles();
    $('profileInfo').textContent = `"${p.name}" deleted`;
  }

  const nameError = (name, self) => !name ? 'Write a name' :
    profiles.some((p) => p !== self && textKey(p.name) === textKey(name)) ? 'That profile already exists' : '';

  function enterProfile(p) {
    if (p === profile) { $('profileDialog').close(); return; }
    localStorage.setItem(PROFILE_KEY, p.id);
    // Start clean so nothing from the other profile stays on screen
    location.reload();
  }

  function createProfile(e) {
    e.preventDefault();
    const name = cleanName($('profileName').value);
    const error = nameError(name);
    if (error) { $('profileInfo').textContent = error; return; }
    enterProfile(addProfile(name, profiles.length ? uid() : ''));
  }

  function importAll(file) {
    const reader = new FileReader();
    reader.onload = () => {
      let msg = 'Could not read the file';
      try {
        const parsed = JSON.parse(reader.result);
        if (Array.isArray(parsed.profiles)) msg = importProfiles(parsed.profiles);
        else if (parsed.profile && Array.isArray(parsed.entries)) msg = importProfiles([{ name: parsed.profile, entries: parsed.entries }]);
        else msg = 'This backup has no profile name. Enter a profile and use Import backup in the menu';
      } catch {}
      renderProfiles();
      $('profileInfo').textContent = msg;
    };
    reader.readAsText(file);
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!refresh()) return;
        if (Array.isArray(parsed.profiles)) { const msg = importProfiles(parsed.profiles); if (msg) toast(msg); return; }
        const from = cleanName(parsed.profile);
        const all = Array.isArray(parsed) ? parsed : parsed.entries || [], list = cleanEntries(all);
        if (!list.length) { toast('The file has no valid transactions'); return; }
        const other = from && textKey(from) !== textKey(profile.name) ? `This backup is from "${from}". ` : '';
        if ((other || entries.length) && !confirm(`${other}Replace the ${countText(entries.length)} of "${profile.name}" with the ${countText(list.length)} of this file? This cannot be undone.`)) return;
        if (!commit(list)) return;
        render();
        toast(`${countText(list.length)} imported${all.length > list.length ? ` · ${all.length - list.length} not valid` : ''}`);
      } catch { toast('Could not read the file'); }
    };
    reader.readAsText(file);
  }

  // ---------- Insights ----------
  const roundMoney = (n) => (Math.round(n) < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
  const monthIndex = (key) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;
  const median = (list) => { const s = [...list].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const monthRange = (y, m) => makeRange(new Date(y, m, 1), new Date(y, m + 1, 0), 1);

  function renderInsights() {
    $('insMonth').textContent = `${MONTHS[viewM]} ${viewY}`;
    const repeating = findRepeating();
    renderSavings();
    renderChanges();
    renderWeekends(repeating);
    renderCost();
    renderProjection();
  }

  // Part of the income that was not spent; invested money counts as kept
  function renderSavings() {
    const box = $('insSavings');
    const rate = (s) => (s.inc - s.out) / s.inc;
    const sums = [0, 1, 2, 3].map((n) => { const r = monthRange(viewY, viewM - n); return sumFor(between(r.from, r.to)); });
    const s = sums[0], before = sums.slice(1).filter((p) => p.inc > 0);
    if (!s.inc) { box.innerHTML = emptyMsg('Add income this month to see your savings rate.'); return; }
    const kept = round2(s.inc - s.out), t = new Date();
    const lines = [kept >= 0 ? `You kept ${money.format(kept)} of ${money.format(s.inc)}` : `You spent ${money.format(-kept)} more than you earned`];
    if (kept >= 0 && s.inv) lines.push(`${money.format(s.inv)} of it went to investments`);
    if (before.length) lines.push(`Average of the ${before.length === 1 ? 'previous month' : `previous ${before.length} months`}: ${Math.round(before.reduce((n, p) => n + rate(p), 0) / before.length * 100)}%`);
    if (viewY === t.getFullYear() && viewM === t.getMonth()) lines.push('The month is still in progress');
    box.innerHTML = `<p class="ins-big ${kept < 0 ? 'neg' : 'pos'}">${Math.round(rate(s) * 100)}%</p>` + lines.map((l) => `<p>${l}</p>`).join('');
  }

  // Spending by category against the same date of the month before
  function renderChanges() {
    const box = $('insChanges'), r = monthRange(viewY, viewM), t = new Date();
    if (r.from > t) { box.innerHTML = emptyMsg('This month has not started.'); return; }
    const cut = r.to > t ? new Date(t.getFullYear(), t.getMonth(), t.getDate()) : r.to;
    const totals = (a, b) => Object.fromEntries(categoryTotals(between(a, b).filter((e) => e.type === 'out')).map((c) => [c.name, c.total]));
    const cur = totals(r.from, cut), prev = totals(r.back(r.from), r.back(cut));
    if (!Object.keys(prev).length) { box.innerHTML = emptyMsg('Needs expenses in the month before to compare.'); return; }
    const all = [...new Set([...Object.keys(cur), ...Object.keys(prev)])]
      .map((name) => ({ name, was: prev[name] || 0, diff: round2((cur[name] || 0) - (prev[name] || 0)) })).filter((c) => Math.abs(c.diff) >= 1);
    const up = all.filter((c) => c.diff > 0).sort((a, b) => b.diff - a.diff).slice(0, 3);
    const down = all.filter((c) => c.diff < 0).sort((a, b) => a.diff - b.diff).slice(0, 3);
    if (!up.length && !down.length) { box.innerHTML = emptyMsg('You are spending the same as the month before.'); return; }
    const row = (c) => `<li><span class="ins-arrow ${c.diff > 0 ? 'neg' : 'pos'}" aria-hidden="true">${c.diff > 0 ? '▲' : '▼'}</span><span class="cat-name">${catIcon(c.name === 'NO CATEGORY' ? '' : c.name)}${esc(c.name)}</span>` +
      `<b>${money.format(Math.abs(c.diff))} ${c.diff > 0 ? 'more' : 'less'}</b><small>${c.was ? pct(Math.abs(c.diff), c.was) : 'new'}</small></li>`;
    box.innerHTML = `<ul class="ins-rows">${[...up, ...down].map(row).join('')}</ul><p>${shortDate(r.from)} – ${shortDate(cut)} against ${shortDate(r.back(r.from))} – ${shortDate(r.back(cut))}</p>`;
  }

  // Payments seen once a month, around the same day, for at least 3 months in a row
  function findRepeating() {
    const today = keyOf(new Date()), nowIdx = monthIndex(today), groups = {}, found = [];
    for (const e of entries) {
      const name = textKey(e.note) || catKey(e.cat);
      if (e.type !== 'out' || !name || e.date > today) continue;
      (groups[`${catKey(e.cat)}|${textKey(e.note)}`] ||= { name, list: [] }).list.push(e);
    }
    const check = (name, list) => {
      const months = new Set(list.map((e) => monthIndex(e.date)));
      const end = months.has(nowIdx) ? nowIdx : nowIdx - 1;
      let start = end;
      while (months.has(start)) start--;
      const run = list.filter((e) => monthIndex(e.date) > start && monthIndex(e.date) <= end);
      if (end - start < 3 || run.length > end - start) return false;
      const amount = median(run.map((e) => e.amount)), day = Math.round(median(run.map((e) => Number(e.date.slice(8)))));
      const steady = run.every((e) => {
        const gap = Math.abs(Number(e.date.slice(8)) - day);
        return e.amount >= amount * .5 && e.amount <= amount * 1.5 && Math.min(gap, 30 - gap) <= 6;
      });
      if (steady) found.push({ name, cat: catKey(run[0].cat) || name, amount: round2(amount), day, ids: run.map((e) => e.id) });
      return steady;
    };
    for (const { name, list } of Object.values(groups)) {
      // Same exact amount first: two subscriptions can share one category
      const byAmount = {};
      for (const e of list) (byAmount[e.amount] ||= []).push(e);
      const rest = Object.values(byAmount).filter((same) => !check(name, same)).flat();
      if (rest.length) check(name, rest);
    }
    return found.sort((a, b) => b.amount - a.amount);
  }

  // Everyday spending of the last 90 days; repeating payments are left out because their day is not a choice
  function renderWeekends(repeating) {
    const box = $('insWeekends'), t = new Date(), today = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const first = entries.reduce((min, e) => e.date < min ? e.date : min, keyOf(today));
    const from = new Date(Math.max(parseKey(first), addDays(today, -89)));
    const days = Math.round((today - from) / 864e5) + 1;
    const skip = new Set(repeating.flatMap((f) => f.ids));
    const list = between(from, today).filter((e) => e.type === 'out' && !skip.has(e.id));
    if (days < 28 || !list.length) { box.innerHTML = emptyMsg('Needs 4 weeks of expenses.'); return; }
    const count = [0, 0], spent = [0, 0], isWeekend = (d) => d.getDay() % 6 === 0 ? 1 : 0;
    for (let i = 0; i < days; i++) count[isWeekend(addDays(from, i))]++;
    for (const e of list) spent[isWeekend(parseKey(e.date))] += e.amount;
    const [week, weekend] = spent.map((v, i) => v / count[i]), top = Math.max(week, weekend);
    const change = week ? weekend / week - 1 : 1;
    const text = !week ? 'You only spend on weekends' : Math.abs(change) < .05 ? 'You spend about the same every day' : `You spend ${Math.round(Math.abs(change) * 100)}% ${change > 0 ? 'more' : 'less'} per day on weekends`;
    box.innerHTML = `<p class="ins-text">${text}</p><ul class="cat-rows">` + [['Sat – Sun', weekend], ['Mon – Fri', week]].map(([name, v]) =>
      `<li><span class="cat-name">${name}</span><span class="cat-track"><i style="width:${v / top * 100}%"></i></span><b>${money.format(v)} / day</b></li>`).join('') +
      `</ul><p>Last ${days} days, without repeating payments</p>`;
  }

  // Up to 6 finished months of the last year that have data; a first month started late is not complete
  function finishedMonths() {
    if (!entries.length) return [];
    const t = new Date(), first = entries.reduce((min, e) => e.date < min ? e.date : min, '9999');
    const start = monthIndex(first) + (Number(first.slice(8)) > 7 ? 1 : 0), list = [];
    for (let n = 1; n <= 12 && list.length < 6; n++) {
      const r = monthRange(t.getFullYear(), t.getMonth() - n), found = between(r.from, r.to);
      if (monthIndex(keyOf(r.from)) >= start && found.length) list.unshift({ from: r.from, ...sumFor(found) });
    }
    return list;
  }

  // The biggest expenses in a month, in a year and in weeks of pay (every Friday is a payday)
  let costPick = '';
  function renderCost() {
    const past = finishedMonths(), k = past.length, ready = k >= 2 && past.some((m) => m.out) && past.some((m) => m.inc);
    $('costBody').hidden = !ready;
    $('costEmpty').hidden = ready;
    if (!ready) { $('costEmpty').textContent = k < 2 ? `Needs 2 finished months with your data. You have ${k}.` : 'Needs your income and your expenses.'; return; }
    const sum = (f) => past.reduce((n, m) => n + f(m), 0), cats = {};
    let days = 0;
    for (const m of past) {
      const r = monthRange(m.from.getFullYear(), m.from.getMonth());
      days += r.days;
      for (const c of categoryTotals(between(r.from, r.to).filter((e) => e.type === 'out'))) {
        const own = cats[c.name] ||= { name: c.name, total: 0, months: 0 };
        own.total += c.total;
        own.months++;
      }
    }
    const friday = sum((m) => m.inc) / (days / 7), year = (total) => total / k * 12;
    const fridays = (cost) => { const n = cost / friday; return n < 1 ? 'Less than 1' : String(Math.round(n)); };
    // Something bought once is not a way of living: it has to show up in half of the months, and in 2 at least
    const top = Object.values(cats).filter((c) => c.months >= Math.max(2, k / 2) && c.name !== 'NO CATEGORY').sort((a, b) => b.total - a.total).slice(0, 5);
    const all = Math.round(year(sum((m) => m.out)) / friday);
    $('costLead').textContent = all > 52 ? 'You spend more than what you earn in the 52 Fridays of a year' : `${all} of the 52 Fridays of a year go to pay for your life`;
    if (!top.some((c) => c.name === costPick)) costPick = top.length ? top[0].name : '';
    $('costRows').innerHTML = top.map((c) => `<tr class="${c.name === costPick ? 'on' : ''}"><th scope="row"><button type="button" data-cost="${esc(c.name)}" aria-pressed="${c.name === costPick}">${catIcon(c.name)}<span>${esc(c.name)}</span></button></th>` +
      `<td>${roundMoney(year(c.total) / 12)}</td><td>${roundMoney(year(c.total))}</td><td><b>${fridays(year(c.total))}</b></td></tr>`).join('');
    const pick = top.find((c) => c.name === costPick), cut = Number($('costCut').value);
    $('costCut').closest('.sims').hidden = !pick;
    if (pick) {
      const saved = year(pick.total) * cut / 100;
      $('costCutText').textContent = `${cut}% less on ${pick.name}`;
      $('costCut').setAttribute('aria-valuetext', $('costCutText').textContent);
      $('costKeep').innerHTML = `You keep <b class="pos">${roundMoney(saved / 12)}</b> a month and <b class="pos">${roundMoney(saved)}</b> a year`;
    }
    $('costBasis').textContent = `Based on ${k} finished months (${past.map((m) => MONTHS[m.from.getMonth()].slice(0, 3)).join(', ')}) and an average pay of ${roundMoney(friday)} a week. The year is your monthly average times 12.`;
  }

  function renderProjection() {
    const past = finishedMonths(), ready = past.length >= 3;
    $('projBody').hidden = !ready;
    $('projEmpty').hidden = ready;
    if (!ready) {
      $('projEmpty').textContent = `Needs 3 finished months with your data. You have ${past.length}. You can also fill in past months in the calendar.`;
      return;
    }
    const change = (id) => Number($(id).value) / 100;
    const label = (v) => v ? `${Math.abs(Math.round(v * 100))}% ${v > 0 ? 'more' : 'less'}` : 'Same as now';
    const di = change('simIn'), dx = change('simOut');
    $('simInText').textContent = label(di);
    $('simOutText').textContent = label(dx);
    ['simIn', 'simOut'].forEach((id) => $(id).setAttribute('aria-valuetext', $(`${id}Text`).textContent));
    $('simReset').hidden = !di && !dx;

    const k = past.length, mean = (f) => past.reduce((n, m) => n + f(m), 0) / k;
    const inc = mean((m) => m.inc) * (1 + di), out = mean((m) => m.out) * (1 + dx);
    const keep = (m) => m.inc * (1 + di) - m.out * (1 + dx), avg = inc - out;
    const sd = Math.sqrt(past.reduce((n, m) => n + (keep(m) - avg) ** 2, 0) / (k - 1));
    // 80% prediction range for a sum of n months, with Student's t because there are few months
    const t80 = { 3: 1.886, 4: 1.638, 5: 1.533, 6: 1.476 }[k];
    $('projRows').innerHTML = [3, 6, 12].map((n) => {
      const spread = t80 * sd * Math.sqrt(n + n * n / k);
      return `<tr><th scope="row">${n} months</th><td>${roundMoney(inc * n)}</td><td>${roundMoney(out * n)}</td>` +
        `<td><b class="${avg < 0 ? 'neg' : 'pos'}">${roundMoney(avg * n)}</b><small>${roundMoney(avg * n - spread)} to ${roundMoney(avg * n + spread)}</small></td></tr>`;
    }).join('');
    const extra = Math.round((avg - mean((m) => m.inc - m.out)) * 12);
    $('projDiff').textContent = !di && !dx ? 'Move the sliders to try a change' : extra ? `${roundMoney(Math.abs(extra))} ${extra > 0 ? 'more' : 'less'} in 12 months than if nothing changes` : 'No difference in 12 months';
    $('projBasis').textContent = `Estimate, not a promise. Based on ${k} finished months (${past.map((m) => MONTHS[m.from.getMonth()].slice(0, 3)).join(', ')}) and on your habits staying the same. The small numbers are the likely range. "You keep" includes what you invest.`;
  }

  // ---------- PDF report ----------
  // Character widths of the standard PDF fonts (codes 32 to 126), in thousandths of the font size
  const PDF_W = [
    '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584',
    '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584'
  ].map((s) => s.split(' ').map(Number));
  const PDF_CHARS = { '–': '\x96', '—': '\x97', '‘': '\x91', '’': '\x92', '“': '\x93', '”': '\x94', '•': '\x95', '…': '\x85', '€': '\x80', '−': '-' };
  const PDF_COLOR = { text: '#11161C', muted: '#5B6672', line: '#D9DBE3', soft: '#F2F3F7', in: '#008A1A', out: '#E8002A', inv: '#0077C2', accent: '#B8F25B' };

  // Everything is uppercase like the app; characters the PDF fonts do not have (emoji) are left out
  const pdfText = (s) => [...String(s).normalize('NFC').toUpperCase()]
    .map((c) => PDF_CHARS[c] || (/[\x20-\x7e\x80\x85\x91-\x97\xa1-\xff]/.test(c) ? c : /\s/.test(c) ? ' ' : '')).join('').trim();
  function pdfWidth(s, size, bold) {
    let w = 0;
    for (const c of s) {
      const base = c.normalize('NFD').charCodeAt(0);
      w += PDF_W[bold ? 1 : 0][base - 32] || 600;
    }
    return w * size / 1000;
  }
  function pdfWrap(raw, size, bold, width) {
    const lines = [];
    let line = '';
    for (let word of pdfText(raw).split(/ +/)) {
      if (line && pdfWidth(`${line} ${word}`, size, bold) <= width) { line += ` ${word}`; continue; }
      if (line) lines.push(line);
      while (pdfWidth(word, size, bold) > width) {
        let n = word.length - 1;
        while (n > 1 && pdfWidth(word.slice(0, n), size, bold) > width) n--;
        lines.push(word.slice(0, n));
        word = word.slice(n);
      }
      line = word;
    }
    if (line || !lines.length) lines.push(line || '-');
    return lines;
  }

  // Small PDF writer: Letter pages, coordinates in points from the top left corner
  function pdfDoc() {
    const H = 792, pages = [];
    let ops;
    const n = (v) => +v.toFixed(2);
    const rgb = (hex) => [1, 3, 5].map((i) => n(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');
    const doc = {
      pages,
      page() { ops = []; pages.push(ops); },
      on(i) { ops = pages[i]; },
      rect(x, y, w, h, color) { ops.push(`${rgb(color)} rg ${n(x)} ${n(H - y - h)} ${n(w)} ${n(h)} re f`); },
      box(x, y, w, h) { ops.push(`${rgb(PDF_COLOR.line)} RG 0.8 w ${n(x)} ${n(H - y - h)} ${n(w)} ${n(h)} re S`); },
      path(points, color, width) {
        ops.push(`${rgb(color)} RG ${width} w 1 J 1 j ${points.map(([x, y], i) => `${n(x)} ${n(H - y)} ${i ? 'l' : 'm'}`).join(' ')} S`);
      },
      text(x, y, raw, { size = 9, bold = false, color = PDF_COLOR.text, align = 'left', fit = 0 } = {}) {
        const s = pdfText(raw);
        let w = pdfWidth(s, size, bold);
        if (fit && w > fit) { size *= fit / w; w = fit; }
        const left = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
        ops.push(`BT ${rgb(color)} rg /F${bold ? 2 : 1} ${n(size)} Tf ${n(left)} ${n(H - y)} Td (${s.replace(/[\\()]/g, '\\$&')}) Tj ET`);
        return w;
      },
      blob(title) {
        const objs = ['<< /Type /Catalog /Pages 2 0 R >>',
          `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`,
          '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
          '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
          `<< /Title (${title}) /Creator (Finanzeee) >>`];
        pages.forEach((p, i) => {
          const body = p.join('\n');
          objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`,
            `<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
        });
        let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
        const at = objs.map((o, i) => { const pos = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return pos; });
        const xref = out.length;
        out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}` +
          `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF`;
        return new Blob([Uint8Array.from(out, (c) => c.charCodeAt(0))], { type: 'application/pdf' });
      }
    };
    return doc;
  }

  function buildReport(fromKey, toKey) {
    const from = parseKey(fromKey), to = parseKey(toKey);
    // Whole calendar months are compared with the same number of months before
    const whole = from.getDate() === 1 && to.getDate() === lastDay(to.getFullYear(), to.getMonth());
    const r = makeRange(from, to, whole ? (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth() + 1 : 0);
    const list = between(from, to).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.createdAt || 0) - (b.createdAt || 0));
    const sums = sumFor(list), spent = list.filter((e) => e.type === 'out');
    const signed = (v) => (v < 0 ? '-' : '') + money.format(Math.abs(v));
    const { unit, list: buckets } = getBuckets(r);
    const C = PDF_COLOR, X = 40, W = 532, R = X + W, doc = pdfDoc();
    const small = { size: 7.5, color: C.muted };
    const card = (x, y, w, h, title) => { doc.box(x, y, w, h); doc.text(x + 12, y + 18, title, { size: 9, bold: true }); };
    const key = (x, y, items) => { // drawn from right to left
      for (const [label, color] of [...items].reverse()) {
        x -= doc.text(x, y, label, { ...small, align: 'right' }) + 9;
        doc.rect(x, y - 5.5, 6, 6, color);
        x -= 10;
      }
    };
    const axis = (max, y, x1, x2) => [0, max / 2, max].forEach((v) => {
      doc.path([[x1, y(v)], [x2, y(v)]], C.line, .6);
      doc.text(x1 - 5, y(v) + 2.5, axisMoney(v), { ...small, align: 'right' });
    });

    // Page 1: totals and charts
    doc.page();
    doc.rect(X, 34, 28, 28, C.accent);
    doc.path([[X + 6, 54], [X + 12, 47], [X + 16, 50.5], [X + 23, 41]], '#0B0F14', 2.4);
    doc.text(X + 38, 55, 'Finanzeee', { size: 18, bold: true });
    doc.text(R, 45, 'Financial report', { size: 9, color: C.muted, align: 'right' });
    doc.text(R, 60, spanText(from, to), { size: 12, bold: true, align: 'right' });

    [['Income', sums.inc, C.in], ['Expenses', sums.out, C.out], ['Invested', sums.inv, C.inv], ['Balance', sums.net, sums.net < 0 ? C.out : sums.net > 0 ? C.in : C.text]].forEach(([label, v, color], i) => {
      const w = 125.5, x = X + i * (w + 10);
      doc.box(x, 78, w, 50);
      doc.text(x + 11, 95, label, { size: 8, color: C.muted });
      doc.text(x + 11, 116, signed(v), { size: 15, bold: true, color, fit: w - 22 });
    });

    card(X, 140, W, 88, 'Where your income went');
    if (!sums.inc) doc.text(X + W / 2, 190, 'No income in this period', { ...small, align: 'center' });
    else {
      const parts = [['Spent', sums.out, C.out], ['Invested', sums.inv, C.inv]];
      if (sums.net >= 0) parts.push(['Left', sums.net, C.in]);
      const shown = parts.filter((p) => p[1] > 0), total = shown.reduce((t, p) => t + p[1], 0);
      let x = X + 12;
      for (const p of shown) {
        const w = p[1] / total * (W - 24 - 2 * (shown.length - 1));
        doc.rect(x, 168, w, 16, p[2]);
        x += w + 2;
      }
      if (sums.net < 0) parts.push(['Over income', -sums.net, null]);
      parts.forEach((p, i) => {
        const px = X + 12 + i * 170;
        if (p[2]) doc.rect(px, 197, 6, 6, p[2]);
        doc.text(px + (p[2] ? 10 : 0), 202.5, `${p[0]}  ${pct(p[1], sums.inc)}`, small);
        doc.text(px, 217, money.format(p[1]), { size: 11, bold: true });
      });
    }

    const pace = getPace(spent, r);
    const prevName = r.prevName.replace('last', 'previous');
    card(X, 240, W, 196, `Spending vs ${prevName}`);
    key(R - 12, 258, [['This period', C.out], ['Previous', C.muted]]);
    const lead = doc.text(X + 12, 278, money.format(pace.cur[pace.upTo]), { size: 13, bold: true });
    doc.text(X + 20 + lead, 278, pace.note, small);
    const noSpending = !spent.length && !pace.hasPrev;
    if (noSpending) doc.text(X + W / 2, 350, 'No expenses in this period', { ...small, align: 'center' });
    else if (r.days === 1) {
      const top = Math.max(pace.cur[1], pace.prev[1]);
      [[from, pace.cur[1], C.out], [r.back(from), pace.prev[1], C.muted]].forEach(([d, v, color], i) => {
        doc.text(X + 12, 325 + i * 36, shortDate(d), { size: 9 });
        doc.rect(X + 70, 316 + i * 36, Math.max(1, v / top * 340), 12, color);
        doc.text(R - 12, 325 + i * 36, money.format(v), { size: 9, bold: true, align: 'right' });
      });
    } else {
      const x1 = X + 48, x2 = R - 14, max = niceMax(Math.max(pace.cur[pace.upTo], pace.prev[r.days]));
      const x = (d) => x1 + (d - 1) / (r.days - 1) * (x2 - x1), y = (v) => 414 - v / max * 118;
      axis(max, y, x1, x2);
      paceTicks(r).forEach(([d, label]) => doc.text(x(d), 427, label, { ...small, align: d === 1 ? 'left' : d === r.days ? 'right' : 'center' }));
      // Flat stretches need only their two ends
      const points = (arr, end) => arr.map((v, d) => [d, v]).filter(([d, v]) => d >= 1 && d <= end && (d === 1 || d === end || v !== arr[d - 1] || v !== arr[d + 1])).map(([d, v]) => [x(d), y(v)]);
      if (pace.hasPrev) doc.path(points(pace.prev, r.days), C.muted, 1);
      if (pace.upTo) {
        const cur = points(pace.cur, pace.upTo), [ex, ey] = cur[cur.length - 1];
        doc.path(cur.length > 1 ? cur : [cur[0], cur[0]], C.out, 1.8);
        doc.path([[ex, ey], [ex, ey]], C.out, 6);
      }
    }

    const cw = 261, cy = 448, ch = 296;
    card(X, cy, cw, ch, 'Expenses by category');
    const cats = categoryTotals(spent);
    if (!cats.length) doc.text(X + cw / 2, cy + 150, 'No expenses in this period', { ...small, align: 'center' });
    const rows = cats.length > 9 ? [...cats.slice(0, 8), { name: `${cats.length - 8} others`, total: cats.slice(8).reduce((t, c) => t + c.total, 0) }] : cats;
    const catTop = Math.max(...rows.map((c) => c.total));
    rows.forEach((c, i) => {
      const y = cy + 40 + i * 28.5;
      const w = doc.text(X + cw - 12, y, `${money.format(c.total)}  ${pct(c.total, sums.out)}`, { size: 8, bold: true, align: 'right' });
      doc.text(X + 12, y, pdfWrap(c.name, 8, false, cw - 34 - w)[0], { size: 8 });
      doc.rect(X + 12, y + 4, Math.max(1, c.total / catTop * (cw - 24)), 7, C.out);
    });

    const bx = X + cw + 10;
    card(bx, cy, cw, ch, r.days === 1 ? 'Day totals' : `By ${unit}`);
    key(R - 12, cy + 18, [['Income', C.in], ['Expenses', C.out], ['Invested', C.inv]]);
    const barTop = Math.max(...buckets.flatMap((b) => [b.inc, b.out, b.inv]));
    if (!barTop) doc.text(bx + cw / 2, cy + 150, 'No transactions in this period', { ...small, align: 'center' });
    else {
      const x1 = bx + 44, x2 = R - 12, max = niceMax(barTop), gw = (x2 - x1) / buckets.length;
      const bw = Math.min(16, gw * .8 / 3 - 1), y = (v) => cy + ch - 28 - v / max * (ch - 72);
      axis(max, y, x1, x2);
      buckets.forEach((b, i) => {
        const x0 = x1 + gw * i + (gw - bw * 3 - 2) / 2;
        [[b.inc, C.in], [b.out, C.out], [b.inv, C.inv]].forEach(([v, color], j) => { if (v) doc.rect(x0 + j * (bw + 1), y(v), bw, y(0) - y(v), color); });
        doc.text(x1 + gw * (i + .5), cy + ch - 15, unit === 'month' && gw < 22 ? b.label[0] : b.label, { ...small, align: 'center', fit: gw });
      });
    }

    // Next pages: tables. A table that does not fit goes on in the next page with its headings
    let y = 0;
    const nextPage = () => { doc.page(); y = 48; };
    const table = (title, cols, body, total) => {
      const heads = (more) => {
        doc.text(X, y + 10, title + (more ? ' (continued)' : ''), { size: 11, bold: true });
        y += 20;
        doc.rect(X, y, W, 18, C.soft);
        let x = X;
        for (const c of cols) { doc.text(c.right ? x + c.w - 8 : x + 8, y + 12, c.label, { size: 7.5, bold: true, color: C.muted, align: c.right ? 'right' : 'left' }); x += c.w; }
        y += 18;
      };
      if (y + 80 > 744) nextPage();
      heads(false);
      const row = (values, isTotal) => {
        const cells = values.map((v) => typeof v === 'string' ? { t: v } : v);
        const lines = cells.map((c, i) => pdfWrap(c.t, 8.5, isTotal || !!c.bold, cols[i].w - 16));
        const h = Math.max(...lines.map((l) => l.length)) * 11 + 7;
        if (y + h > 744) { nextPage(); heads(true); }
        let x = X;
        lines.forEach((l, i) => {
          l.forEach((s, j) => doc.text(cols[i].right ? x + cols[i].w - 8 : x + 8, y + 12 + j * 11, s, { size: 8.5, bold: isTotal || !!cells[i].bold, color: cells[i].color || C.text, align: cols[i].right ? 'right' : 'left', fit: cols[i].w - 12 }));
          x += cols[i].w;
        });
        y += h;
        doc.path([[X, y], [R, y]], isTotal ? C.text : C.line, .6);
      };
      body.forEach((cells) => row(cells, false));
      if (total) row(total, true);
      y += 24;
    };

    nextPage();
    const amount = (v, color) => ({ t: money.format(v), color: v ? color : C.muted });
    const totalsRow = (s) => [amount(s.inc, C.in), amount(s.out, C.out), amount(s.inv, C.inv), { t: signed(s.net), color: s.net < 0 ? C.out : C.text, bold: true }];
    if (r.days > 1) {
      table(`Summary by ${unit}`, [{ label: 'Period', w: 172 }, ...['Income', 'Expenses', 'Invested', 'Balance'].map((label) => ({ label, w: 90, right: true }))],
        buckets.map((b) => [b.name, ...totalsRow(b)]), ['Total', ...totalsRow(sums)]);
    }
    for (const type of ['in', 'out', 'inv']) {
      const mine = list.filter((e) => e.type === type);
      if (!mine.length) continue;
      const sum = mine.reduce((t, e) => t + e.amount, 0), color = C[type];
      table({ in: 'Income by category', out: 'Expenses by category', inv: 'Investments by category' }[type],
        [{ label: 'Category', w: 252 }, { label: 'Transactions', w: 100, right: true }, { label: 'Share', w: 70, right: true }, { label: 'Total', w: 110, right: true }],
        categoryTotals(mine).map((c) => [c.name, String(c.count), pct(c.total, sum), { t: money.format(c.total), color }]),
        ['Total', String(mine.length), '100%', { t: money.format(sum), color }]);
    }
    table('All transactions', [{ label: 'Date', w: 82 }, { label: 'Type', w: 78 }, { label: 'Category', w: 130 }, { label: 'Comment', w: 148 }, { label: 'Amount', w: 94, right: true }],
      list.map((e) => { const d = parseKey(e.date); return [spanText(d, d), { t: TYPES[e.type].name, color: C[e.type] }, catKey(e.cat) || '-', e.note || '-', { t: money.format(e.amount), color: C[e.type], bold: true }]; }));

    const today = new Date();
    doc.pages.forEach((_, i) => {
      doc.on(i);
      doc.text(X, 768, `Created ${spanText(today, today)}`, small);
      doc.text(R, 768, `Page ${i + 1} of ${doc.pages.length}`, { ...small, align: 'right' });
    });
    return doc.blob(`Finanzeee report ${fromKey} to ${toKey}`);
  }

  const pdfDates = () => [$('pdfFrom').value, $('pdfTo').value].sort();
  function checkPdfDates() {
    const [a, b] = pdfDates();
    const valid = [a, b].every((k) => /^20\d\d-/.test(k));
    const count = valid ? between(parseKey(a), parseKey(b)).length : 0;
    $('pdfInfo').textContent = !valid ? 'Choose both dates' : !count ? 'No transactions on these dates' : `${count} ${count === 1 ? 'transaction' : 'transactions'}`;
    $('pdfCreate').disabled = !count;
  }
  function openPdfDialog() {
    const t = new Date(), current = viewY === t.getFullYear() && viewM === t.getMonth();
    $('pdfFrom').value = keyOf(new Date(viewY, viewM, 1));
    $('pdfTo').value = keyOf(current ? t : new Date(viewY, viewM + 1, 0));
    checkPdfDates();
    $('pdfDialog').showModal();
  }
  async function exportPdf(ev) {
    ev.preventDefault();
    const [a, b] = pdfDates();
    let file;
    try { file = new File([buildReport(a, b)], `finanzeee-report-${a}-to-${b}.pdf`, { type: 'application/pdf' }); }
    catch (err) { console.error(err); $('pdfInfo').textContent = 'Could not create the PDF'; return; }
    // Phones: the share sheet offers save, print or send. Computers: a normal download
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); $('pdfDialog').close(); return; }
      catch (err) { if (err.name === 'AbortError') return; }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    $('pdfDialog').close();
    toast('PDF created');
  }

  // ---------- Theme ----------
  function setTheme(theme) {
    const light = theme === 'light';
    if (light) document.documentElement.dataset.theme = 'light';
    else delete document.documentElement.dataset.theme;
    $('themeBtn').setAttribute('aria-pressed', String(!light));
    document.querySelector('meta[name="theme-color"]').content = light ? '#F2F3F6' : '#05080B';
  }
  setTheme(document.documentElement.dataset.theme);
  $('themeBtn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try { localStorage.setItem('finanzeee.theme', next); } catch {}
  });

  // ---------- Events ----------
  const refit = () => { fitTotals(); fitHome(); };
  window.addEventListener('resize', refit);
  if (document.fonts) document.fonts.ready.then(refit);
  // iPhones ignore the no-zoom setting of the page, so the pinch is stopped here
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  $('prev').addEventListener('click', () => shiftMonth(-1));
  $('next').addEventListener('click', () => shiftMonth(1));
  $('today').addEventListener('click', () => { const d = new Date(); viewY = d.getFullYear(); viewM = d.getMonth(); render(); });
  $('closeSheet').addEventListener('click', closeDay);
  $('overlay').addEventListener('click', closeDay);
  $('entryForm').addEventListener('submit', onSubmit);
  $('cancelEdit').addEventListener('click', resetForm);
  Object.values(TYPES).forEach((t) => $(t.radio).addEventListener('change', renderPicks));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || $('sheet').hidden) return;
    if (pickers.some((p) => p.open)) closePicks(); else closeDay();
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
  $('pdfBtn').addEventListener('click', () => { menuList.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); openPdfDialog(); });
  $('pdfForm').addEventListener('submit', exportPdf);
  $('pdfCancel').addEventListener('click', () => $('pdfDialog').close());
  ['pdfFrom', 'pdfTo'].forEach((id) => $(id).addEventListener('change', checkPdfDates));
  $('exportBtn').addEventListener('click', () => { menuList.hidden = true; exportData(); });
  $('importInput').addEventListener('change', (e) => {
    menuList.hidden = true;
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = '';
  });

  $('profileBtn').addEventListener('click', () => { menuList.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); openProfiles(); });
  $('profileForm').addEventListener('submit', createProfile);
  $('profileClose').addEventListener('click', () => $('profileDialog').close());
  // Without a profile there is nowhere to save, so the question stays
  $('profileDialog').addEventListener('close', () => { if (!profile) $('profileDialog').showModal(); });
  $('exportAll').addEventListener('click', () => {
    download({ profiles: profiles.map((p) => ({ name: p.name, entries: load(p.id) })) }, 'all-profiles');
    $('profileInfo').textContent = 'All profiles downloaded';
  });
  $('importAll').addEventListener('change', (e) => {
    if (e.target.files[0]) importAll(e.target.files[0]);
    e.target.value = '';
  });

  // The same app open in another window: show here what was saved there
  function catchUp() {
    const now = () => JSON.stringify([entries, profiles]), before = now();
    if (!refresh() || now() === before) return;
    render();
    showProfile();
    if (selectedKey) renderDay();
    if ($('profileDialog').open) renderProfiles();
  }
  window.addEventListener('storage', (e) => { if (profile && (!e.key || e.key === PROFILES_KEY || e.key === profileStore(STORE_KEY, profile.id))) catchUp(); });
  document.addEventListener('visibilitychange', () => { if (profile && !document.hidden) catchUp(); });

  // What the cloud backup can use
  const allData = () => loadProfiles().map((p) => ({ name: p.name, entries: load(p.id) }));
  window.finanzeee = { profiles: allData, restore: importProfiles };

  // App instalable / offline
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  render();
  if (profile) showProfile(); else openProfiles();

  // ---------- Bottom tabs ----------
  const tabBtns = [...document.querySelectorAll('.tabs button')];
  function showTab(name) {
    hideTip();
    document.querySelector('.app').dataset.tab = name;
    tabBtns.forEach((b) => { if (b.dataset.tab === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (name === 'home') fitTotals();
    fitHome();
  }
  tabBtns.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  document.querySelectorAll('.stat-go').forEach((b) => b.addEventListener('click', () => showTab('summary')));

  // ---------- Month picker ----------
  const monthBtn = $('monthBtn'), pop = $('monthPop');
  let popY = viewY;
  const closePop = () => { pop.hidden = true; monthBtn.setAttribute('aria-expanded', 'false'); };
  function drawPop() {
    $('popYear').textContent = popY;
    $('popMonths').innerHTML = MONTHS.map((m, i) => `<button type="button" data-m="${i}" aria-label="${m} ${popY}" aria-pressed="${popY === viewY && i === viewM}">${m.slice(0, 3)}</button>`).join('');
  }
  monthBtn.addEventListener('click', () => {
    if (!pop.hidden) { closePop(); return; }
    popY = viewY; drawPop(); pop.hidden = false; monthBtn.setAttribute('aria-expanded', 'true');
  });
  $('popPrev').addEventListener('click', () => { popY--; drawPop(); });
  $('popNext').addEventListener('click', () => { popY++; drawPop(); });
  $('popMonths').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    viewY = popY; viewM = Number(b.dataset.m); closePop(); render();
  });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.month-nav')) closePop(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { closePop(); monthBtn.focus(); } });
})();

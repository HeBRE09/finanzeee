(() => {
  'use strict';

  const STORE_KEY = 'finanzeee.entries.v1';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const CATS = {
    out: ['Food', 'Housing', 'Transportation', 'Utilities', 'Health', 'Entertainment', 'Shopping', 'Subscriptions', 'Debt', 'Education', 'Other'],
    in: ['Salary', 'Business', 'Freelance', 'Gift', 'Refund', 'Investments', 'Other'],
    inv: ['Stocks', 'Funds / ETFs', 'Crypto', 'Retirement', 'Real estate', 'Business', 'Other']
  };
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

    const first = new Date(viewY, viewM, 1);
    const offset = (first.getDay() + 6) % 7; // lunes primero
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

  function fillCats(type, selected = '') {
    const sel = $('cat');
    sel.innerHTML = '<option value="">No category</option>' +
      CATS[type].map((c) => `<option${c === selected ? ' selected' : ''}>${c}</option>`).join('');
  }

  function currentType() { return Object.keys(TYPES).find((t) => $(TYPES[t].radio).checked) || 'out'; }

  function resetForm() {
    editingId = null;
    $('entryForm').reset();
    $('typeOut').checked = true;
    fillCats('out');
    $('saveBtn').textContent = 'Add';
    $('cancelEdit').hidden = true;
  }

  function startEdit(id) {
    const e = entries.find((x) => x.id === id);
    if (!e) return;
    editingId = id;
    $(TYPES[e.type].radio).checked = true;
    fillCats(e.type, catName(e.cat));
    $('amount').value = String(e.amount);
    $('note').value = e.note || '';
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
    const data = { type: currentType(), amount, cat: $('cat').value, note: $('note').value.trim() };

    if (editingId) {
      const e = entries.find((x) => x.id === editingId);
      if (e) Object.assign(e, data);
      toast('Transaction updated');
    } else {
      entries.push({ id: uid(), date: selectedKey, ...data, createdAt: Date.now() });
      toast(`${TYPES[data.type].name} added`);
    }
    save();
    const keepType = data.type;
    resetForm();
    $(TYPES[keepType].radio).checked = true;
    fillCats(keepType);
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
  $('typeOut').addEventListener('change', () => fillCats('out'));
  $('typeIn').addEventListener('change', () => fillCats('in'));
  $('typeInv').addEventListener('change', () => fillCats('inv'));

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
})();

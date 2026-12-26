(() => {
  'use strict';

  const STORE_KEY = 'finanzeee.entries.v1';
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const CATS = {
    out: ['Comida', 'Vivienda', 'Transporte', 'Servicios', 'Salud', 'Entretenimiento', 'Compras', 'Suscripciones', 'Deudas', 'Educación', 'Otros'],
    in: ['Salario', 'Negocio', 'Freelance', 'Regalo', 'Reembolso', 'Inversiones', 'Otros']
  };

  const $ = (id) => document.getElementById(id);
  const money = new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD' });
  const compact = (n) => {
    const a = Math.abs(n);
    if (a >= 1e6) return '$' + (a / 1e6).toFixed(1) + 'M';
    if (a >= 1e4) return '$' + (a / 1e3).toFixed(1) + 'k';
    return money.format(a);
  };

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
      (e.type === 'in' || e.type === 'out') && Number.isFinite(e.amount) && e.amount > 0;
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const round2 = (n) => Math.round(n * 100) / 100;

  function sumFor(list) {
    let inc = 0, out = 0;
    for (const e of list) e.type === 'in' ? inc += e.amount : out += e.amount;
    return { inc: round2(inc), out: round2(out), net: round2(inc - out) };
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
    const tNet = $('tNet');
    tNet.textContent = (monthTotals.net < 0 ? '−' : '') + money.format(Math.abs(monthTotals.net));
    tNet.className = monthTotals.net > 0 ? 'pos' : monthTotals.net < 0 ? 'neg' : '';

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

      let label = `${d.getDate()} de ${MONTHS[d.getMonth()]}`;
      let html = `<span class="num">${d.getDate()}</span>`;
      if (s.inc) { html += `<span class="line pos">+${compact(s.inc)}</span>`; label += `, ingresos ${money.format(s.inc)}`; }
      if (s.out) { html += `<span class="line neg">−${compact(s.out)}</span>`; label += `, gastos ${money.format(s.out)}`; }
      if (list.length > 1) html += `<span class="net">${list.length} movimientos</span>`;
      btn.innerHTML = html;
      btn.setAttribute('aria-label', label);
      btn.addEventListener('click', () => openDay(k, btn));
      grid.appendChild(btn);
    }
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
    $('sheetTitle').textContent = `${d.getDate()} de ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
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
      `<div><p>Ingresos</p><b class="pos">${money.format(s.inc)}</b></div>` +
      `<div><p>Gastos</p><b class="neg">${money.format(s.out)}</b></div>` +
      `<div><p>Neto</p><b class="${s.net > 0 ? 'pos' : s.net < 0 ? 'neg' : ''}">${s.net < 0 ? '−' : ''}${money.format(Math.abs(s.net))}</b></div>`;

    const ul = $('entries');
    ul.innerHTML = '';
    if (!list.length) {
      ul.innerHTML = '<li class="empty">Aún no hay movimientos este día.</li>';
      return;
    }
    for (const e of list) {
      const li = document.createElement('li');
      li.className = 'entry';
      const title = e.note || e.cat || (e.type === 'in' ? 'Ingreso' : 'Gasto');
      const sub = [e.type === 'in' ? 'Ingreso' : 'Gasto', e.note && e.cat ? e.cat : ''].filter(Boolean).join(' · ');
      li.innerHTML = `
        <span class="dot" style="background:${e.type === 'in' ? 'var(--pos)' : 'var(--neg)'}"></span>
        <div class="info"><p></p><small></small></div>
        <span class="amt ${e.type === 'in' ? 'pos' : 'neg'}">${e.type === 'in' ? '+' : '−'}${money.format(e.amount)}</span>
        <div class="acts">
          <button type="button" data-act="edit" aria-label="Editar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg></button>
          <button type="button" data-act="del" aria-label="Borrar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button>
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
    sel.innerHTML = '<option value="">Sin categoría</option>' +
      CATS[type].map((c) => `<option${c === selected ? ' selected' : ''}>${c}</option>`).join('');
  }

  function currentType() { return $('typeIn').checked ? 'in' : 'out'; }

  function resetForm() {
    editingId = null;
    $('entryForm').reset();
    $('typeOut').checked = true;
    fillCats('out');
    $('saveBtn').textContent = 'Agregar';
    $('cancelEdit').hidden = true;
  }

  function startEdit(id) {
    const e = entries.find((x) => x.id === id);
    if (!e) return;
    editingId = id;
    (e.type === 'in' ? $('typeIn') : $('typeOut')).checked = true;
    fillCats(e.type, e.cat);
    $('amount').value = String(e.amount);
    $('note').value = e.note || '';
    $('saveBtn').textContent = 'Guardar cambios';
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
    if (!(amount > 0)) { toast('Escribe un monto válido'); $('amount').focus(); return; }
    const data = { type: currentType(), amount, cat: $('cat').value, note: $('note').value.trim() };

    if (editingId) {
      const e = entries.find((x) => x.id === editingId);
      if (e) Object.assign(e, data);
      toast('Movimiento actualizado');
    } else {
      entries.push({ id: uid(), date: selectedKey, ...data, createdAt: Date.now() });
      toast(data.type === 'in' ? 'Ingreso agregado' : 'Gasto agregado');
    }
    save();
    const keepType = data.type;
    resetForm();
    (keepType === 'in' ? $('typeIn') : $('typeOut')).checked = true;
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
    toast('Movimiento borrado · toca para deshacer', () => {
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
    a.download = `finanzeee-respaldo-${keyOf(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Respaldo descargado');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const list = (Array.isArray(parsed) ? parsed : parsed.entries || []).filter(validEntry);
        if (!list.length) { toast('El archivo no tiene movimientos válidos'); return; }
        const ids = new Set(entries.map((e) => e.id));
        let added = 0;
        for (const e of list) if (!ids.has(e.id)) { entries.push(e); added++; }
        save(); render();
        toast(`${added} movimientos importados`);
      } catch { toast('No se pudo leer el archivo'); }
    };
    reader.readAsText(file);
  }

  // ---------- Events ----------
  $('prev').addEventListener('click', () => shiftMonth(-1));
  $('next').addEventListener('click', () => shiftMonth(1));
  $('today').addEventListener('click', () => { const d = new Date(); viewY = d.getFullYear(); viewM = d.getMonth(); render(); });
  $('closeSheet').addEventListener('click', closeDay);
  $('overlay').addEventListener('click', closeDay);
  $('entryForm').addEventListener('submit', onSubmit);
  $('cancelEdit').addEventListener('click', resetForm);
  $('typeOut').addEventListener('change', () => fillCats('out'));
  $('typeIn').addEventListener('change', () => fillCats('in'));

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

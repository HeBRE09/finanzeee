// Automatic backup in Supabase. The app keeps working on the device if anything here fails
(() => {
  'use strict';

  // These two are public by design: the database only gives each account its own backups
  const URL_BASE = 'https://ozgdgtenflavjyxrwfra.supabase.co';
  const PUBLIC_KEY = 'sb_publishable_xHSCKUuMcf3fokyXn9YorQ_tX1OIMAf';
  const SESSION = 'finanzeee.cloud.session', STATE = 'finanzeee.cloud.state', DIRTY = 'finanzeee.cloud.dirty', DEVICE = 'finanzeee.cloud.device';
  const KEEP = 30, WAIT = 3000, RETRY = 60000;

  const app = window.finanzeee;
  const $ = (id) => document.getElementById(id);
  if (!app || !$('cloudDialog')) return;

  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const write = (key, value) => { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); };
  // state: which account this device belongs to, if it may upload, and the last backup
  const state = () => read(STATE) || {};
  const setState = (changes) => write(STATE, { ...state(), ...changes });
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const device = () => { let id = read(DEVICE); if (!id) { id = newId(); write(DEVICE, id); } return id; };
  const countItems = (profiles) => profiles.reduce((sum, p) => sum + p.entries.length, 0);

  let problem = '', timer = null, copies = [];

  // ---------- Requests ----------
  class CloudError extends Error { constructor(message, status) { super(message); this.status = status; } }

  async function request(path, { method = 'GET', body, token, headers = {} } = {}) {
    const stop = new AbortController(), limit = setTimeout(() => stop.abort(), 20000);
    try {
      const res = await fetch(URL_BASE + path, {
        method, signal: stop.signal, cache: 'no-store',
        headers: { apikey: PUBLIC_KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: body ? JSON.stringify(body) : undefined
      });
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch {}
      if (!res.ok) throw new CloudError((data && (data.msg || data.message || data.error_description)) || `Error ${res.status}`, res.status);
      return data;
    } catch (e) {
      throw e instanceof CloudError ? e : new CloudError('No connection', 0);
    } finally { clearTimeout(limit); }
  }

  function keepSession(data) {
    const s = { access: data.access_token, refresh: data.refresh_token, until: Date.now() + data.expires_in * 1000, user: data.user.id, email: data.user.email };
    write(SESSION, s);
    return s;
  }

  let renewing = null;
  function renew(old) {
    renewing ||= (async () => {
      const now = read(SESSION);
      if (!now) throw new CloudError('Sign in again', 401);
      // Another window already renewed it
      if (now && now.refresh !== old.refresh) return now;
      try {
        return keepSession(await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: old.refresh } }));
      } catch (e) {
        if (![400, 401, 403].includes(e.status)) throw e;
        const latest = read(SESSION);
        if (latest && latest.refresh !== old.refresh) return latest;
        write(SESSION, null);
        throw new CloudError('Sign in again', 401);
      }
    })().finally(() => { renewing = null; });
    return renewing;
  }

  async function table(query, options = {}) {
    let s = read(SESSION);
    if (!s) throw new CloudError('Sign in again', 401);
    if (Date.now() > s.until - 60000) s = await renew(s);
    const send = () => request(`/rest/v1/backups?${query}`, { ...options, token: s.access });
    try { return await send(); } catch (e) {
      if (e.status !== 401) throw e;
      s = await renew(s);
      return send();
    }
  }

  const listCopies = () => table(`select=day,items,device,saved_at&order=saved_at.desc&limit=${KEEP}`);

  // ---------- Backup ----------
  let uploading = null;
  function upload(force) {
    if (uploading) return uploading.then(() => (force || read(DIRTY)) && !problem ? upload(force) : undefined);
    uploading = doUpload(force).finally(() => { uploading = null; show(); });
    show();
    return uploading;
  }

  async function doUpload(force) {
    clearTimeout(timer);
    const s = read(SESSION), mark = read(DIRTY);
    if (!s || (!force && (!mark || !state().linked))) return;
    const profiles = app.profiles(), items = countItems(profiles);
    // An empty app never takes the place of a backup with data
    if (!items) { problem = 'Nothing to back up yet'; return; }
    try {
      if (!force) {
        const [last] = await table('select=device,saved_at&order=saved_at.desc&limit=1');
        // Newer than what this device knows, and made by another one
        if (last && last.device !== device() && last.saved_at !== state().last) {
          setState({ linked: false });
          problem = 'Another device made the last backup. Open to choose';
          return;
        }
      }
      const d = new Date();
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const [saved] = await table('on_conflict=user_id,day&select=saved_at', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: { user_id: s.user, day, items, device: device(), data: { profiles } }
      });
      problem = '';
      setState({ user: s.user, linked: true, last: saved.saved_at });
      // A change made during the upload stays pending
      if (read(DIRTY) === mark) write(DIRTY, null); else schedule();
    } catch (e) {
      problem = e.status === 0 ? 'Waiting for connection' : e.status === 401 ? 'Sign in again' : 'Backup failed. It will try again';
      if (e.status !== 401) timer = setTimeout(upload, RETRY);
      return;
    }
    // Only the newest copies stay; if this fails, the next backup does it
    try {
      const [old] = await table(`select=saved_at&order=saved_at.desc&offset=${KEEP}&limit=1`);
      if (old) await table(`saved_at=lte.${encodeURIComponent(old.saved_at)}`, { method: 'DELETE' });
    } catch {}
  }

  // Restoring replaces what is here, and the next backup replaces today's copy. Both are kept first as
  // separate copies, each in a past day with no copy of its own. Returns the days used
  async function keepBefore(chosen) {
    const s = read(SESSION), list = await listCopies(), used = new Set(list.map((c) => c.day)), kept = [], d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const put = async (profiles) => {
      const free = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      let day;
      do { free.setDate(free.getDate() - 1); day = `${free.getFullYear()}-${String(free.getMonth() + 1).padStart(2, '0')}-${String(free.getDate()).padStart(2, '0')}`; } while (used.has(day));
      used.add(day);
      await table('on_conflict=user_id,day&select=saved_at', {
        method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: { user_id: s.user, day, items: countItems(profiles), device: device(), data: { profiles } }
      });
      kept.push(day);
    };
    // The database can return the fields in another order
    const same = (a, b) => { const plain = (l) => JSON.stringify(l.map((p) => [p.name, p.entries.map((e) => [e.id, e.date, e.type, e.amount, e.cat || '', e.note || ''])])); return plain(a) === plain(b); };
    const here = app.profiles();
    let inCloud = false;
    if (used.has(today)) {
      const [copy] = await table(`select=data&day=eq.${today}`);
      if (copy && copy.data && Array.isArray(copy.data.profiles)) { inCloud = same(copy.data.profiles, here); if (chosen !== today) await put(copy.data.profiles); }
    }
    if (countItems(here) && !inCloud) await put(here);
    return kept;
  }

  function schedule() { clearTimeout(timer); timer = setTimeout(upload, WAIT); }

  window.addEventListener('finanzeee:change', () => { write(DIRTY, newId()); if (read(SESSION)) { show(); schedule(); } });
  window.addEventListener('online', () => upload());
  // Leaving or coming back to the app is a good moment to send what is pending
  document.addEventListener('visibilitychange', () => { if (read(DIRTY)) upload(); });

  // ---------- Screen ----------
  const when = (iso) => {
    const d = new Date(iso), time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return `${d.toDateString() === new Date().toDateString() ? 'today' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} ${time}`;
  };

  function statusText() {
    const s = state();
    if (!read(SESSION)) return s.user ? 'Sign in again' : 'Off';
    if (uploading) return 'Saving…';
    if (problem) return problem;
    if (!s.linked) return 'Open to finish';
    if (read(DIRTY)) return 'Changes pending';
    return s.last ? `Last backup: ${when(s.last)}` : 'No backup yet';
  }

  function show() {
    const s = read(SESSION), text = statusText();
    // In the menu: a short word and a color say if the copy is safe
    const st = state(), safe = s && st.linked && !problem && !uploading && !read(DIRTY) && st.last;
    const [mode, tag] = safe ? ['ok', 'Saved'] : !s && !st.user ? ['off', 'Off'] : uploading ? ['wait', 'Saving'] : !s || problem || !st.linked ? ['warn', 'Check'] : ['wait', 'Pending'];
    $('cloudBtn').dataset.state = mode;
    $('cloudTag').textContent = tag;
    $('cloudNow').textContent = safe ? when(st.last).replace(/^t/, 'T') : mode === 'off' ? 'Not connected' : text;
    document.querySelectorAll('[data-cloud]').forEach((el) => { el.hidden = (el.dataset.cloud === 'in') !== !!s; });
    $('cloudSub').textContent = s ? `${s.email} · ${text}` : 'Sign in to save a copy of all your profiles after every change';
    $('cloudCopies').hidden = $('cloudRestore').hidden = !s || !copies.length;
    $('cloudSave').textContent = s && !state().linked && copies.length ? 'Use this device' : 'Back up now';
  }

  function drawCopies() {
    const box = $('cloudDay');
    box.innerHTML = '';
    for (const c of copies) {
      const o = document.createElement('option');
      o.value = c.day;
      o.textContent = `${when(c.saved_at)} · ${c.items} ${c.items === 1 ? 'transaction' : 'transactions'}`;
      box.appendChild(o);
    }
  }

  const info = (text) => { $('cloudInfo').textContent = text; };
  const explain = (e) => e.status === 0 ? 'No connection. Try again later' : e.status === 401 ? 'Sign in again' : `Could not finish: ${e.message}`;

  // Loads the copies and decides if this device may upload on its own
  async function check() {
    const s = read(SESSION);
    if (!s) return;
    try {
      copies = await listCopies();
      drawCopies();
      if (!state().linked) {
        if (!copies.length || copies[0].device === device()) { problem = ''; setState({ user: s.user, linked: true }); await upload(!copies.length && countItems(app.profiles()) > 0); copies = await listCopies(); drawCopies(); }
        else info('There is already a backup. Restore it, or use the data of this device');
      }
    } catch (e) { info(explain(e)); }
    show();
  }

  async function busy(button, work) {
    button.disabled = true;
    try { await work(); } catch (e) { info(explain(e)); } finally { button.disabled = false; show(); }
  }

  // While the phone's keyboard is open, the window moves up to the space that is left
  function place() {
    const v = window.visualViewport, box = $('cloudDialog');
    if (!v || !box.open) return;
    const keyboard = v.scale < 1.05 && document.documentElement.clientHeight - v.height > 80;
    const top = 'max(8px, env(safe-area-inset-top))';
    Object.assign(box.style, keyboard
      ? { top: `calc(${Math.round(v.offsetTop)}px + ${top})`, bottom: 'auto', marginTop: '0', marginBottom: '0', maxHeight: `calc(${Math.round(v.height)}px - ${top} - 8px)`, overflowY: 'auto' }
      : { top: '', bottom: '', marginTop: '', marginBottom: '', maxHeight: '', overflowY: '' });
  }
  if (window.visualViewport) ['resize', 'scroll'].forEach((t) => window.visualViewport.addEventListener(t, place));
  $('cloudDialog').addEventListener('focusin', () => [150, 400, 800].forEach((ms) => setTimeout(place, ms)));

  function open() {
    $('menuList').hidden = true;
    $('menuBtn').setAttribute('aria-expanded', 'false');
    info('');
    show();
    $('cloudDialog').showModal();
    place();
    check();
  }

  $('cloudBtn').addEventListener('click', open);
  $('profileCloud').addEventListener('click', open);
  $('cloudClose').addEventListener('click', () => $('cloudDialog').close());

  $('cloudForm').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (read(SESSION)) return;
    const email = $('cloudEmail').value.trim(), password = $('cloudPass').value;
    if (!email || !password) { info('Write your email and password'); return; }
    busy($('cloudEnter'), async () => {
      info('Signing in…');
      let s;
      try { s = keepSession(await request('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } })); } catch (e) {
        info(e.status === 400 ? 'Wrong email or password' : explain(e));
        return;
      }
      $('cloudPass').value = '';
      info('');
      problem = '';
      if (state().user !== s.user) write(STATE, { user: s.user, linked: false });
      await check();
      if (read(DIRTY)) upload();
    });
  });

  $('cloudSave').addEventListener('click', () => busy($('cloudSave'), async () => {
    if (!countItems(app.profiles())) { info('This device has no transactions to back up'); return; }
    if (!state().linked && copies.length && !confirm('Use the data of this device for the next backups? If there is a copy from today, it will be replaced.')) return;
    info('');
    await upload(true);
    if (!problem) { copies = await listCopies(); drawCopies(); info('Backup saved'); }
  }));

  $('cloudRestore').addEventListener('click', () => busy($('cloudRestore'), async () => {
    info('Downloading…');
    const [copy] = await table(`select=data&day=eq.${$('cloudDay').value}`);
    if (!copy || !copy.data || !Array.isArray(copy.data.profiles)) { info('That copy is not available'); return; }
    let kept = [];
    try { kept = await keepBefore($('cloudDay').value); } catch (e) {
      if (!confirm('The data you have now could not be saved as a separate copy. Restore anyway?')) { info(explain(e)); return; }
    }
    // The app asks before replacing, and reloads when it finishes
    const message = app.restore(copy.data.profiles);
    if (message) {
      info(message);
      for (const day of kept) await table(`day=eq.${day}`, { method: 'DELETE' }); // not needed
      return;
    }
    // The choice is made: from now on this device continues the backups
    setState({ user: read(SESSION).user, linked: true, last: copies[0].saved_at });
  }));

  $('cloudOut').addEventListener('click', () => {
    const s = read(SESSION);
    write(SESSION, null);
    write(STATE, null);
    copies = [];
    problem = '';
    clearTimeout(timer);
    info('Signed out. Your data is still on this device');
    show();
    if (s) request('/auth/v1/logout?scope=local', { method: 'POST', token: s.access }).catch(() => {});
  });

  show();
  upload();
})();

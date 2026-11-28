// Speicher: Einstellungen & Fortschritt (localStorage), Bibliothek (IndexedDB).
// Mit Konto (Tonika-Server auf dem Raspberry Pi) wird beides zusätzlich mit dem Server abgeglichen:
// Einstellungen/Fortschritt pro Schlüssel („neuester gewinnt“), die Bibliothek liegt dann ganz auf dem Server.

const PREFIX = 'nt2.';
const TS_KEY = PREFIX + '__ts';
// Abgleich-Metadaten: Server-Zeitstempel des letzten Abgleichs, Stand beim letzten Abgleich (Basis fürs Zusammenführen),
// und welche Schlüssel lokal geändert, aber noch nicht hochgeladen sind. Alles per Server-Zeit → Geräteuhren egal.
const META_KEY = PREFIX + '__sync';
const BASE_KEY = PREFIX + '__base';
const readJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const syncMeta = readJSON(META_KEY, { at: {}, dirty: {} });
syncMeta.at ||= {}; syncMeta.dirty ||= {};
const saveMeta = () => { try { localStorage.setItem(META_KEY, JSON.stringify(syncMeta)); } catch {} };
const bases = readJSON(BASE_KEY, {});
const saveBases = () => { try { localStorage.setItem(BASE_KEY, JSON.stringify(bases)); } catch {} };

// ---------- Zusammenführen zweier Stände (3-Wege, mit gemeinsamer Basis) ----------
// Zähler (XP, Treffer, Übungszeit …) werden addiert: remote + (lokal − Basis). Ohne Basis (erster Abgleich) gilt das Maximum.
const COUNTERS = new Set(['xp', 'ok', 'total', 'correct', 'n', 'err', 'goalDays']);
const MAXES = new Set(['best', 'bestStreak', 'last', 'due', 'box', 'updated']);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
export function merge3(base, local, remote, path = []) {
  if (same(local, remote)) return structuredClone(local);
  if (base !== undefined && same(local, base)) return structuredClone(remote);
  if (base !== undefined && same(remote, base)) return structuredClone(local);
  if (local === undefined) return structuredClone(remote);
  if (remote === undefined) return structuredClone(local);
  const field = path[path.length - 1];
  if (typeof local === 'number' && typeof remote === 'number') {
    const counter = COUNTERS.has(field) || (field === 'ms' && path[0] === 'stats.days');
    if (counter) return typeof base === 'number' ? Math.max(0, remote + local - base) : Math.max(local, remote);
    if (MAXES.has(field)) return Math.max(local, remote);
    return base === undefined ? remote : local;
  }
  if (Array.isArray(local) && Array.isArray(remote)) {
    // Listen von Einträgen mit Datum (z. B. Übungsdurchgänge): vereinigen
    if ([...local, ...remote].every(e => isObj(e) && 'd' in e)) {
      const map = new Map();
      for (const e of [...remote, ...local]) map.set(e.d + '|' + (e.hand ?? ''), e);
      return [...map.values()].sort((a, b) => a.d - b.d).slice(-80);
    }
    return structuredClone(base === undefined ? remote : local);
  }
  if (isObj(local) && isObj(remote)) {
    const b = isObj(base) ? base : undefined;
    const out = {};
    for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
      // gelöscht auf einer Seite, unverändert auf der anderen → gelöscht lassen
      if (!(k in local) && b && k in b && same(b[k], remote[k])) continue;
      if (!(k in remote) && b && k in b && same(b[k], local[k])) continue;
      out[k] = merge3(b ? b[k] : undefined, local[k], remote[k], [...path, k]);
    }
    return out;
  }
  // ohne gemeinsame Basis (erster Abgleich eines Geräts) gilt bei Einstellungen der Server-Stand
  return structuredClone(base === undefined ? remote : local);
}

export function load(key, def) {
  try { const v = localStorage.getItem(PREFIX + key); return v == null ? structuredClone(def) : Object.assign(Array.isArray(def) ? [] : {}, structuredClone(def), JSON.parse(v)); }
  catch { return structuredClone(def); }
}
function stamps() { try { return JSON.parse(localStorage.getItem(TS_KEY) || '{}'); } catch { return {}; } }
function stamp(key, t = Date.now()) { const s = stamps(); s[key] = t; try { localStorage.setItem(TS_KEY, JSON.stringify(s)); } catch {} }
export function save(key, value, { sync = true } = {}) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch {}
  stamp(key);
  if (sync) { syncMeta.dirty[key] = (syncMeta.dirty[key] || 0) + 1; saveMeta(); account.queueSync(key); }
}
function applyLocal(key, value) {
  const reg = registry.get(key);
  if (reg) { for (const k of Object.keys(reg.obj)) delete reg.obj[k]; Object.assign(reg.obj, structuredClone(reg.def), structuredClone(value)); }
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch {}
}
const localValue = key => { const reg = registry.get(key); return reg ? reg.obj : readJSON(PREFIX + key, null); };

// Alle reaktiven Objekte, damit der Server-Abgleich sie an Ort und Stelle aktualisieren kann
const registry = new Map();

/** Kleines reaktives Settings-Objekt mit Autosave (und Konto-Sync) */
export function persisted(key, def) {
  if (registry.has(key)) return registry.get(key).proxy;
  const obj = load(key, def);
  const proxy = new Proxy(obj, {
    set(t, k, v) { t[k] = v; save(key, t); return true; },
    deleteProperty(t, k) { delete t[k]; save(key, t); return true; }
  });
  registry.set(key, { obj, proxy, def });
  return proxy;
}

export const prefs = persisted('prefs', {
  naming: 'de',        // 'de' (H/B) | 'en'
  output: 'auto',      // 'auto' | 'browser' | 'midi'
  theme: 'auto',       // 'auto' | 'light' | 'dark'
  micSens: 6,
  volume: 0.8,
  keepAwake: true
});

/** Fortschritt pro Modus */
export const progress = persisted('progress', {});
export function bumpProgress(mode, { correct = 0, total = 0, streak } = {}) {
  const p = progress[mode] || { correct: 0, total: 0, best: 0, last: 0 };
  p.correct += correct; p.total += total; p.last = Date.now();
  if (streak != null) p.best = Math.max(p.best || 0, streak);
  progress[mode] = p;
}

// ---------- Konto (Server-API) ----------
async function api(path, opts = {}) {
  const r = await fetch('api/' + path, { credentials: 'same-origin', ...opts, headers: { ...(opts.body && !(opts.body instanceof FormData) ? { 'content-type': 'application/json' } : {}), ...(opts.headers || {}) } });
  if (!r.ok) {
    let msg = 'Fehler ' + r.status;
    try { msg = (await r.json()).error || msg; } catch {}
    const e = new Error(msg); e.status = r.status; throw e;
  }
  const ct = r.headers.get('content-type') || '';
  return ct.includes('json') ? r.json() : r.arrayBuffer();
}

const listeners = new Set();
export const account = {
  server: false,       // läuft ein Tonika-Server unter dieser Adresse?
  config: null,
  user: null,          // { username } wenn angemeldet
  syncing: false,
  _pending: new Set(), _timer: 0,
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  emit(ev) { listeners.forEach(fn => { try { fn(this, ev); } catch (e) { console.error(e); } }); },

  async init() {
    try {
      const r = await fetch('api/config', { credentials: 'same-origin' });
      if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) throw 0;
      this.config = await r.json(); this.server = true;
    } catch { this.server = false; this.emit(); return; }
    try { this.user = await api('me'); await this.pull(); } catch { this.user = null; }
    this.emit();
  },
  async login(username, password) { this.user = await api('login', { method: 'POST', body: JSON.stringify({ username, password }) }); await this.pull(); this.emit(); },
  async register(username, password, code) { this.user = await api('register', { method: 'POST', body: JSON.stringify({ username, password, code }) }); await this.pull(); this.emit(); },
  async logout() { await this.flush(); try { await api('logout', { method: 'POST' }); } catch {} this.user = null; this.emit(); },
  changePassword: (old, nw) => api('password', { method: 'POST', body: JSON.stringify({ old, new: nw }) }),

  /** Server-Stand holen und mit dem lokalen zusammenführen (Zähler werden addiert, nichts geht verloren) */
  async pull() {
    if (!this.user || this._pulling) return this._pulling;
    this.syncing = true; this.emit();
    const run = (async () => {
      const remote = await api('state');
      let changed = false;
      const keys = new Set([...Object.keys(remote), ...Object.keys(syncMeta.dirty)]);
      for (const key of keys) {
        const r = remote[key];
        const dirty = !!syncMeta.dirty[key];
        const at = syncMeta.at[key] || 0;
        if (r && r.updated > at) {
          const local = localValue(key);
          // Ohne bisherigen Abgleich (oder lokal geändert) zusammenführen, sonst den Server-Stand übernehmen
          const hasLocal = local != null && localStorage.getItem(PREFIX + key) != null;
          const value = (dirty || !at) && hasLocal ? merge3(at ? bases[key] : undefined, local, r.value, [key]) : r.value;
          if (!same(value, local)) { applyLocal(key, value); changed = true; }
          syncMeta.at[key] = r.updated; bases[key] = structuredClone(r.value);
          if (!same(value, r.value)) { syncMeta.dirty[key] = (syncMeta.dirty[key] || 0) + 1; this._pending.add(key); }
          else delete syncMeta.dirty[key];
        } else if (dirty || (!r && localStorage.getItem(PREFIX + key) != null)) this._pending.add(key);
      }
      saveMeta(); saveBases();
      this.lastPull = Date.now();
      await this.flush();
      if (changed) this.emit('remote');
    })();
    this._pulling = run;
    try { await run; } finally { this._pulling = null; this.syncing = false; this.emit(); }
  },
  queueSync(key) {
    if (!this.user) return;
    this._pending.add(key);
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.flush(), 1500);
  },
  async flush() {
    clearTimeout(this._timer);
    if (!this.user) return;
    const keys = [...this._pending]; this._pending.clear();
    let conflict = false;
    for (const key of keys) {
      const value = localValue(key);
      if (value == null) continue;
      const ver = syncMeta.dirty[key];
      try {
        // nur überschreiben, wenn der Server-Stand noch der zuletzt gesehene ist – sonst erst zusammenführen
        const res = await api('state/' + encodeURIComponent(key), { method: 'PUT', body: JSON.stringify(value), headers: { 'x-base': String(syncMeta.at[key] || 0) } });
        if (res && res.updated) { syncMeta.at[key] = res.updated; bases[key] = structuredClone(value); }
        if (syncMeta.dirty[key] === ver) delete syncMeta.dirty[key];
      } catch (e) {
        if (e.status === 409) conflict = true;
        else if (e.status !== 401 && e.status !== 413) this._pending.add(key);
        if (e.status === 413) console.warn('Sync: zu groß', key);
      }
    }
    saveMeta(); saveBases();
    if (conflict) setTimeout(() => this.pull().catch(() => {}), 800);
  }
};
// Regelmäßig abgleichen: beim Zurückkehren in die App und alle paar Minuten (das Tablet bleibt oft tagelang offen)
document.addEventListener('visibilitychange', () => {
  if (!account.user) return;
  if (document.visibilityState === 'visible' && Date.now() - (account.lastPull || 0) > 20000) account.pull().catch(() => {});
  if (document.visibilityState === 'hidden' && account._pending.size) account.flush();
});
setInterval(() => { if (account.user && document.visibilityState === 'visible') account.pull().catch(() => {}); }, 4 * 60 * 1000);
addEventListener('pagehide', () => { if (account.user && account._pending.size) account.flush(); });

// ---------- IndexedDB (lokale Bibliothek ohne Konto) ----------
let dbPromise = null;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('notentrainer', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('songs', { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}
function tx(mode, fn) {
  return db().then(d => new Promise((resolve, reject) => {
    const t = d.transaction('songs', mode);
    const r = fn(t.objectStore('songs'));
    t.oncomplete = () => resolve(r && r.result);
    t.onerror = () => reject(t.error);
  }));
}
export const localLibrary = {
  all: () => tx('readonly', s => s.getAll()).then(list => (list || []).sort((a, b) => b.added - a.added)),
  get: id => tx('readonly', s => s.get(id)),
  put: song => tx('readwrite', s => s.put(song)),
  remove: id => tx('readwrite', s => s.delete(id))
};

// ---------- Server-Bibliothek ----------
const MIME = { midi: 'audio/midi', mxl: 'application/vnd.recordare.musicxml', musicxml: 'application/xml', pdf: 'application/pdf', image: 'image/*' };
const serverLibrary = {
  all: () => api('songs'),
  meta: id => api('songs/' + encodeURIComponent(id)),
  async get(id) {
    const meta = await api('songs/' + encodeURIComponent(id));
    meta.data = await api('songs/' + encodeURIComponent(id) + '/file');
    return meta;
  },
  original: id => api('songs/' + encodeURIComponent(id) + '/file?orig=1'),
  async put(song) {
    const fd = new FormData();
    const { data, ...meta } = song;
    fd.append('meta', JSON.stringify(meta));
    fd.append('file', new Blob([data], { type: MIME[song.type] || 'application/octet-stream' }), song.fileName || 'datei');
    return api('songs', { method: 'POST', body: fd });
  },
  rename: (id, title) => api('songs/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ title }) }),
  remove: id => api('songs/' + encodeURIComponent(id), { method: 'DELETE' }),
  retryOmr: id => api('songs/' + encodeURIComponent(id) + '/omr', { method: 'POST' })
};

/** Bibliothek: mit Konto auf dem Server, sonst lokal im Browser */
export const library = {
  get remote() { return !!account.user; },
  all: () => (account.user ? serverLibrary : localLibrary).all(),
  get: id => (account.user ? serverLibrary : localLibrary).get(id),
  put: song => (account.user ? serverLibrary : localLibrary).put(song),
  remove: id => (account.user ? serverLibrary : localLibrary).remove(id),
  meta: id => account.user ? serverLibrary.meta(id) : localLibrary.get(id),
  original: id => serverLibrary.original(id),
  retryOmr: id => serverLibrary.retryOmr(id),
  /** Lokale Stücke ins Konto übernehmen */
  async migrateLocal(onEach) {
    const local = await localLibrary.all();
    let n = 0;
    for (const s of local) { await serverLibrary.put(s); await localLibrary.remove(s.id); n++; onEach && onEach(n, local.length); }
    return n;
  },
  localCount: () => localLibrary.all().then(l => l.length)
};

/* core.js — utilities, capabilities, storage, SRS L1–L4, grading, calendar, AI, voice (Super TA · IELTS) */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const addMonths = (s, n) => { const d = pd(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return ymd(d); };
const dDiff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const today = () => ymd();
const fmtD = s => { if (!s) return '—'; const d = pd(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
const nid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* claude.ai trả dữ liệu đọc từ db ở dạng KHOÁ (không thêm/sửa được). Mọi chỗ đọc db đều đi qua thaw() để có bản sao sửa được. */
const thaw = x => { if (x == null || typeof x !== 'object') return x; try { return structuredClone(x); } catch (e) { return JSON.parse(JSON.stringify(x)); } };
const HAN = /[\u3400-\u9fff]/;
const isZH = s => HAN.test(s || '');
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const plain = s => String(s ?? '').replace(/\s+/g, ' ').trim();

function toast(msg, ms = 3400) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), ms);
}

/* ---------------- event bus ---------------- */
const App = {
  ev: {},
  on(n, f) { (this.ev[n] ||= []).push(f); },
  emit(n, ...a) { for (const f of this.ev[n] || []) { try { f(...a); } catch (e) { console.error(e); } } },
};

/* ---------------- capabilities ---------------- */
const Cap = {db: null, user: null, sample: null, mcp: null, tts: null, dict: null, dl: null, tried: false};
function useCap(n) {
  try { return window.claude?.use ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null); }
  catch (e) { return Promise.resolve(null); }
}
async function initCaps() {
  useCap('sample').then(x => { Cap.sample = x; App.emit('caps'); });
  useCap('mcp').then(x => { Cap.mcp = x; App.emit('caps'); });
  useCap('tts').then(x => { Cap.tts = x; App.emit('caps'); });
  useCap('dictation').then(x => { Cap.dict = x; Mic.bind(); App.emit('caps'); });
  useCap('downloads').then(x => { Cap.dl = x; App.emit('caps'); });
  const [user, db] = await Promise.all([useCap('user'), useCap('db')]);
  Cap.user = user; Cap.db = db; Cap.tried = true;
  App.emit('caps');
}

/* ---------------- storage ---------------- */
const DEFAULTS = {failMode: 'back1', reflexSec: 0, calOn: true, calLinked: '', calTime: '20:30', calDur: 10, calId: '', tz: '',
  rate: 1, appUrl: '', ieltsType: 'academic', ieltsTarget: 7, dayMin: 20};
const CHUNK_MAX = 100;
const Store = {
  uid: null, base: null, chunks: {}, pend: {}, fly: {}, known: new Set(), cards: new Map(),
  settings: {...DEFAULTS}, setExists: null, exam: {ielts: {}}, examExists: null, calmap: {}, calExists: null, eb: {}, ebExists: null,
  loaded: false, cacheOnly: true, err: null, saveErr: null, timer: null,
  get canWrite() { return !!(Cap.db && Store.base && Store.loaded); },
  path(p) { return Store.base + '/' + p; },

  async init() {
    if (!Cap.db) { Store.err = Cap.tried ? 'nodb' : null; setStatus(); return; }
    let u = null;
    try { u = Cap.user ? await Cap.user.id() : null; } catch (e) { u = null; }
    if (!u) { Store.err = 'nouser'; setStatus(); App.emit('data'); return; }
    Store.uid = u; Store.base = 'data/users/' + u;
    Store.timer = setTimeout(() => { if (!Store.loaded) { Store.err = 'slow'; setStatus(); App.emit('data'); } }, 10000);
    const fail = e => { console.warn('db', e); Store.err = e?.code || 'error'; setStatus(); App.emit('data'); };
    Cap.db.collection(Store.path('lists/chunks')).onSnapshot(snap => {
      for (const ch of snap.docChanges()) {
        if (ch.type === 'removed') delete Store.chunks[ch.doc.id];
        else { Store.chunks[ch.doc.id] = thaw(ch.doc.data())?.c || {}; Store.known.add(ch.doc.id); }
      }
      Store.cacheOnly = snap.metadata.fromCache;
      if (!snap.metadata.fromCache && !Store.loaded) { Store.loaded = true; Store.err = null; clearTimeout(Store.timer); }
      Store.rebuild(); setStatus(); App.emit('data');
    }, fail);
    const docSub = (p, fn) => Cap.db.doc(Store.path(p)).onSnapshot(s => { fn(s); App.emit('meta', p); }, e => console.warn(p, e));
    docSub('settings', s => { if (!s.metadata.fromCache) Store.setExists = s.exists; Store.settings = {...DEFAULTS, ...(thaw(s.data()) || {})}; });
    docSub('calmap', s => { if (!s.metadata.fromCache) Store.calExists = s.exists; Store.calmap = (thaw(s.data()) || {}).d || {}; });
    docSub('exam', s => { if (!s.metadata.fromCache) Store.examExists = s.exists; const d = thaw(s.data()) || {}; Store.exam = {ielts: d.ielts || {}}; });
    docSub('errbook', s => { if (!s.metadata.fromCache) Store.ebExists = s.exists; Store.eb = thaw(s.data()) || {}; });
  },

  rebuild() {
    const m = new Map();
    const put = (k, id, patch, base) => {
      const cur = m.get(id) || base || {id, _k: k};
      const c = {...cur, ...patch, id, _k: k};
      if (c.del) m.delete(id); else m.set(id, c);
    };
    for (const [k, c] of Object.entries(Store.chunks)) for (const [id, card] of Object.entries(c)) if (card && !card.del) m.set(id, {...card, id, _k: k});
    for (const layer of [Store.fly, Store.pend]) for (const [k, p] of Object.entries(layer)) for (const [id, patch] of Object.entries(p)) put(k, id, patch);
    Store.cards = m;
  },

  live() { return [...Store.cards.values()]; },
  get(id) { return Store.cards.get(id); },

  count(k) { const s = new Set(Object.keys(Store.chunks[k] || {})); for (const L of [Store.fly, Store.pend]) for (const id of Object.keys(L[k] || {})) s.add(id); return s.size; },
  pickChunk() {
    const ks = new Set([...Object.keys(Store.chunks), ...Object.keys(Store.pend), ...Object.keys(Store.fly)]);
    let best = null;
    for (const k of ks) if (Store.count(k) < CHUNK_MAX && (!best || k > best)) best = k;
    return best || ('c' + Date.now().toString(36));
  },

  patch(id, patch) {
    const c = Store.cards.get(id); if (!c) return false;
    if (!Store.canWrite) { toast('Dữ liệu chưa tải xong — chưa lưu được. Thử lại sau vài giây.'); return false; }
    const k = c._k;
    if (patch.h && patch.h.length > 24) patch.h = patch.h.slice(-24);
    Object.assign(c, patch);
    (Store.pend[k] ||= {})[id] = {...(Store.pend[k][id] || {}), ...patch};
    Store.flush(k); setStatus();
    return true;
  },
  add(list) {
    if (!Store.canWrite) { toast('Dữ liệu chưa tải xong — chưa lưu được. Thử lại sau vài giây.'); return false; }
    for (const card of list) {
      const k = Store.pickChunk();
      const c = {...card}; delete c._k;
      (Store.pend[k] ||= {})[c.id] = c;
      Store.cards.set(c.id, {...c, _k: k});
    }
    for (const k of Object.keys(Store.pend)) Store.flush(k);
    setStatus(); App.emit('data');
    return true;
  },
  remove(id) { return Store.patch(id, {del: 1}) && (Store.cards.delete(id), App.emit('data'), true); },

  async flush(k) {
    if (Store.fly[k] || !Store.pend[k] || !Cap.db) return;
    const batch = Store.pend[k]; delete Store.pend[k];
    Store.fly[k] = batch;
    const ref = Cap.db.doc(Store.path('lists/chunks/' + k));
    let ok = false, err = null;
    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      try {
        if (Store.known.has(k)) await ref.update({c: batch});
        else { await ref.set({c: batch}); Store.known.add(k); }
        ok = true;
      } catch (e) {
        err = e;
        if (e?.code === 'unavailable' && attempt === 0) { await sleep(1500 + Math.random() * 1500); continue; }
        break;
      }
    }
    delete Store.fly[k];
    if (!ok) {
      const merged = {...batch};
      for (const [id, p] of Object.entries(Store.pend[k] || {})) merged[id] = {...(merged[id] || {}), ...p};
      Store.pend[k] = merged;
      Store.saveErr = err?.code || 'error';
      toast(err?.code === 'quota_exceeded' ? 'Cơ sở dữ liệu đã đầy — xoá bớt thẻ hoặc phiên cũ trong Cài đặt.' : 'Chưa lưu được thay đổi (mạng/giới hạn). Bấm "Lưu lại" ở thanh trên.');
      setStatus(); return;
    }
    Store.saveErr = null; setStatus();
    if (Store.pend[k]) Store.flush(k);
  },
  retry() { Store.saveErr = null; for (const k of Object.keys(Store.pend)) Store.flush(k); setStatus(); },
  pendingCount() { let n = 0; for (const L of [Store.pend, Store.fly]) for (const p of Object.values(L)) n += Object.keys(p).length; return n; },

  /* small documents: one write at a time per path */
  q: {},
  serial(path, fn) { const prev = Store.q[path] || Promise.resolve(); const next = prev.catch(() => {}).then(fn); Store.q[path] = next; return next; },
  async mergeDoc(p, data, exists) {
    if (!Store.canWrite) throw {code: 'not_ready'};
    return Store.serial(p, async () => {
      const ref = Cap.db.doc(Store.path(p));
      if (exists === false) { await ref.set(data); return; }
      try { await ref.update(data); }
      catch (e) {
        if (e?.code !== 'invalid_argument') throw e;
        const s = await ref.get();
        if (s.exists) throw e;
        await ref.set(data);
      }
    });
  },
  async saveSettings(patch) {
    Store.settings = {...Store.settings, ...patch};
    App.emit('meta', 'settings');
    try { await Store.mergeDoc('settings', patch, Store.setExists); Store.setExists = true; }
    catch (e) { toast('Chưa lưu được cài đặt: ' + (e?.code || e)); }
  },
  async saveExam(patch) {
    try { await Store.mergeDoc('exam', patch, Store.examExists); Store.examExists = true; }
    catch (e) { toast('Chưa lưu được tiến độ IELTS: ' + (e?.code || e)); throw e; }
  },
  async saveSession(s) {
    if (!Store.canWrite) return false;
    const id = s.id || nid('s');
    try { await Cap.db.doc(Store.path('lists/sessions/' + id)).set({...s, id}); Sessions.add({...s, id}); return true; }
    catch (e) { toast('Chưa lưu được kết quả buổi học: ' + (e?.code || e)); return false; }
  },
};

/* sessions are read on demand (stats, history) */
const Sessions = {
  list: [], loaded: false, loading: null,
  add(s) { this.list = [s, ...this.list.filter(x => x.id !== s.id)]; App.emit('sessions'); },
  load(force) {
    if (!Store.canWrite) return Promise.resolve([]);
    if (this.loading && !force) return this.loading;
    this.loading = Cap.db.collection(Store.path('lists/sessions')).orderBy('ts', 'desc').limit(400).get()
      .then(s => { this.list = s.docs.map(d => ({...thaw(d.data()), id: d.id})); this.loaded = true; App.emit('sessions'); return this.list; })
      .catch(e => { console.warn('sessions', e); this.loading = null; return this.list; });
    return this.loading;
  },
  of(kind, skill) { return this.list.filter(s => s.kind === kind && (!skill || s.skill === skill)); },
};

/* ---------------- status bar ---------------- */
function setStatus() {
  const el = $('#status'); if (!el) return;
  let dot = '', txt = '';
  const pend = Store.pendingCount();
  if (!Cap.tried) { txt = 'Đang kết nối…'; }
  else if (!Cap.db) { txt = 'Chế độ xem thử (không lưu được) — mở app trên claude.ai'; }
  else if (Store.err === 'nouser') { txt = 'Cần đăng nhập Claude để lưu dữ liệu'; }
  else if (!Store.loaded) { txt = Store.err === 'slow' ? 'Mạng chậm — dữ liệu chưa tải xong' : 'Đang tải dữ liệu…'; }
  else if (Store.saveErr) { txt = `Chưa lưu ${pend} thay đổi · `; el.innerHTML = `<span class="dot"></span>${esc(txt)}<button class="btn sm" data-act="retrySave" style="margin-left:6px">Lưu lại</button>`; return; }
  else if (pend) { txt = 'Đang lưu…'; }
  else { dot = 'on'; txt = 'Đã lưu' + (Cal.last ? ' · Lịch ' + Cal.last.toTimeString().slice(0, 5) : ''); }
  if (Cal.busy) txt += ' · Đang đồng bộ lịch…';
  el.innerHTML = `<span class="dot ${dot}"></span>${esc(txt)}`;
}

/* ---------------- SRS: L1 +3d · L2 +7d · L3 +21d · L4 +2 tháng · qua L4 = Thuộc ---------------- */
const SRS = {
  gap(st, from) { return st >= 4 ? addMonths(from, 2) : addDays(from, [0, 3, 7, 21][st] || 3); },
  isDue(c, t = today()) { return !!(c.rd || (c.st >= 1 && c.st <= 4 && c.due && c.due <= t)); },
  learn(c, t = today()) { return {st: 1, due: SRS.gap(1, t), ld: t, rd: 0, h: [...(c.h || []), [t, 0, 1]]}; },
  pass(c, t = today()) {
    const h = [...(c.h || [])];
    if (c.rd) {
      const st = Store.settings.failMode === 'back1' ? Math.max(1, (c.fs || 1) - 1) : 1;
      h.push([t, 'R', 1]);
      return {st, due: SRS.gap(st, t), rd: 0, h};
    }
    h.push([t, c.st, 1]);
    if (c.st >= 4) return {st: 5, due: '', md: t, h};
    return {st: c.st + 1, due: SRS.gap(c.st + 1, t), h};
  },
  fail(c, t = today()) {
    const h = [...(c.h || []), [t, c.rd ? 'R' : c.st, 0]];
    return {rd: 1, fs: c.rd ? (c.fs || c.st) : c.st, lp: (c.lp || 0) + (c.rd ? 0 : 1), due: t, h};
  },
  /* what happens to a failed item once it has been redone correctly, in words (follows Cài đặt › Khi trượt) */
  after(c) {
    if (Store.settings.failMode !== 'back1') return 'quay về L1';
    const fs = c ? (c.fs || c.st || 0) : 0;
    return fs >= 1 && fs <= 4 ? `lùi 1 bậc (về ${LV_NAME[Math.max(1, fs - 1)]})` : 'lùi 1 bậc';
  },
  label(c) { return c.rd ? 'Ôn lại' : LV_NAME[c.st || 0]; },
  cls(c) { return c.rd ? 'lv lvF' : 'lv lv' + (c.st || 0); },
};

/* ---------------- text normaliser (duplicate check) ---------------- */
const CLS = {
  PUNCT: new Set('!"#$%&()*+,-./:;<=>?@[\\]^_`{|}~，。！？；：、“”‘’…·—–（）【】「」《》〈〉'),
  clean(s) {
    s = String(s || '').toLowerCase().replace(/['’‘]/g, '');
    let o = ''; for (const ch of s) o += this.PUNCT.has(ch) ? ' ' : ch;
    return o.replace(/\s+/g, ' ').trim();
  },
};
const SIT = Object.fromEntries(SITS.map(s => [s[0], {c: s[0], t: s[1], n: s[2], d: s[3], ge: s[4], gz: s[5]}]));
const sitName = c => SIT[c] ? `${TOPICS[SIT[c].t]} · ${SIT[c].n}` : String(c || '—');
const topicOf = c => SIT[c]?.t ?? 99;

/* ---------------- grading of one card answer ---------------- */
const Grade = {
  CONTR: [[/\bwon't\b/g, 'will not'], [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bshan't\b/g, 'shall not'], [/n't\b/g, ' not'], [/'m\b/g, ' am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'], [/'s\b/g, ' is']],
  deacc(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'); },
  en(s, target) {
    s = this.deacc(String(s || '').toLowerCase()).replace(/[’‘`´]/g, "'");
    if (target) s = s.replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' ');
    s = s.replace(/…|\.\.\./g, ' ');
    for (const [re, r] of this.CONTR) s = s.replace(re, r);
    s = s.replace(/[^a-z0-9/\s]/g, ' ');
    return s.split(/\s+/).filter(Boolean).map(w => w.includes('/') ? w.split('/').filter(Boolean) : w).filter(w => w.length);
  },
  zh(s, target) {
    s = String(s || '');
    if (target) s = s.replace(/\[[^\]]*\]|\([^)]*\)|（[^）]*）/g, '');
    return [...s].filter(ch => HAN.test(ch));
  },
  py(s) { return [...this.deacc(String(s || '').toLowerCase()).replace(/ü/g, 'v').replace(/[^a-z]/g, '')]; },
  lev(a, b) {
    if (a === b) return 0; const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({length: n + 1}, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  },
  near(t, a) {
    if (Array.isArray(t)) return t.some(x => Grade.near(x, a));
    if (t === a) return true;
    return t.length >= 5 && a.length >= 4 && 1 - Grade.lev(t, a) / Math.max(t.length, a.length) >= 0.85;
  },
  lcs(a, b, eq) {
    const n = a.length, m = b.length, hit = new Array(n).fill(false);
    if (!n || !m) return {len: 0, hit};
    const dp = Array.from({length: n + 1}, () => new Uint16Array(m + 1));
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) dp[i][j] = eq(a[i - 1], b[j - 1]) ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    let i = n, j = m;
    while (i && j) { if (eq(a[i - 1], b[j - 1]) && dp[i][j] === dp[i - 1][j - 1] + 1) { hit[i - 1] = true; i--; j--; } else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--; }
    return {len: dp[n][m], hit};
  },
  variants(c) {
    const x = c.x || '';
    const parts = x.split(/\s+\/\s+/);
    if (parts.length < 2) return [x];
    const vp = (c.v || '').split(/\s+\/\s+/);
    const full = x.replace(/\s+\/\s+/g, ' ');
    return vp.length === parts.length ? [full] : [full, ...parts];
  },
  /* returns {score 0..1, need, pass, near, diff (html), mode} */
  check(c, answer) {
    const zh = (c.l === 'ZH') || isZH(c.x);
    let best = null;
    for (const v of this.variants(c)) {
      let tt, aa, eq, mode;
      if (zh) {
        tt = this.zh(v, true);
        if (isZH(answer) || !c.p) { aa = this.zh(answer); eq = (a, b) => a === b; mode = 'zh'; }
        else { tt = this.py(c.p); aa = this.py(answer); eq = (a, b) => a === b; mode = 'py'; }
      } else { tt = this.en(v, true); aa = this.en(answer).flat(); eq = (t, a) => Grade.near(t, a); mode = 'en'; }
      if (!tt.length) continue;
      const r = this.lcs(tt, aa, eq);
      const score = r.len / tt.length;
      if (!best || score > best.score) best = {score, hit: r.hit, tt, mode};
    }
    if (!best) return {score: 0, need: 1, pass: false, near: false, diff: '', mode: 'none'};
    const need = best.tt.length <= 2 ? 1 : 0.85;
    const diff = best.mode === 'py' ? '' : best.tt.map((t, i) => `<span class="${best.hit[i] ? 'm' : 'x'}">${esc(Array.isArray(t) ? t.join('/') : t)}</span>`).join(best.mode === 'zh' ? '' : ' ');
    return {score: best.score, need, pass: best.score >= need, near: !(best.score >= need) && best.score >= 0.55, diff, mode: best.mode};
  },
};

/* kind of drill per card: lỗi → nói/viết lại cho đúng; từ của Listening → nghe rồi viết đúng chính tả; còn lại → nói từ nghĩa */
function cardKind(c) {
  if (/❌/.test(c.v || '')) return 'fix';
  if (c.t === 1 && Voice.can()) return 'listen';
  return 'say';
}
function wrongPart(c) { const m = String(c.v || '').match(/❌\s*(.*?)\s*→/); return m ? m[1] : ''; }
function fixReason(c) { const m = String(c.v || '').split('·'); return m.length > 1 ? m.slice(1).join('·').trim() : ''; }

/* ---------------- AI (Claude via sample) ---------------- */
const AI = {
  off: false,
  ok() { return !!Cap.sample && !this.off; },
  async json(prompt, o = {}) {
    if (!Cap.sample) throw {code: 'unavailable'};
    try { return await Cap.sample.json(prompt, o); }
    catch (e) {
      if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(e?.code)) this.off = true;
      throw e;
    }
  },
  async text(prompt, o = {}) { if (!Cap.sample) throw {code: 'unavailable'}; return Cap.sample(prompt, o); },
  msg(e) {
    const m = {not_granted: 'Bạn chưa cho phép app dùng Claude (bật lại trong menu Quyền của artifact).', sampling_disabled: 'Tài khoản này chưa dùng được Claude trong app.',
      rate_limited: 'Đang chạm giới hạn lượt dùng Claude — thử lại sau ít phút.', invalid_json: 'AI trả lời sai định dạng — bấm thử lại.',
      refused: 'AI từ chối yêu cầu này — đổi nội dung rồi thử lại.', session_expired: 'Phiên đăng nhập hết hạn — đăng nhập lại claude.ai.',
      unavailable: 'Chưa có AI trong chế độ xem này (mở app trên claude.ai).', cancelled: 'Đã dừng.', upstream_error: 'Lỗi kết nối tạm thời — bấm thử lại.',
      empty_completion: 'AI không trả lời — thử lại với yêu cầu ngắn hơn.', prompt_too_large: 'Nội dung quá dài — rút gọn rồi thử lại.'};
    return m[e?.code] || ('Lỗi AI: ' + (e?.code || e?.message || String(e)));
  },
  /* strict judge for one card */
  async judge(c, answer, kind) {
    const lang = c.l === 'ZH' ? 'tiếng Trung' : 'tiếng Anh';
    const task = kind === 'fix' ? `nói lại câu sai "${wrongPart(c)}" cho đúng` : kind === 'use' ? `đặt 1 câu ${lang} đúng, dùng cấu trúc "${c.x}"` : kind === 'listen' ? `nghe và viết lại đúng "${c.x}"` : `nói được cụm/câu ${lang} có nghĩa "${c.v}"`;
    const p = `Bạn là giám khảo chấm thẻ ôn từ vựng/lỗi sai IELTS (${lang}) cho người Việt, chấm NGHIÊM.
Thẻ mục tiêu: "${c.x}"${c.p ? ` (pinyin: ${c.p})` : ''}. Nghĩa / ngữ cảnh: "${c.v}".
Nhiệm vụ của người học: ${task}.
Người học trả lời (có thể có lỗi do nhận dạng giọng nói như từ đồng âm): "${answer}"
ĐẠT chỉ khi câu trả lời dùng đúng cụm/cấu trúc mục tiêu (cho phép chia thì, đổi chủ ngữ, tự điền nội dung vào chỗ trong ngoặc vuông) và đúng nghĩa. KHÔNG ĐẠT nếu thay bằng cách nói khác không chứa cụm mục tiêu, thiếu phần cốt lõi, sai nghĩa, hoặc sai ngữ pháp làm hỏng câu.
Chỉ trả về JSON: {"pass": true hoặc false, "score": 0-100, "reason": "lý do ≤ 20 từ tiếng Việt", "better": "câu đúng/tự nhiên hơn, hoặc chuỗi rỗng"}`;
    const r = await this.json(p, {modelTier: 'quick', cache: false});
    return {pass: r?.pass === true && (r.score ?? 70) >= 60, score: Number(r?.score) || 0, reason: String(r?.reason || ''), better: String(r?.better || '')};
  },
};

/* ---------------- voice: text-to-speech + dictation ---------------- */
const Voice = {
  off: false,
  can() { return !!(Cap.tts && !this.off) || !!window.speechSynthesis; },
  tag(lang) { return lang === 'zh' ? 'zh-CN' : 'en'; },
  async say(text, lang = 'en', voice) {
    text = String(text || '').slice(0, 2000); if (!text) return false;
    if (Cap.tts && !this.off) {
      try { await Cap.tts.speak(text, {language: this.tag(lang), rate: Store.settings.rate || 1, ...(voice ? {voice} : {})}); return true; }
      catch (e) {
        if (e?.code === 'not_granted') { this.off = true; toast('Đọc to đã bị tắt cho app này (bật lại trong menu Quyền).'); return false; }
        if (e?.code === 'stopped' || e?.code === 'busy' || e?.code === 'no_gesture') return false;
      }
    }
    return this.browser(text, lang);
  },
  async lines(lines, lang) {
    lines = lines.filter(l => l.text).map(l => ({text: String(l.text).slice(0, 2000), voice: l.voice, language: this.tag(lang)}));
    if (Cap.tts && !this.off) {
      try { await Cap.tts.speak(lines.slice(0, 100), {rate: Store.settings.rate || 1}); return true; }
      catch (e) { if (e?.code === 'not_granted') { this.off = true; return false; } if (e?.code === 'stopped') return false; }
    }
    for (const l of lines) { if (!(await this.browser(l.text, lang))) return false; }
    return true;
  },
  browser(text, lang) {
    const ss = window.speechSynthesis; if (!ss) return Promise.resolve(false);
    return new Promise(res => {
      try {
        ss.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === 'zh' ? 'zh-CN' : 'en-US';
        const v = ss.getVoices().find(x => (x.lang || '').toLowerCase().startsWith(lang === 'zh' ? 'zh' : 'en'));
        if (v) u.voice = v;
        u.rate = Store.settings.rate || 1;
        u.onend = () => res(true); u.onerror = () => res(false);
        ss.speak(u);
      } catch (e) { res(false); }
    });
  },
  stop() { try { Cap.tts?.stop()?.catch?.(() => {}); } catch (e) {} try { window.speechSynthesis?.cancel(); } catch (e) {} },
};
const Mic = {
  cur: null, state: 'idle', noZh: false, bound: false,
  bind() {
    if (!Cap.dict || this.bound) return; this.bound = true;
    Cap.dict.onFinal(({text}) => {
      const el = this.cur?.el; if (!el || !text) return;
      el.value = el.value ? el.value + text : text.replace(/^\s+/, '');
      el.dispatchEvent(new Event('input', {bubbles: true}));
      if (this.cur?.hint) this.cur.hint.textContent = '';
    });
    Cap.dict.onPartial(({text}) => { if (this.cur?.hint) this.cur.hint.textContent = text ? '… ' + text : ''; });
    Cap.dict.onState(({state, reason}) => {
      this.state = state;
      for (const b of $$('.mic')) b.classList.toggle('live', state !== 'idle' && b === this.cur?.btn);
      if (state === 'idle' && reason && !['stopped', 'viewer_stopped', 'hidden'].includes(reason)) toast(this.why(reason));
    });
  },
  why(r) {
    return {not_granted: 'Micro bị chặn cho app này — bật lại trong menu Quyền, hoặc gõ phím.', dismissed: 'Bạn chưa trả lời câu hỏi cho phép micro.',
      unavailable: 'Micro chưa hỗ trợ ngôn ngữ này ở đây — gõ phím (hoặc micro của bàn phím điện thoại).', rate_limited: 'Micro đang bận — thử lại sau giây lát.',
      upstream_error: 'Micro/dịch vụ nhận giọng lỗi — thử lại.', time_limit: 'Đã hết 60 phút nghe liên tục.', no_gesture: 'Bấm lại nút micro.'}[r] || ('Micro: ' + r);
  },
  /* must run synchronously inside a click handler */
  toggle(btn, el, lang) {
    if (!Cap.dict) { toast('Micro trong app có trên Chrome/Edge máy tính và app Claude desktop. Trên điện thoại: bấm micro của bàn phím để nói.', 5200); el?.focus(); return; }
    if (Cap.dict.active() && this.cur?.btn === btn) { Cap.dict.stop().catch(() => {}); return; }
    this.cur = {btn, el, hint: btn.closest('.ansbox, .speakbox')?.parentElement?.querySelector('.hint') || null};
    const opt = lang === 'zh' && !this.noZh ? {language: 'zh'} : lang === 'en' ? {language: 'en'} : undefined;
    Cap.dict.start(opt).catch(e => {
      if (e?.code === 'unavailable' && lang === 'zh') { this.noZh = true; toast('Micro chưa nhận tiếng Trung ở đây — dùng bộ gõ pinyin hoặc micro bàn phím.', 5200); }
      else if (e?.code !== 'stopped') toast(this.why(e?.code));
    });
  },
  stop() { try { if (Cap.dict?.active()) return Cap.dict.stop(); } catch (e) {} return Promise.resolve(); },
};
const ICON = {
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>',
};
function micBtn(target, lang) { return `<button type="button" class="mic" data-act="mic" data-target="${esc(target)}" data-lang="${esc(lang || '')}" aria-label="Nói bằng micro">${ICON.mic}</button>`; }
function playBtn(text, lang, label = 'Nghe') { return `<button type="button" class="btn ghost sm" data-act="say" data-text="${esc(text)}" data-lang="${esc(lang)}">${ICON.play}${esc(label)}</button>`; }

/* ---------------- Google Calendar: one digest event per review day ---------------- */
const CAL = 'Google Calendar';
const Cal = {
  busy: false, last: null, err: null,
  tz() { return Store.settings.tz || (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'Asia/Ho_Chi_Minh'; },
  calId() { return Store.settings.calId || undefined; },
  idOf(r) {
    const tryObj = o => o && typeof o === 'object' ? (o.id || o.eventId || o.event?.id || null) : null;
    let id = tryObj(r?.structuredContent) || tryObj(r?.payload);
    if (!id) for (const b of r?.content || []) { if (b.type === 'text') { try { id = tryObj(JSON.parse(b.text)); } catch (e) {} if (id) break; } }
    if (!id && typeof r?.payload === 'string') { const m = r.payload.match(/"id"\s*:\s*"([^"]+)"/); if (m) id = m[1]; }
    return id;
  },
  build(d, items, redo) {
    const by = [0, 0, 0, 0, 0], rdN = items.filter(c => c.rd).length;
    for (const c of items) if (!c.rd) by[c.st]++;
    const parts = [1, 2, 3, 4].filter(i => by[i]).map(i => `L${i} ${by[i]}`);
    if (rdN) parts.unshift(`ôn lại ${rdN}`);
    const summary = items.length ? `IELTS · Ôn ${items.length} thẻ (${parts.join(' · ')})${redo ? ' + ' + redo.list.map(r => r.s).join(' + ') : ''}` : 'IELTS · ' + (redo?.list || []).map(r => r.s).join(' + ');
    const lines = [];
    if (redo) for (const r of redo.list) lines.push(`BẮT BUỘC: ${r.n} — ${r.v}, cần ${r.T}. Làm ngay được, không giới hạn số lần.`, ...(r.focus || []).slice(0, 3).map(f => '  · ' + f));
    const groups = [['Ôn lại (đã trượt)', items.filter(c => c.rd)], ...[1, 2, 3, 4].map(i => [`L${i} — ${LV_HINT[i]}`, items.filter(c => !c.rd && c.st === i)])];
    let n = 0;
    for (const [title, arr] of groups) {
      if (!arr.length) continue;
      lines.push('', title + ':');
      for (const c of arr) { if (n++ >= 80) break; lines.push(`• ${plain(c.x).slice(0, 90)} — ${plain(c.v).slice(0, 70)} ${TOPICS[c.t] && c.t < 99 ? '[' + TOPICS[c.t] + ']' : ''}`.replace(/</g, '‹').replace(/>/g, '›')); }
    }
    if (items.length > 80) lines.push(`… và ${items.length - 80} thẻ khác`);
    if (items.length) lines.push('', `Quy tắc: trượt bất kỳ L nào → phải ôn lại ngay đến khi đúng, rồi ${SRS.after()}. Qua L4 mới tính là thuộc.`);
    if (Store.settings.appUrl) lines.push('Mở app: ' + Store.settings.appUrl);
    const [hh, mm] = (Store.settings.calTime || '20:30').split(':').map(Number);
    const end = new Date(2000, 0, 1, hh, mm + (Number(Store.settings.calDur) || 10));
    const endD = end.getDate() > 1 ? addDays(d, 1) : d;
    return {summary, description: lines.join('\n').trim(), startTime: `${d}T${pad(hh)}:${pad(mm)}:00`, endTime: `${endD}T${pad(end.getHours())}:${pad(end.getMinutes())}:00`, timeZone: this.tz()};
  },
  wanted() {
    const t = today(), want = {};
    const put = c => { if (!(c.rd || (c.st >= 1 && c.st <= 4 && c.due))) return; const d = (!c.due || c.due < t) ? t : c.due; (want[d] ||= []).push(c); };
    for (const c of Store.cards.values()) put(c);
    return want;
  },
  /* việc bắt buộc làm được ngay hôm nay: sửa lỗi lặp (sổ lỗi) + học bù/kiểm tra lại unit chưa đạt */
  redo() {
    if (typeof Course === 'undefined') return null;
    const list = [], C = Course.c();
    const due = typeof Errbook !== 'undefined' && C ? Errbook.due() : [];
    if (due.length) list.push({s: 'sửa lỗi lặp', n: `sửa lỗi lặp: ${due.map(k => ERRK[k].n).join(' + ')} (~${due.length * 3} phút)`, v: 'làm trước bài mới', T: 'sửa đúng hết câu sai của mình + 2 câu mới', focus: due.map(k => ERRK[k].n + ': ' + ERRK[k].r.split('. ')[0])});
    if (C && C.step === 3 && C.test?.tries && !C.test.pass) {
      const R = RUNGS[C.rung] || RUNGS[1], miss = Course.missText(C);
      const n = C.test.rem && !C.test.rem.done ? `học bù ~5 phút rồi kiểm tra lại Unit ${C.u}` : `kiểm tra lại Unit ${C.u} (đề mới)`;
      list.push({s: 'học bù/kiểm tra lại', n, v: `đã thử ${C.test.tries} lần`, T: 'đạt cả Ngữ pháp, Nói, Viết', focus: miss});
    }
    return list.length ? {d: today(), list} : null;
  },
  async call(tool, input) { return Cap.mcp.callTool(CAL, tool, input); },
  msg(e, pre = '') {
    return {needs_reauth: 'Google Calendar cần kết nối lại (claude.ai › Cài đặt › Connectors).', server_not_connected: 'Chưa kết nối Google Calendar (claude.ai › Cài đặt › Connectors › Google Calendar).',
      not_in_manifest: 'Bạn chưa cho phép app dùng Google Calendar.', approval_required: 'Cần bạn bấm cho phép Google Calendar.', declined: 'Bạn đã từ chối quyền Google Calendar — bấm "Liên kết Google Calendar" để thử lại.',
      blocked_by_policy: 'Công cụ lịch không khả dụng cho app này.'}[e?.code] || (pre + (e?.message || e?.code || e));
  },
  get linked() { return !!(Cap.mcp && Store.settings.calLinked); },
  /* explicit link: one read-only call asks for permission and proves the connector works, then turns auto-sync on */
  async link() {
    if (!Cap.mcp) { toast('Google Calendar chỉ chạy khi mở app trong claude.ai (đã đăng nhập).', 5200); return false; }
    if (!Store.canWrite) { toast('Đang tải dữ liệu, thử lại sau vài giây.'); return false; }
    this.busy = true; setStatus();
    try { await this.call('list_calendars', {pageSize: 10}); }
    catch (e) { this.err = e; this.busy = false; setStatus(); App.emit('cal'); toast(this.msg(e, 'Chưa liên kết được: '), 5200); return false; }
    this.busy = false; this.err = null;
    await Store.saveSettings({calLinked: today(), calOn: true}).catch(() => {});
    toast('Đã liên kết Google Calendar ✓ Mỗi ngày có thẻ đến hạn (hoặc bài bắt buộc làm lại) sẽ có 1 sự kiện "IELTS · …".', 5200);
    await this.sync(false);
    App.emit('cal');
    return true;
  },
  async sync(manual) {
    if (!Cap.mcp) { if (manual) toast('Chế độ xem này chưa kết nối được Google Calendar.'); return; }
    if (!Store.settings.calOn && !manual) return;
    if (this.busy || !Store.canWrite) return;
    this.busy = true; setStatus();
    let done = 0, ok = false;
    try {
      const t = today(), want = this.wanted(), map = Store.calmap || {}, rd = this.redo();
      const dates = [...new Set([...Object.keys(want), ...(rd ? [rd.d] : []), ...Object.keys(map).filter(d => d >= t && map[d]?.id)])].sort();
      const cid = this.calId();
      for (const d of dates) {
        if (dDiff(t, d) > 200) continue;
        const items = want[d] || [], cur = map[d], redo = rd && rd.d === d ? rd : null;
        if (items.length || redo) {
          const ev = this.build(d, items, redo), sig = hash(ev.summary + '|' + ev.description + '|' + ev.startTime + ev.endTime + ev.timeZone);
          if (cur?.id && cur.sig === sig) continue;
          let id = cur?.id || null;
          if (id) {
            try { await this.call('update_event', {eventId: id, ...ev, ...(cid ? {calendarId: cid} : {})}); ok = true; }
            catch (e) { if (e?.code === 'tool_error') id = null; else throw e; }
          }
          if (!id) {
            const r = await this.call('create_event', {...ev, useDefaultReminders: true, colorId: '9', ...(cid ? {calendarId: cid} : {})});
            id = this.idOf(r); ok = true;
            if (!id) throw {code: 'no_id', message: 'Không đọc được mã sự kiện vừa tạo'};
          }
          await Store.mergeDoc('calmap', {d: {[d]: {id, sig}}}, Store.calExists); Store.calExists = true;
          Store.calmap = {...Store.calmap, [d]: {id, sig}};
          done++;
        } else if (cur?.id) {
          try { await this.call('delete_event', {eventId: cur.id, ...(cid ? {calendarId: cid} : {})}); }
          catch (e) { if (e?.code !== 'tool_error') throw e; }
          await Store.mergeDoc('calmap', {d: {[d]: null}}, Store.calExists);
          Store.calmap = {...Store.calmap, [d]: null};
          done++;
        }
        if (done >= 45) break;
        await sleep(200);
      }
      this.last = new Date(); this.err = null;
      if (ok && !Store.settings.calLinked) Store.saveSettings({calLinked: today()}).catch(() => {});
      if (manual) toast(done ? `Đã cập nhật ${done} ngày trên Google Calendar.` : 'Google Calendar đã khớp, không cần đổi gì.');
    } catch (e) {
      this.err = e;
      toast(this.msg(e, 'Đồng bộ lịch lỗi: '), 5200);
    } finally { this.busy = false; setStatus(); App.emit('cal'); }
  },
  async clearAll() {
    if (!Cap.mcp) return toast('Chưa kết nối Google Calendar.');
    const t = today(), map = Store.calmap || {}; let n = 0;
    for (const [d, v] of Object.entries(map)) {
      if (!v?.id || d < t) continue;
      try { await this.call('delete_event', {eventId: v.id, ...(this.calId() ? {calendarId: this.calId()} : {})}); } catch (e) { if (e?.code !== 'tool_error') { toast('Dừng: ' + (e?.code || e)); break; } }
      await Store.mergeDoc('calmap', {d: {[d]: null}}, Store.calExists).catch(() => {});
      n++; await sleep(200);
    }
    toast(`Đã xoá ${n} sự kiện sắp tới của app.`);
  },
  async daily() {
    if (!Cap.mcp) return toast('Chưa kết nối Google Calendar.');
    const [hh, mm] = (Store.settings.calTime || '20:30').split(':').map(Number);
    const start = new Date(); start.setHours(hh, mm + (Number(Store.settings.calDur) || 10), 0, 0);
    const d = ymd(start), s = `${d}T${pad(start.getHours())}:${pad(start.getMinutes())}:00`;
    const e = new Date(start.getTime() + Math.max(15, Number(Store.settings.dayMin) || 20) * 60000);
    try {
      const mins = Math.max(15, Number(Store.settings.dayMin) || 20);
      await this.call('create_event', {summary: `IELTS · Học tối thiểu ${mins} phút`, description: `Mở app → làm "Bài hôm nay" (1 bước của unit: Học → Luyện có hướng dẫn → Luyện tự do → Kiểm tra nhỏ → Đánh giá; 2 unit/lần có bài đo định kỳ) → ôn thẻ đến hạn. Đủ ${mins} phút rồi thì học thêm thoải mái.${Store.settings.appUrl ? '\nMở app: ' + Store.settings.appUrl : ''}`,
        startTime: s, endTime: `${ymd(e)}T${pad(e.getHours())}:${pad(e.getMinutes())}:00`, timeZone: this.tz(), recurrenceData: ['RRULE:FREQ=DAILY'], useDefaultReminders: true, colorId: '9', ...(this.calId() ? {calendarId: this.calId()} : {})});
      toast('Đã tạo sự kiện lặp hằng ngày "IELTS · Học tối thiểu" trên Google Calendar.');
    } catch (err) { toast(this.msg(err, 'Không tạo được: ')); }
  },
};

/* ---------------- shared card helpers ---------------- */
function newCard(f) {
  const x = plain(f.x), l = f.l || (isZH(x) ? 'ZH' : 'EN'), t0 = today();
  const c = {id: nid('u'), m: 'ielts', l, x, v: plain(f.v), ca: t0};
  for (const k of ['p', 'e1', 'e2', 'n', 's', 'tk']) if (plain(f[k])) c[k] = plain(f[k]);
  c.c = Number(f.c) || 9901; c.t = topicOf(c.c); c.cf = f.cf || 'Tay';
  /* vừa gặp trong bài = đã học: vào thẳng L1, ôn lần đầu sau 3 ngày */
  Object.assign(c, f.fresh ? {st: 0} : {st: 1, due: SRS.gap(1, t0), ld: t0, h: [[t0, 0, 1]]});
  return c;
}
function dupOf(x, exceptId) {
  const k = CLS.clean(x); if (!k) return null;
  for (const c of Store.cards.values()) if (c.id !== exceptId && CLS.clean(c.x) === k) return c;
  return null;
}
function learnedToday() { const t = today(); let n = 0; for (const c of Store.cards.values()) if (c.ld === t) n++; return n; }
const cardCode = (skill, kind) => (SKILL_NO[skill] || 99) * 100 + (kind === 'err' ? 2 : 1);
function counts(filter = () => true) {
  const t = today(), r = {all: 0, st: [0, 0, 0, 0, 0, 0], due: 0, redo: 0, dueLv: [0, 0, 0, 0, 0]};
  for (const c of Store.cards.values()) {
    if (!filter(c)) continue;
    r.all++; r.st[c.st || 0]++;
    if (c.rd) r.redo++;
    else if (c.st >= 1 && c.st <= 4 && c.due && c.due <= t) { r.due++; r.dueLv[c.st]++; }
  }
  return r;
}

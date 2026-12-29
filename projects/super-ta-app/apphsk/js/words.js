/* words.js — từ vựng theo cấp (tải khi cần), pinyin, sinh phương án nhiễu */
'use strict';
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];

const Words = {
  lv: {}, wait: {}, byNo: new Map(), err: null,
  /* data/hskN.json: {w: [[no, chữ, pinyin, Hán Việt, nghĩa, loại từ, 'ni3 hao3']], g: [[no, loại, nội dung, [ví dụ]]], h: 'chữ viết tay'} */
  load(n) {
    n = Number(n);
    if (this.lv[n]) return Promise.resolve(this.lv[n]);
    if (this.wait[n]) return this.wait[n];
    const go = async () => {
      let last;
      for (let i = 0; i < 3; i++) {
        try {
          const r = await fetch(`data/hsk${n}.json`, {cache: 'force-cache'});
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const d = await r.json();
          const w = d.w.map((a, i) => ({no: a[0], id: 'w' + a[0], x: a[1], p: a[2], hv: a[3], v: a[4], pos: a[5], n: a[6] || '', lv: n, i}));
          for (const o of w) this.byNo.set(o.no, o);
          const g = d.g.map((a, i) => ({no: a[0], id: 'g' + a[0], cat: a[1], x: a[2], ex: a[3] || [], lv: n, i}));
          this.lv[n] = {w, g, h: [...(d.h || '')]};
          this.err = null; App.emit('words', n);
          return this.lv[n];
        } catch (e) { last = e; await sleep(800 * (i + 1)); }
      }
      delete this.wait[n]; this.err = last; App.emit('words', n);
      throw last;
    };
    return (this.wait[n] = go());
  },
  need(levels) { return Promise.all([...new Set(levels)].filter(n => n >= 1 && n <= 5).map(n => this.load(n))); },
  has(n) { return !!this.lv[n]; },
  list(n) { return this.lv[n]?.w || []; },
  gram(n) { return this.lv[n]?.g || []; },
  hand(n) { const s = []; for (let i = 2; i <= n; i++) s.push(...(this.lv[i]?.h || [])); return s; },
  get(no) { return this.byNo.get(Number(no)); },
  /* các từ đã gặp (để AI chỉ dùng từ đã học) */
  known(limit = 260) {
    const out = [];
    for (const c of Store.cards.values()) if (c.k === 'w' && c.st >= 1) out.push(c);
    out.sort((a, b) => (b.ca || '').localeCompare(a.ca || ''));
    return out.slice(0, limit).map(c => c.x);
  },
};

/* ---------------- pinyin ---------------- */
const PY = {
  T: {a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ'},
  INI: ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'z', 'c', 's', 'r', 'y', 'w'],
  /* 'ni3 hao3' → [{b:'ni', t:3, r:''}, …]  (r = đuôi 儿hoá) */
  syls(n) {
    return String(n || '').trim().split(/\s+/).filter(Boolean).map(s => { const m = s.match(/^([a-zü]+)([1-5])(r?)$/); return m ? {b: m[1], t: Number(m[2]), r: m[3]} : {b: s, t: 5, r: ''}; });
  },
  mark(b, t) {
    if (!t || t === 5) return b;
    const T = this.T;
    for (const v of ['a', 'e']) if (b.includes(v)) return b.replace(v, T[v][t - 1]);
    if (b.includes('ou')) return b.replace('o', T.o[t - 1]);
    for (let i = b.length - 1; i >= 0; i--) if (T[b[i]]) return b.slice(0, i) + T[b[i]][t - 1] + b.slice(i + 1);
    return b;
  },
  show(arr) { return arr.map(s => this.mark(s.b, s.t) + (s.r || '')).join(' '); },
  split(b) { for (const i of this.INI) if (b.startsWith(i) && b.length > i.length) return [i, b.slice(i.length)]; return ['', b]; },
  valid(b) { return typeof SYL === 'undefined' || SYL.has(b); },
  key(arr) { return arr.map(s => s.b + s.t).join(' '); },
  /* đáp án pinyin đúng + 3 phương án đổi thanh */
  toneOpts(w, k = 4) {
    const s = this.syls(w.n); if (!s.length) return null;
    const ans = this.show(s), set = new Set([ans]);
    const vary = s.map((x, i) => i).filter(i => s[i].t !== 5);
    if (!vary.length) return null;
    if (s.length === 1) { for (const t of shuffle([1, 2, 3, 4])) { if (set.size >= k) break; set.add(this.show([{...s[0], t}])); } }
    else {
      for (let tries = 0; set.size < k && tries < 40; tries++) {
        const c = s.map(x => ({...x})), n = Math.random() < .5 ? 1 : 2;
        for (const i of shuffle(vary).slice(0, n)) c[i].t = pick([1, 2, 3, 4].filter(t => t !== s[i].t));
        set.add(this.show(c));
      }
    }
    return {opts: shuffle([...set]), ans};
  },
  /* đổi thanh mẫu / vận mẫu trong nhóm dễ nhầm; chỉ giữ âm tiết có thật */
  swapOpts(w, kind, groups) {
    const s = this.syls(w.n);
    for (const i of shuffle(s.map((x, i) => i))) {
      const [ini, fin] = this.split(s[i].b);
      const part = kind === 'ini' ? ini : fin;
      const g = groups.find(g => g.includes(part)); if (!g) continue;
      const alts = g.filter(x => x !== part).map(x => kind === 'ini' ? x + fin : ini + x).filter(b => this.valid(b));
      if (!alts.length) continue;
      const ans = this.show(s), set = new Set([ans]);
      for (const b of shuffle(alts)) { if (set.size >= 4) break; const c = s.map(x => ({...x})); c[i].b = b; set.add(this.show(c)); }
      if (set.size >= 2) return {opts: shuffle([...set]), ans, hint: `${kind === 'ini' ? 'thanh mẫu' : 'vận mẫu'} ${part} ↔ ${g.filter(x => x !== part).join(' / ')}`};
    }
    return null;
  },
  /* so sánh pinyin gõ tay: chấp nhận dấu hoặc số, bỏ qua khoảng trắng; âm nhẹ và 不/一 biến điệu được nới */
  same(typed, w) {
    const want = this.syls(w.n);
    let t = String(typed || '').toLowerCase().normalize('NFC').replace(/v/g, 'ü').replace(/u:/g, 'ü');
    const tones = []; let base = '';
    for (const ch of t) {
      let hit = false;
      for (const [v, s] of Object.entries(this.T)) { const k = s.indexOf(ch); if (k >= 0) { base += v; tones.push([base.length - 1, k + 1]); hit = true; break; } }
      if (hit) continue;
      if (/[1-5]/.test(ch)) { tones.push([base.length - 1, Number(ch), true]); continue; }
      if (/[a-zü]/.test(ch)) base += ch;
    }
    const wantBase = want.map(s => s.b + s.r).join('');
    if (base !== wantBase) return false;
    let pos = 0;
    for (const s of want) {
      const end = pos + s.b.length + s.r.length - 1;
      const got = tones.find(([p]) => p >= pos && p <= end);
      const gt = got ? got[1] : 5;
      const loose = s.t === 5 || ((s.b === 'bu' || s.b === 'yi') && want.length > 1);
      if (!loose && gt !== s.t) return false;
      pos = end + 1;
    }
    return true;
  },
};

/* ---------------- phương án nhiễu cho câu hỏi từ vựng ---------------- */
function distract(w, pool, k, mode) {
  const len = [...w.x].length, ws = PY.key(PY.syls(w.n)).replace(/\d/g, '');
  const ok = o => o.no !== w.no && o.x !== w.x && o.v !== w.v &&
    (mode !== 'hear' || PY.key(PY.syls(o.n)).replace(/\d/g, '') !== ws);
  const cand = pool.filter(ok);
  const share = mode === 'recall' ? cand.filter(o => [...o.x].some(ch => w.x.includes(ch))) : [];
  const same = cand.filter(o => [...o.x].length === len && !share.includes(o));
  const out = [], seen = new Set([w.x]);
  for (const o of [...shuffle(share), ...shuffle(same), ...shuffle(cand)]) { if (out.length >= k) break; if (!seen.has(o.x)) { seen.add(o.x); out.push(o); } }
  return out;
}
/* một câu hỏi về từ: mean (chữ → nghĩa), hear (nghe → chữ), py (chữ → pinyin), recall (nghĩa → chữ) */
function wordItem(w, mode, pool) {
  if (mode === 'py') {
    const o = PY.toneOpts(w); if (!o) return wordItem(w, 'mean', pool);
    return {t: 'py', w: w.no, zh: w.x, q: `<div class="big zh nopy">${esc(w.x)}</div><p class="mute">Chọn pinyin đúng (chú ý thanh điệu)</p>`, opts: o.opts, ans: o.opts.indexOf(o.ans), say: w.x};
  }
  const n = mode === 'recall' ? 5 : 3, ds = distract(w, pool, n, mode);
  const all = shuffle([w, ...ds]);
  if (mode === 'hear') return {t: 'hear', w: w.no, zh: w.x, q: '<p class="mute">Nghe rồi chọn từ đúng</p>', opts: all.map(o => o.x), zhOpts: true, ans: all.indexOf(w), say: w.x, auto: true};
  if (mode === 'recall') return {t: 'recall', w: w.no, zh: w.x, q: `<div class="mean">${esc(w.v)}</div><p class="mute">${esc(w.pos || '')} · Chọn chữ Hán đúng</p>`, opts: all.map(o => o.x), zhOpts: true, ans: all.indexOf(w), say: w.x};
  return {t: 'mean', w: w.no, zh: w.x, q: `<div class="big zh">${esc(w.x)}</div><p class="mute">Nghĩa là gì?</p>`, opts: all.map(o => o.v), ans: all.indexOf(w), say: w.x};
}

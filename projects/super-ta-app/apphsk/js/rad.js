/* rad.js — chữ Hán theo bộ thủ: mỗi chữ tách thành các phần, phần nào gợi NGHĨA (bộ thủ), phần nào gợi ÂM.
   Dữ liệu data/rad.json dựng bằng scripts/build_radicals.py từ makemeahanzi (LGPL-3.0), CVDICT (CC BY-SA 4.0),
   hanviet-pinyin-wordlist (MIT); tên Hán Việt + nghĩa của bộ thủ do dự án này viết. */
'use strict';
const Rad = {
  d: null, wait: null, err: null,
  INI: ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'],
  TYPE: {h: 'Hình thanh', y: 'Hội ý', t: 'Tượng hình', '': 'Chữ ghép'},
  load() {
    if (this.d) return Promise.resolve(this.d);
    const get = f => fetch('data/' + f, {cache: 'force-cache'}).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    /* rad.json (LGPL-3.0) và radvi.json (nghĩa, CC BY-SA 4.0) để riêng theo giấy phép của nguồn */
    return (this.wait ||= Promise.all([get('rad.json'), get('radvi.json').catch(() => ({V: {}}))])
      .then(([d, v]) => { d.V = v.V || {}; this.d = d; this.err = null; return d; })
      .catch(e => { this.wait = null; this.err = e; throw e; }));
  },
  ok() { return !!this.d; },
  ch(c) { const v = this.d?.C?.[c]; return v ? {c, py: v[0], hv: v[1], comps: [...v[2]], key: v[3], type: v[4], sem: v[5], pho: v[6]} : null; },
  g(k) { return String(k || '').replace(/[<>]$/, ''); },
  /* tên trường để lưu mức thuộc bộ thủ (chỉ chữ số/chữ cái) */
  id(k) { return 'x' + [...k].map(ch => ch === '<' ? 'L' : ch === '>' ? 'R' : ch.codePointAt(0).toString(16)).join(''); },
  isRad(k) { return !!this.d?.R?.[k]; },
  /* thông tin 1 phần: bộ thủ (tên + nghĩa) hoặc chữ thường (Hán Việt + pinyin + nghĩa) */
  info(k, asPho) {
    const R = this.d?.R?.[k], K = this.d?.K?.[k];
    if (R && !(asPho && K)) return {k, g: this.g(k), rad: true, name: R[0], vi: R[1], base: R[2] || '', py: K?.[1] || ''};
    if (K) return {k, g: k, rad: !!R, name: R?.[0] || '', hv: K[0], py: K[1], vi: this.d.V?.[k] || R?.[1] || ''};
    const C = this.d?.C?.[k];
    return {k, g: this.g(k), rad: false, hv: C?.[1] || '', py: C?.[0] || '', vi: ''};
  },
  /* tên gọi ngắn: "bộ Thủy" / "mã" */
  name(k) { const i = this.info(k); return i.rad ? 'bộ ' + i.name : (i.hv || i.g); },
  tl(p) { return String(p || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-zü]/g, ''); },
  fin(t) { const i = this.INI.find(x => t.startsWith(x)); return i ? t.slice(i.length) : t; },
  /* phần gợi âm giúp được bao nhiêu */
  sound(c, ph) {
    const a = this.tl(ph.py), b = this.tl(c.py); if (!a || !b) return '';
    if (a === b) return ph.py === c.py ? 'đọc y hệt' : 'cùng âm, khác thanh';
    if (this.fin(a) === this.fin(b)) return `gần âm (cùng vần -${this.fin(b)})`;
    return 'âm đã đổi theo thời gian — chỉ dùng để nhận mặt chữ';
  },
  /* các phần theo thứ tự viết; 阝 trái/phải và 月 (thịt) lấy theo nhóm của chữ */
  parts(c) {
    const out = [];
    const fix = (x, i) => x === '阝' ? (String(c.sem || c.key).startsWith('阝') ? (c.sem || c.key) : (i === 0 ? '阝<' : '阝>')) : (x === '月' && c.key === '⺼' ? '⺼' : x);
    if (c.type === 'h' && c.sem && c.pho) {
      const s = c.comps.indexOf(this.g(c.sem)), p = c.comps.indexOf([...c.pho][0]);
      const sem = {k: c.sem, role: 'sem'}, pho = {k: c.pho, role: 'pho'};
      return s >= 0 && p >= 0 ? (s < p ? [sem, pho] : [pho, sem]) : (s === 0 ? [sem, pho] : [pho, sem]);
    }
    c.comps.forEach((x, i) => out.push({k: fix(x, i), role: ''}));
    return out;
  },
  partHtml(c, p) {
    const i = this.info(p.k, p.role === 'pho');
    const head = i.rad && p.role !== 'pho' ? `bộ ${esc(i.name)}${i.base ? ` <span class="mute">(= ${esc(i.base)})</span>` : ''}` : `${esc(i.hv || '')}${i.py ? ` <span class="mute">${esc(i.py)}</span>` : ''}`;
    const role = p.role === 'sem' ? '<i class="rrole sem">gợi nghĩa</i>' : p.role === 'pho' ? '<i class="rrole pho">gợi âm</i>' : '';
    return `<span class="rpart ${p.role}"><b class="zh">${esc(i.g)}</b><span>${head}${i.vi ? `<br><span class="mute">${esc(i.vi)}</span>` : ''}</span>${role}</span>`;
  },
  /* giải thích 1 chữ (HTML) */
  html(ch) {
    const c = this.ch(ch); if (!c) return '';
    const ps = this.parts(c);
    let line = '';
    if (c.type === 'h' && c.sem && c.pho) {
      const s = this.info(c.sem), p = this.info(c.pho, true), snd = this.sound(c, p);
      line = `Phần <b class="zh">${esc(s.g)}</b> (${esc(this.name(c.sem))}) gợi nghĩa <i>${esc(s.vi || '')}</i>; phần <b class="zh">${esc(p.g)}</b> gợi âm: ${esc(p.py || '?')} → ${esc(c.py)} (${esc(snd)}).`;
    } else if (c.type === 'y' && ps.length > 1) line = 'Hội ý: ghép nghĩa các phần lại thành nghĩa của chữ.';
    else if (c.type === 't') line = 'Tượng hình: chữ vẽ lại hình của sự vật.';
    else if (ps.length > 1) line = 'Chữ ghép từ các phần trên.';
    const key = c.key && this.isRad(c.key) && !ps.some(p => p.k === c.key) ? `<p class="mute">Thuộc bộ <b class="zh">${esc(this.g(c.key))}</b> ${esc(this.name(c.key))}.</p>` : '';
    return `<div class="rad1"><div class="radtop"><b class="zh rbig">${esc(ch)}</b><span>${esc(c.py)} · <b>${esc(c.hv)}</b></span><span class="chip">${this.TYPE[c.type] || this.TYPE['']}</span></div>
${ps.length > 1 ? `<div class="rparts">${ps.map(p => this.partHtml(c, p)).join('<span class="rplus">+</span>')}</div>` : ''}${line ? `<p class="rline">${line}</p>` : ''}${key}</div>`;
  },
  /* tất cả chữ (không lặp) của 1 từ */
  wordHtml(x) {
    if (!this.d) return '';
    const cs = [...new Set([...String(x || '')].filter(ch => this.d.C[ch]))];
    return cs.length ? `<div class="radbox"><div class="mute rhead">Cấu tạo chữ</div>${cs.map(ch => this.html(ch)).join('')}</div>` : '';
  },
  /* 1 dòng gọn: 妈 = 女 + 马 */
  mini(x) {
    if (!this.d) return '';
    return [...new Set([...String(x || '')])].map(ch => { const c = this.ch(ch); if (!c) return ''; const ps = this.parts(c); return ps.length > 1 ? `${ch} = ${ps.map(p => this.g(p.k)).join(' + ')}` : ''; }).filter(Boolean).join(' · ');
  },
  /* bộ thủ dùng để nhóm chữ (bỏ nét bút đơn) */
  keyOf(ch) { const c = this.ch(ch); return c && c.key && this.isRad(c.key) ? c.key : ''; },
  /* nhóm các từ theo bộ thủ: [{k, nos, chars}] — nhiều chữ nhất trước */
  groups(nos) {
    const m = new Map();
    for (const no of nos) {
      const w = Words.get(no); if (!w) continue;
      for (const ch of new Set(w.x)) {
        const k = this.keyOf(ch); if (!k) continue;
        if (!m.has(k)) m.set(k, {k, nos: new Set(), chars: new Set()});
        m.get(k).nos.add(no); m.get(k).chars.add(ch);
      }
    }
    return [...m.values()].map(g => ({k: g.k, nos: [...g.nos], chars: [...g.chars]})).sort((a, b) => b.chars.length - a.chars.length || b.nos.length - a.nos.length);
  },
  /* câu hỏi bộ thủ: "bộ này gợi nghĩa gì?" và "chữ này có bộ nào?" */
  items(keys, sample) {
    const R = this.d?.R || {}, all = Object.keys(R).filter(k => !'一丨丶丿乙乚乛亅亠'.includes(k));
    const out = [];
    for (const k of keys) {
      const i = this.info(k), others = shuffle(all.filter(o => o !== k && R[o][1] !== R[k][1] && this.g(o) !== i.g)).slice(0, 3);
      const mo = shuffle([k, ...others]);
      out.push({t: 'rmean', rk: k, quiet: 1, tag: 'Bộ thủ → nghĩa', q: `<div class="big zh">${esc(i.g)}</div><p class="mute">Bộ này gợi nghĩa gì?</p>`, opts: mo.map(o => R[o][1]), ans: mo.indexOf(k),
        extra: `<div class="radbox"><b class="zh rbig">${esc(i.g)}</b> bộ <b>${esc(i.name)}</b>${i.base ? ` (= ${esc(i.base)})` : ''}: ${esc(i.vi)}</div>`});
      const ch = (sample?.[k] || [])[0];
      if (ch) {
        const go = shuffle([k, ...shuffle(all.filter(o => o !== k && this.g(o) !== i.g && !this.ch(ch)?.comps.includes(this.g(o)))).slice(0, 3)]);
        out.push({t: 'rof', rk: k, quiet: 1, tag: 'Chữ → bộ thủ', q: `<div class="big zh">${esc(ch)}</div><p class="mute">Chữ này có bộ thủ nào (phần gợi nghĩa)?</p>`, opts: go.map(o => `${this.g(o)}  bộ ${R[o][0]}`), ans: go.indexOf(k), extra: this.wordHtml(ch)});
      }
    }
    return out;
  },
};

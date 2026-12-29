/* zhpy.js — phiên âm trên MỌI chữ Hán trong app (ruby: chữ ở dưới, pinyin ở trên).
   Nguồn phiên âm (dữ liệu trong pydict.js, tạo từ CVDICT + danh sách từ HSK), theo thứ tự tin cậy:
   1) từ trong danh sách HSK của app (thanh nhẹ, 儿hoá, biến điệu như sách);
   2) từ điển: từ có cách đọc riêng (银行 háng, 睡觉 jiào, 了解 liǎo…), tách từ dài nhất theo 2 chiều;
   3) cách đọc thông dụng nhất của từng chữ;
   4) quy tắc: biến điệu 一/不, lượng từ 只 (zhī), trợ từ 得/地 (de / dé / děi / dì);
   5) với chữ đa âm: nếu AI đã ghi pinyin cho cả câu và âm đó là một cách đọc có thật của chữ → theo ngữ cảnh AI.
   Tự gắn vào mọi nội dung mới hiện ra (MutationObserver), trừ vùng .nopy (câu hỏi kiểm tra chính cách đọc). */
'use strict';
const ZhPy = {
  ok: null, memo: new Map(), C: null, W: null, M: null, maxW: 2,
  HAN: /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/,
  isHan(ch) { return this.HAN.test(ch); },
  init() {
    if (this.ok !== null) return this.ok;
    try {
      this.C = new Map(); this.W = new Map(); this.M = new Map();
      for (const m of PYC.matchAll(/([\u3400-\u4dbf\u4e00-\u9fff])([^\u3400-\u4dbf\u4e00-\u9fff]+)/g)) this.C.set(m[1], m[2]);
      for (const e of PYW.split('|')) { const k = e.indexOf(':'); if (k > 0) { const w = e.slice(0, k); this.W.set(w, e.slice(k + 1).split(' ')); this.maxW = Math.max(this.maxW, w.length); } }
      for (const e of PYM.split('|')) { const k = e.indexOf(':'); if (k > 0) this.M.set(e.slice(0, k), e.slice(k + 1).split(',')); }
      this.ok = this.C.size > 0;
    } catch (e) { console.warn('pinyin', e); this.ok = false; }
    return this.ok;
  },
  tone(y) { for (const ch of y || '') { for (const [k, v] of Object.entries({1: 'āēīōūǖ', 2: 'áéíóúǘ', 3: 'ǎěǐǒǔǚ', 4: 'àèìòùǜ'})) if (v.includes(ch)) return Number(k); } return 5; },
  /* tách từ: dài nhất từ trái sang và từ phải sang, chọn cách phủ nhiều chữ bằng từ có trong từ điển hơn */
  seg(c) {
    const fw = [], bw = [], n = c.length;
    for (let i = 0; i < n;) { let L = Math.min(this.maxW, n - i); while (L > 1 && !this.W.has(c.slice(i, i + L).join(''))) L--; fw.push([i, L]); i += L; }
    for (let j = n; j > 0;) { let L = Math.min(this.maxW, j); while (L > 1 && !this.W.has(c.slice(j - L, j).join(''))) L--; bw.unshift([j - L, L]); j -= L; }
    const score = s => [s.filter(x => x[1] > 1).reduce((a, x) => a + x[1], 0), -s.length];
    const a = score(fw), b = score(bw);
    return b[0] > a[0] || (b[0] === a[0] && b[1] > a[1]) ? bw : fw;
  },
  /* âm tiết cho một đoạn chữ Hán liền nhau */
  run(c) {
    const p = c.map(ch => this.C.get(ch) || null), end = c.map(() => false);
    /* end[i]: chữ i là chữ cuối của một từ nhiều chữ (vd 统一 → 一 đọc yī) */
    for (const [i, L] of this.seg(c)) { if (L > 1) { const s = this.W.get(c.slice(i, i + L).join('')); for (let k = 0; k < L; k++) p[i + k] = s[k]; end[i + L - 1] = true; } }
    return this.rules(c, p, end);
  },
  /* quy tắc: biến điệu 一/不 (như sách giáo khoa) và trợ từ 得/地 */
  rules(c, p, end) {
    const NUM = '零一二三四五六七八九十百千万亿两几第', SUBJ = '我你他她它们就也还都又真总可';
    /* lượng từ 只 (一只猫 zhī) — làm trước để 一 biến điệu theo đúng thanh của chữ sau */
    for (let i = 1; i < c.length; i++) if (c[i] === '只' && p[i] === 'zhǐ' && '一两几三四五六七八九十这那每哪'.includes(c[i - 1])) p[i] = 'zhī';
    for (let i = 0; i < c.length; i++) {
      const prev = c[i - 1] || '', next = c[i + 1] || '', nt = this.tone(p[i + 1]);
      if (c[i] === '一' && p[i] === 'yī' && next) {
        if (prev && prev === next && '看听想试说问等走找尝写读洗玩坐练学查谈闻笑跳动停算比'.includes(prev)) p[i] = 'yi';
        else if (!end[i] && !(prev && NUM.includes(prev)) && !'零一二三四五六七八九十两'.includes(next) && !'月号日楼层'.includes(next) && p[i + 1] && (nt !== 5 || next === '个')) p[i] = nt === 4 || nt === 5 ? 'yí' : 'yì';
      }
      if (c[i] === '不' && p[i] === 'bù' && next && p[i + 1]) {
        if (prev && prev === next) p[i] = 'bu';
        else if (nt === 4) p[i] = 'bú';
      }
      if (c[i] === '得' && p[i] === 'de' && i > 0 && SUBJ.includes(prev) && next) p[i] = '了奖分病第过到'.includes(next) ? 'dé' : 'děi';
      if (c[i] === '地' && p[i] === 'dì' && i > 0 && next && !'方图铁址区点上下球面理位毯道震板主产带形步质狱'.includes(next)) {
        const redup = i >= 2 && prev === c[i - 2];
        const adj = [2, 3, 4].some(L => i - L >= 0 && typeof PYADJ !== 'undefined' && PYADJ.has(c.slice(i - L, i).join('')));
        if (redup || adj) p[i] = 'de';
      }
    }
    return p;
  },
  /* tách chuỗi pinyin AI ghi ("Nǐ jiào shénme míngzi?") thành từng âm tiết có dấu */
  sylls(py) {
    const out = [];
    for (const tok of String(py || '').toLowerCase().normalize('NFC').split(/[^a-zāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜ]+/).filter(Boolean)) {
      const bare = tok.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/u\u0308/g, 'ü').normalize('NFC');
      const plain = [...tok].map(ch => 'āáǎàa'.includes(ch) ? 'a' : 'ēéěèe'.includes(ch) ? 'e' : 'īíǐìi'.includes(ch) ? 'i' : 'ōóǒòo'.includes(ch) ? 'o' : 'ūúǔùu'.includes(ch) ? 'u' : 'üǖǘǚǜ'.includes(ch) ? 'ü' : ch).join('');
      if (plain.length !== tok.length) return null;
      const cut = [], go = i => {
        if (i === plain.length) return true;
        for (let L = Math.min(6, plain.length - i); L >= 1; L--) {
          const s = plain.slice(i, i + L);
          if ((typeof SYL !== 'undefined' && SYL.has(s)) || (s === 'r' && i + 1 === plain.length && i > 0)) { cut.push([i, L]); if (go(i + L)) return true; cut.pop(); }
        }
        return false;
      };
      if (!bare || !go(0)) return null;
      for (const [i, L] of cut) out.push(tok.slice(i, i + L));
    }
    return out;
  },
  /* âm tiết cho từng ký tự của text (null với ký tự không phải chữ Hán) */
  of(text, hint) {
    text = String(text ?? '');
    const key = text + '\u0001' + (hint || '');
    if (this.memo.has(key)) return this.memo.get(key);
    const chars = [...text], out = chars.map(() => null);
    if (!this.init()) return out;
    for (let i = 0; i < chars.length;) {
      if (!this.isHan(chars[i])) { i++; continue; }
      let j = i; while (j < chars.length && this.isHan(chars[j])) j++;
      const p = this.run(chars.slice(i, j));
      for (let k = 0; k < p.length; k++) out[i + k] = p[k] || null;
      i = j;
    }
    /* pinyin AI theo ngữ cảnh: chỉ dùng cho chữ đa âm, và chỉ khi đó là cách đọc có thật của chữ */
    const hs = hint ? this.sylls(hint) : null, idx = out.map((x, k) => this.isHan(chars[k]) ? k : -1).filter(k => k >= 0);
    if (hs && hs.length === idx.length) {
      idx.forEach((k, n) => {
        const ch = chars[k], h = hs[n];
        if ('一不'.includes(ch) || h === out[k]) return;
        const all = this.M.get(ch) || [];
        if (all.length > 1 && all.includes(h)) out[k] = h;
      });
    }
    if (this.memo.size > 4000) this.memo.clear();
    this.memo.set(key, out);
    return out;
  },
  /* chuỗi pinyin cả câu (để hiện dưới câu hoặc gửi kèm) */
  line(text, hint) { const ch = [...String(text ?? '')], s = this.of(text, hint); return ch.map((c, k) => s[k] || (this.isHan(c) ? c : '')).filter(Boolean).join(' '); },
  /* pinyin từng mảnh của câu sắp xếp, lấy theo ngữ cảnh câu đúng (得/了/地… đọc đúng) */
  tiles(words, key, hint) {
    const t = words.map(w => ordNorm(w)), res = words.map(w => this.of(w).filter(Boolean).join(' '));
    key = ordNorm(key); if (!key) return res;
    const sy = this.of(key, hint), used = t.map(() => false), at = [];
    const go = i => {
      if (i === key.length) return true;
      for (let k = 0; k < t.length; k++) {
        if (used[k] || !t[k] || !key.startsWith(t[k], i)) continue;
        used[k] = true; at[k] = i;
        if (go(i + t[k].length)) return true;
        used[k] = false;
      }
      return false;
    };
    if (!go(0)) return res;
    return t.map((w, k) => sy.slice(at[k], at[k] + w.length).filter(Boolean).join(' '));
  },
  /* gắn ruby vào mọi chữ Hán trong root */
  apply(root) {
    if (!root || !this.init()) return;
    const HAN = this.HAN, SKIP = '.nopy,textarea,input,select,option,ruby,rt,script,style,[contenteditable],svg';
    const nodes = [];
    if (root.nodeType === 3) { if (HAN.test(root.nodeValue) && root.parentElement && !root.parentElement.closest(SKIP)) nodes.push(root); }
    else {
      if (root.closest?.(SKIP)) return;
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => HAN.test(n.nodeValue) && !n.parentElement?.closest(SKIP) ? 1 : 2});
      while (tw.nextNode()) nodes.push(tw.currentNode);
    }
    for (const n of nodes) {
      const host = n.parentElement.closest('[data-pys],[data-py]'), text = n.nodeValue;
      let syl;
      if (host && host.childNodes.length === 1 && host.dataset.pys != null) {
        const given = host.dataset.pys.split(' ').filter(Boolean); let g = 0;
        syl = [...text].map(ch => this.isHan(ch) ? given[g++] || null : null);
        if (g !== given.length) syl = this.of(text);
      } else syl = this.of(text, host && host.childNodes.length === 1 ? host.dataset.py : '');
      const frag = document.createDocumentFragment(), chars = [...text];
      let buf = '', grp = null;
      const flush = () => { if (buf) { frag.appendChild(document.createTextNode(buf)); buf = ''; } };
      chars.forEach((ch, k) => {
        if (this.isHan(ch) && syl[k]) {
          flush();
          if (!grp) { grp = document.createElement('span'); grp.className = 'zr'; frag.appendChild(grp); }
          const r = document.createElement('ruby'); r.textContent = ch;
          const rt = document.createElement('rt'); rt.textContent = syl[k]; r.appendChild(rt); grp.appendChild(r);
        } else { grp = null; buf += ch; }
      });
      flush();
      n.replaceWith(frag);
    }
  },
  /* chữ không kèm pinyin (đọc nội dung để kiểm tra / đọc to) */
  plain(el) { const c = el.cloneNode(true); for (const rt of c.querySelectorAll('rt')) rt.remove(); return c.textContent; },
  watch() {
    this.apply(document.body);
    const pend = new Set();
    let tm = null;
    new MutationObserver(ms => {
      for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 || n.nodeType === 3) pend.add(n);
      if (!tm) tm = Promise.resolve().then(() => { tm = null; const list = [...pend]; pend.clear(); for (const n of list) if (n.isConnected) this.apply(n); });
    }).observe(document.body, {childList: true, subtree: true});
  },
  /* bật/tắt hiện pinyin (chỉ ẩn bằng CSS, không vẽ lại màn hình) */
  show(on) { document.documentElement.classList.toggle('pyoff', !on); const b = document.getElementById('pyBtn'); if (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? 'Pinyin: bật' : 'Pinyin: tắt'; } },
};

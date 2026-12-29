/* zhpy.js — phiên âm trên MỌI chữ Hán trong app (ruby: chữ ở dưới, pinyin ở trên).
   Nguồn phiên âm, theo thứ tự tin cậy:
   1) phiên âm chuẩn của từ trong danh sách HSK (PYDICT: thanh nhẹ, 儿hoá…);
   2) thư viện pinyin-pro (MIT) — có tách từ, đọc đúng đa số chữ đa âm và biến điệu 一/不;
   3) quy tắc cho trợ từ 得/地 (de / dé / děi / dì) mà thư viện hay đọc sai;
   4) với chữ đa âm: nếu AI đã ghi pinyin cho cả câu và âm đó là một cách đọc có thật của chữ → theo ngữ cảnh AI.
   Tự gắn vào mọi nội dung mới hiện ra (MutationObserver), trừ vùng .nopy (câu hỏi kiểm tra chính cách đọc). */
'use strict';
const ZhPy = {
  ok: null, memo: new Map(),
  HAN: /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/,
  isHan(ch) { return this.HAN.test(ch); },
  init() {
    if (this.ok !== null) return this.ok;
    try { pinyinPro.customPinyin(typeof PYDICT === 'object' ? PYDICT : {}); this.ok = true; }
    catch (e) { console.warn('pinyin', e); this.ok = false; }
    return this.ok;
  },
  /* quy tắc 得 / 地 trên một đoạn chữ Hán liền nhau */
  rules(c, p) {
    const SUBJ = '我你他她它们就也还都又真总可';
    for (let i = 1; i < c.length; i++) {
      const prev = c[i - 1], next = c[i + 1] || '';
      if (c[i] === '得' && p[i] === 'dé') {
        if (SUBJ.includes(prev)) { if (next && !'了奖分病第过到'.includes(next)) p[i] = 'děi'; }
        else if (!'获取难值记觉认晓懂心所得免赢求舍博应合自亦不'.includes(prev)) p[i] = 'de';
      }
      if (c[i] === '地' && p[i] === 'dì' && next && !'方图铁址区点上下球面理位毯道震板主产带形步质狱'.includes(next)) {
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
      const run = chars.slice(i, j);
      let p;
      try { p = pinyinPro.pinyin(run.join(''), {type: 'array'}); } catch (e) { p = []; }
      if (p.length !== run.length) p = run.map(ch => { try { return pinyinPro.pinyin(ch); } catch (e) { return ''; } });
      this.rules(run, p);
      for (let k = 0; k < run.length; k++) out[i + k] = p[k] || null;
      i = j;
    }
    /* pinyin AI theo ngữ cảnh: chỉ dùng cho chữ đa âm, và chỉ khi đó là cách đọc có thật của chữ */
    const hs = hint ? this.sylls(hint) : null, idx = out.map((x, k) => this.isHan(chars[k]) ? k : -1).filter(k => k >= 0);
    if (hs && hs.length === idx.length) {
      idx.forEach((k, n) => {
        const ch = chars[k], h = hs[n];
        if ('一不'.includes(ch) || h === out[k]) return;
        let all = [];
        try { all = pinyinPro.polyphonic(ch, {type: 'array'})[0] || []; } catch (e) {}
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

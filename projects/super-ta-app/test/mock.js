// Mock of window.claude for local testing (db, user, sample, mcp, tts, dictation, downloads)
(function () {
  window.__calls = [];
  const store = new Map(), listeners = [];
  const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  /* claude.ai trả dữ liệu đọc từ db ở dạng bị khoá: mô phỏng để bắt lỗi app sửa thẳng vào dữ liệu đọc ra */
  const frz = x => { if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.values(x).forEach(frz); Object.freeze(x); } return x; };
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { const o = {...a}; for (const [k, v] of Object.entries(b)) o[k] = isObj(v) && isObj(o[k]) ? merge(o[k], v) : clone(v); return o; };
  const parent = p => p.split('/').slice(0, -1).join('/'), idOf = p => p.split('/').pop();
  const docSnap = p => { const d = store.get(p); return {id: idOf(p), exists: d !== undefined, data: () => frz(clone(d)), metadata: {fromCache: false, hasPendingWrites: false}}; };
  const colDocs = cp => [...store.keys()].filter(p => parent(p) === cp).map(p => ({id: idOf(p), data: () => frz(clone(store.get(p)))}));
  const colSnap = (cp, ch) => { const docs = colDocs(cp); return {docs, size: docs.length, empty: !docs.length, metadata: {fromCache: false, hasPendingWrites: false},
    docChanges: () => ch ? ch.map(c => ({type: c.type, doc: {id: idOf(c.path), data: () => frz(clone(store.get(c.path)))}})) : docs.map(d => ({type: 'added', doc: d}))}; };
  const notify = (p, type) => { for (const l of [...listeners]) { if (l.kind === 'doc' && l.path === p) setTimeout(() => l.cb(docSnap(p)), 5); if (l.kind === 'col' && parent(p) === l.path) setTimeout(() => l.cb(colSnap(l.path, [{type, path: p}])), 5); } };
  const db = {
    doc(p) { return {
      async get() { return docSnap(p); },
      async set(d) { __calls.push(['db.set', p]); const ex = store.has(p); store.set(p, clone(d)); notify(p, ex ? 'modified' : 'added'); },
      async update(d) { __calls.push(['db.update', p]); if (!store.has(p)) throw {code: 'invalid_argument', message: 'missing'}; store.set(p, merge(store.get(p), d)); notify(p, 'modified'); },
      async delete() { __calls.push(['db.delete', p]); store.delete(p); notify(p, 'removed'); },
      onSnapshot(cb) { const l = {kind: 'doc', path: p, cb}; listeners.push(l); setTimeout(() => cb(docSnap(p)), 20); return () => {}; },
    }; },
    collection(p) {
      const q = {_o: null, _l: 1000, orderBy(f, dir) { q._o = [f, dir]; return q; }, limit(n) { q._l = n; return q; }, where() { return q; },
        async get() { let docs = colDocs(p); if (q._o) { const [f, dir] = q._o; docs.sort((a, b) => ((a.data()[f] > b.data()[f]) ? 1 : -1) * (dir === 'desc' ? -1 : 1)); } docs = docs.slice(0, q._l); return {docs, size: docs.length, empty: !docs.length}; },
        onSnapshot(cb) { const l = {kind: 'col', path: p, cb}; listeners.push(l); setTimeout(() => cb(colSnap(p, null)), 30); return () => {}; }};
      return q;
    },
  };
  window.__store = store;
  window.__seed = (path, data) => store.set(path, clone(data));
  const C = window.__canned = {};
  const pick = p => {
    const rules = [
      [/Soạn 1 UNIT HỌC/, 'upack'], [/BÀI KIỂM TRA LẠI cho unit/, 'uretest'], [/BÀI (NGHE|ĐỌC) NGẮN cho unit/, 'uqset'], [/bài LUYỆN CÓ HƯỚNG DẪN/, 'ugjudge'],
      [/bài luyện 4\/3\/2/, 'uf432'], [/ĐOẠN VIẾT LUYỆN TẬP/, 'uwjudge'], [/chấm phần NÓI của BÀI KIỂM TRA unit/, 'utest'], [/chấm phần VIẾT của BÀI KIỂM TRA unit/, 'uwtest'],
      [/bài LUYỆN DÙNG BỘ CÔNG CỤ/, 'utk'], [/chấm câu LUYỆN SỬA LỖI/, 'ueb'], [/Phân loại lỗi tiếng Anh của người Việt/, 'ebk'], [/\(chỉ Part 1\)/, 'is1'],
      [/Soạn CHUỖI BƯỚC NHỎ IELTS/, 'cgen'], [/chấm BƯỚC LUYỆN NHỎ/, 'cjudge'],
      [/Với MỖI từ sau, viết 1 câu ví dụ/, 'hex'], [/Giải thích điểm ngữ pháp HSK/, 'hgram'], [/Bạn soạn bài luyện kỹ năng tiếng Trung/, 'hskill'], [/ĐỀ THI THỬ RÚT GỌN HSK/, 'hmock'], [/Bạn là giám khảo HSK\d, chấm NGHIÊM/, 'hjudge'], [/kiểm tra bài "sắp xếp các mảnh từ thành câu"/, 'hordchk'],
      [/giám khảo chấm thẻ/, 'judge'], [/trợ lý soạn thẻ/, 'cardai'], [/Chấm NGHIÊM buổi luyện nói/, 'chatend'], [/bạn luyện nói/, 'chat'], [/huấn luyện viên học ngôn ngữ/, 'coach'],
      [/giám khảo IELTS Writing/, 'gw'], [/giám khảo IELTS Speaking/, 'gs'], [/giám khảo 书写/, 'ghw'], [/giám khảo 口语/, 'ghs'],
      [/phản xạ xử lý tình huống/, 'gsit'], [/chấm NGHIÊM phần nói tiếng Anh/, 'gtalk'],
      [/Soạn 1 bài Listening/, 'il'], [/Soạn 1 bài Reading/, 'ir'], [/Writing Task 1/, 'iw1'], [/Writing Task 2/, 'iw2'], [/Part 1 \+ Part 2/, 'is'], [/Speaking IELTS Part 3/, 'is3'],
      [/1 bài 听力/, 'hl'], [/1 bài 阅读/, 'hr'], [/1 đề 书写/, 'hw'], [/1 bài 口语/, 'hs'],
      [/Kiểm chứng CHÍNH XÁC/, 'verify'], [/NÊN BỔ SUNG/, 'suggest'], [/Viết lại phần/, 'section'], [/Hãy soạn/, 'draft'],
    ];
    for (const [re, k] of rules) if (re.test(p)) return k;
    return 'unknown';
  };
  const sample = async (input) => ({text: 'ok', truncated: false});
  sample.json = async (input, opts) => {
    const p = typeof input === 'string' ? input : input.map(m => m.content).join('\n');
    const k = pick(p); __calls.push(['json', k, opts?.modelTier, !!opts?.webSearch]); window.__lastPrompt = p;
    await new Promise(r => setTimeout(r, 60));
    if (opts?.onText) opts.onText({text: '{"x":1}', delta: '{"x":1}'});
    const v = C[k]; if (!v) throw {code: 'invalid_json', message: 'no canned ' + k};
    return typeof v === 'function' ? v(p) : JSON.parse(JSON.stringify(v));
  };
  sample.limits = async () => ({maxPromptBytes: 262144, webSearch: true});
  const mcp = {async callTool(server, tool, input) { __calls.push(['mcp', server, tool, input]); await new Promise(r => setTimeout(r, 10)); return {content: [{type: 'text', text: JSON.stringify({id: 'ev_' + Math.random().toString(36).slice(2, 7)})}], payload: {id: 'ev_' + Math.random().toString(36).slice(2, 7)}}; }};
  const tts = {async speak(x, o) { __calls.push(['tts', Array.isArray(x) ? x.length + ' lines' : String(x).slice(0, 30), o?.language || '']); }, async stop() {}, onState() {}, onLine() {}};
  let dActive = false; const dl = {f: null, p: null, s: null};
  const dict = {async start(o) { dActive = true; __calls.push(['dict.start', o?.language]); dl.s?.({state: 'listening'}); }, async stop() { dActive = false; dl.s?.({state: 'idle', reason: 'stopped'}); }, active: () => dActive,
    onFinal(f) { dl.f = f; }, onPartial(f) { dl.p = f; }, onState(f) { dl.s = f; }};
  window.__dict = dl;
  const caps = {user: {id: async () => 'u-test'}, db, sample, mcp, tts, dictation: dict, downloads: {async save(o) { __calls.push(['download', o.filename]); }}};
  window.claude = {use: n => new Promise(r => setTimeout(() => r(caps[n] ?? null), 15)), hot: {snapshot(f) { window.__snapFn = f; }, ready(cb) { window.__readyCb = cb; }}};
})();

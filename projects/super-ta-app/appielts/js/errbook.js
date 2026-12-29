/* errbook.js — Sổ lỗi: gom lỗi theo NHÓM (không theo từng câu) để bắt được lỗi lặp lại.
   - Mọi bài nói/viết do AI chấm đều ghi lỗi kèm nhóm (k).
   - Một nhóm xuất hiện ở ≥ 2 bài khác nhau → "lỗi lặp": bắt buộc luyện sửa (~3 phút/nhóm, tối đa 2 nhóm/ngày) TRƯỚC bài mới.
   - Luyện sửa = sửa lại chính câu sai của mình + tự đặt 2 câu mới đúng quy tắc (AI chấm), làm lại đến khi đúng hết.
   - Đã sửa khi: luyện đạt ở 2 ngày khác nhau VÀ 2 bài nói/viết liền sau đó không mắc lại. Mắc lại → quay về bắt buộc.
   - Bài kiểm tra unit: lỗi đang sửa xuất hiện ≥ 2 lần trong 1 phần → phần đó chưa đạt. */
'use strict';
const ERRK = {
  sva: {n: 'Chia động từ theo chủ ngữ', r: 'Chủ ngữ số ít (he, she, it, my mum, everyone, the city, nobody) → động từ thêm -s/-es; have → has; do → does. "There is" + số ít, "there are" + số nhiều. Sau does/doesn\'t, can, will… động từ giữ nguyên mẫu.',
    p: 'chủ ngữ số ít (my mother, my city, it, everyone…) + động từ hiện tại đơn',
    ex: [['My mom accept me.', 'My mom accepts me.'], ['It help me relax after work.', 'It helps me relax after work.'], ['There is many shops near my house.', 'There are many shops near my house.']]},
  tense: {n: 'Sai thì động từ', r: 'Chuyện đã qua (yesterday, last year, ago, when I was a child) → quá khứ: went, visited. Thói quen bây giờ → hiện tại đơn. Việc kéo dài từ trước tới nay (for, since, ever) → have/has + V3.',
    p: 'một mốc thời gian (last year, since 2020, every day…) và động từ đúng thì',
    ex: [['Last year I visit Da Nang with my family.', 'Last year I visited Da Nang with my family.'], ['I live here since 2015.', 'I have lived here since 2015.'], ['When I was a child, I usually play football.', 'When I was a child, I usually played football.']]},
  frag: {n: 'Câu cụt / ghép câu sai', r: 'Mỗi câu cần chủ ngữ + động từ chính. "Because …" là mệnh đề phụ: nối vào câu chính, không đứng một mình, không dùng cùng "so". Câu có "who/which" vẫn phải có động từ chính.',
    p: 'một câu có "because" hoặc "who/which" nối đúng vào câu chính',
    ex: [['Because it is quiet, so I like it.', 'Because it is quiet, I like it.'], ['My hometown very beautiful.', 'My hometown is very beautiful.'], ['I think the children who need to live with their family.', 'I think the children need to live with their family.']]},
  art: {n: 'Mạo từ a / an / the', r: 'Danh từ đếm được số ít cần a/an/the (a job, an apple). Không dùng "a" với số nhiều hoặc danh từ không đếm được. Dùng "the" khi người nghe biết rõ là cái nào hoặc chỉ có một (the sea, the government).',
    p: 'một danh từ đếm được số ít có a/an/the đúng chỗ',
    ex: [['I dislike a noisy sounds.', 'I dislike noisy sounds.'], ['My father is teacher.', 'My father is a teacher.'], ['I often go to beach in summer.', 'I often go to the beach in summer.']]},
  num: {n: 'Số ít / số nhiều, danh từ đếm được', r: 'Sau many, a lot of, some, two… danh từ đếm được thêm -s (many trees). Danh từ không đếm được không thêm -s, không dùng "a": information, advice, traffic, furniture, homework, equipment. "people" đã là số nhiều.',
    p: 'một danh từ số nhiều sau many / a lot of, hoặc một danh từ không đếm được (advice, traffic…)',
    ex: [['There are many tree in my village.', 'There are many trees in my village.'], ['She gave me some useful advices.', 'She gave me some useful advice.'], ['Most peoples in my city ride motorbikes.', 'Most people in my city ride motorbikes.']]},
  vform: {n: 'Dạng động từ (to V / V-ing / nguyên mẫu)', r: 'Sau can/will/should/must và do/does/did → động từ nguyên mẫu. enjoy, avoid, finish, mind + V-ing. want, decide, plan, hope + to V. Sau giới từ (in, about, of, for, by) → V-ing.',
    p: 'enjoy/avoid + V-ing, hoặc want/plan + to V, hoặc giới từ + V-ing',
    ex: [['I enjoy to cook with my mom.', 'I enjoy cooking with my mom.'], ['She can speaks English well.', 'She can speak English well.'], ["I'm interested in learn English.", "I'm interested in learning English."]]},
  wform: {n: 'Từ loại (tính từ, trạng từ, danh từ)', r: 'Tính từ đứng trước danh từ và sau "be" (a quiet place, it is quiet); trạng từ bổ nghĩa cho động từ (speak fluently). "very" không đứng trước động từ: dùng "really like" hoặc "like … very much".',
    p: 'một tính từ trước danh từ và một trạng từ sau động từ',
    ex: [['I very like my hometown.', 'I really like my hometown.'], ['She speaks English very good.', 'She speaks English very well.'], ['It is a convenience place to live.', 'It is a convenient place to live.']]},
  colloc: {n: 'Kết hợp từ (collocation)', r: 'Học cả cụm, không dịch từng chữ: make a decision (không "do a decision"), heavy traffic (không "big traffic"), do exercise, take a photo, spend time + V-ing.',
    p: 'một cụm kết hợp từ đúng (make a decision, heavy traffic, do exercise…)',
    ex: [['I need to do a decision soon.', 'I need to make a decision soon.'], ['There is a lot of big traffic in Hanoi.', 'There is a lot of heavy traffic in Hanoi.'], ['I like to make exercise every morning.', 'I like to do exercise every morning.']]},
  prep: {n: 'Giới từ', r: 'in + tháng/năm/thành phố, on + ngày, at + giờ. Giới từ đi theo cụm: interested in, good at, depend on, listen to, show sth to sb. Không thêm giới từ sau discuss, visit, enter.',
    p: 'một giới từ thời gian hoặc một cụm có giới từ cố định (depend on, interested in…)',
    ex: [['I was born on 2005.', 'I was born in 2005.'], ['It depends of the weather.', 'It depends on the weather.'], ['We discussed about the plan.', 'We discussed the plan.']]},
  order: {n: 'Trật tự từ', r: 'Chủ ngữ + động từ + tân ngữ + nơi chốn + thời gian. Tính từ đứng trước danh từ. Câu hỏi gián tiếp không đảo: "I don\'t know where he lives".',
    p: 'một câu có cả nơi chốn và thời gian, hoặc một câu hỏi gián tiếp (I wonder where…)',
    ex: [["I don't know where does he live.", "I don't know where he lives."], ['I go every day to school by bike.', 'I go to school by bike every day.'], ['She has a car very expensive.', 'She has a very expensive car.']]},
  pron: {n: 'Thiếu chủ ngữ / sai đại từ', r: 'Câu tiếng Anh luôn cần chủ ngữ (It is hot…, It helps me…). Không lặp chủ ngữ bằng đại từ ("My father he…"). Dùng đúng he/she/it/they và his/her/its/their.',
    p: 'một câu bắt đầu bằng "It" làm chủ ngữ và một câu có his/her/their',
    ex: [['Is very hot in summer.', 'It is very hot in summer.'], ['My father he works in a bank.', 'My father works in a bank.'], ['My sister loves his job.', 'My sister loves her job.']]},
  comp: {n: 'So sánh hơn / nhất', r: 'Tính từ ngắn: bigger / the biggest; tính từ dài: more modern / the most modern. Không ghép "more bigger". So sánh hơn cần "than".',
    p: 'một câu so sánh hơn có "than" và một câu so sánh nhất',
    ex: [['Hanoi is more bigger than Hue.', 'Hanoi is bigger than Hue.'], ['This is the most cheap restaurant.', 'This is the cheapest restaurant.'], ['Life in the city is busier the countryside.', 'Life in the city is busier than in the countryside.']]},
  rel: {n: 'Mệnh đề quan hệ', r: 'who cho người, which/that cho vật, where cho nơi chốn. Không lặp chủ ngữ/tân ngữ sau who/which. Câu có mệnh đề who/which vẫn cần động từ chính.',
    p: 'một câu có who / which / where',
    ex: [['I have a friend who she lives in Japan.', 'I have a friend who lives in Japan.'], ['This is the house which I grew up.', 'This is the house where I grew up.'], ['The book who I read was great.', 'The book which I read was great.']]},
  pass: {n: 'Câu bị động', r: 'Bị động = be + V3, "be" chia theo thì: is built / was built / has been built. Không bỏ "be", không dùng V2 thay V3.',
    p: 'một câu bị động (be + V3)',
    ex: [['The temple built in 1070.', 'The temple was built in 1070.'], ['English is speak all over the world.', 'English is spoken all over the world.'], ['The road was repair last year.', 'The road was repaired last year.']]},
  cond: {n: 'Câu điều kiện', r: 'Loại 1: If + hiện tại, will + V. Loại 2 (giả định): If + quá khứ, would + V. Không dùng will/would trong vế "If".',
    p: 'một câu điều kiện loại 1 hoặc loại 2',
    ex: [['If it will rain, I will stay at home.', 'If it rains, I will stay at home.'], ['If I have more money, I would travel abroad.', 'If I had more money, I would travel abroad.'], ['If I were you, I will study harder.', 'If I were you, I would study harder.']]},
  word: {n: 'Dùng sai từ / sai nghĩa', r: 'Chọn từ đúng nghĩa trong ngữ cảnh, không dịch từng chữ từ tiếng Việt: restore my energy (không "retract"), lend (cho mượn) ≠ borrow (mượn), teach (dạy) ≠ learn (học).',
    p: 'một câu dùng đúng cặp từ dễ nhầm (lend/borrow, teach/learn, say/tell…)',
    ex: [['Sleeping helps me retract my energy.', 'Sleeping helps me restore my energy.'], ['Can you borrow me your pen?', 'Can you lend me your pen?'], ['I want to learn my brother how to swim.', 'I want to teach my brother how to swim.']]},
  task: {n: 'Lệch câu hỏi / sai format đề', r: 'Câu đầu trả lời thẳng đúng điều được hỏi, đúng thì của câu hỏi ("Do you…?" → hiện tại, "Did you…?" → quá khứ). Bài viết đúng dạng đề: Task 1 có overview, không nêu ý kiến; Task 2 có quan điểm rõ và trả lời đủ các ý của đề.',
    p: 'một câu hỏi IELTS ngắn kèm câu trả lời đầu tiên trả lời thẳng',
    ex: [['Q: Where do you live? — I like living in a big city.', 'Q: Where do you live? — I live in a big city.'], ['Q: What did you do last weekend? — I usually go shopping.', 'Q: What did you do last weekend? — I went shopping.'], ['Q: Do you like cooking? — Cooking is a popular hobby in Vietnam.', 'Q: Do you like cooking? — Yes, I really like cooking.']]},
  spell: {n: 'Chính tả', r: 'Kiểm tra các từ hay viết sai: environment, government, necessary, beautiful, because, which, their/there.',
    p: 'một câu có environment / government / necessary',
    ex: [['I think the enviroment is important.', 'I think the environment is important.'], ['The goverment should help poor people.', 'The government should help poor people.'], ['It is neccessary to study hard.', 'It is necessary to study hard.']]},
  other: {n: 'Lỗi khác', r: '', p: '', ex: []},
};
const EB_MAX_DAY = 2;

const Errbook = {
  migrating: false,
  E() { return Store.eb?.k || {}; },
  name(k) { return ERRK[k]?.n || k; },
  norm(e) { const k = ERRK[str(e?.k)] ? str(e.k) : 'other'; return {wrong: str(e?.wrong).slice(0, 160), right: str(e?.right).slice(0, 160), why: str(e?.why).slice(0, 120), k}; },
  /* phần thêm vào prompt chấm: cách ghi nhóm lỗi + các lỗi đang sửa cần soi kỹ */
  spec: '{"wrong":"trích nguyên văn","right":"sửa","why":"≤ 12 từ tiếng Việt","k":"mã nhóm lỗi"}',
  note() {
    const E = this.E(), w = this.watch();
    const keys = Object.entries(ERRK).map(([k, v]) => `${k} = ${v.n}`).join('; ');
    return `Mỗi lỗi ghi "k" là mã 1 nhóm: ${keys}.${w.length ? `\nNgười học ĐANG SỬA các lỗi lặp sau — soi kỹ từng câu, gặp lỗi thuộc nhóm này thì PHẢI ghi ra (kể cả khi đã đủ số lỗi khác): ${w.map(k => `${k} (${ERRK[k].n}; ví dụ lỗi cũ của họ: "${E[k].ex?.[0]?.w || ERRK[k].ex[0]?.[0] || ''}")`).join('; ')}.` : ''}`;
  },
  prio(k) { const e = this.E()[k] || {}; return (e.ss || 0) * 10 + (e.rel || 0) * 15 + (e.n || 0); },
  /* nhóm đang bắt buộc sửa, nặng nhất trước */
  watch() { const E = this.E(); return Object.keys(E).filter(k => ERRK[k] && k !== 'other' && E[k].s === 'drill').sort((a, b) => this.prio(b) - this.prio(a)); },
  drilledToday(k) { return (this.E()[k]?.dd || []).includes(today()); },
  /* việc bắt buộc hôm nay: nhóm chưa luyện hôm nay, tối đa 2 nhóm/ngày */
  due() {
    const w = this.watch(), done = w.filter(k => this.drilledToday(k)).length;
    return w.filter(k => !this.drilledToday(k)).slice(0, Math.max(0, EB_MAX_DAY - done));
  },
  /* lỗi đang sửa xuất hiện bao nhiêu lần trong 1 bài */
  hits(errors) { const w = new Set(this.watch()), out = {}; for (const e of arr(errors)) { const k = this.norm(e).k; if (w.has(k)) out[k] = (out[k] || 0) + 1; } return out; },
  reps(errors) { return Object.entries(this.hits(errors)).filter(([, n]) => n >= 2).map(([k]) => k); },
  fresh() { return {n: 0, ss: 0, s: 'new', ex: [], dd: [], cl: 0, rel: 0, last: ''}; },
  maybeOk(e, t) { if (e.s === 'drill' && new Set(e.dd || []).size >= 2 && (e.cl || 0) >= 2) { e.s = 'ok'; e.okd = t; } },
  addTo(E, k, es, t, src) {
    const e = {...this.fresh(), ...(E[k] || {})};
    e.n += es.length; e.ss += 1; e.last = t;
    e.ex = [...es.map(x => ({w: x.wrong, r: x.right, y: x.why, d: t, src})), ...(e.ex || [])].filter((x, i, a) => x.w && a.findIndex(y => y.w === x.w) === i).slice(0, 6);
    let became = false, relapse = false;
    if (k === 'other') e.s = 'new';
    else if (e.s === 'ok') { e.s = 'drill'; e.dd = []; e.cl = 0; e.rel = (e.rel || 0) + 1; e.since = t; relapse = true; }
    else if (e.s === 'drill') e.cl = 0;
    else if (e.ss >= 2) { e.s = 'drill'; e.dd = []; e.cl = 0; e.since = t; became = true; }
    E[k] = e;
    return {became, relapse};
  },
  async save(E, extra = {}) {
    Store.eb = {...Store.eb, ...extra, k: E};
    App.emit('meta', 'errbook');
    if (!Store.canWrite) return;
    try { await Store.mergeDoc('errbook', {v: 1, ...extra, k: E}, Store.ebExists); Store.ebExists = true; }
    catch (e) { toast('Chưa lưu được sổ lỗi: ' + (e?.code || e)); }
  },
  /* ghi lỗi của 1 bài nói/viết vừa chấm. Trả về: nhóm đang sửa bị mắc lại, nhóm vừa thành lỗi lặp */
  async log(errors, src = '') {
    const list = arr(errors).map(e => this.norm(e)).filter(e => e.right && e.wrong);
    const t = today(), E = JSON.parse(JSON.stringify(this.E())), before = new Set(this.watch()), by = {};
    for (const e of list) (by[e.k] ||= []).push(e);
    const out = {hit: [], fresh: [], relapse: []};
    for (const [k, es] of Object.entries(by)) {
      const r = this.addTo(E, k, es, t, src);
      if (before.has(k)) out.hit.push(k);
      if (r.became) out.fresh.push(k);
      if (r.relapse) out.relapse.push(k);
    }
    for (const k of before) if (!by[k] && E[k]) { E[k].cl = (E[k].cl || 0) + 1; this.maybeOk(E[k], t); }
    await this.save(E);
    return out;
  },
  async drilled(keys) {
    const t = today(), E = JSON.parse(JSON.stringify(this.E()));
    for (const k of keys) { if (!E[k]) continue; E[k].dd = [...new Set([...(E[k].dd || []), t])].slice(-6); this.maybeOk(E[k], t); }
    await this.save(E);
  },
  /* câu để luyện sửa: câu sai của chính người học trước, thiếu thì lấy câu mẫu */
  items(k) {
    const same = (a, b) => Grade.en(a).flat().join(' ') === Grade.en(b).flat().join(' ');
    const own = (this.E()[k]?.ex || []).filter((x, i, a) => x.w && x.r && !same(x.w, x.r) && a.findIndex(y => same(y.w, x.w)) === i).slice(0, 3).map(x => ({wrong: x.w, right: x.r, alt: [], why: x.y || '', own: true}));
    const st = (ERRK[k]?.ex || []).filter(([w]) => !own.some(o => o.wrong === w)).map(([w, r]) => ({wrong: w, right: r, alt: [], why: ''}));
    return [...own, ...st].slice(0, 3);
  },
  checkPrompt(groups) {
    return `Bạn là giáo viên tiếng Anh, chấm câu LUYỆN SỬA LỖI của người Việt. Với mỗi câu: "ok" = true khi câu đúng ngữ pháp và tự nhiên, ĐẶC BIỆT đúng ở nhóm lỗi đang luyện, và câu có chỗ áp dụng quy tắc đó (đúng yêu cầu). Không bắt lỗi chính tả nhỏ, dấu câu. Nếu chưa đạt: "right" = câu sửa tối thiểu, "why" ≤ 15 từ tiếng Việt.
${groups.map(g => `Nhóm "${ERRK[g.k].n}" — quy tắc: ${ERRK[g.k].r}\nYêu cầu: câu phải có ${ERRK[g.k].p}.\n${g.sents.map((s, i) => `[${g.k}#${i + 1}] ${s}`).join('\n')}`).join('\n\n')}
Chỉ trả JSON, đúng thứ tự các câu ở trên: {"items":[{"ok":true,"right":"","why":""}]}`;
  },
  /* lần đầu dùng bản có sổ lỗi: phân loại lỗi cũ (lỗi trong unit + thẻ lỗi) để phát hiện lỗi đã lặp */
  async migrate() {
    if (this.migrating || !Store.canWrite || Store.ebExists !== false || Store.examExists == null) return;
    const C = Exam.ex('ielts').course, src = [];
    for (const e of C?.errs || []) src.push({wrong: str(e.wrong), right: str(e.right), why: str(e.why)});
    for (const c of Store.live()) {
      if (c.cf !== 'IELTS' || !/❌/.test(c.v || '')) continue;
      const m = String(c.v).match(/❌\s*(.+?)\s*→\s*✅\s*(.+?)(?:\s·\s(.*))?$/);
      if (m) src.push({wrong: m[1], right: m[2], why: m[3] || ''});
    }
    const list = src.filter((e, i, a) => e.wrong && e.right && a.findIndex(x => x.wrong === e.wrong) === i).slice(0, 30);
    if (list.length && !AI.ok()) return;
    this.migrating = true;
    try {
      let ks = [];
      if (list.length) {
        const r = await AI.json(`Phân loại lỗi tiếng Anh của người Việt vào nhóm. Mã nhóm: ${Object.entries(ERRK).map(([k, v]) => `${k} = ${v.n}`).join('; ')}.
${list.map((e, i) => `${i + 1}. sai: "${e.wrong}" → đúng: "${e.right}"${e.why ? ` (${e.why})` : ''}`).join('\n')}
Chỉ trả JSON: {"k":["mã nhóm của lỗi 1","mã nhóm của lỗi 2", …]} — đúng ${list.length} mã, theo thứ tự.`, {modelTier: 'default', cache: false});
        ks = arr(r?.k).map(str);
      }
      if (Store.ebExists !== false) return;
      const E = {}, t = today();
      list.forEach((e, i) => this.addTo(E, ERRK[ks[i]] ? ks[i] : 'other', [{...e, k: ks[i]}], t, 'cũ'));
      await this.save(E, {mig: t, migN: list.length});
      if (this.watch().length) Cal.sync?.();
    } catch (e) { console.warn('errbook migrate', e); }
    finally { this.migrating = false; }
  },
  /* ---------- trang Sổ lỗi ---------- */
  stat(k) {
    const e = this.E()[k] || this.fresh();
    return {e, days: new Set(e.dd || []).size, clean: Math.min(2, e.cl || 0)};
  },
  row(k) {
    const {e, days, clean} = this.stat(k), K = ERRK[k], drill = e.s === 'drill', due = this.due().includes(k);
    const chip = drill ? `<span class="chip bad">${due ? 'BẮT BUỘC HÔM NAY' : this.drilledToday(k) ? 'đã luyện hôm nay' : 'đang sửa'}</span>` : e.s === 'ok' ? '<span class="chip ok">✓ đã sửa</span>' : '<span class="chip">theo dõi</span>';
    const prog = drill ? `<div class="ebprog"><span class="${days >= 2 ? 'ok' : ''}">Luyện đạt: ${Math.min(2, days)}/2 ngày</span><span class="${clean >= 2 ? 'ok' : ''}">Bài nói/viết sạch liền sau: ${clean}/2</span></div>` : '';
    return `<div class="card sec eb"><div class="row"><b style="flex:1">${esc(K.n)}</b>${chip}</div>
<p class="mute">Mắc ${e.n} lỗi ở ${e.ss} bài · lần cuối ${e.last ? fmtD(e.last) : '—'}${e.rel ? ` · đã tái phạm ${e.rel} lần sau khi sửa` : ''}</p>${prog}
${K.r ? `<p><b>Quy tắc:</b> ${esc(K.r)}</p>` : ''}${(e.ex || []).slice(0, 3).map(x => `<p><span class="bad">✗ ${esc(x.w)}</span> → <b class="ok">${esc(x.r)}</b>${x.y ? `<br><small class="mute">${esc(x.y)}</small>` : ''}</p>`).join('')}
${k !== 'other' ? `<div class="row end"><button class="btn ${due ? '' : 'ghost'} sm" data-act="ebDrill" data-k="${k}" ${AI.ok() ? '' : 'disabled'}>${due ? 'Luyện sửa ngay' : 'Luyện thêm'}</button></div>` : ''}</div>`;
  },
};

UI.views['so-loi'] = {
  html() {
    const wait = loadingBlock(); if (wait) return `<h1>Sổ lỗi</h1>${wait}`;
    if (Store.ebExists === false) setTimeout(() => Errbook.migrate(), 0);
    const E = Errbook.E(), keys = Object.keys(E).filter(k => ERRK[k]).sort((a, b) => Errbook.prio(b) - Errbook.prio(a));
    const drill = keys.filter(k => E[k].s === 'drill'), neu = keys.filter(k => E[k].s === 'new'), ok = keys.filter(k => E[k].s === 'ok'), due = Errbook.due();
    const sec = (t, list, empty) => `<section class="sec"><h2>${t} (${list.length})</h2>${list.length ? list.map(k => Errbook.row(k)).join('') : `<p class="mute">${empty}</p>`}</section>`;
    return `<h1>Sổ lỗi</h1>
<section class="hero"><div><small>Lỗi lặp lại bắt buộc sửa</small><div class="big2" style="font-size:clamp(26px,4vw,38px);margin:8px 0">${drill.length ? `${drill.length} nhóm đang sửa` : 'Chưa có lỗi lặp'}</div>
<p class="mute">${due.length ? `Hôm nay phải luyện: ${due.map(k => esc(ERRK[k].n)).join(' + ')} (~${due.length * 3} phút) — làm trước bài mới.` : drill.length ? 'Đã luyện xong phần bắt buộc hôm nay. Lỗi chỉ tính là đã sửa khi bài nói/viết sau đó không mắc lại.' : 'Mỗi bài nói/viết được chấm, lỗi tự vào sổ theo nhóm.'}</p>
${due.length ? `<div class="row"><button class="btn" data-act="ebDue" ${AI.ok() ? '' : 'disabled'}>Luyện sửa ngay · ${due.length * 3}'</button></div>` : ''}${Store.eb?.mig && Store.eb?.migN ? `<p class="mute" style="font-size:13px">${Store.eb.migN} lỗi cũ đã được phân loại vào sổ ngày ${fmtD(Store.eb.mig)}.</p>` : ''}</div>
<div><small>Cách hoạt động</small><ol class="steps" style="margin-top:8px">
<li><span class="num">1</span><span class="txt"><b>Gom theo nhóm lỗi</b><span>Mọi bài nói/viết được chấm: lỗi được xếp vào nhóm (chia động từ, câu cụt, mạo từ…). Sổ theo dõi nhóm lỗi, không chỉ từng câu.</span></span></li>
<li><span class="num">2</span><span class="txt"><b>Mắc ở ≥ 2 bài → bắt buộc sửa</b><span>Mỗi ngày luyện tối đa 2 nhóm (~3 phút/nhóm), trước bài mới: sửa lại chính câu sai của bạn + tự đặt 2 câu mới đúng quy tắc.</span></span></li>
<li><span class="num">3</span><span class="txt"><b>Đã sửa = luyện đạt 2 ngày + 2 bài sạch</b><span>Sau đó 2 bài nói/viết liền nhau không mắc lại. Mắc lại → quay về bắt buộc.</span></span></li>
<li><span class="num">4</span><span class="txt"><b>Bài kiểm tra unit</b><span>Lỗi đang sửa xuất hiện ≥ 2 lần trong 1 phần → phần đó chưa đạt. Trước khi nói/viết, app nhắc danh sách lỗi cần tránh.</span></span></li>
</ol></div></section>
${sec('Đang sửa (bắt buộc)', drill, 'Không có nhóm lỗi nào lặp lại ở 2 bài trở lên.')}
${sec('Đang theo dõi (mới gặp 1 bài)', neu, 'Chưa có.')}
${sec('Đã sửa', ok, 'Chưa có nhóm nào qua đủ điều kiện.')}`;
  },
};

/* danh sách lỗi cần tránh, hiện trước khi nói/viết */
function ebChecklist() {
  const w = Errbook.watch().slice(0, 3); if (!w.length) return '';
  return `<div class="note ebcheck"><b>Trước khi nói/viết — lỗi bạn đang sửa, đừng lặp lại:</b>${w.map(k => `<div>• <b>${esc(ERRK[k].n)}</b>: ${esc(ERRK[k].r.split('. ')[0])}.</div>`).join('')}</div>`;
}
ACT.ebDrill = b => Course.startDrill([b.dataset.k], {extra: !Errbook.due().includes(b.dataset.k)});
ACT.ebDue = () => { const d = Errbook.due(); if (d.length) Course.startDrill(d); };

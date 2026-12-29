(function(){
const C = window.__canned;
C.judge = {pass: true, score: 85, reason: 'Dùng đúng cụm', better: ''};
C.cardai = {fixed: "I'm swamped with work", issues: [], meaning: 'Ngập đầu trong công việc', pinyin: '', example: "I'm swamped with work this week.", code: 501, why: 'công việc', related: [{x: 'snowed under', v: 'bận ngập đầu (thân mật hơn)'}]};
C.chat = {reply: 'Hi there! What would you like to order today?', py: '', vi: 'Chào bạn, hôm nay bạn muốn gọi gì?', fixes: [{wrong: 'I want order', right: 'I would like to order', why: 'lịch sự hơn'}], used: [], mixed: false};
C.chatend = {score: 74, criteria: {fluency: 7, accuracy: 7, vocab: 8, target: 7, separation: 9}, summary: 'Khá tốt.', strengths: ['Tự nhiên'], errors: [{wrong: 'I want order', right: 'I would like to order', why: 'lịch sự'}], next: ['Dùng thêm cụm mục tiêu'], cards: [{x: 'I would like to order', v: 'Tôi muốn gọi món (lịch sự)'}]};
C.coach = {verdict: 'Đúng nhịp', good: ['Ôn đều'], risks: ['Ít nói'], plan: [{day: 'Thứ 2', todo: 'Ôn 20 thẻ'}], rule: 'Không bỏ ngày nào'};
C.il = {title: 'Museum tour', context: 'You will hear a guide talking about a museum.', speakers: {A: 'female'}, script: [{sp: 'A', t: 'Welcome to the city museum. The tour starts at 9.30 and lasts two hours.'}, {sp: 'A', t: 'Tickets cost 15 pounds for adults. The café is on the second floor.'}],
  questions: Array.from({length: 10}, (_, i) => i % 2 ? {type: 'mcq', q: 'Q' + i + ' Where is the café?', opts: ['A. first floor', 'B. second floor', 'C. basement'], a: 'B', why: 'second floor'} : {type: 'gap', q: 'The tour starts at ______', a: ['9.30', '9:30'], why: 'starts at 9.30'}), tips: ['Đọc trước câu hỏi'], vocab: [{x: 'exhibit', v: 'hiện vật'}]};
C.ir = {title: 'Bees', paras: [{k: 'A', t: 'Bees are important pollinators.'}, {k: 'B', t: 'Their numbers are falling.'}, {k: 'C', t: 'Scientists are worried.'}],
  questions: Array.from({length: 10}, (_, i) => i % 3 === 0 ? {type: 'tfng', q: 'Bees are pollinators.', a: 'TRUE', why: 'A'} : i % 3 === 1 ? {type: 'mcq', q: 'What is falling?', opts: ['numbers', 'prices', 'temperature', 'nothing'], a: 'A', why: 'B'} : {type: 'gap', q: 'Scientists are ______.', a: ['worried'], why: 'C'}), tips: ['Paraphrase'], vocab: [{x: 'pollinator', v: 'loài thụ phấn'}]};
C.iw1 = {kind: 'bar', title: 'Coffee consumption', unit: '%', labels: ['2000', '2010', '2020'], series: [{name: 'Vietnam', values: [10, 20, 35]}, {name: 'Japan', values: [30, 32, 31]}], prompt: 'The chart below shows coffee consumption. Summarise... Write at least 150 words.', plan: ['Mở bài', 'Overview'], tips: ['Viết overview'], vocab: [{x: 'rose sharply', v: 'tăng mạnh'}]};
C.iw2 = {prompt: 'Some people think... Write at least 250 words.', kind: 'opinion', plan: ['Mở bài', 'Thân 1'], ideas: ['cost'], tips: ['Nêu rõ quan điểm'], vocab: [{x: 'detrimental', v: 'có hại'}]};
C.is = {p1: ['Where are you from?', 'Do you work or study?', 'What do you do in your free time?', 'Do you like reading?'], cue: {topic: 'Describe a place you visited', bullets: ['where it is', 'when you went', 'what you did'], end: 'and explain why you liked it'}, tips: ['Mở rộng câu trả lời'], vocab: [{x: 'breathtaking', v: 'đẹp nghẹt thở'}]};
C.is3 = {theme: 'Tourism', qs: ['Why do people travel?', 'Is tourism good?', 'How will travel change?'], tips: ['Giải thích lý do'], vocab: [{x: 'mass tourism', v: 'du lịch đại trà'}]};
C.hl = {items: [{script: [{sp: '男', t: '你明天有空吗？', py: 'nǐ míngtiān yǒu kòng ma'}, {sp: '女', t: '有，怎么了？', py: 'yǒu'}], qs: [{q: '问：女的明天怎么样？', opts: ['有空', '很忙', '生病了', '出差'], a: 'A', why: 'cô ấy rảnh'}]}, {script: [{sp: '男', t: '这件衣服多少钱？'}], qs: [{q: '问：男的在做什么？', opts: ['买衣服', '吃饭', '看书', '跑步'], a: 'A', why: ''}]}, {script: [{sp: '女', t: '我们坐地铁去吧。'}], qs: [{q: '问：他们怎么去？', opts: ['坐地铁', '开车', '走路', '骑车'], a: 'A', why: ''}]}], tips: ['Nghe từ khoá'], vocab: [{x: '有空', p: 'yǒu kòng', v: 'rảnh'}]};
C.hr = {passages: [{t: '中国人喜欢喝茶①。', qs: [{q: '①', opts: ['茶', '水', '饭', '书'], a: 'A', why: ''}]}, {t: '北京是中国的首都。', qs: [{q: '北京是什么？', opts: ['首都', '小城', '农村', '国家'], a: 'A', why: ''}]}], tips: ['Đọc câu hỏi trước'], vocab: [{x: '首都', p: 'shǒudū', v: 'thủ đô'}]};
C.hw = {prompt: '请用下面的词写一篇短文', prompt_vi: 'Dùng các từ sau viết đoạn văn', words: ['旅游', '计划', '准备', '景色', '难忘'], plan: ['Mở bài'], tips: ['Dùng đủ 5 từ'], vocab: [{x: '难忘', p: 'nánwàng', v: 'khó quên'}]};
C.hs = {retell: [{t: '小王每天早上跑步。', py: 'xiǎo wáng'}, {t: '今天天气很好。'}], scene: 'Một gia đình đang ăn tối, con trai kể chuyện ở trường.', qs: [{q: '你喜欢旅游吗？为什么？', py: '', vi: 'Bạn có thích du lịch không?'}], tips: ['Nói đủ ý'], vocab: [{x: '跑步', p: 'pǎobù', v: 'chạy bộ'}]};
C.gw = {crit: {TR: 6, CC: 6, LR: 7, GRA: 6}, summary: 'Ổn', good: ['Rõ ý'], errors: [{wrong: 'peoples', right: 'people', why: 'danh từ số nhiều'}], improve: ['Thêm ví dụ'], model: 'A model paragraph.', vocab: [{x: 'a growing number of', v: 'ngày càng nhiều'}]};
C.gs = {crit: {FC: 6, LR: 6, GRA: 5}, summary: 'Cần mở rộng', good: [], errors: [{wrong: 'I am go', right: 'I went', why: 'thì quá khứ'}], improve: ['Nói dài hơn'], model: 'Sample answer', vocab: []};
C.ghw = {crit: {'内容': 20, '结构': 20, '词汇': 18, '语法': 19}, summary: 'Tốt', good: [], errors: [], improve: ['Thêm liên từ'], model: '范文', vocab: []};
C.ghs = {crit: {'完整': 15, '流利': 14, '词汇': 15, '语法': 13}, summary: 'Chưa đủ ý', good: [], errors: [], improve: ['Kể đủ ý'], model: '范文', vocab: []};
C.draft = {secs: {open: {s: 'Good morning everyone and welcome to the Temple of Literature!', n: 'Chào, giới thiệu'}, info: {s: 'It was built in 1070.', n: '1070 Lý Thánh Tông'}, compare: {s: 'It is older than Harvard.', n: 'so với Harvard 1636'}, story: {s: 'Legend has it...', n: 'rùa'}, interact: {s: 'Can anyone guess?', n: 'hỏi'}, close: {s: 'Let us move on.', n: 'kết'}}, phrases: [{x: 'It dates back to 1070', v: 'Có từ năm 1070'}], facts: [{t: 'Xây năm 1070', src: 'https://example.org/a'}], sources: [{url: 'https://example.org/a', title: 'Nguồn A'}]};
C.suggest = {add: [{t: '82 bia tiến sĩ', en: 'There are 82 stone steles.', src: 'https://example.org/b'}], compare: [{with: 'Harvard', same: 'đại học', diff: 'lâu đời hơn', en: 'about 560 years older than Harvard'}], weak: ['Thiếu trải nghiệm cá nhân']};
C.verify = {items: [{claim: 'built in 1070', verdict: 'đúng', fix: '', src: 'https://example.org/c'}], summary: 'Chính xác'};
C.section = {s: 'Welcome everyone!', n: 'chào', why: 'ngắn gọn'};
C.gtalk = {crit: {cau_truc: 16, noi_dung: 16, ngon_ngu: 15, cuon_hut: 15, phong_thai: 16}, secs: {open: {ok: true, note: 'tốt'}, info: {ok: true, note: ''}, compare: {ok: true}, story: {ok: true}, interact: {ok: true}, close: {ok: true}}, summary: 'Tốt', errors: [], facts_wrong: [], improve: ['Thêm cảm xúc'], model: 'Model text'};
C.gsit = {crit: {binh_tinh: 20, dung_cach: 20, ngon_ngu: 18, ngan_gon: 20}, summary: 'Ổn', errors: [], improve: ['Nói chậm'], model: 'Ladies and gentlemen, please bear with us.', model_vi: 'Xin quý vị chờ'};
})();

/* chuỗi bước nhỏ IELTS */
__canned.cgen = p => {
  const o = {vocab: [{x: 'a knock-on effect', v: 'hiệu ứng dây chuyền'}, {x: 'commute', v: 'đi lại hằng ngày'}]};
  if (/\n"L": 1 đoạn nghe/.test(p)) o.L = {context: 'You will hear a guide.', speakers: {A: 'female'}, script: [{sp: 'A', t: 'Welcome. The tour starts at 9.30, not 9 as printed.'}, {sp: 'A', t: 'The café is on the second floor.'}],
    questions: Array.from({length: 5}, (_, i) => i % 2 ? {type: 'mcq', q: 'Where is the café?', opts: ['first floor', 'second floor', 'basement'], a: 'B', why: 'second floor'} : {type: 'gap', q: 'The tour starts at ______', a: ['9.30'], why: '9.30'})};
  if (/\n"R": 1 bài đọc/.test(p)) o.R = {title: 'Bees', paras: [{k: 'A', t: 'Bees pollinate crops.'}, {k: 'B', t: 'Numbers are falling.'}, {k: 'C', t: 'Scientists are worried.'}],
    questions: Array.from({length: 5}, (_, i) => i % 2 ? {type: 'mcq', q: 'What is falling?', opts: ['numbers', 'prices', 'heat', 'nothing'], a: 'A', why: 'B'} : {type: 'tfng', q: 'Bees pollinate crops.', a: 'TRUE', why: 'A'})};
  if (/\n"W": bước viết/.test(p)) o.W = {prompt: 'Some people think cities should ban cars from the centre. To what extent do you agree or disagree?', point: 'Banning cars reduces air pollution.', tips: ['Câu chủ đề trước', 'Ví dụ cụ thể'],
    ...(/Academic Task 1 có biểu đồ/.test(p) ? {chart: {kind: 'bar', title: 'Commuters by mode', unit: '%', labels: ['2000', '2010', '2020'], series: [{name: 'Car', values: [50, 45, 40]}, {name: 'Bus', values: [30, 35, 40]}]}} : {})};
  if (/\n"S": 2 câu hỏi/.test(p)) o.S = {qs: [{part: 'Part 1', q: 'Do you like cooking?'}, {part: 'Part 3', q: 'Why do fewer young people cook today?'}]};
  return o;
};
__canned.cjudge = p => {
  const bad = /BADANSWER/.test(p);
  return {checks: Array.from({length: 5}, (_, i) => ({ok: !bad || i === 0, why: bad ? 'chưa có giải thích và ví dụ' : 'đạt'})), band: bad ? 5 : 6.5,
    errors: [{wrong: bad ? 'it make life easier' : 'peoples', right: bad ? 'it makes life easier' : 'people', why: 'chia động từ / danh từ số nhiều'}], tip: 'Thêm ví dụ cụ thể có số liệu.', model: 'Banning cars from city centres would markedly improve air quality.'};
};

/* lộ trình theo unit */
(function () {
  const C = window.__canned;
  const keys = p => ((p.match(/khung ([A-Z](?:-[A-Z])+)/) || [])[1] || 'A-R-E').split('-');
  const sents = ks => ks.map((k, i) => ({t: ['Yes, I really love my hometown.', 'Mainly because it is quiet and friendly.', 'For example, last weekend I walked along the river with my friends.', 'Overall, it is a lovely place to grow up.'][i] || 'It is great.', k}));
  const gram = n => Array.from({length: n}, (_, i) => ({wrong: `My brother live${i ? '' : ''} in Hue number ${i + 1}.`, right: `My brother lives in Hue number ${i + 1}.`, alt: [], why: 'chủ ngữ số ít + động từ thêm -s'}));
  const q = p => /khung W-T-Y-F/.test(p) ? {q: 'Describe a place in your hometown you like', bullets: ['where it is', 'when you go there', 'why you like it'], end: 'and explain how you feel about it'} : {q: 'Do you like your hometown?'};
  const chart = {kind: 'bar', title: 'Visitors to the city', unit: 'thousand', labels: ['2010', '2015', '2020'], series: [{name: 'Domestic', values: [100, 150, 210]}, {name: 'Foreign', values: [40, 60, 30]}]};
  const test = p => ({qs: Array.from({length: /khung W-T-Y-F/.test(p) ? 1 : 4}, (_, i) => ({...q(p), q: q(p).q + ' (' + (i + 1) + ')'})), gram: gram(5), spare: [q(p), q(p), q(p)], gram2: gram(3).map((g, i) => ({...g, wrong: `She work in a bank ${i + 1}.`, right: `She works in a bank ${i + 1}.`})),
    w: {prompt: 'Write a paragraph: Should people live near their workplace?', point: '', chart}});
  const PH = ['a close-knit community', 'off the beaten track', 'a laid-back pace of life', 'grow up in', 'a stone’s throw from', 'hustle and bustle', 'within walking distance', 'a lot going on'];
  const CO = [['heavy traffic', 'big traffic'], ['make a decision', 'do a decision'], ['spend time with', 'spend time for'], ['fresh air', 'new air'], ['public transport', 'public traffic'], ['a quiet neighbourhood', 'a silent neighbourhood'], ['take a walk', 'make a walk'], ['the cost of living', 'the price of living']];
  /* "vận dụng": chỉ mục thật sự có trong bài làm (phần trước "A. FORMAT"), thêm 1 trích dẫn bịa để kiểm tra app lọc bỏ */
  const used = p => {
    const ans = p.split('A. FORMAT')[0];
    if (/NOTOOL/.test(ans)) return [];
    const out = [];
    if (/It is easy for me to/i.test(ans)) out.push({id: 's0', q: 'It is easy for me to', ok: true, why: 'đúng công thức'});
    if (/heavy traffic/i.test(ans)) out.push({id: 'c0', q: 'heavy traffic', ok: true, why: 'đúng'});
    if (/close-knit community/i.test(ans)) out.push({id: 'p0', q: 'a close-knit community', ok: true, why: 'tự nhiên'});
    out.push({id: 'c1', q: 'made a quick decision yesterday', ok: true, why: 'bịa'});
    return out;
  };
  const extra = p => /a breath of fresh air/.test(p) ? [{x: 'a breath of fresh air', q: 'a breath of fresh air', why: 'thành ngữ đúng ngữ cảnh'}, {x: 'over the moon', q: 'over the moon', why: 'không có trong bài'}] : [];
  C.upack = p => ({
    models: [{...q(p), sents: sents(keys(p))}, {...q(p), q: 'Is your hometown a good place for young people?', sents: sents(keys(p))}],
    label: {...q(p), q: 'Would you like to live in your hometown in the future?', sents: sents(keys(p))},
    phrases: Array.from({length: 8}, (_, i) => ({x: PH[i], f: i === 0 ? 'live in / grow up in + a close-knit community' : '', v: 'nghĩa ' + (i + 1), ex: 'I grew up in a close-knit community.', sk: i >= 5 ? 'W' : 'S', use: i >= 5 ? 'mở đoạn' : 'Part 1 – câu R'})),
    colloc: CO.map(([x, bad]) => ({x, v: 'nghĩa của ' + x, ex: 'There is ' + x + ' here.', bad})),
    structs: [{n: 'It + is + adj + for sb + to V', f: 'It is + adj + for + sb + to V', v: 'nói điều gì dễ/khó với ai', ex: 'It is easy for me to relax at home.', kw: ['it is', 'for', 'to'], use: 'Part 1, viết'},
      {n: 'The reason why … is that …', f: 'The reason why + S + V + is that + mệnh đề', v: 'giải thích lý do', ex: 'The reason why I love it is that it is calm.', kw: ['the reason why', 'is that'], use: 'Part 1 câu R'},
      {n: 'Not only … but also …', f: 'S + not only V1 + but also V2', v: 'thêm ý', ex: 'It is not only cheap but also convenient.', use: 'viết'}],
    gram: gram(7), guided: [{q: 'Where is your hometown?', hint: 'A: tên nơi · R: vì sao thích · E: 1 chi tiết'}, {q: 'What do you like about it?', hint: 'A · R · E'}, {q: 'Has it changed much?', hint: 'A · R · E'}],
    f432: {q: 'Talk about your hometown and how it has changed.', notes: ['vị trí', 'con người', 'thay đổi gần đây']},
    wmodel: {prompt: 'Write a paragraph about your hometown.', text: 'My hometown is a small city in central Vietnam. It is peaceful and friendly. For example, neighbours often help each other.', notes: ['Câu chủ đề', 'Câu hỗ trợ'], chart},
    wpara: {prompt: 'Write a paragraph: Is it better to live in a small town or a big city?', point: '', chart},
    test: test(p),
  });
  C.uretest = p => test(p);
  C.uqset = p => /BÀI NGHE NGẮN/.test(p)
    ? {context: 'You will hear a guide.', speakers: {A: 'female'}, script: [{sp: 'A', t: 'Welcome. The tour starts at 9.30, not 9.'}, {sp: 'A', t: 'The café is on the second floor.'}],
      questions: Array.from({length: 5}, (_, i) => i % 2 ? {type: 'mcq', q: 'Where is the café?', opts: ['first floor', 'second floor', 'basement'], a: 'B', why: 'second floor'} : {type: 'gap', q: 'The tour starts at ____.', a: ['9.30', 'nine thirty'], why: 'đổi ý'})}
    : {title: 'Hometowns', paras: [{k: 'A', t: 'Many people move to cities.'}, {k: 'B', t: 'Some return home later.'}, {k: 'C', t: 'Small towns are changing.'}],
      questions: Array.from({length: 5}, (_, i) => i % 2 ? {type: 'mcq', q: 'Who return home?', opts: ['some people', 'nobody', 'tourists', 'children'], a: 'A', why: 'B'} : {type: 'tfng', q: 'Many people move to cities.', a: 'TRUE', why: 'A'})};
  C.ugjudge = p => ({items: [0, 1, 2].map(i => ({has: {A: true, R: i !== 2, E: i === 0, W: true, T: true, Y: true, F: true, O: true, C: true}, fix: [{wrong: 'it make me happy', right: 'it makes me happy', why: 'chia động từ', k: 'sva'}], tk: i ? [] : ['s0', 'zz9'], better: 'My hometown is Hue, mainly because it is calm. For example, I often walk by the river.', good: 'Trả lời thẳng'})), tip: 'Luôn thêm ví dụ cụ thể.'});
  C.uf432 = {fix: [{wrong: 'it have many tree', right: 'it has many trees', why: 'chia động từ + số nhiều', k: 'sva'}], phrases: [{x: 'a laid-back pace of life', v: 'nhịp sống thong thả'}], tip: 'Lần 2 nói theo thứ tự: vị trí → con người → thay đổi.'};
  C.uwjudge = p => ({checks: Array.from({length: 5}, (_, i) => ({ok: i !== 4, why: i === 4 ? 'thiếu câu kết' : 'đạt'})), band: 6, used: used(p), extra: [], errors: [{wrong: 'peoples', right: 'people', why: 'danh từ số nhiều', k: 'num'}], tip: 'Thêm câu kết đoạn.', model: 'A model paragraph.'});
  C.utest = p => { const bad = /BADANSWER/.test(p), rp = /REPERR/.test(p); return {checks: Array.from({length: 5}, (_, i) => ({ok: !bad || i === 0 || i === 4, why: bad ? 'thiếu lý do / ví dụ' : 'đạt'})), band: bad ? 4.5 : 6, used: used(p), extra: extra(p),
    errors: [{wrong: 'it make me happy', right: 'it makes me happy', why: 'chia động từ', k: 'sva'}, ...(rp ? [{wrong: 'my mom accept me', right: 'my mom accepts me', why: 'chia động từ', k: 'sva'}] : [])], tip: bad ? 'Thêm because + ví dụ.' : 'Giữ vững.', model: 'Yes, I do, mainly because it is calm. For example, last Sunday I went fishing.'}; };
  C.is1 = {p1: ['Where are you from?', 'Do you like your hometown?', 'What do you do?', 'Do you like your job?', 'What do you do at weekends?', 'Do you like music?'], tips: ['Trả lời A-R-E'], vocab: [{x: 'laid-back', v: 'thong thả'}]};
  C.uwtest = p => { const bad = /BADANSWER/.test(p); return {checks: Array.from({length: 5}, (_, i) => ({ok: !bad || i < 2, why: bad ? 'thiếu câu chủ đề' : 'đạt'})), band: 6, used: used(p), extra: extra(p),
    errors: [{wrong: 'peoples', right: 'people', why: 'danh từ số nhiều', k: 'other'}], tip: 'Thêm câu kết đoạn.', model: 'Living near work saves time. For example, it is easy for me to walk to the office.'}; };
  C.utk = p => ({items: Array.from({length: 5}, (_, i) => /BADUSE/.test(p) && i === 1 ? {ok: false, why: 'sai công thức', better: 'The reason why I love it is that it is calm.', errors: [{wrong: 'The reason why I love it because', right: 'The reason why I love it is that', why: 'thiếu is that', k: 'order'}]} : {ok: true, why: 'đúng', better: '', errors: []})});
  C.ueb = p => { const n = (p.match(/^\[[a-z]+#\d+\]/gm) || []).length; return {items: Array.from({length: n}, (_, i) => /BADDRILL/.test(p) && i === 0 ? {ok: false, right: 'He works in a bank.', why: 'chủ ngữ số ít → động từ + s'} : {ok: true, right: '', why: ''})}; };
  C.ebk = p => ({k: (p.match(/^\d+\. sai: "(.*?)"/gm) || []).map(l => /accept|retract|make me|have many/.test(l) ? 'sva' : /Because/.test(l) ? 'frag' : /noisy sounds/.test(l) ? 'num' : 'other')});
})();

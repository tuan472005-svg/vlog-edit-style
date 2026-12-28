// Canned AI answers for the HSK app prompts (keys chosen by pick() in mock.js)
(function () {
  const C = window.__canned;
  C.hex = p => ({items: [...p.matchAll(/^- (\S+) \(/gm)].map(m => ({w: m[1], zh: `我学${m[1]}。`, py: 'wǒ xué …', vi: `Tôi học từ ${m[1]}.`}))});
  C.hgram = {vi: 'Dùng để nối chủ ngữ với danh từ: A là B. Người Việt hay quên 是 khi nói nghề nghiệp.', form: 'Chủ ngữ + 是 + Danh từ',
    ex: [{zh: '我是学生。', py: 'wǒ shì xuésheng', vi: 'Tôi là học sinh.'}],
    q: [{type: 'mcq', q: '我＿＿学生。', opts: ['是', '很', '吗'], ans: 0, why: '是 nối danh từ'}, {type: 'mcq', q: '他＿＿中国人。', opts: ['是', '不', '好'], ans: 0, why: ''}, {type: 'order', words: ['我', '是', '学生'], ans: '我是学生', alt: [], vi: 'Tôi là học sinh'}]};
  const mcqL = i => ({type: 'mcq', audio: [{s: 'A', t: '你好吗？'}, {s: 'B', t: '我很好。'}], q: `Câu ${i + 1}: B thế nào?`, opts: ['很好', '不好', '很忙'], ans: 0, py: 'nǐ hǎo ma', vi: 'Bạn khỏe không?', why: 'B nói 我很好'});
  const mcqR = i => ({type: 'mcq', text: '我叫小王，我是中国人。', q: `Câu ${i + 1}: 小王 là người nước nào?`, opts: ['Trung Quốc', 'Việt Nam', 'Nhật'], ans: 0, py: 'wǒ jiào xiǎo wáng', vi: 'Tôi tên Tiểu Vương', why: '中国人'});
  const ordW = i => ({type: 'order', words: ['我', '是', '学生'], ans: '我是学生', alt: [], vi: 'Tôi là học sinh'});
  const openS = i => ({type: 'open', audio: [{s: 'A', t: '你叫什么名字？'}], prompt: 'Nghe câu hỏi và trả lời bằng 1 câu tiếng Trung', model: '我叫小王。', py: 'wǒ jiào xiǎo wáng', vi: 'Tôi tên Tiểu Vương'});
  C.hskill = p => {
    const n = Number((p.match(/Soạn (\d+) câu/) || [])[1]) || 5;
    const f = /câu NGHE/.test(p) ? mcqL : /câu ĐỌC/.test(p) ? mcqR : /câu VIẾT/.test(p) ? ordW : openS;
    return {items: Array.from({length: n}, (_, i) => f(i))};
  };
  C.hmock = p => {
    const o = {L: Array.from({length: 10}, (_, i) => mcqL(i)), R: Array.from({length: 10}, (_, i) => mcqR(i))};
    if (/"W":/.test(p)) o.W = Array.from({length: 5}, (_, i) => ordW(i));
    return o;
  };
  /* giáo viên AI kiểm tra câu xếp khác đáp án: đúng khi là 1 câu tự nhiên trong danh sách */
  C.hordchk = p => {
    const got = (p.match(/Người học xếp thành: (\S+)/) || [])[1] || '';
    const words = ((p.match(/Các mảnh từ: (.+)/) || [])[1] || '').split(' | ');
    const good = ['你叫什么名字', '你名字叫什么', '我不是中国人', '他是王老师吗', '我是学生', '他不叫小王'];
    const sig = x => [...x].sort().join('');
    const right = good.find(g => sig(g) === sig(words.join(''))) || '';
    return {ok: good.includes(got), right, reason: good.includes(got) ? 'Đúng ngữ pháp, tự nhiên.' : 'Sai trật tự từ.'};
  };
  C.hjudge = {pass: true, score: 85, reason: 'Đúng ý, đúng ngữ pháp', better: '', py: ''};
})();

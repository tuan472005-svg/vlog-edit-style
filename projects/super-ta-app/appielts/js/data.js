/* ---- Static reference data (not user data) ---- */
const MODS = {ielts: 'IELTS'};
/* the notebook groups cards by skill; code = skill*100 + kind (1 từ vựng & cụm, 2 lỗi cần sửa) */
const TOPICS = {1: 'Listening', 2: 'Reading', 3: 'Writing', 4: 'Speaking', 99: 'Chung'};
const SKILL_NO = {L: 1, R: 2, W: 3, S: 4};
const KINDS = {1: 'Từ vựng & cụm', 2: 'Lỗi cần sửa'};
const SITS = [];
for (const t of [1, 2, 3, 4]) for (const k of [1, 2]) SITS.push([t * 100 + k, t, KINDS[k], k === 1 ? 'Từ/cụm gặp trong bài ' + TOPICS[t] : 'Lỗi sai trong bài ' + TOPICS[t] + ' (cách viết/nói đúng)', 0, 0]);
SITS.push([9901, 99, KINDS[1], 'Từ/cụm chung', 0, 0], [9902, 99, KINDS[2], 'Lỗi chung', 0, 0]);
const SOURCES = ['IELTS', 'Listening', 'Reading', 'Writing', 'Speaking', 'Sách', 'Khác'];
const LV_NAME = ['Mới', 'L1', 'L2', 'L3', 'L4', 'Thuộc'];
const LV_HINT = ['chưa học', 'ôn sau 3 ngày', 'ôn sau 7 ngày', 'ôn sau 3 tuần', 'ôn sau 2 tháng', 'đã qua L4'];
const WEEKDAYS = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

const EXAMS = {
  ielts: {
    name: 'IELTS', lang: 'en', unit: 'band',
    phases: [
      {id: 0, n: 'Đầu vào', target: null, d: 'Làm 1 bài cho mỗi kỹ năng (Nghe, Đọc, Viết, Nói) để biết band hiện tại và xếp giai đoạn.'},
      {id: 1, n: 'Nền tảng', target: 5.5, d: 'Nắm từng dạng câu hỏi, câu đơn–ghép chuẩn, Speaking Part 1, viết đoạn văn mạch lạc.'},
      {id: 2, n: 'Tăng tốc', target: 6.5, d: 'Dạng khó (True/False/Not Given, bẫy đổi ý), Speaking Part 2–3, Task 2 đủ ý – đủ đoạn.'},
      {id: 3, n: 'Về đích', target: 7.0, d: 'Đề mức thi thật, bấm giờ như thi thật, từ vựng ít phổ biến đúng collocation, câu phức không lỗi, bài đầy đủ.'},
    ],
    skills: {L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking'},
    tasks: {L: {s: 'L', n: 'Listening – 1 section'}, R: {s: 'R', n: 'Reading – 1 passage'}, W1: {s: 'W', n: 'Writing Task 1'}, W2: {s: 'W', n: 'Writing Task 2'}, S1: {s: 'S', n: 'Speaking Part 1'}, S: {s: 'S', n: 'Speaking Part 1 + 2'}, S3: {s: 'S', n: 'Speaking Part 3'}},
    topics: ['Education', 'Technology', 'Environment', 'Health', 'Work & careers', 'Cities & housing', 'Travel & tourism', 'Media & advertising', 'Family & society', 'Food & diet', 'Sport & leisure', 'Science', 'Economy & money', 'Arts & culture', 'Crime & law', 'Transport'],
    facts: ['Bài thi gồm 4 kỹ năng, dạng câu hỏi và thang band 0–9 như hiện hành. Hình thức thi (trên máy hay giấy) tuỳ trung tâm — hỏi IDP/British Council tại Việt Nam khi đăng ký.',
      'Listening: 4 phần, 40 câu, ~30 phút. Reading (Academic): 3 bài, 40 câu, 60 phút. Writing: Task 1 (≥150 từ) + Task 2 (≥250 từ), 60 phút. Speaking: 3 phần, 11–14 phút.',
      'Band 7.0 ≈ Listening 30/40, Academic Reading 30/40; band 7.5 ≈ 32–33/40 (thang quy đổi phổ biến, có thể lệch ±1 câu theo đề).',
      'Band tổng = trung bình 4 kỹ năng, làm tròn tới 0.5 gần nhất (.25 làm tròn lên .5; .75 làm tròn lên số nguyên). Task 2 nặng gấp đôi Task 1 trong điểm Writing.',
      'Có One Skill Retake (thi lại 1 kỹ năng) ở một số trung tâm — hỏi trước khi đăng ký.'],
  },
};
const IELTS_BAND_40 = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 2]];

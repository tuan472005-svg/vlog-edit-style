const TOPICS = {"1": "Mở – Nối – Chốt", "2": "Quan điểm & Lập luận", "3": "Kể về mình", "4": "Cảm xúc & Quan hệ", "5": "Học · Làm · Động lực", "6": "Mô tả", "7": "Ăn uống", "8": "Sức khỏe & Cơ thể", "9": "Đi lại · Du lịch · Mua sắm", "10": "Nhờ · Hỏi · Mời", "11": "Video · MXH · Xã hội", "12": "Tour guide Hà Nội", "13": "Cụm động từ", "14": "Ngữ pháp & Chữ Hán", "15": "Lỗi cần tránh", "16": "Nghe & Phát âm", "99": "Chưa phân loại"};
const SITS = [[101, 1, "Chào & mở đầu", "mở bài nói / mở cuộc trò chuyện. EN: \"Today I'm going to talk about…\", \"Let me start with…\". ZH: 大家好 / 今天我想分享…", 5, 4], [102, 1, "Nối ý & chuyển ý", "connectors. EN: however, hence why, as long as, regardless of, meanwhile, notably, besides, on top of that, as a result. ZH: 但是, 所以, 还有, 此外, 或者, 虽然…但是…", 5, 4], [103, 1, "Đưa ví dụ & giải thích thêm", "for example, such as, in other words, what I mean is, to be specific. ZH: 比如, 也就是说", 5, 4], [104, 1, "Kết bài & chốt ý", "to sum up, all in all, that's why…, thanks for listening. ZH: 总之, 谢谢大家", 5, 4], [105, 1, "Cứu nguy", "kéo thời gian, hỏi lại, nhờ nói chậm, hỏi cách nói, diễn đạt lại. EN: \"Let me think for a second\", \"Could you say that again?\", \"How do you say … in English?\", \"rephrase the question\". ZH: 请再说一遍, 请说慢一点, 我没听懂, …怎么说？", 5, 4], [201, 2, "Nêu quan điểm", "\"I tend to lean towards…\", \"Personally…\", \"In my opinion…\". ZH: 我觉得…, 我认为…", 5, 4], [202, 2, "Ưu–nhược & hai mặt", "pros and cons, I can see both sides, there is no denying that, on the one hand. ZH: 有好处也有坏处", 5, 4], [203, 2, "Đồng ý – phản đối – nhượng bộ", "I totally agree, I see your point but…, fair enough. ZH: 我同意 / 我不同意", 5, 4], [204, 2, "Nguyên nhân – kết quả – giải pháp", "because of, lead to, result in, one way to fix this is… ZH: 因为…所以…, 导致", 5, 4], [205, 2, "So sánh, nhấn mạnh & đánh giá", "compared to, the most underrated, you can never go wrong with, can't function without, nothing beats… ZH: 比, 最, 更", 5, 4], [301, 3, "Giới thiệu bản thân & gia đình", "name, age, where from, study, job, family, languages. ZH: 我叫…, 我是…, 我来自…, 我家有…口人", 5, 4], [302, 3, "Thói quen & lịch trình", "usually, it takes me about, squeeze in, adjust my schedule, settled into a routine, every morning. ZH: 每天, 一般, 早上…起床", 5, 4], [303, 3, "Kể chuyện đã xảy ra", "came across, turns out, ended up, long story short, a sticky situation, last weekend. ZH: 昨天, 上周, 后来", 5, 4], [304, 3, "Sở thích, giải trí & lễ hội", "free time, hobbies, music/movies/sport, festivals, birthdays, gifts, go-to spot. ZH: 我的爱好是…, 过节", 5, 4], [305, 3, "Kế hoạch & dự định", "I'm planning to, I'm going to, in the future, next year. ZH: 我打算…, 我想…, 明年", 5, 4], [401, 4, "Cảm xúc & tâm trạng", "panic about, envious, frustrated, exhausted, overwhelmed, cheered up, space out, grumpy. ZH: 我很高兴, 有点累, 紧张", 5, 4], [402, 4, "An ủi – động viên – khen – chúc mừng", "hang in there, you've got this, great job, congrats, you look great. ZH: 加油, 恭喜, 你真棒", 5, 4], [403, 4, "Cảm ơn – xin lỗi – từ chối – đáp lễ", "thank you so much, I'm so sorry, no worries, I'll pass, don't be silly. ZH: 谢谢, 对不起, 没关系, 不用了", 5, 4], [404, 4, "Bạn bè, gia đình & cách cư xử", "get along, set boundaries, inappropriate behaviour, prejudice, spoiled, touchy, look up to. ZH: 朋友, 家人, 相处", 5, 4], [501, 5, "Mục tiêu, động lực & kỷ luật", "willpower, prioritize, productivity, burnout, keep grinding, stick to your principles, step out into the real world. ZH: 目标, 努力, 坚持", 5, 4], [502, 5, "Học tập & thi cử", "midterms, GPA, lecture, assignment, major, retake. ZH: 上课, 考试, 作业, 学生, 老师", 5, 4], [503, 5, "Công việc & nghề nghiệp", "part-time job, internship, deadline, colleague, interview, boss, tour guide / MC work. ZH: 上班, 下班, 工作, 面试", 5, 4], [601, 6, "Mô tả người", "tính cách, ngoại hình, tài năng: stubborn, chatty, affectionate, touchy, hidden talent, pale. ZH: 性格, 高, 帅, 可爱", 5, 4], [602, 6, "Mô tả nơi chốn, nhà cửa & thời tiết", "aesthetic, vibe, gloomy, creepy, crowded, humid, cosy. ZH: 天气, 房间, 热闹", 5, 4], [603, 6, "Mô tả đồ vật & chất lượng", "vintage, nasty, defective, worth it, handmade. ZH: 好用, 便宜, 质量", 5, 4], [701, 7, "Gọi món & đi ăn", "order, menu, takeout, the bill, I'd like…, for here or to go. ZH: 我要…, 来一杯…, 买单", 5, 4], [702, 7, "Nấu nướng & nguyên liệu", "peel, slice, dice, simmer; salmon, seaweed, wood ear mushroom, thai basil, dill, shrimp paste. ZH: 切, 炒, 煮", 5, 4], [703, 7, "Khẩu vị, thèm ăn & đặc sản", "craving, local specialty, spicy, preservatives, my go-to for…. ZH: 好吃, 太辣了, 想吃", 5, 4], [801, 8, "Triệu chứng & đi khám", "sore throat, allergic to, fever, headache, bloated. ZH: 我头疼, 发烧, 看医生", 5, 4], [802, 8, "Ngủ nghỉ, thể dục & ăn uống lành mạnh", "sleep schedule, gym, diet, blood sugar, glycemic index, meal prep. ZH: 睡觉, 运动, 健康", 5, 4], [803, 8, "Cơ thể & hành động thể chất", "throat, waist, eyelid, palm; kick, punch, slap, scoot over. ZH: 身体, 手, 腿", 5, 4], [901, 9, "Di chuyển & hỏi đường", "I'm just heading to…, drop me off, how do I get to…, get lost, take the bus. ZH: 坐公共汽车, 走路, …在哪儿？", 5, 4], [902, 9, "Du lịch, lưu trú & ngoài trời", "book a room, check in, visa, camping tent, outdoorsy, itinerary. ZH: 酒店, 旅游, 护照", 5, 4], [903, 9, "Mua sắm, giá cả & tiền bạc", "how much, discount, too expensive, cut down on, save money, e-wallet. ZH: 多少钱, 太贵了, 便宜点", 5, 4], [904, 9, "Sự cố, khiếu nại & khẩn cấp", "defective, refund, sort out, broke down, lost my wallet, call the police. ZH: 坏了, 退钱, 救命", 5, 4], [1001, 10, "Nhờ giúp & đề nghị lịch sự", "Could you…, Would you mind…, Can you move over a little. ZH: 可以…吗？ 请…, 麻烦你…, 给我…", 5, 4], [1002, 10, "Hỏi thông tin", "what time, where is, how long, how come, who. ZH: 几点, 在哪儿, 多少, 怎么样", 5, 4], [1003, 10, "Xin phép, hẹn, mời & gọi điện", "Are you free…, Let's grab…, Do you want to…, may I speak to… ZH: 一起…吧, 有空吗, 喂", 5, 4], [1101, 11, "Hook & mở video", "Storytime!, In this vlog…, What if I told you…, You won't believe…. ZH: 今天给大家分享…", 5, 4], [1102, 11, "Tương tác khán giả & kêu gọi", "like and subscribe, comment below, let me know, stay tuned. ZH: 点赞, 关注, 留言", 5, 4], [1103, 11, "MXH, công nghệ & xu hướng", "algorithm, scrolling, attention span, instant gratification, bite-sized content, viral, Maxxing. ZH: 手机, 网络, 视频", 5, 4], [1104, 11, "Xã hội & vấn đề đời sống", "mental health, cost of living, burnout, hustle culture, pressure. ZH: 压力, 环境, 社会", 5, 4], [1201, 12, "Chào đón & mở tour", "Welcome to Hanoi, I'll be your guide, today's route. ZH: 欢迎来到河内, 我是你们的导游", 5, 4], [1202, 12, "Thuyết minh Phố Cổ, kiến trúc & lịch sử", "36 streets, 'Hàng' naming rule, tube houses, Temple of Literature, Hoa Lo. ZH: 老街, 历史, 文庙", 5, 4], [1203, 12, "Văn hóa, ẩm thực & chuyển điểm", "local specialty, tradition, next stop, how Hanoians relax. ZH: 下一站, 传统, 美食", 5, 4], [1204, 12, "Điều phối đoàn & an toàn", "please follow me, watch your step, meet back here at…, keep your bags close. ZH: 请跟我来, 小心, 集合", 5, 4], [1301, 13, "Cụm động từ (phrasal verbs)", "verb + particle(s) đứng một mình làm đề mục: get over, break down, put up with…", 30, 0], [1401, 14, "Ngữ pháp & mẫu cấu trúc", "công thức ngữ pháp (EN: get + O + V3, prefer A to B; ZH: S+Time+V+O, 把字句…)", 5, 5], [1402, 14, "Số đếm, thời gian & chữ Hán (ZH)", "số, giờ, ngày, bộ thủ, cách nhớ chữ, đơn vị đếm (个/杯/…)", 0, 10], [1501, 15, "Lỗi cần tránh & nói lại cho tự nhiên", "câu sai/chưa tự nhiên → bản đúng. text = bản ĐÚNG; meaning bắt đầu bằng \"❌ <sai> → ✅ <đúng> · lý do\"", 10, 5], [1601, 16, "Nghe, nối âm & phát âm", "từ/cụm nghe chưa rõ (nguồn NCD/NCDCTT), nối âm, mất âm. Chỉ cần nghĩa + ghi chú nghe.", 50, 20], [9901, 99, "Chưa phân loại (máy chưa chắc)", "Dòng máy chưa đoán được mục → chọn tay ở cột I của sheet KHO (hoặc thêm 1 dòng vào LUẬT).", 0, 0]];
/* ---- Static reference data (not user data) ---- */
const MODS = {kho: '16 mục', ielts: 'IELTS', hsk: 'HSK', tour: 'Tour guide', mc: 'MC'};
const SOURCES = ['TA ms', 'SCDphsTA', 'Mono', 'Cụm từ', 'Free thôi', 'NCD', 'AI conv', 'TT ms', 'SCDphsTT', 'MonoTT', 'NCDCTT', 'Ngữ pháp', 'chữ viết TT', 'AI conv TT', 'Tour guide', 'MC', 'IELTS', 'HSK', 'Khác'];
const LV_NAME = ['Mới', 'L1', 'L2', 'L3', 'L4', 'Thuộc'];
const LV_HINT = ['chưa học', 'ôn sau 3 ngày', 'ôn sau 7 ngày', 'ôn sau 3 tuần', 'ôn sau 2 tháng', 'đã qua L4'];

/* Tour guide: 6-part structure of a talk */
const TOUR_SECS = [
  {k: 'open', n: 'Mở đầu – Chào đón', why: 'Tạo thiện cảm, giới thiệu bản thân, lộ trình và một câu "móc" để khách tò mò.',
    ex: [["Good morning, everyone, and welcome to [nơi]! My name is [tên], and I'll be your guide today.", 'Chào buổi sáng, chào mừng mọi người đến…, mình là…, hướng dẫn viên hôm nay'],
         ["Before we start, here's a quick question: [câu hỏi gợi tò mò]?", 'Trước khi bắt đầu, mình hỏi nhanh một câu…'],
         ["Our tour today will take about two hours, with three main stops.", 'Tour hôm nay khoảng 2 tiếng, 3 điểm dừng chính']]},
  {k: 'info', n: 'Giới thiệu – Thông tin chính', why: '3–5 ý cốt lõi: là gì, khi nào, ai, vì sao quan trọng. Có số liệu cụ thể, nói ngắn từng ý.',
    ex: [["This place was built in [năm] by [ai] to [mục đích].", 'Nơi này được xây năm… bởi… để…'],
         ["What makes it really special is that [điểm đặc biệt].", 'Điều làm nó đặc biệt là…'],
         ["If you look closely at [chi tiết], you'll notice [điều thú vị].", 'Nếu nhìn kỹ…, các bạn sẽ thấy…']]},
  {k: 'compare', n: 'So sánh – Liên hệ', why: 'Nối với điều khách đã biết: một trường đại học, một lễ hội, một tôn giáo, một món ăn ở nước họ. Nêu điểm giống VÀ khác.',
    ex: [["To put that into perspective, it's [số] years older than [mốc quen thuộc].", 'Để dễ hình dung, nó còn lâu đời hơn… [số] năm'],
         ["It's a bit like [điều tương tự] in your country, but [khác biệt].", 'Nó hơi giống… ở nước bạn, nhưng…'],
         ["Unlike in many Western countries, here [khác biệt].", 'Không giống nhiều nước phương Tây, ở đây…']]},
  {k: 'story', n: 'Câu chuyện – Trải nghiệm cá nhân', why: 'Một truyền thuyết/giai thoại + trải nghiệm của chính bạn. Đây là phần khách nhớ lâu nhất.',
    ex: [["Legend has it that [truyền thuyết].", 'Tương truyền rằng…'],
         ["I still remember the first time I came here: [kỷ niệm].", 'Mình vẫn nhớ lần đầu đến đây…'],
         ["When I was a student, my friends and I used to [việc].", 'Hồi còn sinh viên, mình và bạn bè hay…']]},
  {k: 'interact', n: 'Tương tác', why: 'Hỏi đoán, mời chụp ảnh, nếm thử, hỏi đáp – giữ khách chủ động.',
    ex: [["Can anyone guess why [câu hỏi]?", 'Có ai đoán được vì sao…?'],
         ["Feel free to take photos here, but please [lưu ý].", 'Cứ thoải mái chụp ảnh, nhưng vui lòng…'],
         ["Has anyone tried [món/trải nghiệm] before?", 'Có ai từng thử… chưa?']]},
  {k: 'close', n: 'Kết – Chuyển điểm', why: 'Tóm tắt 1 câu, dặn an toàn, giờ tập trung, chuyển sang điểm tiếp theo.',
    ex: [["So, in a nutshell, [tóm tắt].", 'Tóm lại thì…'],
         ["We'll have 15 minutes to look around. Let's meet back here at [giờ].", 'Có 15 phút tự do, tập trung lại đây lúc…'],
         ["Now, let's head over to our next stop, [nơi].", 'Giờ mình cùng sang điểm tiếp theo…']]},
];
const TOUR_TYPES = {
  city: {n: 'City tour', tip: 'Nhiều điểm nối nhau: nhấn mạnh lộ trình, định hướng, an toàn giao thông, nhịp đi bộ; mỗi điểm 3–5 phút nói.'},
  food: {n: 'Food tour', tip: 'Thứ tự món nhẹ → đậm; cách ăn đúng kiểu; nguồn gốc món; hỏi dị ứng/ăn kiêng trước; so sánh với món tương tự ở nước khách.'},
  site: {n: 'Điểm di tích', tip: 'Lịch sử → kiến trúc → ý nghĩa → giai thoại; mốc năm rõ ràng; quy định tham quan (trang phục, khu cấm chụp).'},
  culture: {n: 'Hiện tượng văn hoá', tip: 'Định nghĩa → nguồn gốc → nghi thức từng bước → biến đổi ngày nay → so sánh văn hoá khác → trải nghiệm thật của bạn.'},
};

/* MC */
const MC_SECS = [
  {k: 'open', n: 'Mở màn – Chào mừng'}, {k: 'vip', n: 'Giới thiệu đại biểu / khách mời'},
  {k: 'agenda', n: 'Giới thiệu chương trình'}, {k: 'trans', n: 'Dẫn – chuyển tiết mục'},
  {k: 'interact', n: 'Tương tác khán giả'}, {k: 'fix', n: 'Xử lý sự cố'}, {k: 'close', n: 'Bế mạc – Cảm ơn'},
];
const MCSIT_SECS = [
  {k: 'sign', n: 'Bối cảnh / dấu hiệu'}, {k: 'steps', n: 'Cách xử lý từng bước'},
  {k: 'lines', n: 'Câu mẫu (EN – VI)'}, {k: 'avoid', n: 'Điều cần tránh'},
];
const MC_TIPS = [
  'Nguyên tắc vàng: bình tĩnh – mỉm cười – nói chậm lại. Khán giả nhìn thái độ của MC để biết có sự cố hay không.',
  'Luôn có "câu chữa cháy" và 1–2 mini game/thông tin phụ để lấp thời gian chết.',
  'Phối hợp với điều phối/kỹ thuật bằng tín hiệu tay đã thống nhất trước chương trình.',
  'Đọc tên – chức danh khách mời: xác nhận cách phát âm trước giờ G, ghi phiên âm vào kịch bản.',
];

/* Exams — format notes checked Dec 2026 (see Cài đặt › Nguồn) */
const EXAMS = {
  ielts: {
    name: 'IELTS', lang: 'en', unit: 'band',
    phases: [
      {id: 0, n: 'Đầu vào', target: null, d: 'Làm 1 bài cho mỗi kỹ năng (Nghe, Đọc, Viết, Nói) để biết band hiện tại và xếp giai đoạn.'},
      {id: 1, n: 'Nền tảng', target: 5.5, d: 'Nắm từng dạng câu hỏi, câu đơn–ghép chuẩn, Speaking Part 1, viết đoạn văn mạch lạc.'},
      {id: 2, n: 'Tăng tốc', target: 6.5, d: 'Dạng khó (True/False/Not Given, Matching headings), Speaking Part 2–3, Task 2 đủ ý – đủ đoạn.'},
      {id: 3, n: 'Về đích', target: 7.0, d: 'Bấm giờ như thi thật, từ vựng ít phổ biến đúng collocation, câu phức không lỗi, bài đầy đủ.'},
    ],
    skills: {L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking'},
    tasks: {L: {s: 'L', n: 'Listening – 1 section'}, R: {s: 'R', n: 'Reading – 1 passage'}, W1: {s: 'W', n: 'Writing Task 1'}, W2: {s: 'W', n: 'Writing Task 2'}, S: {s: 'S', n: 'Speaking Part 1 + 2'}, S3: {s: 'S', n: 'Speaking Part 3'}},
    week: {1: 'L', 2: 'R', 3: 'S', 4: 'W2', 5: 'L', 6: 'W1', 0: 'S3'},
    topics: ['Education', 'Technology', 'Environment', 'Health', 'Work & careers', 'Cities & housing', 'Travel & tourism', 'Media & advertising', 'Family & society', 'Food & diet', 'Sport & leisure', 'Science', 'Economy & money', 'Arts & culture', 'Crime & law', 'Transport'],
    facts: ['Từ giữa 2026 IELTS chuyển hẳn sang thi trên máy ở hầu hết quốc gia (một số nơi còn lựa chọn viết tay phần Writing); dạng đề, kỹ năng và thang điểm KHÔNG đổi.',
      'Listening: 4 phần, 40 câu, ~30 phút. Reading: 3 bài, 40 câu, 60 phút. Writing: Task 1 (≥150 từ) + Task 2 (≥250 từ), 60 phút. Speaking: 3 phần, 11–14 phút.',
      'Band 7.0 ≈ Listening 30/40, Academic Reading 30/40; band 7.5 ≈ 32–33/40 (thang quy đổi phổ biến, có thể lệch ±1 câu theo đề).',
      'Có One Skill Retake (thi lại 1 kỹ năng) ở nhiều nước – hỏi trung tâm tại Việt Nam trước khi đăng ký.'],
  },
  hsk: {
    name: 'HSK', lang: 'zh', unit: '%',
    phases: [
      {id: 0, n: 'Đầu vào', target: null, d: 'Làm 1 bài mỗi kỹ năng ở mức HSK 4–5 để xếp giai đoạn phù hợp.'},
      {id: 1, n: 'Nền HSK 4', target: 75, lvl: 4, d: 'Củng cố khoảng 1.200 chữ / 3.245 từ (chuẩn 2021), câu phức cơ bản, đọc–nghe đoạn ngắn.'},
      {id: 2, n: 'HSK 5', target: 75, lvl: 5, d: 'Khoảng 1.500 chữ / 4.316 từ; kể lại – miêu tả tranh – nêu ý kiến; viết 100–200 chữ.'},
      {id: 3, n: 'HSK 6', target: 80, lvl: 6, d: 'Khoảng 1.800 chữ / 5.456 từ; đọc văn bản dài, lập luận, viết bài có bố cục chặt.'},
    ],
    skills: {L: '听 Nghe', R: '读 Đọc', W: '写 Viết', S: '说 Nói'},
    tasks: {L: {s: 'L', n: '听力 Nghe hiểu'}, R: {s: 'R', n: '阅读 Đọc hiểu'}, W: {s: 'W', n: '书写 Viết'}, S: {s: 'S', n: '口语 Nói (5 câu kiểu HSK 3.0)'}},
    week: {1: 'L', 2: 'R', 3: 'S', 4: 'W', 5: 'R', 6: 'L', 0: 'S'},
    topics: ['教育', '工作', '科技', '环境', '健康', '旅游', '传统文化', '家庭', '饮食', '城市生活', '网络与社交媒体', '经济与消费', '人际关系', '体育', '艺术', '交通'],
    facts: ['HSK 3.0 (chuẩn GF0025-2021, 3 bậc – 9 cấp) áp dụng cho HSK 1–6 trên toàn cầu từ 13/12/2026; các kỳ trước đó vẫn là HSK 2.0. Kiểm tra lại dạng đề của kỳ bạn đăng ký trên trang chinesetest.cn.',
      'HSK 5 (3.0): Nghe 35 câu ~25 phút · Đọc 35 câu 35 phút · Viết 2 bài 40 phút (viết theo tranh, viết theo chủ đề). HSK 6: Nghe 40 · Đọc 40 · Viết 2 bài 45 phút.',
      'Từ HSK 4 trở lên có bài thi Nói riêng 5 câu (~23 phút): kể lại 2 đoạn nghe, miêu tả 1 tranh, trả lời 2 câu hỏi.',
      'Từ vựng tích luỹ theo chuẩn 2021: HSK 4 ≈ 3.245 từ/1.200 chữ, HSK 5 ≈ 4.316 từ/1.500 chữ, HSK 6 ≈ 5.456 từ/1.800 chữ (đề cương CTI 11/2025 có điều chỉnh nhỏ).'],
  },
};
const IELTS_BAND_40 = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 2]];
const WEEKDAYS = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

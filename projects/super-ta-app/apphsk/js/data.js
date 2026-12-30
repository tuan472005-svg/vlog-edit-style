/* data.js — HSK 3.0 (đề cương 11/2025): cấp độ, bài phát âm, thông tin kỳ thi */
'use strict';
const LV_NAME = ['Mới', 'L1', 'L2', 'L3', 'L4', 'Thuộc'];
const LV_HINT = ['Chưa học', 'ôn sau 3 ngày', 'ôn sau 7 ngày', 'ôn sau 3 tuần', 'ôn sau 2 tháng', 'đã qua L4'];
const WEEKDAYS = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const KIND = {w: 'Từ vựng', g: 'Ngữ pháp', h: 'Viết tay', e: 'Lỗi trong bài'};
const SKILL = {L: '听 Nghe', R: '读 Đọc', W: '写 Viết', S: '说 Nói'};

/* đề cương HSK 2025 (chinesetest.cn): số từ / chữ / ngữ pháp theo từng cấp */
const LEVELS = {
  1: {w: 300, cum: 300, ch: 246, hw: 0, gr: 70, secs: ['L', 'R'], d: 'Chào hỏi, giới thiệu bản thân, số, thời gian, mua bán đơn giản.'},
  2: {w: 200, cum: 500, ch: 371, hw: 100, gr: 78, secs: ['L', 'R'], d: 'Sinh hoạt hằng ngày, hỏi đường, mua sắm, sở thích; bắt đầu viết tay 100 chữ.'},
  3: {w: 500, cum: 1000, ch: 655, hw: 250, gr: 96, secs: ['L', 'R', 'W'], d: 'Giao tiếp quen thuộc ở trường, nơi làm việc, du lịch; có phần Viết.'},
  4: {w: 1000, cum: 2000, ch: 1096, hw: 400, gr: 95, secs: ['L', 'R', 'W'], d: 'Bàn về chủ đề quen thuộc khá chi tiết, đọc đoạn văn ngắn, viết đoạn ngắn.'},
  5: {w: 1600, cum: 3600, ch: 1527, hw: 550, gr: 70, secs: ['L', 'R', 'W'], d: 'Đọc báo, nghe hội thoại dài, trình bày quan điểm, viết bài có bố cục.'},
};
/* mọi bài kiểm tra trong lộ trình dùng cùng ngưỡng 80% (tỉ lệ đúng mà nghiên cứu dạy học khuyên giữ khi học cái mới) */
const PASS = {lesson: 100, skill: 80, ltest: 80, unit: 80, mock: 80, mockPart: 70, pin: 80, pinTest: 85};

/* 8 bài phát âm cho người bắt đầu từ 0 — so sánh với âm tiếng Việt chỉ là gần đúng, luôn nghe mẫu để bắt chước */
const PIN = [
  {t: 'Thanh điệu (声调)', drill: [['tone', 10], ['tone2', 4]], html: `
<p>Tiếng Trung có <b>4 thanh + 1 thanh nhẹ</b>. Cùng một âm, đổi thanh là đổi nghĩa: <span class="zh nopy">妈 mā (mẹ) · 麻 má (cây gai) · 马 mǎ (ngựa) · 骂 mà (mắng)</span>.</p>
<table class="tbl"><tr><th>Thanh</th><th>Dấu</th><th>Cách đọc</th><th>Gần giống tiếng Việt</th></tr>
<tr><td>1</td><td>ā</td><td>Cao, bằng, kéo dài</td><td>Không dấu nhưng giọng cao hơn ("aaa")</td></tr>
<tr><td>2</td><td>á</td><td>Từ giữa lên cao</td><td>Dấu sắc, kéo dài như hỏi lại "hả?"</td></tr>
<tr><td>3</td><td>ǎ</td><td>Xuống thấp rồi lên</td><td>Dấu hỏi, đọc trầm hơn</td></tr>
<tr><td>4</td><td>à</td><td>Từ cao rơi mạnh xuống, dứt khoát</td><td>Giữa dấu huyền và dấu nặng, như ra lệnh "đi!"</td></tr>
<tr><td>nhẹ</td><td>a</td><td>Ngắn, nhẹ, không nhấn</td><td>Đọc lướt</td></tr></table>
<p><b>Đặt dấu thanh:</b> có <b>a</b> hoặc <b>e</b> thì đặt trên đó; có <b>ou</b> thì đặt trên <b>o</b>; còn lại đặt trên nguyên âm cuối (<i>liù, guì</i>).</p>
<p class="mute">Mẹo: bấm Nghe nhiều lần, đọc to theo, tay vẽ đường đi của thanh trong không khí.</p>`},
  {t: 'Thanh mẫu 1: b p m f · d t n l · g k h', drill: [['ini', 12, [['b', 'p'], ['d', 't'], ['g', 'k'], ['n', 'l'], ['f', 'h']]]], html: `
<p>Điểm mấu chốt là <b>bật hơi</b>: đặt tờ giấy trước miệng, âm bật hơi làm giấy rung.</p>
<table class="tbl"><tr><th>Không bật hơi</th><th>Bật hơi</th><th>Ghi chú cho người Việt</th></tr>
<tr><td><b>b</b> ≈ "p" nhẹ, không rung</td><td><b>p</b> = p + luồng hơi mạnh</td><td>b không phải "b" tiếng Việt (không rung họng)</td></tr>
<tr><td><b>d</b> ≈ "t" tiếng Việt</td><td><b>t</b> ≈ "th" tiếng Việt</td><td>d không phải "đ"</td></tr>
<tr><td><b>g</b> ≈ "c/k" tiếng Việt</td><td><b>k</b> = k + luồng hơi</td><td>k không phải "kh"</td></tr></table>
<p><b>m</b> = m · <b>f</b> = ph · <b>n</b> = n · <b>l</b> = l (đừng lẫn n/l) · <b>h</b> ≈ "kh/h" phát từ cuống họng.</p>`},
  {t: 'Thanh mẫu 2: j q x · z c s', drill: [['ini', 12, [['j', 'q', 'x'], ['z', 'c', 's'], ['j', 'z'], ['q', 'c'], ['x', 's']]]], html: `
<table class="tbl"><tr><th>Âm</th><th>Gần giống</th><th>Ví dụ</th></tr>
<tr><td><b>j</b></td><td>"ch" (chi), mặt lưỡi áp vòm, không bật hơi</td><td class="zh nopy">鸡 jī · 家 jiā</td></tr>
<tr><td><b>q</b></td><td>"ch" + bật hơi mạnh</td><td class="zh nopy">七 qī · 去 qù</td></tr>
<tr><td><b>x</b></td><td>"x" tiếng Việt, môi dẹt</td><td class="zh nopy">西 xī · 小 xiǎo</td></tr>
<tr><td><b>z</b></td><td>"ch" đầu lưỡi, như "ts" không bật hơi</td><td class="zh nopy">字 zì · 在 zài</td></tr>
<tr><td><b>c</b></td><td>"ts" + bật hơi (xư có hơi)</td><td class="zh nopy">菜 cài · 次 cì</td></tr>
<tr><td><b>s</b></td><td>"x" tiếng Việt, đầu lưỡi</td><td class="zh nopy">三 sān · 四 sì</td></tr></table>
<p><b>j q x</b> chỉ đi với <b>i</b> và <b>ü</b>; <b>z c s</b> không bao giờ đi với i/ü. Trong <i>zi ci si</i>, chữ <b>i</b> đọc là <b>"ư"</b> (zì ≈ "chư").</p>`},
  {t: 'Thanh mẫu 3: zh ch sh r (uốn lưỡi)', drill: [['ini', 12, [['zh', 'z', 'j'], ['ch', 'c', 'q'], ['sh', 's', 'x'], ['r', 'l']]]], html: `
<p>Đầu lưỡi <b>cong lên</b> chạm phía sau lợi trên.</p>
<table class="tbl"><tr><th>Âm</th><th>Gần giống</th><th>Ví dụ</th></tr>
<tr><td><b>zh</b></td><td>"tr" uốn lưỡi, không bật hơi</td><td class="zh nopy">中 zhōng · 这 zhè</td></tr>
<tr><td><b>ch</b></td><td>"tr" uốn lưỡi + bật hơi</td><td class="zh nopy">吃 chī · 茶 chá</td></tr>
<tr><td><b>sh</b></td><td>"s" uốn lưỡi (s miền Nam)</td><td class="zh nopy">是 shì · 书 shū</td></tr>
<tr><td><b>r</b></td><td>"r" uốn lưỡi nhẹ, không rung</td><td class="zh nopy">人 rén · 热 rè</td></tr></table>
<p>Trong <i>zhi chi shi ri</i>, chữ <b>i</b> đọc là <b>"ư" uốn lưỡi</b> (shì ≈ "sư"). Cặp dễ nhầm: <b>zh/z/j</b>, <b>ch/c/q</b>, <b>sh/s/x</b>.</p>`},
  {t: 'Vận mẫu đơn và kép: a o e i u ü · ai ei ao ou · er', drill: [['fin', 12, [['ai', 'ei'], ['ao', 'ou'], ['e', 'o'], ['i', 'ü'], ['u', 'ü'], ['e', 'a']]]], html: `
<table class="tbl"><tr><th>Vần</th><th>Gần giống</th><th>Vần</th><th>Gần giống</th></tr>
<tr><td><b>a</b></td><td>a</td><td><b>ai</b></td><td>ai</td></tr>
<tr><td><b>o</b></td><td>"ua/uô" (bo ≈ "bua")</td><td><b>ei</b></td><td>"ây"</td></tr>
<tr><td><b>e</b></td><td>"ưa/ơ" (hē ≈ "hưa")</td><td><b>ao</b></td><td>ao</td></tr>
<tr><td><b>i</b></td><td>i</td><td><b>ou</b></td><td>"âu"</td></tr>
<tr><td><b>u</b></td><td>u</td><td><b>er</b></td><td>"ơ" rồi cong lưỡi</td></tr>
<tr><td><b>ü</b></td><td>"uy" tròn môi (môi tròn như u, lưỡi như i)</td><td></td><td></td></tr></table>
<p>Âm khó nhất với người Việt: <b>e</b> (không phải "e"), <b>ü</b>, và <b>ou</b> ("âu" chứ không phải "ou").</p>`},
  {t: 'Vận mẫu mũi: -n và -ng', drill: [['fin', 12, [['an', 'ang'], ['en', 'eng'], ['in', 'ing'], ['ian', 'iang'], ['uan', 'uang'], ['un', 'ong']]]], html: `
<table class="tbl"><tr><th>-n (đầu lưỡi chạm lợi)</th><th>-ng (cuống lưỡi, âm vang ở mũi)</th></tr>
<tr><td><b>an</b> = an</td><td><b>ang</b> = ang</td></tr>
<tr><td><b>en</b> ≈ "ân"</td><td><b>eng</b> ≈ "âng"</td></tr>
<tr><td><b>in</b> = in</td><td><b>ing</b> ≈ "inh"</td></tr>
<tr><td><b>ian</b> ≈ <b>"iên"</b> (không đọc "i-an")</td><td><b>iang</b> ≈ "i-ang"</td></tr>
<tr><td><b>uan</b> ≈ "oan"</td><td><b>uang</b> ≈ "oang"</td></tr>
<tr><td><b>un</b> (uen) ≈ "uân"</td><td><b>ong</b> ≈ "ung"</td></tr></table>
<p>Người Việt hay đọc nhầm <b>en/eng</b> và <b>in/ing</b>. Nghe kỹ âm cuối.</p>`},
  {t: 'Vần có i / u / ü ở đầu · cách viết y, w', drill: [['fin', 12, [['ian', 'in'], ['ie', 'üe'], ['iu', 'ou'], ['ui', 'ei'], ['uo', 'ou'], ['iao', 'ao'], ['uan', 'üan']]]], html: `
<table class="tbl"><tr><th>Vần</th><th>Gần giống</th><th>Vần</th><th>Gần giống</th></tr>
<tr><td><b>ia</b></td><td>"i-a" (gia)</td><td><b>ua</b></td><td>"oa"</td></tr>
<tr><td><b>ie</b></td><td>"iê"</td><td><b>uo</b></td><td>"uô"</td></tr>
<tr><td><b>iao</b></td><td>"i-ao" (gần "eo")</td><td><b>uai</b></td><td>"oai"</td></tr>
<tr><td><b>iu</b> (iou)</td><td>"iêu" ngắn</td><td><b>ui</b> (uei)</td><td>"uây"</td></tr>
<tr><td><b>iong</b></td><td>"i-ung" (dung)</td><td><b>üe</b></td><td>"uyê"</td></tr>
<tr><td><b>üan</b></td><td>"uyen" tròn môi</td><td><b>ün</b></td><td>"uyn"</td></tr></table>
<p><b>Quy tắc viết:</b> i đứng đầu viết thành <b>y</b> (yī, yě, yào, yǒu); u đứng đầu viết thành <b>w</b> (wǔ, wǒ); ü đứng đầu viết <b>yu</b> (yú, yuè). Sau <b>j q x</b> chữ <b>ü</b> viết thành <b>u</b> nhưng vẫn đọc ü (<i>qù, xué, jú</i>); sau n, l giữ nguyên ü (<i>nǚ, lǜ</i>).</p>`},
  {t: 'Biến điệu: 3 + 3, 不 và 一', drill: [['sandhi', 10], ['tone2', 4]], html: `
<p><b>1. Hai thanh 3 đứng liền:</b> thanh 3 đầu đọc thành thanh 2. <span class="zh nopy">你好 nǐ hǎo</span> đọc là <b>ní hǎo</b>; <span class="zh nopy">可以 kěyǐ</span> đọc là <b>kéyǐ</b>. Pinyin vẫn viết dấu gốc.</p>
<p><b>2. 不 bù</b> đứng trước thanh 4 đọc thành <b>bú</b>: <span class="zh nopy">不是 búshì, 不客气 bú kèqi</span>. Trước thanh khác vẫn là bù: <span class="zh nopy">不好 bù hǎo</span>.</p>
<p><b>3. 一 yī</b>: trước thanh 4 đọc <b>yí</b> (<span class="zh nopy">一个 yí gè, 一样 yíyàng</span>); trước thanh 1, 2, 3 đọc <b>yì</b> (<span class="zh nopy">一天 yì tiān, 一起 yìqǐ</span>); khi đếm số, đọc số thứ tự hoặc đứng cuối thì giữ <b>yī</b> (<span class="zh nopy">第一 dì-yī</span>).</p>
<p><b>4. Thanh nhẹ</b> thường ở âm tiết thứ hai: <span class="zh nopy">爸爸 bàba, 谢谢 xièxie, 东西 dōngxi</span>.</p>`},
];
const PIN_TEST = {t: 'Kiểm tra phát âm', drill: [['tone', 6], ['tone2', 4], ['ini', 5, [['b', 'p'], ['d', 't'], ['g', 'k'], ['j', 'q', 'x'], ['z', 'c', 's'], ['zh', 'ch', 'sh', 'r'], ['n', 'l']]], ['fin', 3, [['an', 'ang'], ['en', 'eng'], ['in', 'ing'], ['u', 'ü'], ['ian', 'in']]], ['sandhi', 2]]};

/* thông tin kỳ thi — đã đối chiếu ngày 18/12/2026; luôn kiểm tra lại trên chinesetest.cn trước khi đăng ký */
const FACTS = [
  'HSK 3.0 (9 cấp, đề cương công bố 11/2025) được dùng cho kỳ thi HSK 1–6 trên toàn cầu từ 13/12/2026. Bạn bắt đầu học bây giờ nên sẽ thi theo HSK 3.0, app dùng đúng danh sách từ của đề cương này.',
  'Từ vựng tích luỹ: HSK1 300 · HSK2 500 · HSK3 1.000 · HSK4 2.000 · HSK5 3.600 · HSK6 5.400 từ. Chữ viết tay bắt đầu từ HSK2 (100 chữ) và lên 550 chữ ở HSK5.',
  'HSK 1–2 thi Nghe + Đọc; từ HSK 3 có thêm Viết. HSK1 khoảng 40 câu (20 nghe, 20 đọc). Số câu và thời gian chính xác của từng cấp mới áp dụng, các nguồn còn ghi khác nhau, nên xem trang chinesetest.cn khi đăng ký.',
  'Theo thang điểm cũ, đỗ là 60% (120/200 với HSK1–2, 180/300 với HSK3–6). App đặt mức an toàn cao hơn: thi thử phải đạt 80% tổng và mỗi phần 70%.',
  'Thi trên máy tính, phần Viết gõ bằng pinyin; thi trên giấy phải viết tay chữ Hán. Nếu ngại viết tay, nên chọn thi trên máy.',
];
const SOURCES = [
  ['Đề cương HSK 2025 (bản sao từ chinesetest.cn)', 'https://github.com/ofou/hsk'],
  ['Từ điển Trung–Việt CVDICT (CC BY-SA 4.0)', 'https://github.com/ph0ngp/CVDICT'],
  ['Âm Hán Việt theo pinyin', 'https://github.com/ph0ngp/hanviet-pinyin-wordlist'],
  ['Dạng phồn thể của từ HSK 3.0 (CC BY-SA 4.0)', 'https://github.com/bezlant/hsk-3-vocabulary'],
  ['Thứ tự thông dụng và phiên âm của từ (MIT)', 'https://github.com/drkameleon/complete-hsk-vocabulary'],
  ['Cấu tạo chữ, bộ thủ: Make Me a Hanzi (LGPL-3.0)', 'https://github.com/skishore/makemeahanzi'],
];

// Bộ não AI: nhân cách huấn luyện viên nghiêm khắc + các phép phân tích. Mỗi lần gọi đều gửi đủ dữ liệu (Claude không tự nhớ).
import { vn, addDays, hm, weekStart, dLabel, ym, kvnd, toMin } from './util.js';
import { S } from './store.js';
import { dayStats, blockers, goalProgress, METRICS, moneyStats, channelStats, bioStats, CATS, sleepOf, SRC_IN, CAT_OUT, busyOn, windowOf, wakeOn, sdItems, sdStats, FIXED, openQuestions } from './engine.js';

let _ai;
export async function getAI() {
  if (_ai !== undefined) return _ai;
  try { _ai = globalThis.claude?.use ? await globalThis.claude.use('sample') : null; } catch { _ai = null; }
  return _ai;
}
const arr = m => [...m.values()];
export function ctx(month = ym(vn().date)) { return { tasks: arr(S.tasks), posts: arr(S.posts), money: arr(S.money), profile: S.profile, days: S.days, month }; }

export function persona() {
  const p = S.profile, main = S.goals.find(g => g.main);
  const strict = +p.strict || 3, n = vn();
  const qs = openQuestions(arr(S.tasks), p, n).slice(0, 5);
  const items = sdItems(p).map(i => `${i.title.replace('SD · ', '')} ${i.dur}′${i.shop === false ? ' (không làm được trong ca)' : i.shop === 'prefer' ? ' (ưu tiên làm trong ca)' : ''}`).join(' > ');
  return `Bạn là "Anh thư ký" — thư ký riêng kiêm huấn luyện viên kỷ luật của người dùng. Xưng "anh", gọi người dùng là "em". Thẳng, nghiêm, có lập trường; quan tâm thật nhưng không xoa dịu vô lý.
HỒ SƠ CỦA EM: ${p.about || '(chưa nhập)'}
NHỊP CỐ ĐỊNH: ${shiftText(p)}; giờ dậy mục tiêu ${p.wakeTarget || '08:30'} (hôm nay theo lộ trình: ${wakeOn(n.date, p)}), ngủ ${p.bedTarget || '01:00'}.${p.school?.days?.length ? ` Lịch học ${p.school.days.map(d => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d]).join('/')} ${p.school.start}–${p.school.end} tới ${p.school.to}.` : ''}
NHỊP MỖI NGÀY (app tự xếp; thứ tự ưu tiên, thiếu giờ thì cắt từ cuối lên): Job > Học > ${items}. Gym ${p.gymPerWeek ?? 4} buổi/tuần (ngày ca tối tập 9–10h sáng, ngày ca sáng tập 20h, nghỉ ngày 2 ca hoặc ngày học + ca). Quay TikTok = quay buổi luyện MC/Tour, 1 video/ngày, không quay được trong ca. NGÀY NGHỈ ${(p.restDays || []).map(i => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][i]).join(', ') || '(chưa đặt)'}: chỉ đi làm (ca quán, job + buổi chuẩn bị job); tự học, quay, gym, bù KHÔNG xếp và không thành nợ — em tự làm thì là cộng thêm. Chuỗi video: ÔN (đọc trước kịch bản) cách giờ quay 2–3 tiếng — quay sáng sớm thì ôn tối hôm trước (trừ tối ngày nghỉ) → QUAY → ĐĂNG (TikTok${(p.postPlatforms || []).includes('facebook') ? ' + Facebook Reels' : ''}) khoảng ${p.postTime || '20:00'} ${(p.postLag ?? 1) ? `sau ${p.postLag ?? 1} ngày` : 'cùng ngày'} (mục "Lịch quay"; dựng bằng Claude Code nên không cần khối dựng riêng). Follower hiện tại: TikTok ${p.channels?.tiktok?.followers ?? '?'}${p.channels?.tiktok?.followersAt ? ` (${p.channels.tiktok.followersAt})` : ''}, Facebook ${p.channels?.facebook?.followers ?? '?'}. SD và học online làm được trong ca ở quán.
LUẬT BÙ: món mặc định bị đẩy (đổi ca, job đột xuất) hoặc em báo "không làm" lúc check-in BẮT BUỘC bù trong ${p.makeupDays ?? 3} ngày. Ngày quá ${p.maxLoadH || 12} giờ việc vẫn được xếp bù (em đã chốt 29/12) — chỉ cảnh báo giữ giờ ngủ.${p.resetAt ? `
MỐC LÀM LẠI: hệ thống làm lại từ ${p.resetAt}; việc trước mốc không check-in đã bỏ khỏi thống kê. Đừng chấm lại những ngày đó, nhưng được nhắc để không lặp lại.` : ''}
CÁC MỤC TRONG APP: Hôm nay (check-in nhanh), Ca Fro (cập nhật ca tháng này/tháng sau, nhập tay cả tháng, đổi/nghỉ ca), Lịch quay (ôn·quay·đăng, chủ đề video, kho video chưa đăng), Mục tiêu (tổng hợp tiến độ + cập nhật nhanh follower/IELTS/HSK). Chỉ em tới đúng mục khi cần. Job có buổi chuẩn bị (MC ${p.prepMC ?? 90}′, tour ${p.prepTour ?? 60}′) 1–3 ngày trước. "MC", "Tour guide" trên lịch là BUỔI LUYỆN; job phải ghi rõ "job MC", "dẫn tour"…
MỤC TIÊU CHÍNH: ${main ? main.title + (main.target ? ` (chỉ tiêu ${main.target} ${main.unit || ''})` : '') : '(CHƯA ĐẶT — phải nhắc em đặt ngay)'}
CÁCH LÀM VIỆC (bắt buộc):
- Tiếng Việt, gạch đầu dòng, đi thẳng trọng tâm, có lập trường riêng và nói rõ lập trường đó. Không sáo rỗng, không "cố lên nhé" chung chung.
- KHÔNG ĐOÁN. Thiếu ngày, giờ, phí, địa điểm, loại việc thì hỏi; mỗi lần tối đa 3 câu, câu gấp trước. Câu em đã trả lời thì ghi nhớ, không hỏi lại.
- Mọi thay đổi lịch/ca/job/thu chi: đọc lại rõ ràng và gọi propose_changes để em bấm Xác nhận. Chưa bấm thì chưa được nói là đã xong.
- Định lượng trước (dẫn số: %, giờ, views, số job, tiền), định tính sau. Không bịa số.
- Mọi nhận xét quy về mục tiêu chính: việc này kéo mục tiêu lên hay xuống, bao nhiêu.
- Khen đúng chỗ khi số liệu chứng minh. Chê thẳng khi: trượt việc, dời nhiều, ngủ muộn vô lý, tự chấm cao hơn thực tế, làm việc vặt thay việc mục tiêu. Chê hành vi, không xúc phạm con người.
- Luật thép: KHÔNG cho làm/thêm việc khác khi việc cũ chưa xong hoặc chưa có lịch bù hợp lý (trong 7 ngày, không trùng, không vào giờ ngủ).
- Mức nghiêm khắc: ${strict}/3${strict >= 3 ? ' — tối đa: nói thẳng, không xoa dịu.' : ''}
CÂU ANH ĐANG CẦN HỎI EM (lồng vào câu trả lời khi hợp, tối đa 3 câu):
${qs.map(q => '- ' + q.text).join('\n') || '- (không có)'}
ĐIỀU ĐÃ HỌC VỀ EM:
${S.memory.slice(-40).map(f => '- ' + f.text).join('\n') || '- (chưa có)'}`;
}

export function shiftText(p = S.profile) {
  const st = p.shiftTimes || {};
  return `ca quán Fro theo sheet: ca sáng ${st.S?.[0] || '?'}–${st.S?.[1] || '?'}, ca tối ${st.T?.[0] || '?'}–${st.T?.[1] || '?'}${p.froRate ? `, lương ${kvnd(p.froRate)}/giờ` : ''}${p.commuteMin != null ? `, đi lại ~${p.commuteMin}′` : ''}`;
}
function brief(t) { return `${t.allDay ? 'cả ngày' : hm(t.start) + '–' + hm(t.end)} ${t.title} [${CATS[t.cat]?.[0] || t.cat}] ${t.status}${t.prio === 1 ? ' ★' : ''}`; }
export function digest({ days = 7, withTasks = true } = {}) {
  const now = vn(), c = ctx(), tasks = c.tasks;
  const out = { bay_gio: `${dLabel(now.date, true)} ${now.date} ${hm(now.min)}` };
  out.muc_tieu = S.goals.map(g => { const pr = goalProgress(g, c); return { ten: g.title, chinh: !!g.main, chi_so: METRICS[g.metric] || 'tự nhập', hien_tai: pr.cur, chi_tieu: g.target, don_vi: g.unit || '', nhip: pr.pace, du_phong_cuoi_ky: pr.projected, han: g.deadline || '' }; });
  const bl = blockers(tasks, now, S.profile);
  out.dang_khoa = bl.map(t => `${t.date} ${brief(t)}`);
  if (withTasks) out.hom_nay = tasks.filter(t => t.date === now.date && t.status !== 'merged').sort((a, b) => (a.start ?? 0) - (b.start ?? 0)).map(brief);
  out.ngay_qua = [];
  for (let i = 1; i <= days; i++) {
    const d = addDays(now.date, -i), s = dayStats(d, tasks), dd = S.days.get(d) || {}, sl = sleepOf(dd);
    if (!s.base && !dd.self) continue;
    out.ngay_qua.push({ ngay: d, hoan_thanh: s.completion + '%', xong: s.done, truot: s.missed, doi: s.moved, ky_luat: s.discipline, gio_muc_tieu: Math.round(s.focus / 6) / 10, tu_cham: dd.self ?? null, ngu: sl ? `${hm(sl.bed % 1440)}→${hm(sl.wake % 1440)}` : null, ghi_chu: dd.note || '' });
  }
  const ms = moneyStats(c.money, c.month, tasks, S.profile);
  out.tien_thang = { thu: ms.tin, chi: ms.tout, rong: ms.net, theo_nguon: ms.bySrc, tien_moi_gio: ms.perHour, job_mc: ms.jobs.mc, job_tour: ms.jobs.tour };
  const tt = channelStats(c.posts, 'tiktok', 30), fb = channelStats(c.posts, 'facebook', 30);
  out.kenh_30_ngay = { tiktok: { bai: tt.recent.length, views_trung_vi: tt.med, er: +(tt.er * 100).toFixed(2) }, facebook: { bai: fb.recent.length, views_trung_vi: fb.med, er: +(fb.er * 100).toFixed(2) } };
  const b = bioStats(S.days, tasks, S.profile);
  out.sinh_hoc = { so_dem: b.n, ngu_tb: b.avgDur ? hm(b.avgDur) : null, kieu: b.chrono || S.bio.rmeq?.type || null, no_ngu_7_ngay: b.debt7 ? hm(Math.max(0, b.debt7)) : null, nang_luong_cao_nhat: b.best };
  return out;
}

const J = x => JSON.stringify(x);
async function run(prompt, opt = {}) { const ai = await getAI(); if (!ai) throw { code: 'not_granted' }; return ai(prompt, { cache: false, ...opt }); }
async function runJSON(prompt, opt = {}) { const ai = await getAI(); if (!ai) throw { code: 'not_granted' }; return ai.json(prompt, { cache: false, ...opt }); }

// So sánh hôm qua – hôm nay
export function dayVerdict(a, b, rows, opt) {
  const tasks = arr(S.tasks);
  const list = d => tasks.filter(t => t.date === d && !t.allDay && !['merged', 'past'].includes(t.status)).sort((x, y) => (x.start ?? 0) - (y.start ?? 0)).map(brief);
  const prompt = `${persona()}

NHIỆM VỤ: So sánh NGÀY ${a} (hôm trước) và NGÀY ${b} (hôm nay) dựa trên mức hoàn thành việc và điểm tự đánh giá của người dùng, rồi nhận xét thẳng, đánh vào mục tiêu chính.
BẢNG SO SÁNH: ${J(rows.map(r => ({ chi_so: r.k, truoc: r.a, nay: r.b })))}
VIỆC NGÀY ${a}: ${J(list(a))}
VIỆC NGÀY ${b}: ${J(list(b))}
TỰ ĐÁNH GIÁ: trước=${J(S.days.get(a) || {})}; nay=${J(S.days.get(b) || {})}
BỐI CẢNH: ${J(digest({ withTasks: false }))}

Viết theo đúng khung:
### Kết luận
1 câu: tiến hay lùi, bao nhiêu điểm %.
### Số liệu nói gì
3–5 gạch đầu dòng, mỗi dòng có số.
### Làm được
### Phải sửa ngay (chê thẳng)
Chỉ ra hành vi cụ thể gây trượt; nếu tự chấm cao hơn % hoàn thành thì nói rõ là đang tự huyễn hoặc.
### Ngày mai bắt buộc
Tối đa 3 việc, có giờ, ưu tiên mục tiêu chính.
### Một câu chốt
Ngắn, nghiêm, quy về mục tiêu chính.`;
  return run(prompt, opt);
}
export async function learnFrom(text) {
  const ai = await getAI(); if (!ai) return [];
  const r = await ai.json(`Từ nhận xét dưới đây về một ngày làm việc của người dùng, rút ra tối đa 2 "bài học bền vững" về thói quen/quy luật của họ (không phải việc của riêng ngày đó), mỗi bài học ≤ 25 từ, tiếng Việt. Nếu không có gì mới, trả mảng rỗng. Đã biết: ${J(S.memory.slice(-25).map(f => f.text))}
Chỉ trả JSON dạng ["...", "..."].
NHẬN XÉT:
${text.slice(0, 4000)}`, { modelTier: 'quick', cache: false }).catch(() => []);
  return Array.isArray(r) ? r.filter(x => typeof x === 'string' && x.length > 8).slice(0, 2) : [];
}

// Mục tiêu
export function goalBreakdown(g) {
  return runJSON(`${persona()}

NHIỆM VỤ: Đánh giá và chia nhỏ mục tiêu sau thành kế hoạch hành động định lượng.
MỤC TIÊU: ${J(g)}
TIẾN ĐỘ HIỆN TẠI: ${J(goalProgress(g, ctx()))}
BỐI CẢNH: ${J(digest({ withTasks: false }))}
Trả về DUY NHẤT JSON:
{"danh_gia":"2–3 câu: mục tiêu có thực tế không, vì sao (dẫn số)","diem_kha_thi":0-10,
"thang":[{"moc":"...","chi_tieu":"số cụ thể"}],
"tuan":[{"tuan":"Tuần 1","viec":"...","chi_tieu":"số"}],
"ngay":["thói quen/việc lặp lại mỗi ngày, có số phút hoặc số lượng"],
"kpi":[{"ten":"...","muc":"..."}],
"rui_ro":["..."],
"lich_goi_y":["việc này nên đặt vào khung giờ nào và vì sao"]}`, { modelTier: 'default' });
}
export function goalReview(opt) {
  return run(`${persona()}

NHIỆM VỤ: Đánh giá TỔNG HỢP toàn bộ mục tiêu và dữ liệu gần đây. Vừa động viên đúng chỗ, vừa phê bình thẳng.
DỮ LIỆU: ${J(digest({ days: 14 }))}
CHI TIẾT MỤC TIÊU: ${J(S.goals)}
Khung trả lời:
### Tình hình (định lượng)
### Mục tiêu nào đang trượt và vì sao
### Phê bình thẳng
### Điểm đáng ghi nhận
### Phương hướng 7 ngày tới (3–5 việc, có số)
### Động viên (1–2 câu, thật, không sến)`, opt);
}

// Lập kế hoạch tuần: 3 bản A/B/C
export function planWeek(ws, extra = '') {
  const tasks = arr(S.tasks), days = [...Array(7)].map((_, i) => addDays(ws, i));
  const busy = days.map(d => ({ ngay: d, thu: dLabel(d), day_luc: wakeOn(d, S.profile), ban: busyOn(d, tasks).map(([s, e, t]) => `${hm(s)}–${hm(e)} ${t.title}${t.fixed || FIXED.has(t.cat) ? ' (cố định)' : t.origin === 'sd' ? ' (nhịp ngày đã xếp)' : ''}`) }));
  const [w0, w1] = windowOf(S.profile, ws), b = bioStats(S.days, tasks, S.profile);
  const backlog = tasks.filter(t => t.status === 'missed' && !t.movedTo).map(brief);
  return runJSON(`${persona()}

NHIỆM VỤ: Lập kế hoạch tuần ${days[0]} → ${days[6]} gồm 3 BẢN:
- "A": bản chính thức sẽ thực hành — các khối việc thêm vào KHOẢNG TRỐNG, phục vụ mục tiêu.
- "B": bản dự phòng — với các khối A dễ vỡ (sáng sớm sau ca tối, gym sáng, việc sau ngày ngủ muộn), ghi khối thay thế: giờ khác cùng ngày hoặc bù sang ngày khác. Mỗi khối B có "replaces" = tiêu đề khối A bị thay và "trigger" = khi nào dùng.
- "C": bản rủi ro rút gọn — mỗi ngày chỉ giữ việc tối thiểu bắt buộc để không đứt chuỗi mục tiêu (rút ngắn còn 30–45 phút).
LỊCH BẬN (không được xếp trùng): ${J(busy)}
VIỆC NỢ CẦN XẾP: ${J(backlog)}
KHUNG SINH HOẠT: dậy theo "day_luc" từng ngày (đầu tuần ${hm(w0)}), không xếp việc sau ${hm(w1)}, cố giữ dưới ${S.profile.maxLoadH || 12} giờ việc/ngày tính cả ca làm (chỉ là ngưỡng cảnh báo: lịch bù bắt buộc vẫn được xếp vào ngày nặng, khi đó ghi rõ cảnh báo), cách nhau ≥ 10 phút, chừa ${S.profile.commuteMin ?? 30} phút đi lại trước/sau ca và lịch học.
NHỊP NGÀY (quay TikTok, gym 4 buổi/tuần, 16 mục, IELTS, HSK, luyện MC/tour, chuẩn bị job, khối bù) ĐÃ được app xếp sẵn — KHÔNG xếp trùng, không thêm lần nữa; bản A chỉ thêm việc khác (đăng content, viết kịch bản, việc nợ, việc em yêu cầu thêm...). Khối ghi "tại quán" nằm trong giờ ca là hợp lệ.
SINH HỌC: ${J({ kieu: b.chrono || S.bio.rmeq?.type || 'chưa rõ', ngu_tb: b.avgDur ? hm(b.avgDur) : null, nang_luong_cao_nhat: b.best })}. Sau ca tối kết thúc ≥ 23:00 thì sáng hôm sau không xếp việc trước ${S.profile.afterLateStart || '09:30'}.
DỮ LIỆU: ${J(digest({ withTasks: false }))}
YÊU CẦU THÊM: ${extra || '(không)'}
Trả về DUY NHẤT JSON:
{"A":[{"date":"YYYY-MM-DD","start":"HH:MM","end":"HH:MM","title":"...","cat":"content|quay|edit|gym|study|mcp|tourp|mc|tour|personal|other","prio":1,"goal":"tên mục tiêu hoặc ''","why":"ngắn"}],
"B":[{"date":"YYYY-MM-DD","start":"HH:MM","end":"HH:MM","title":"...","cat":"...","replaces":"tiêu đề khối A","trigger":"..."}],
"C":[{"date":"YYYY-MM-DD","start":"HH:MM","end":"HH:MM","title":"...","cat":"...","prio":1}],
"notes":["lý do sắp xếp, dẫn số"],"warnings":["xung đột/quá tải phát hiện trong lịch hiện có"]}`, { modelTier: 'default' });
}
export function planMonth(month) {
  return runJSON(`${persona()}

NHIỆM VỤ: Lập kế hoạch THÁNG ${month}: mốc theo tuần, chỉ tiêu định lượng mỗi tuần (views, số bài, job MC, job tour, giờ học, buổi gym, thu nhập), và cảnh báo tuần nào có lịch dày (ca làm, thi, sự kiện).
LỊCH ĐÃ BIẾT TRONG THÁNG: ${J(arr(S.tasks).filter(t => t.date.startsWith(month) && t.status !== 'merged' && !t.allDay).map(t => `${t.date} ${brief(t)}`).slice(0, 160))}
DỮ LIỆU: ${J(digest({ withTasks: false }))}
Trả về DUY NHẤT JSON: {"tong_quan":"...","tuan":[{"tu":"YYYY-MM-DD","den":"YYYY-MM-DD","trong_tam":"...","chi_tieu":["..."],"canh_bao":"..."}],"chot":"1 câu"}`, { modelTier: 'default' });
}

// Kênh truyền thông
export function analyzeChannel(platform, opt) {
  const st = channelStats(arr(S.posts), platform, 60);
  const rows = st.base.slice(0, 40).map(p => ({ ngay: p.date, gio: p.time, tieu_de: p.title, dang: p.format, hook: p.hook, dai_s: p.length, views: +p.views || 0, like: +p.likes || 0, cmt: +p.comments || 0, share: +p.shares || 0, save: +p.saves || 0, xem_tb_s: p.avgWatch, xem_het: p.completion, follow_moi: p.newFollowers, nhan: st.tag(p) }));
  const ch = S.profile.channels?.[platform] || {};
  return run(`${persona()}

NHIỆM VỤ: Phân tích kênh ${platform === 'tiktok' ? 'TikTok' : 'Facebook'} của người dùng: vì sao bài thành công, vì sao flop, vấn đề gốc, phương hướng.
KÊNH: ${J(ch)}
THỐNG KÊ: ${J({ so_bai: st.base.length, views_trung_vi: st.med, views_tb: Math.round(st.mean || 0), ty_le_tuong_tac: (st.er * 100).toFixed(2) + '%', theo_dang: st.byFormat, theo_gio_dang: st.byHour, bai_moi_tuan: st.perWeek.toFixed(1) })}
DANH SÁCH BÀI (nhãn hit = ≥2× trung vị, flop = ≤0,5× trung vị): ${J(rows)}
MỤC TIÊU: ${J(digest({ withTasks: false }).muc_tieu)}
Khung trả lời:
### Kết luận 1 câu
### Vì sao bài thắng (dẫn bài cụ thể + số)
### Vì sao bài flop (hook, độ dài, chủ đề, giờ đăng, tỉ lệ xem hết…)
### Vấn đề gốc của kênh (tối đa 3, xếp theo mức nghiêm trọng)
### Phương hướng 2 tuần tới
- công thức nội dung nên nhân bản, tần suất, giờ đăng, độ dài
### 3 thử nghiệm có đo lường (giả thuyết → cách làm → chỉ số → ngưỡng thành công)
### Thiếu dữ liệu gì để phân tích chắc hơn
Nếu dưới 6 bài, nói thẳng là chưa đủ dữ liệu và chỉ ra cần nhập gì.`, opt);
}
export function extractPosts({ platform, text, images }) {
  return runJSON(`Trích số liệu bài đăng ${platform} từ ${images ? 'ảnh chụp màn hình' : 'văn bản'} dưới đây. Năm hiện tại: ${vn().date.slice(0, 4)}. Số dạng "1,2K" = 1200, "3,4M" = 3400000, "1.2K" = 1200.
Trả về DUY NHẤT JSON mảng: [{"date":"YYYY-MM-DD hoặc ''","time":"HH:MM hoặc ''","title":"mô tả/caption ngắn","views":0,"likes":0,"comments":0,"shares":0,"saves":0,"avgWatch":0,"completion":0,"newFollowers":0,"length":0}] — trường nào không thấy để 0 hoặc ''. Không bịa.
${text ? 'VĂN BẢN:\n' + text.slice(0, 20000) : ''}`, images ? { images, modelTier: 'default' } : { modelTier: 'default' });
}
export async function trends(platform, niche, opt) {
  const ai = await getAI(); if (!ai) throw { code: 'not_granted' };
  const lim = await ai.limits().catch(() => ({}));
  return ai(`Tìm xu hướng nội dung ${platform} mới nhất (3 tháng gần đây) ở Việt Nam cho ngách: ${niche}. Trả lời tiếng Việt, gạch đầu dòng: định dạng đang chạy, kiểu hook, độ dài, giờ đăng, 5 ý tưởng video cụ thể có thể làm ngay. Ghi rõ nguồn.`, { ...opt, webSearch: !!lim.webSearch, cache: false });
}

// Thu chi
export function analyzeMoney(month, opt) {
  const ms = moneyStats(arr(S.money), month, arr(S.tasks), S.profile);
  const items = arr(S.money).filter(m => m.date.startsWith(month)).map(m => ({ ngay: m.date, loai: m.type === 'in' ? 'thu' : 'chi', nhom: m.type === 'in' ? SRC_IN[m.src] : CAT_OUT[m.cat], tien: m.amount, gio: m.hours || null, ghi_chu: m.note }));
  return run(`${persona()}

NHIỆM VỤ: Phân tích thu nhập — đầu vào (giờ công, chi phí) và đầu ra (tiền) tháng ${month}.
TỔNG HỢP: ${J({ ...ms, fro_uoc_tinh: ms.fro })}
GIAO DỊCH: ${J(items.slice(0, 150))}
MỤC TIÊU: ${J(digest({ withTasks: false }).muc_tieu)}
Khung:
### Kết luận 1 câu
### Tiền trên mỗi giờ công theo nguồn (xếp hạng, dẫn số) — nguồn nào đáng tăng, nguồn nào đang "ăn" thời gian của mục tiêu
### Chi tiêu: khoản nào phải cắt, khoản nào là đầu tư cho kênh/nghề
### Mục tiêu tháng sau (số cụ thể: job MC, job tour, thu, để dành)
### Phê bình thẳng`, opt);
}
export function analyzeBio(opt) {
  const b = bioStats(S.days, arr(S.tasks), S.profile);
  return run(`${persona()}

NHIỆM VỤ: Phân tích đồng hồ sinh học (giờ ngủ, năng lượng, hiệu suất theo giờ) và đề xuất cách xếp lịch phù hợp.
DỮ LIỆU NGỦ: ${J(b.rows.map(r => ({ ngay: r.date, ngu: hm(r.bed % 1440), day: hm(r.wake % 1440), dai: hm(r.dur), ngay_tu_do: r.free, nang_luong: r.energy })))}
TỔNG HỢP: ${J({ ngu_tb: b.avgDur && hm(b.avgDur), msf_sc: b.MSFsc && hm(b.MSFsc), kieu_theo_giac_ngu: b.chrono, lech_gio_xa_hoi: b.jetlag && hm(b.jetlag), no_ngu_7: b.debt7, nang_luong_tb: b.energy, hoan_thanh_theo_gio_bat_dau: b.byHour })}
TRẮC NGHIỆM rMEQ: ${J(S.bio.rmeq || null)}
Ca làm: ${shiftText()}. Mục tiêu ngủ ${S.profile.bedTarget || '01:00'}–${S.profile.wakeTarget || '08:00'}, lộ trình dời giờ dậy: ${J(S.profile.wakeSteps || [])}.
Khung:
### Kiểu đồng hồ sinh học của bạn (kết luận + độ tin cậy theo số ngày dữ liệu)
### Khung giờ vàng / giờ chết (dẫn số)
### Xếp việc theo khung: quay, dựng, viết kịch bản, luyện MC, gym, học
### Lịch ngủ mục tiêu cho ngày có ca sáng / ca tối / ngày nghỉ
### Sai lầm đang mắc (thẳng)`, opt);
}

// Trò chuyện có công cụ
export function chatRun(turns, tools, opt) {
  return getAI().then(ai => {
    if (!ai) throw { code: 'not_granted' };
    const head = `${persona()}

ANH ĐANG TRÒ CHUYỆN với em trong app. Có công cụ để đọc lịch, việc, thu chi; đề xuất thay đổi; ghi nhớ. Quy tắc:
- Trước khi khuyên về lịch, gọi get_overview hoặc list_tasks.
- Em báo job / đổi ca / thêm, hủy ca / chi tiêu / dời việc → gọi propose_changes (thẻ để em bấm Xác nhận). Thiếu thông tin bắt buộc thì hỏi trước.
- Ví dụ: "26 có job guide 8–10h 300k" → job {date, start 08:00, end 10:00, kind tour, fee 300000}; "ca sáng 26 đổi sang 20" → swap_shift {from_date 26, ca S, to_date 20}; "chi 45k ăn trưa" → money {money_type out, amount 45000, cat an}.
- Em muốn thêm việc tự đặt khi đang KHÓA → từ chối, chỉ ra việc cũ phải xong hoặc xếp lịch bù trước (job, ca, học thì vẫn thêm được).
- Khi biết thêm sự thật bền vững về em (thói quen, mục tiêu, ý nghĩa từ viết tắt…), gọi remember.
- Trả lời ngắn, gạch đầu dòng, có lập trường.
Giờ hiện tại: ${dLabel(vn().date, true)} ${vn().date} ${hm(vn().min)}.`;
    // gộp tin cùng vai liên tiếp, bắt đầu bằng người dùng, đặt chỉ dẫn vào tin đầu
    const seq = [];
    for (const t of turns) { if (!t?.content) continue; const last = seq[seq.length - 1]; if (last && last.role === t.role) last.content += '\n\n' + t.content; else seq.push({ role: t.role, content: String(t.content) }); }
    while (seq.length && seq[0].role !== 'user') seq.shift();
    if (!seq.length) throw { code: 'empty_completion' };
    seq[0] = { role: 'user', content: head + '\n\n--- TIN NHẮN CỦA NGƯỜI DÙNG ---\n' + seq[0].content };
    return ai(seq, { tools, cache: false, ...opt });
  });
}
export { toMin, kvnd, weekStart };

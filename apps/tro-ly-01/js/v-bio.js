// Màn "Sinh học": trắc nghiệm rMEQ, nhật ký ngủ, kiểu đồng hồ sinh học (MCTQ), năng lượng, hiệu suất theo giờ, AI phân tích.
import { vn, esc, hm, toMin, dLabel } from './util.js';
import { S, setBio } from './store.js';
import { $, $$, toast, modal, bar, formData, mountKept, keepBox, aiStream } from './ui.js';
import { RMEQ, rmeqType, bioStats, bioAdvice } from './engine.js';
import { analyzeBio } from './brain.js';
import { checkinDialog } from './dialogs.js';
import * as A from './actions.js';

export function render(el) {
  const b = bioStats(S.days, A.all(), S.profile), rq = S.bio.rmeq, adv = bioAdvice(b, S.profile, S.bio);
  const rows = b.rows.slice(0, 14);
  // trục 20:00 → 14:00 hôm sau (18 tiếng)
  const X0 = 1200, SPAN = 1080, pos = m => Math.max(0, Math.min(100, (m - X0) / SPAN * 100));
  const hours = Object.entries(b.byHour).map(([h, [d, mi]]) => [+h, d, mi]).sort((a, c) => a[0] - c[0]);
  const peak = S.bio.peak || [600, 720], gym = S.bio.gymWin || [960, 1140];
  el.innerHTML = `<div class="lede"><div class="sp"><h1>Đồng hồ sinh học</h1>
      <p class="mu">Dựa trên giờ ngủ – giờ dậy thật (phương pháp MCTQ: điểm giữa giấc ngủ ngày tự do, đã trừ bù nợ ngủ) và trắc nghiệm rMEQ. Càng nhiều đêm có dữ liệu, kết luận càng chắc.</p></div>
    <div class="row"><button class="b t" id="b-ci">Ghi giấc ngủ</button><button class="b g" id="b-q">${rq ? 'Làm lại' : 'Làm'} trắc nghiệm 5 câu</button></div></div>
    <div class="g4">
      <div class="k"><b>${b.avgDur ? hm(b.avgDur) : '–'}</b><span>ngủ trung bình (${b.n} đêm)</span></div>
      <div class="k"><b>${b.avgBed ? hm(b.avgBed % 1440) : '–'} → ${b.avgWake ? hm(b.avgWake % 1440) : '–'}</b><span>giờ ngủ → giờ dậy TB</span></div>
      <div class="k"><b>${esc(b.chrono || rq?.type || 'chưa rõ')}</b><span>${b.MSFsc != null ? 'điểm giữa giấc ngủ ' + hm(b.MSFsc) : rq ? 'theo trắc nghiệm (' + rq.score + '/25)' : 'cần dữ liệu'}</span></div>
      <div class="k"><b class="${b.debt7 > 180 ? 'down' : ''}">${b.debt7 > 0 ? hm(b.debt7) : '0'}</b><span>nợ ngủ 7 ngày (cần ${S.profile.sleepNeedH || 8}h/đêm)</span></div></div>
    ${rq ? `<p class="mu">Trắc nghiệm rMEQ: ${rq.score}/25 — ${esc(rq.type)} (${esc(rq.at || '')}).${b.jetlag != null ? ' Lệch giờ ngày làm/ngày nghỉ: ' + hm(b.jetlag) + '.' : ''}</p>` : ''}
    <div class="g2 sec">
      <div><h3>14 đêm gần nhất</h3>${rows.length ? `<div class="sl"><span></span><div class="ax">${[20, 22, 0, 2, 4, 6, 8, 10, 12, 14].map(h => `<span style="left:${pos((h < 20 ? h + 24 : h) * 60)}%">${h}h</span>`).join('')}</div><span></span>
        ${rows.map(r => `<span>${esc(dLabel(r.date))}</span><div class="tk"><i class="${r.bed > 1440 + 60 ? 'late' : ''}" style="left:${pos(r.bed)}%;width:${pos(r.wake) - pos(r.bed)}%"></i></div><b>${hm(r.dur)}</b>`).join('')}</div>
        <p class="mu">Đỏ = đi ngủ sau 01:00.</p>` : '<p class="mu">Chưa có đêm nào. Mỗi sáng bấm "Ghi giấc ngủ" (10 giây).</p>'}</div>
      <div><h3>Năng lượng tự chấm (1–10)</h3><div class="hb">${[['m', 'Sáng'], ['a', 'Chiều'], ['e', 'Tối']].map(([k, l]) => `<span>${l}</span>${bar(b.energy[k] || 0, 10)}<b>${b.energy[k] != null ? b.energy[k].toFixed(1) : '–'}</b>`).join('')}</div>
        <h3>Tỉ lệ hoàn thành theo giờ bắt đầu</h3>${hours.length ? `<div class="hb">${hours.map(([h, d, mi]) => `<span>${h}:00</span>${bar(d, d + mi, d / (d + mi) < 0.6 ? 'bad' : '')}<b>${Math.round(100 * d / (d + mi))}% <small>(${d + mi})</small></b>`).join('')}</div>` : '<p class="mu">Cần thêm việc đã xong/trượt (không tính ca làm).</p>'}</div></div>
    <h2 class="sec">Khuyến nghị</h2><ul>${adv.map(a => `<li>${esc(a)}</li>`).join('')}</ul>
    <div class="card sec"><h3 style="margin-top:0">Khung giờ dùng để xếp lịch tự động</h3>
      <div class="g4"><div><label for="bp1">Giờ vàng từ</label><input id="bp1" type="time" value="${hm(peak[0])}"></div><div><label for="bp2">đến</label><input id="bp2" type="time" value="${hm(peak[1])}"></div>
      <div><label for="bg1">Gym từ</label><input id="bg1" type="time" value="${hm(gym[0])}"></div><div><label for="bg2">đến</label><input id="bg2" type="time" value="${hm(gym[1])}"></div></div>
      <div class="row end"><button class="b g" id="b-win">Lưu khung giờ</button></div></div>
    <div class="row sec"><h2 class="sp">Phân tích sâu</h2><button class="b c" id="b-ai">Phân tích đồng hồ sinh học (AI)</button></div>
    <div data-keep="bio-ai"></div>`;
  mountKept(el);
  $('#b-ci', el).onclick = () => sleepLog();
  $('#b-q', el).onclick = quiz;
  $('#b-ai', el).onclick = e => { e.target.disabled = true; aiStream(keepBox('bio-ai'), o => analyzeBio(o)).catch(() => {}).finally(() => { e.target.disabled = false; }); };
  $('#b-win', el).onclick = () => {
    const p = [toMin($('#bp1', el).value), toMin($('#bp2', el).value)], g = [toMin($('#bg1', el).value), toMin($('#bg2', el).value)];
    if (p.includes(null) || g.includes(null) || p[1] <= p[0] || g[1] <= g[0]) return toast('Khung giờ không hợp lệ.');
    setBio({ peak: p, gymWin: g }).then(() => toast('Đã lưu — lịch bù và kế hoạch sẽ ưu tiên các khung này.'), e => toast(e.message));
  };
}
function sleepLog() {
  modal('Ghi giấc ngủ', `<label for="sd">Sáng ngày (ngày thức dậy)</label><input id="sd" type="date" value="${vn().date}"><div class="row end"><button class="b t" id="sok">Tiếp</button></div>`, {
    onMount: (el, close) => $('#sok', el).onclick = () => { const d = $('#sd', el).value; close(); checkinDialog(d); }
  });
}
function quiz() {
  modal('Trắc nghiệm kiểu đồng hồ sinh học (rMEQ, 5 câu)', RMEQ.map(([q, a], i) => `<fieldset style="border:0;padding:0;margin:0 0 10px"><legend style="font-weight:600;margin:10px 0 4px">${i + 1}. ${esc(q)}</legend>${a.map(([t, v], j) => `<label style="color:var(--ink)"><input type="radio" name="q${i}" value="${v}" id="q${i}-${j}">${esc(t)}</label>`).join('')}</fieldset>`).join('') + `<p id="qe" class="dn" role="alert"></p><div class="row end"><button class="b t" id="qok">Xem kết quả</button></div>`, {
    onMount: (el, close) => $('#qok', el).onclick = () => {
      const vals = RMEQ.map((_, i) => $(`input[name=q${i}]:checked`, el)?.value);
      if (vals.some(v => v == null)) return $('#qe', el).textContent = 'Trả lời đủ 5 câu.';
      const score = vals.reduce((s, v) => s + +v, 0), type = rmeqType(score);
      setBio({ rmeq: { score, type, at: vn().date, answers: vals.map(Number) } }).then(() => { close(); toast(`Kết quả: ${score}/25 — ${type}.`, 6000); }, e => $('#qe', el).textContent = e.message);
    }
  });
}

// Màn "Lịch quay": chuỗi ÔN → QUAY → ĐĂNG. Mỗi ngày 1 video; video quay hôm nay đăng vào giờ đăng của ngày sau (để kịp dựng).
import { vn, addDays, hm, toMin, esc, dLabel, ym } from './util.js';
import { S, setProfile, patchTask } from './store.js';
import { $, $$, toast } from './ui.js';
import { isVideo, tasksOn, goalProgress, isRest } from './engine.js';
import { ctx } from './brain.js';
import * as A from './actions.js';
import { addDialog, makeupDialog } from './dialogs.js';
import { timelineHTML, bindTimeline } from './parts.js';

const LIVE = t => !['cancelled', 'merged', 'moved', 'past'].includes(t.status);
const ST = { todo: '', doing: 'đang làm', done: '✓ xong', missed: '✗ trượt' };
const cell = t => t ? `${hm(t.start)}–${hm(t.end)}${t.atShop ? ' · quán' : ''}${ST[t.status] ? ` <b class="${t.status === 'done' ? 'up' : t.status === 'missed' ? 'down' : ''}">${ST[t.status]}</b>` : ''}` : '<span class="mu">—</span>';

export function render(el) {
  const n = vn(), all = A.all(), p = S.profile, m = ym(n.date);
  const days = [...Array(10)].map((_, i) => addDays(n.date, i));
  const vidOn = d => all.filter(t => t.date === d && isVideo(t) && LIVE(t)).sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
  const of = (d, cat) => all.find(t => t.date === d && t.cat === cat && t.origin === 'sd' && LIVE(t));
  const today = tasksOn(n.date, all).filter(t => ['onq', 'quay', 'dang'].includes(t.cat) || isVideo(t)).filter(t => t.status !== 'merged' && t.status !== 'cancelled');
  const filmed = all.filter(t => isVideo(t) && t.status === 'done' && !t.postedAt && !t.discarded && t.date >= addDays(n.date, -21)).sort((a, b) => a.date.localeCompare(b.date));
  const posts = [...S.posts.values()].filter(x => x.platform === 'tiktok').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const mPosts = posts.filter(x => (x.date || '').startsWith(m)).length, mFilm = all.filter(t => isVideo(t) && t.status === 'done' && t.date.startsWith(m)).length;
  const goal = S.goals.find(g => g.metric === 'posts'), gp = goal ? goalProgress(goal, ctx()) : null;
  const target = gp ? Math.round(gp.target) : 30, shouldBe = gp ? Math.round(gp.expected) : Math.round(30 * +n.date.slice(8) / 31);
  const ov = k => (p.sdVer === 2 && Array.isArray(p.sdItems) ? p.sdItems : []).find(x => x.key === k) || {};
  const onD = ov('onq').on === false ? 0 : ov('onq').dur ?? 20, dgD = ov('dang').on === false ? 0 : ov('dang').dur ?? 20, lag = p.postLag ?? 1;
  el.innerHTML = `<div class="lede"><div class="sp"><h1>Lịch quay</h1><p class="mu">Mỗi video đi 3 bước: <b>Ôn</b> — đọc trước kịch bản ${esc(String(onD))}′, cách giờ quay 2–3 tiếng (quay sáng sớm thì ôn tối hôm trước; đang ca thì đọc ở quán) → <b>Quay</b> → <b>Đăng</b> khoảng ${esc(p.postTime || '20:00')} ${lag === 0 ? 'cùng ngày' : lag === 2 ? 'sau 2 ngày' : 'ngày hôm sau'} (dựng bằng Claude Code). Đặt chủ đề trước thì buổi ôn mới có nội dung.</p></div>
    <div class="row"><button class="b t" id="q-add">Thêm buổi quay</button></div></div>
    <div class="kpis"><div class="k"><b>${mFilm}</b><span>video đã quay tháng ${+m.slice(5)}</span></div>
      <div class="k"><b class="${mPosts < shouldBe * 0.9 ? 'down' : ''}">${mPosts}/${target}</b><span>video đã đăng tháng ${+m.slice(5)}${gp?.share < 1 ? ` (tính từ ${esc(dLabel(goal.from))})` : ''} · nên có ≈ ${shouldBe} tới giờ</span></div>
      <div class="k"><b class="${filmed.length > 3 ? 'down' : ''}">${filmed.length}</b><span>video quay xong chưa đăng</span></div></div>

    <h2 class="sec">Hôm nay</h2>
    ${today.length ? timelineHTML(today, { now: n, showNow: true }) : '<p class="mu">Hôm nay không có buổi quay / ôn / đăng nào.</p>'}

    <h2 class="sec">10 ngày tới: Ôn · Quay · Đăng</h2>
    <div class="scroll"><table class="stack"><thead><tr><th>Ngày</th><th>Chủ đề video</th><th>Ôn</th><th>Quay</th><th>Đăng</th></tr></thead><tbody>
    ${days.map(d => {
      const q = of(d, 'quay') || vidOn(d)[0], o = of(d, 'onq'), on = all.find(t => t.id === `sd-${addDays(d, -1)}-onqn` && LIVE(t)), g = of(d, 'dang'), v = g?.videoOf ? S.tasks.get(g.videoOf) : null;
      const tp = q?.topic || p.videoTopics?.[d] || '';
      return `<tr${d === n.date ? ' class="today"' : ''}><td><b>${esc(dLabel(d))}</b></td>
        <td><div class="row" style="gap:4px;flex-wrap:nowrap"><input data-tp="${d}" value="${esc(tp)}" placeholder="${q ? 'vd: MC mở màn tiệc cưới' : 'chưa có buổi quay'}" aria-label="Chủ đề video ${esc(dLabel(d))}" style="min-width:150px"><button class="b g s" data-tps="${d}">Lưu</button></div></td>
        <td>${o ? cell(o) : on ? '<small class="mu">tối hôm trước</small> ' + cell(on) : q && q.status === 'todo' ? '<small class="mu">ôn tối hôm trước</small>' : cell(o)}</td>
        <td>${q ? cell(q) + (q.origin !== 'sd' ? '<br><small class="mu">em tự đặt</small>' : '') + (q.status === 'todo' ? ` <button class="b g s" data-mv="${esc(q.id)}">Dời</button>` : '') : isRest(d, p) ? '<span class="mu">nghỉ — quay thì tự do</span>' : (d > addDays(n.date, p.sdDays || 7) ? '<span class="mu">anh xếp trước 7 ngày</span>' : '<span class="dn">chưa có</span>')}</td>
        <td>${g ? cell(g) + `<br><small class="mu">${v ? 'video ' + esc(v.topic || dLabel(v.date)) : ''}</small>` : '<span class="mu">—</span>'}</td></tr>`;
    }).join('')}</tbody></table></div>

    <div class="g2 sec">
      <div class="card"><h3 style="margin-top:0">Kho video: quay xong, chưa đăng</h3>
        ${filmed.length ? `<ul>${filmed.map(t => `<li>${esc(dLabel(t.date))} — ${esc(t.topic || t.title)} <button class="b g s" data-post="${esc(t.id)}">Đã đăng</button> <button class="b g s" data-skip="${esc(t.id)}">Không đăng</button></li>`).join('')}</ul>` : '<p class="mu">Không có video tồn.</p>'}
        ${filmed.length > 3 ? '<p class="warnbox">Tồn hơn 3 video: nút thắt đang ở khâu dựng/đăng, không phải khâu quay.</p>' : ''}</div>
      <div class="card"><h3 style="margin-top:0">Đã đăng gần đây</h3>
        ${posts.length ? `<ul>${posts.slice(0, 8).map(x => `<li>${esc((x.date || '').split('-').reverse().slice(0, 2).join('/'))} — ${esc(x.title || '(không tiêu đề)')}${x.views ? ' · ' + esc(String(x.views)) + ' views' : ''}</li>`).join('')}</ul>` : '<p class="mu">Chưa ghi bài nào. Bấm "Xong" ở khối Đăng là app tự ghi.</p>'}
        <p class="mu">Views, like nhập ở mục <a href="#kenh">Kênh</a>.</p></div></div>

    <div class="card sec"><h3 style="margin-top:0">Cài nhịp đăng</h3>
      <div class="g4"><div><label for="q-pt">Giờ đăng</label><input id="q-pt" type="time" value="${esc(p.postTime || '20:00')}"></div>
      <div><label for="q-lag">Đăng video quay</label><select id="q-lag"><option value="1" ${lag === 1 ? 'selected' : ''}>hôm trước (D+1)</option><option value="0" ${lag === 0 ? 'selected' : ''}>cùng ngày</option><option value="2" ${lag === 2 ? 'selected' : ''}>2 ngày trước (D+2)</option></select></div>
      <div><label for="q-on">Ôn kịch bản (phút)</label><input id="q-on" type="number" min="0" max="60" step="5" value="${esc(String(onD))}"></div>
      <div><label for="q-dg">Đăng + trả lời bình luận (phút)</label><input id="q-dg" type="number" min="0" max="60" step="5" value="${esc(String(dgD))}"></div></div>
      <label><input type="checkbox" id="q-fb" ${(p.postPlatforms || ['tiktok']).includes('facebook') ? 'checked' : ''}> Đăng cả Facebook Reels (cùng video, cùng khối đăng)</label>
      <p class="mu">Để 0 phút = tắt bước đó. Số video của mục tiêu chỉ đếm TikTok, đăng chéo Facebook không tính 2 lần.</p>
      <div class="row end"><button class="b t" id="q-save">Lưu và xếp lại</button></div></div>`;

  bindTimeline(el);
  $('#q-add', el).onclick = () => addDialog(n.date, 'shoot');
  const saveTp = async d => { const i = $(`[data-tp="${d}"]`, el); const t = await A.setTopic(d, i.value); toast(t ? `Chủ đề ${dLabel(d)}: ${t}` : `Đã xóa chủ đề ${dLabel(d)}.`); };
  $$('[data-tps]', el).forEach(b => b.onclick = () => saveTp(b.dataset.tps));
  $$('[data-tp]', el).forEach(i => i.onkeydown = e => { if (e.key === 'Enter') saveTp(i.dataset.tp); });
  $$('[data-mv]', el).forEach(b => b.onclick = () => { const t = S.tasks.get(b.dataset.mv); if (t) makeupDialog(t, { markMiss: false, planned: true }); });
  $$('[data-post]', el).forEach(b => b.onclick = () => { const v = S.tasks.get(b.dataset.post); if (!v) return; const nn = vn(); A.recordPost({ id: 'manual-' + v.id, date: nn.date, start: nn.min, videoOf: v.id }); toast('Đã ghi bài đăng.'); });
  $$('[data-skip]', el).forEach(b => b.onclick = async () => { await patchTask(b.dataset.skip, { discarded: true, discardedAt: Date.now() }); toast('Đã bỏ video này khỏi kho (không đăng).'); });
  $('#q-save', el).onclick = async e => {
    e.target.disabled = true;
    const on = +$('#q-on', el).value, dg = +$('#q-dg', el).value, pt = $('#q-pt', el).value;
    const items = (p.sdVer === 2 && Array.isArray(p.sdItems) ? p.sdItems : []).filter(x => !['onq', 'dang'].includes(x.key));
    items.push({ ...ov('onq'), key: 'onq', on: on > 0, dur: on || 20, min: Math.min(10, on || 20) }, { ...ov('dang'), key: 'dang', on: dg > 0, dur: dg || 20, min: Math.min(10, dg || 20) });
    await setProfile({ postTime: toMin(pt) != null ? pt : '20:00', postLag: +$('#q-lag', el).value, sdItems: items, sdVer: 2, postPlatforms: $('#q-fb', el).checked ? ['tiktok', 'facebook'] : ['tiktok'] });
    try { const r = await A.fillSD({ force: true }); toast(`Đã lưu. Xếp lại ${r ? r.moved + r.made : 0} khối.`); } catch { toast('Đã lưu cài đặt.'); }
    e.target.disabled = false;
  };
}

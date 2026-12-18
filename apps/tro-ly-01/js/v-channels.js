// Màn "Kênh": TikTok / Facebook — nhập số liệu bài (tay, dán, ảnh chụp), thống kê hit/flop, AI phân tích, xu hướng.
import { vn, esc, uid, kNum, toMin, hm, safeUrl } from './util.js';
import { S, putPost, delPost, setProfile } from './store.js';
import { $, $$, toast, modal, ask, bar, formData, mountKept, keepBox, aiStream, aiErr } from './ui.js';
import { channelStats } from './engine.js';
import { analyzeChannel, extractPosts, trends, getAI } from './brain.js';

const V = { p: 'tiktok' };
const NAME = { tiktok: 'TikTok', facebook: 'Facebook' };
const FORMATS = ['Vlog', 'Talking-head', 'MC / dẫn', 'Tour / review địa điểm', 'Hậu trường', 'Trend / meme', 'Hướng dẫn', 'Khác'];
const num = x => { const s = String(x ?? '').trim().replace(/\s/g, ''); if (!s) return 0; const m = s.match(/^([\d.,]+)([kKmM])?$/); if (!m) return +s || 0; let v = m[2] ? +m[1].replace(',', '.') : +m[1].replace(/[.,]/g, ''); if (/k/i.test(m[2] || '')) v *= 1e3; if (/m/i.test(m[2] || '')) v *= 1e6; return Math.round(v) || 0; };

export function render(el) {
  const p = V.p, st = channelStats([...S.posts.values()], p, 30), ch = S.profile.channels?.[p] || {};
  const maxF = Math.max(1, ...st.byFormat.map(x => x.med)), maxH = Math.max(1, ...st.byHour.map(x => x.med));
  el.innerHTML = `<div class="lede"><div class="sp"><h1>Kênh ${NAME[p]}</h1>
      <p class="mu">${ch.handle ? esc(ch.handle) + ' · ' : ''}${ch.niche ? esc(ch.niche) + ' · ' : ''}Không cần mật khẩu: chụp màn hình trang phân tích (TikTok Studio / Meta Business Suite) rồi tải lên, app tự đọc số.</p></div>
    <div class="row"><button class="b t" id="c-imp">Nhập từ ảnh / văn bản</button><button class="b g" id="c-add">Thêm 1 bài</button><button class="b g" id="c-prof">Thông tin kênh</button></div></div>
    <div class="tabs">${Object.entries(NAME).map(([k, v]) => `<button data-p="${k}" class="${k === p ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div class="g4">
      <div class="k"><b>${kNum(ch.followers || 0)}</b><span>follower</span></div>
      <div class="k"><b>${st.recent.length}</b><span>bài trong 30 ngày (${st.perWeek.toFixed(1)}/tuần)</span></div>
      <div class="k"><b>${kNum(st.med)}</b><span>views trung vị / bài</span></div>
      <div class="k"><b>${(st.er * 100).toFixed(1)}%</b><span>tương tác / views</span></div></div>
    ${st.base.length < 6 ? `<p class="banner bad">Mới có ${st.base.length} bài — cần tối thiểu 6–10 bài có số liệu để kết luận vì sao thắng/thua. Nhập thêm trước khi tin vào phân tích.</p>` : ''}
    <div class="g2 sec">
      <div><h3>Views trung vị theo dạng nội dung</h3>${st.byFormat.length ? `<div class="hb">${st.byFormat.map(x => `<span>${esc(x.k)} <small>(${x.n})</small></span>${bar(x.med, maxF)}<b>${kNum(x.med)}</b>`).join('')}</div>` : '<p class="mu">Gắn "dạng" cho bài để so sánh.</p>'}</div>
      <div><h3>Views trung vị theo giờ đăng</h3>${st.byHour.length ? `<div class="hb">${st.byHour.map(x => `<span>${esc(x.k)} <small>(${x.n})</small></span>${bar(x.med, maxH)}<b>${kNum(x.med)}</b>`).join('')}</div>` : '<p class="mu">Nhập giờ đăng để biết khung giờ nào hiệu quả.</p>'}</div></div>
    <div class="row sec"><h2 class="sp">Phân tích</h2><button class="b c" id="c-ai">Vì sao thắng, vì sao flop (AI)</button><button class="b g" id="c-tr">Xu hướng ngách (tìm web)</button></div>
    <div data-keep="ch-ai-${p}"></div><div data-keep="ch-tr-${p}"></div>
    <h2 class="sec">Bài đăng</h2><p class="mu">Viền xanh = hit (≥ 2× trung vị), viền đỏ = flop (≤ ½ trung vị).</p>
    <div class="scroll"><table><thead><tr><th>Ngày</th><th>Bài</th><th>Dạng</th><th class="n">Views</th><th class="n">Like</th><th class="n">Cmt</th><th class="n">Share</th><th class="n">Lưu</th><th></th></tr></thead><tbody>
    ${st.all.slice(0, 80).map(x => { const tg = st.tag(x); return `<tr class="${tg}"><td>${esc((x.date || '').split('-').reverse().slice(0, 2).join('/'))}${x.time ? '<br><small>' + esc(x.time) + '</small>' : ''}</td><td>${safeUrl(x.url) ? `<a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${esc((x.title || '(không tiêu đề)').slice(0, 70))}</a>` : esc((x.title || '(không tiêu đề)').slice(0, 70))}</td><td>${esc(x.format || '')}</td><td class="n"><b>${kNum(x.views)}</b></td><td class="n">${kNum(x.likes)}</td><td class="n">${kNum(x.comments)}</td><td class="n">${kNum(x.shares)}</td><td class="n">${kNum(x.saves)}</td><td><button class="b g s" data-ed="${esc(x.id)}">Sửa</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="mu">Chưa có bài nào.</td></tr>'}
    </tbody></table></div>`;
  mountKept(el);
  $$('[data-p]', el).forEach(b => b.onclick = () => { V.p = b.dataset.p; render(el); });
  $('#c-add', el).onclick = () => editPost({ platform: p, date: vn().date });
  $('#c-imp', el).onclick = () => importDialog(p);
  $('#c-prof', el).onclick = () => profDialog(p);
  $$('[data-ed]', el).forEach(b => b.onclick = () => editPost(S.posts.get(b.dataset.ed)));
  $('#c-ai', el).onclick = e => { e.target.disabled = true; aiStream(keepBox('ch-ai-' + p), o => analyzeChannel(p, o)).catch(() => {}).finally(() => { e.target.disabled = false; }); };
  $('#c-tr', el).onclick = e => {
    const niche = ch.niche || 'MC, hướng dẫn viên du lịch, vlog đời sống sinh viên';
    e.target.disabled = true;
    const box = keepBox('ch-tr-' + p);
    aiStream(box, o => trends(NAME[p], niche, o)).then(r => {
      const src = (r.sources || []).filter(s => safeUrl(s.url)).slice(0, 8);
      if (src.length) box.insertAdjacentHTML('beforeend', `<p class="src">Nguồn: ${src.map(s => `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>`).join(' · ')}</p>`);
    }).catch(() => {}).finally(() => { e.target.disabled = false; });
  };
}

function editPost(x = {}) {
  const isNew = !x.id;
  modal(isNew ? 'Thêm bài ' + NAME[x.platform] : 'Sửa bài', `
    <label for="pt1">Tiêu đề / nội dung ngắn</label><input id="pt1" name="title" value="${esc(x.title || '')}">
    <div class="g3"><div><label for="pd">Ngày đăng</label><input id="pd" name="date" type="date" value="${esc(x.date || '')}"></div>
    <div><label for="ph">Giờ đăng</label><input id="ph" name="time" type="time" value="${esc(x.time || '')}"></div>
    <div><label for="pf">Dạng</label><select id="pf" name="format"><option value="">—</option>${FORMATS.map(f => `<option${f === x.format ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select></div></div>
    <label for="pk">Hook (câu/cảnh mở đầu)</label><input id="pk" name="hook" value="${esc(x.hook || '')}">
    <div class="g4">${[['views', 'Views'], ['likes', 'Like'], ['comments', 'Bình luận'], ['shares', 'Chia sẻ'], ['saves', 'Lưu'], ['length', 'Dài (giây)'], ['avgWatch', 'Xem TB (giây)'], ['completion', 'Xem hết (%)'], ['newFollowers', 'Follow mới']].map(([k, l]) => `<div><label for="p-${k}">${l}</label><input id="p-${k}" name="${k}" inputmode="decimal" value="${esc(x[k] ?? '')}" placeholder="vd 12,5K"></div>`).join('')}</div>
    <label for="pu">Link bài (không bắt buộc)</label><input id="pu" name="url" type="url" value="${esc(x.url || '')}">
    <div class="row end">${isNew ? '' : '<button class="b g" id="pdel">Xóa</button>'}<button class="b t" id="pok">Lưu</button></div>`, {
    onMount: (el, close) => {
      $('#pok', el).onclick = async () => {
        const f = formData(el);
        const o = { ...x, id: x.id || uid('p'), platform: x.platform, title: f.title, date: f.date, time: f.time, format: f.format, hook: f.hook, url: f.url, createdAt: x.createdAt || Date.now() };
        for (const k of ['views', 'likes', 'comments', 'shares', 'saves', 'length', 'avgWatch', 'completion', 'newFollowers']) o[k] = num(f[k]);
        await putPost(o); close(); toast('Đã lưu bài.');
      };
      const d = $('#pdel', el); if (d) d.onclick = async () => { close(); if (await ask('Xóa bài này khỏi dữ liệu?', 'Xóa')) delPost(x.id); };
    }
  });
}

function profDialog(p) {
  const ch = S.profile.channels?.[p] || {};
  modal('Thông tin kênh ' + NAME[p], `
    <p class="mu">Chỉ cần tên kênh và số liệu công khai. Không nhập mật khẩu ở bất kỳ đâu.</p>
    <label for="ch1">Tên kênh / @handle</label><input id="ch1" name="handle" value="${esc(ch.handle || '')}">
    <label for="ch2">Follower hiện tại</label><input id="ch2" name="followers" inputmode="decimal" value="${esc(ch.followers || '')}">
    <label for="ch3">Ngách / định vị kênh</label><input id="ch3" name="niche" value="${esc(ch.niche || '')}" placeholder="vd: MC trẻ, hướng dẫn viên kể chuyện Hà Nội">
    <label for="ch4">Khán giả mục tiêu</label><input id="ch4" name="audience" value="${esc(ch.audience || '')}">
    <div class="row end"><button class="b t" id="chok">Lưu</button></div>`, {
    onMount: (el, close) => $('#chok', el).onclick = async () => {
      const f = formData(el);
      const channels = { ...(S.profile.channels || {}), [p]: { handle: f.handle, followers: num(f.followers), niche: f.niche, audience: f.audience, at: vn().date } };
      try { await setProfile({ channels }); close(); toast('Đã lưu.'); } catch (e) { toast(e.message); }
    }
  });
}

function importDialog(p) {
  modal('Nhập số liệu ' + NAME[p], `
    <p class="mu">Cách 1: tải ảnh chụp màn hình danh sách video / trang phân tích từng bài (tối đa 6 ảnh). Cách 2: dán văn bản (xuất CSV, copy bảng). AI đọc số, bạn kiểm tra trước khi lưu.</p>
    <label for="im">Ảnh chụp màn hình</label><input id="im" type="file" accept="image/png,image/jpeg,image/webp" multiple>
    <label for="it">Hoặc dán văn bản</label><textarea id="it"></textarea>
    <div class="row end"><button class="b t" id="iread">Đọc số liệu</button></div>
    <p id="ist" class="mu" role="status"></p><div id="iprev"></div>`, {
    onMount: (el, close) => {
      let rows = [];
      $('#iread', el).onclick = async e => {
        const files = [...$('#im', el).files].slice(0, 6), text = $('#it', el).value.trim();
        if (!files.length && !text) return $('#ist', el).textContent = 'Chọn ảnh hoặc dán văn bản.';
        e.target.disabled = true; $('#ist', el).textContent = 'Đang đọc… (ảnh mất 20–60 giây)';
        try {
          if (files.length) { const ai = await getAI(); const lim = ai ? await ai.limits().catch(() => ({})) : {}; if (!lim.images) throw { code: 'images_unavailable' }; }
          const r = await extractPosts({ platform: NAME[p], text, images: files.length ? files : undefined });
          rows = (Array.isArray(r) ? r : []).filter(x => x && (x.views || x.title)).slice(0, 60);
          $('#ist', el).textContent = rows.length ? `Đọc được ${rows.length} bài. Bỏ chọn dòng sai rồi bấm Lưu.` : 'Không đọc được bài nào — thử ảnh rõ hơn hoặc nhập tay.';
          $('#iprev', el).innerHTML = rows.length ? `<div class="scroll"><table><thead><tr><th></th><th>Ngày</th><th>Bài</th><th class="n">Views</th><th class="n">Like</th><th class="n">Cmt</th><th class="n">Share</th></tr></thead><tbody>${rows.map((x, i) => `<tr><td><input type="checkbox" data-i="${i}" checked aria-label="Chọn dòng ${i + 1}"></td><td>${esc(x.date || '')}</td><td>${esc(String(x.title || '').slice(0, 60))}</td><td class="n">${kNum(num(x.views))}</td><td class="n">${kNum(num(x.likes))}</td><td class="n">${kNum(num(x.comments))}</td><td class="n">${kNum(num(x.shares))}</td></tr>`).join('')}</tbody></table></div><div class="row end"><button class="b t" id="isave">Lưu các dòng đã chọn</button></div>` : '';
          const sv = $('#isave', el);
          if (sv) sv.onclick = async () => {
            const pick = $$('[data-i]', el).filter(c => c.checked).map(c => rows[+c.dataset.i]);
            const existing = [...S.posts.values()].filter(x => x.platform === p);
            let n = 0;
            for (const x of pick) {
              const dup = existing.find(y => y.date && y.date === x.date && String(y.title || '').slice(0, 30) === String(x.title || '').slice(0, 30));
              const o = { ...(dup || {}), id: dup?.id || uid('p'), platform: p, date: /^\d{4}-\d{2}-\d{2}$/.test(x.date || '') ? x.date : '', time: toMin(x.time) != null ? hm(toMin(x.time)) : '', title: String(x.title || '').slice(0, 200), createdAt: dup?.createdAt || Date.now(), source: files.length ? 'ảnh' : 'dán' };
              for (const k of ['views', 'likes', 'comments', 'shares', 'saves', 'length', 'avgWatch', 'completion', 'newFollowers']) o[k] = num(x[k]) || +(dup?.[k] || 0);
              await putPost(o); n++;
            }
            close(); toast(`Đã lưu ${n} bài. Gắn "dạng" cho từng bài để phân tích sâu hơn.`, 5000);
          };
        } catch (err) { $('#ist', el).innerHTML = `<span class="dn">${esc(aiErr(err))}</span>`; }
        finally { e.target.disabled = false; }
      };
    }
  });
}

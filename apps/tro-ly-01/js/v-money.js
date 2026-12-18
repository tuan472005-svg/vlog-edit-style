// Màn "Thu chi": thu theo nguồn, giờ công, tiền/giờ, chi theo nhóm, lương ca ước tính, AI phân tích, xuất Google Sheet.
import { vn, esc, uid, vnd, kvnd, ym, addMonths, toCSV } from './util.js';
import { S, putMoney, delMoney } from './store.js';
import { $, $$, toast, modal, ask, bar, opts, formData, mountKept, keepBox, aiStream } from './ui.js';
import { moneyStats, SRC_IN, CAT_OUT } from './engine.js';
import { analyzeMoney } from './brain.js';
import { ok, DRIVE, driveCreateSheet, errText } from './google.js';
import * as A from './actions.js';

const V = { m: null };

export function render(el) {
  V.m ||= ym(vn().date);
  const m = V.m, ms = moneyStats([...S.money.values()], m, A.all(), S.profile);
  const items = [...S.money.values()].filter(x => (x.date || '').startsWith(m)).sort((a, b) => b.date.localeCompare(a.date));
  const maxS = Math.max(1, ...Object.values(ms.bySrc)), maxC = Math.max(1, ...Object.values(ms.byCat));
  const rate = +S.profile.froRate || 0;
  el.innerHTML = `<div class="lede"><div class="sp"><h1>Thu chi tháng ${+m.slice(5)}/${m.slice(0, 4)}</h1>
      <p class="mu">Đầu vào là giờ công và chi phí; đầu ra là tiền. Chỉ số quan trọng nhất: tiền trên mỗi giờ của từng nguồn.</p></div>
    <div class="row"><button class="b g s" id="mo-p">Tháng trước</button><button class="b g s" id="mo-n">Tháng sau</button><button class="b t" id="mo-in">Ghi thu</button><button class="b g" id="mo-out">Ghi chi</button></div></div>
    <div class="g4">
      <div class="k"><b>${kvnd(ms.tin)}</b><span>thu${ms.fro.amount && !ms.fro.settled ? ' (gồm lương ca ước tính)' : ''}</span></div>
      <div class="k"><b>${kvnd(ms.tout)}</b><span>chi</span></div>
      <div class="k"><b class="${ms.net < 0 ? 'down' : ''}">${kvnd(ms.net)}</b><span>còn lại · để dành ${ms.save}%</span></div>
      <div class="k"><b>${ms.jobs.mc} · ${ms.jobs.tour}</b><span>job MC · job tour</span></div></div>
    ${!ms.fro.settled ? `<div class="banner row sec"><span class="sp">Lương ca quán ước tính: ${ms.fro.hours} giờ đã xác nhận xong × ${rate ? vnd(rate) + '/giờ' : '<b>chưa nhập lương/giờ</b>'} = <b>${vnd(ms.fro.amount)}</b> (chưa tính thưởng doanh thu, review, phạt).</span><button class="b g s" id="mo-fro">Chốt lương thực nhận</button></div>` : ''}
    <div class="g2 sec">
      <div><h3>Thu theo nguồn · tiền mỗi giờ</h3>${Object.keys(ms.bySrc).length ? `<div class="hb">${Object.entries(ms.bySrc).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span>${esc(SRC_IN[k] || k)}</span>${bar(v, maxS)}<b>${kvnd(v)}${ms.perHour[k] ? ` <small>· ${kvnd(ms.perHour[k])}/h</small>` : ''}</b>`).join('')}</div>` : '<p class="mu">Chưa có khoản thu.</p>'}
        <p class="mu">Ghi số giờ cho mỗi job (cả chuẩn bị, di chuyển) thì mới so được nguồn nào đáng làm.</p></div>
      <div><h3>Chi theo nhóm</h3>${Object.keys(ms.byCat).length ? `<div class="hb">${Object.entries(ms.byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span>${esc(CAT_OUT[k] || k)}</span>${bar(v, maxC, 'mut')}<b>${kvnd(v)}</b>`).join('')}</div>` : '<p class="mu">Chưa có khoản chi.</p>'}</div></div>
    <div class="row sec"><h2 class="sp">Phân tích</h2><button class="b c" id="mo-ai">Phân tích thu chi (AI)</button>${ok(DRIVE) ? '<button class="b g" id="mo-x">Xuất ra Google Sheet</button>' : ''}<button class="b g" id="mo-cp">Copy CSV</button></div>
    <div data-keep="money-ai-${m}"></div>
    <h2 class="sec">Giao dịch (${items.length})</h2>
    <table class="stack"><thead><tr><th>Ngày</th><th>Loại</th><th>Nhóm</th><th class="n">Số tiền</th><th class="n">Giờ</th><th>Ghi chú</th><th></th></tr></thead><tbody>
    ${items.map(x => `<tr><td>${esc(x.date.split('-').reverse().slice(0, 2).join('/'))}</td><td>${x.type === 'in' ? 'Thu' : 'Chi'}</td><td>${esc(x.type === 'in' ? SRC_IN[x.src] || x.src : CAT_OUT[x.cat] || x.cat)}</td><td class="n ${x.type === 'in' ? 'up' : ''}">${vnd(x.amount)}</td><td class="n">${x.hours || ''}</td><td>${esc(x.note || '')}</td><td><button class="b g s" data-del="${esc(x.id)}">Xóa</button></td></tr>`).join('') || '<tr><td colspan="7" class="mu">Chưa có giao dịch trong tháng.</td></tr>'}
    </tbody></table>`;
  mountKept(el);
  const go = x => { V.m = x; render(el); };
  $('#mo-p', el).onclick = () => go(addMonths(m, -1));
  $('#mo-n', el).onclick = () => go(addMonths(m, 1));
  $('#mo-in', el).onclick = () => entry('in');
  $('#mo-out', el).onclick = () => entry('out');
  const fro = $('#mo-fro', el); if (fro) fro.onclick = () => entry('in', { src: 'fro', amount: ms.fro.amount, hours: ms.fro.hours, note: 'Lương ca quán tháng ' + m, date: m + '-' + String(Math.min(+vn().date.slice(8), 28)).padStart(2, '0') });
  $$('[data-del]', el).forEach(b => b.onclick = async () => { if (await ask('Xóa giao dịch này?', 'Xóa')) delMoney(b.dataset.del); });
  $('#mo-ai', el).onclick = e => { e.target.disabled = true; aiStream(keepBox('money-ai-' + m), o => analyzeMoney(m, o)).catch(() => {}).finally(() => { e.target.disabled = false; }); };
  const csv = () => toCSV([['Ngày', 'Loại', 'Nhóm', 'Số tiền', 'Giờ', 'Ghi chú'], ...items.map(x => [x.date, x.type === 'in' ? 'Thu' : 'Chi', x.type === 'in' ? SRC_IN[x.src] || x.src : CAT_OUT[x.cat] || x.cat, x.amount, x.hours || '', x.note || ''])]);
  $('#mo-cp', el).onclick = () => navigator.clipboard.writeText(csv()).then(() => toast('Đã copy CSV — dán vào Google Sheets.'), () => toast('Trình duyệt chặn copy.'));
  const xb = $('#mo-x', el);
  if (xb) xb.onclick = async () => {
    xb.disabled = true;
    try { const r = await driveCreateSheet(`Thu chi ${m} — Anh thư ký`, csv()); modal('Đã tạo Google Sheet', `<p>Sheet mới đã nằm trong Google Drive của bạn.</p>${r.url ? `<p><a href="${esc(r.url)}" target="_blank" rel="noopener">Mở sheet</a></p>` : ''}`); }
    catch (err) { toast(errText(err), 6000); }
    finally { xb.disabled = false; }
  };
}

function entry(type, pre = {}) {
  modal(type === 'in' ? 'Ghi khoản thu' : 'Ghi khoản chi', `
    <div class="g3"><div><label for="ed">Ngày</label><input id="ed" name="date" type="date" value="${esc(pre.date || vn().date)}"></div>
    <div><label for="ea">Số tiền (đ)</label><input id="ea" name="amount" type="number" min="0" inputmode="numeric" value="${esc(pre.amount ?? '')}" required></div>
    <div><label for="eg">${type === 'in' ? 'Nguồn' : 'Nhóm chi'}</label><select id="eg" name="g">${type === 'in' ? opts(SRC_IN, pre.src || 'mc') : opts(CAT_OUT, pre.cat || 'an')}</select></div></div>
    ${type === 'in' ? `<label for="eh">Số giờ bỏ ra (cả chuẩn bị, di chuyển)</label><input id="eh" name="hours" type="number" min="0" step="0.5" inputmode="decimal" value="${esc(pre.hours ?? '')}">` : ''}
    <label for="en">Ghi chú</label><input id="en" name="note" value="${esc(pre.note || '')}" placeholder="${type === 'in' ? 'vd: MC tiệc cưới, khách quen giới thiệu' : 'vd: mic thu âm'}">
    <p id="ee" class="dn" role="alert"></p>
    <div class="row end"><button class="b t" id="eok">Lưu</button></div>`, {
    onMount: (el, close) => $('#eok', el).onclick = async () => {
      const f = formData(el);
      if (!(+f.amount > 0)) return $('#ee', el).textContent = 'Nhập số tiền.';
      const o = { id: uid('m'), date: f.date, type, amount: +f.amount, note: f.note, createdAt: Date.now() };
      if (type === 'in') { o.src = f.g; o.hours = +f.hours || 0; } else o.cat = f.g;
      await putMoney(o); close(); toast('Đã ghi.');
    }
  });
}

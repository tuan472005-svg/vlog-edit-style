// Màn "Cài đặt": kết nối Google, hồ sơ & luật kỷ luật, sheet ca làm, phân loại, bộ nhớ, báo thức, xuất dữ liệu.
import { vn, esc, hm, toMin, norm, addDays, isoLocal, TZ, DOW } from './util.js';
import { S, setProfile, setMemory, patchTask } from './store.js';
import { $, $$, toast, ask, opts, formData } from './ui.js';
import { CATS, sdItems, SD_DEFAULT } from './engine.js';
import { G, CAL, DRIVE, SHEETS, ok, initGoogle, calCreateRaw, errText } from './google.js';
import * as A from './actions.js';
import { ALARM, unlockAudio, testAlarm } from './alarm.js';

const tIn = v => toMin(v) >= 1440 ? hm(toMin(v) - 1440) : v;                       // ô giờ không nhận 24:00
const tOut = (a, b) => toMin(b) <= toMin(a) ? `${Math.floor(toMin(b) / 60) + 24}:${String(toMin(b) % 60).padStart(2, '0')}` : b;   // hết ca qua nửa đêm
const ST = { ok: ['Đã kết nối', 'ok'], missing: ['Chưa kết nối', 'bad'], reauth: ['Cần đăng nhập lại', 'bad'], off: ['Không khả dụng ở đây', 'bad'], unknown: ['Chưa rõ', ''] };
const WHY = {
  [CAL]: 'Đọc lịch, tạo/dời sự kiện, nhắc giờ trên điện thoại (thông báo của Google Calendar).',
  [DRIVE]: 'Đọc file lịch làm việc, tạo Google Sheet mới khi xuất thu chi.',
  [SHEETS]: 'Đọc nhanh và SỬA trực tiếp ô trong Google Sheets. Chưa kết nối thì app chỉ đọc qua Drive (file lớn có thể lỗi) hoặc dán lịch.'
};

export function render(el) {
  const p = S.profile, st = p.shiftTimes || { S: ['09:30', '17:00'], T: ['17:00', '23:30'] };
  const titles = [...new Map(A.all().filter(t => t.origin === 'calendar' && t.date >= addDays(vn().date, -14)).map(t => [norm(t.title), t])).values()].slice(0, 40);
  el.innerHTML = `<div class="lede"><div class="sp"><h1>Cài đặt</h1><p class="mu">Dữ liệu lưu trong kho riêng của app, chỉ tài khoản của bạn đọc/ghi được.</p></div></div>
  <h2>Kết nối</h2>
  <table class="stack sec" style="margin-top:8px"><thead><tr><th>Dịch vụ</th><th>Trạng thái</th><th>Dùng để</th></tr></thead><tbody>
  ${[CAL, DRIVE, SHEETS].map(k => { const s = ST[G.st[k]] || [G.st[k], '']; return `<tr><td>${esc(k)}</td><td><span class="${s[1] === 'ok' ? 'up' : s[1] === 'bad' ? 'down' : ''}">${esc(s[0])}</span></td><td>${esc(WHY[k])}</td></tr>`; }).join('')}</tbody></table>
  ${!ok(SHEETS) ? '<p class="banner">Muốn app sửa trực tiếp Google Sheet: trên claude.ai vào Settings › Connectors, thêm <b>Google Sheets</b>, rồi tải lại app và bấm Cho phép khi được hỏi.</p>' : ''}
  ${G.err ? `<p class="dn">${esc(G.err)}</p>` : ''}
  <div class="row"><button class="b g" id="s-re">Kiểm tra lại kết nối</button></div>

  <h2 class="sec">Hồ sơ và luật kỷ luật</h2>
  <form id="s-prof">
    <label for="pa">Về bạn (trợ lý dùng để hiểu bối cảnh)</label><textarea id="pa" name="about">${esc(p.about || '')}</textarea>
    <div class="g4">
      <div><label for="pw">Giờ dậy mục tiêu</label><input id="pw" name="wakeTarget" type="time" value="${esc(p.wakeTarget || '08:30')}"></div>
      <div><label for="pb">Giờ ngủ mục tiêu</label><input id="pb" name="bedTarget" type="time" value="${esc(p.bedTarget || '00:30')}"></div>
      <div><label for="pl">Không xếp việc sau</label><input id="pl" name="latestEnd" type="time" value="${esc(p.latestEnd || '23:00')}"></div>
      <div><label for="pz">Sau ca tối, sáng hôm sau bắt đầu từ</label><input id="pz" name="afterLateStart" type="time" value="${esc(p.afterLateStart || '09:30')}"></div>
      <div><label for="ph">Cảnh báo khi ngày vượt (giờ việc)</label><input id="ph" name="maxLoadH" type="number" min="4" max="20" value="${esc(p.maxLoadH || 12)}"><small class="mu">Chỉ cảnh báo, không chặn xếp bù.</small></div>
      <div><label for="pd">Lịch bù tối đa (ngày)</label><input id="pd" name="maxDelayDays" type="number" min="1" max="14" value="${esc(p.maxDelayDays || 7)}"></div>
      <div><label for="pn">Cần ngủ (giờ/đêm)</label><input id="pn" name="sleepNeedH" type="number" min="5" max="10" step="0.5" value="${esc(p.sleepNeedH || 8)}"></div>
      <div><label for="ps">Mức nghiêm khắc</label><select id="ps" name="strict">${opts({ 1: '1 · nhẹ nhàng', 2: '2 · thẳng', 3: '3 · tối đa' }, String(p.strict || 3))}</select></div>
      <div><label for="pr">Lương ca quán (đ/giờ)</label><input id="pr" name="froRate" type="number" min="0" step="1000" value="${esc(p.froRate || '')}"></div>
      <div><label for="pm">Nhắc trước (phút, cách nhau dấu phẩy)</label><input id="pm" name="reminders" value="${esc((p.reminders || [10, 0]).join(', '))}"></div>
    </div>
    <div class="row end"><button class="b t" id="s-save">Lưu hồ sơ</button></div>
  </form>

  <h2 class="sec">Sheet lịch ca làm</h2>
  <div class="g4">
    <div style="grid-column:span 2"><label for="si">ID hoặc link Google Sheet</label><input id="si" value="${esc(p.shiftSheetId || '')}"></div>
    <div><label for="sc">Ký hiệu của bạn trong sheet</label><input id="sc" value="${esc(p.shiftCode || 'T')}"></div>
    <div><label for="stb">Tên tab (để trống = tự tìm)</label><input id="stb" value="${esc(p.shiftTab || '')}"></div>
    <div><label for="s1">Ca sáng từ</label><input id="s1" type="time" value="${esc(st.S[0])}"></div><div><label for="s2">đến</label><input id="s2" type="time" value="${esc(tIn(st.S[1]))}"></div>
    <div><label for="t1">Ca tối từ</label><input id="t1" type="time" value="${esc(st.T[0])}"></div><div><label for="t2">đến (00:00 = nửa đêm)</label><input id="t2" type="time" value="${esc(tIn(st.T[1]))}"></div>
  </div>
  <div class="row end"><button class="b t" id="s-shift">Lưu cấu hình ca</button></div>

  <h2 class="sec">Nhịp mỗi ngày (quay, gym, SD) và giờ giấc</h2>
  <form id="s-sd">
    <p class="mu">Thứ tự dòng = thứ tự ưu tiên (thiếu giờ thì cắt từ dưới lên). "Trong ca": có làm được lúc đứng quán không.</p>
    <table class="stack"><thead><tr><th>Mục</th><th>Bật</th><th class="n">Phút (đủ)</th><th class="n">Phút (tối thiểu)</th><th>Trong ca</th></tr></thead><tbody>
    ${SD_DEFAULT.map(d => { const o = p.sdVer === 2 ? (p.sdItems || []).find(x => x.key === d.key) || {} : {}; const it = { ...d }; for (const k of ['on', 'dur', 'min', 'shop']) if (o[k] !== undefined) it[k] = o[k]; return it; }).map(it => `<tr><td>${esc(it.title.replace('SD · ', ''))}${it.core ? ' <small class="mu">· cốt lõi</small>' : ''}</td><td><input type="checkbox" name="on_${it.key}" ${it.on === false ? '' : 'checked'} aria-label="Bật ${esc(it.title)}"></td>
      <td class="n"><input name="dur_${it.key}" type="number" min="10" max="180" step="5" value="${esc(it.dur)}" style="width:6em" aria-label="Phút đủ"></td><td class="n"><input name="min_${it.key}" type="number" min="10" max="180" step="5" value="${esc(it.min)}" style="width:6em" aria-label="Phút tối thiểu"></td>
      <td>${SD_DEFAULT.find(d => d.key === it.key).shop === false ? '<small class="mu">không</small>' : `<select name="shop_${it.key}" aria-label="Làm trong ca">${[['ok', 'được (ưu tiên ở nhà)'], ['prefer', 'ưu tiên trong ca'], ['no', 'không']].map(([v, l]) => `<option value="${v}" ${(it.shop === false ? 'no' : it.shop) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`}</td></tr>`).join('')}</tbody></table>
    <div class="g4">
      <div><label for="sd-g">Gym mỗi tuần (buổi)</label><input id="sd-g" name="gymPerWeek" type="number" min="0" max="7" value="${esc(p.gymPerWeek ?? 4)}"></div>
      <div><label for="sd-b">Hạn bù (ngày)</label><input id="sd-b" name="makeupDays" type="number" min="1" max="7" value="${esc(p.makeupDays ?? 3)}"></div>
      <div><label for="sd-pm">Chuẩn bị job MC (phút)</label><input id="sd-pm" name="prepMC" type="number" min="0" max="240" step="15" value="${esc(p.prepMC ?? 90)}"></div>
      <div><label for="sd-pt">Chuẩn bị job tour (phút)</label><input id="sd-pt" name="prepTour" type="number" min="0" max="240" step="15" value="${esc(p.prepTour ?? 60)}"></div>
    </div>
    <div class="g4">
      <div><label for="sd-c">Đi lại tới quán/trường (phút)</label><input id="sd-c" name="commuteMin" type="number" min="0" max="120" value="${esc(p.commuteMin ?? 30)}"></div>
      <div><label for="sd-m">Bữa ăn (phút)</label><input id="sd-m" name="mealMin" type="number" min="0" max="90" value="${esc(p.mealMin ?? 30)}"></div>
      <div><label for="sd-mo">Sau khi dậy mới bắt đầu (phút)</label><input id="sd-mo" name="morningMin" type="number" min="0" max="120" value="${esc(p.morningMin ?? 30)}"></div>
      <div><label for="sd-h">Ngày làm ≥ (giờ) thì không xếp gym</label><input id="sd-h" name="heavyH" type="number" min="5" max="16" step="0.5" value="${esc(p.heavyH ?? 9)}"></div>
      <div><label for="sd-n">Xếp trước (ngày)</label><input id="sd-n" name="sdDays" type="number" min="1" max="14" value="${esc(p.sdDays || 7)}"></div>
      <div><label for="sd-s">Bắt đầu từ ngày</label><input id="sd-s" name="sdStart" type="date" value="${esc(p.sdStart || '')}"></div>
      <label><input type="checkbox" name="sdAuto" ${p.sdAuto === false ? '' : 'checked'}> Tự xếp khi mở app</label>
      <label><input type="checkbox" name="sdToCal" ${p.sdToCal === false ? '' : 'checked'}> Ghi lên Google Calendar</label>
    </div>
    <label>Ngày nghỉ (chỉ đi làm — tự học, quay, gym, bù không xếp)</label>
    <div class="row">${DOW.map((d, i) => `<label><input type="checkbox" name="rest_${i}" ${(p.restDays || []).includes(i) ? 'checked' : ''}> ${esc(d)}</label>`).join('')}</div>
    <label>Ngày nhẹ (chỉ giữ cốt lõi, rút ngắn)</label>
    <div class="row">${DOW.map((d, i) => `<label><input type="checkbox" name="light_${i}" ${(p.sdLightDays || []).includes(i) ? 'checked' : ''}> ${esc(d)}</label>`).join('')}</div>
    <label for="sd-w">Lộ trình dời giờ dậy (mỗi dòng: ngày giờ, vd "2026-12-24 08:45")</label>
    <textarea id="sd-w" name="wakeSteps" style="min-height:70px">${esc((p.wakeSteps || []).map(x => x.join(' ')).join('\n'))}</textarea>
    <p id="sd-err" class="dn" role="alert"></p>
    <div class="row end"><button class="b t" id="sd-save">Lưu nhịp ngày</button></div>
  </form>

  <h2 class="sec">Báo thức</h2>
  <p class="mu">Trang web không đặt được báo thức hệ điều hành của điện thoại. Cách chắc chắn nhất: mọi việc app ghi lên Google Calendar đều kèm nhắc ${esc((p.reminders || [10, 0]).join(' và '))} phút trước — bật thông báo của ứng dụng Google Calendar trên điện thoại. Khi app đang mở, app tự đổ chuông, đọc tên việc và hiện màn hình báo.</p>
  <div class="g4">
    <label><input type="checkbox" id="al-on" ${ALARM.on ? 'checked' : ''}> Báo trong app</label>
    <label><input type="checkbox" id="al-snd" ${ALARM.sound ? 'checked' : ''}> Chuông</label>
    <label><input type="checkbox" id="al-voice" ${ALARM.voice ? 'checked' : ''}> Đọc tên việc</label>
    <div><label for="al-pre">Báo trước (phút)</label><input id="al-pre" type="number" min="0" max="60" value="${ALARM.pre}"></div>
  </div>
  <div class="row"><button class="b g" id="al-test">Thử chuông</button><button class="b g" id="al-wake" ${ok(CAL) ? '' : 'disabled'}>Tạo báo thức dậy hằng ngày trên Calendar (${esc(p.wakeTarget || '08:30')})</button></div>

  <h2 class="sec">Dạy trợ lý phân loại</h2>
  <p class="mu">Sự kiện từ Google Calendar được đoán loại theo tên. Sửa loại sai ở đây — app nhớ cho các lần sau và cập nhật việc đã có.</p>
  <table class="stack"><thead><tr><th>Tên sự kiện</th><th>Loại</th></tr></thead><tbody>
  ${titles.map(t => `<tr><td>${esc(t.title)}</td><td><select data-cm="${esc(t.id)}" aria-label="Loại cho ${esc(t.title)}">${opts(Object.fromEntries(Object.entries(CATS).map(([k, v]) => [k, v[0]])), t.cat)}</select></td></tr>`).join('') || '<tr><td colspan="2" class="mu">Chưa có sự kiện Calendar nào.</td></tr>'}</tbody></table>

  <h2 class="sec">Trợ lý đã ghi nhớ (${S.memory.length})</h2>
  <ul>${S.memory.slice().reverse().map((f, i) => `<li>${esc(f.text)} <small>· ${esc(f.src || '')} ${esc(f.at || '')}</small> <button class="b g s" data-fx="${S.memory.length - 1 - i}">Xóa</button></li>`).join('') || '<li class="mu">Chưa có.</li>'}</ul>
  <div class="row"><label for="s-fact" class="sp" style="margin:0"><input id="s-fact" placeholder="Dạy thêm: vd 'SD là buổi học lái xe'"></label><button class="b g" id="s-addf">Ghi nhớ</button></div>

  <h2 class="sec">Dữ liệu</h2>
  <p class="mu">${S.tasks.size} việc · ${S.days.size} ngày nhật ký · ${S.posts.size} bài · ${S.money.size} giao dịch · ${S.plans.size} kế hoạch.</p>
  <div class="row"><button class="b g" id="s-exp">Copy toàn bộ dữ liệu (JSON)</button></div>`;

  $('#s-re', el).onclick = async () => { await initGoogle(); render(el); toast('Đã kiểm tra lại.'); };
  $('#s-prof', el).onsubmit = async e => {
    e.preventDefault();
    const f = formData($('#s-prof', el));
    const rem = String(f.reminders).split(/[,\s]+/).map(Number).filter(x => x >= 0 && x <= 120).slice(0, 3);
    try {
      await setProfile({ about: f.about.slice(0, 1500), wakeTarget: f.wakeTarget, bedTarget: f.bedTarget, latestEnd: f.latestEnd, afterLateStart: f.afterLateStart, maxLoadH: +f.maxLoadH || 12, maxDelayDays: +f.maxDelayDays || 7, sleepNeedH: +f.sleepNeedH || 8, strict: +f.strict || 3, froRate: +f.froRate || 0, reminders: rem.length ? rem : [10, 0] });
      toast('Đã lưu hồ sơ.');
    } catch (err) { toast(err.message); }
  };
  $('#s-shift', el).onclick = async () => {
    const raw = $('#si', el).value.trim(), id = (raw.match(/\/d\/([\w-]{20,})/) || [])[1] || raw;
    const t = x => $('#' + x, el).value;
    if (![t('s1'), t('s2'), t('t1'), t('t2')].every(v => toMin(v) != null)) return toast('Giờ ca không hợp lệ.');
    try { await setProfile({ shiftSheetId: id, shiftCode: t('sc').trim() || 'T', shiftTab: t('stb').trim(), shiftTimes: { S: [t('s1'), tOut(t('s1'), t('s2'))], T: [t('t1'), tOut(t('t1'), t('t2'))] } }); toast('Đã lưu. Vào mục Ca Fro để đọc lại ca (giờ mới áp cho các ca).'); }
    catch (err) { toast(err.message); }
  };
  $('#s-sd', el).onsubmit = async e => {
    e.preventDefault();
    const f = formData($('#s-sd', el)), err = $('#sd-err', el);
    const items = SD_DEFAULT.map(d => ({ key: d.key, on: !!f['on_' + d.key], dur: +f['dur_' + d.key] || d.dur, min: Math.min(+f['min_' + d.key] || d.min, +f['dur_' + d.key] || d.dur), shop: d.shop === false ? false : f['shop_' + d.key] === 'no' ? false : (f['shop_' + d.key] || d.shop) }));
    const steps = String(f.wakeSteps || '').split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => l.split(/\s+/));
    if (steps.some(([d, t]) => !/^\d{4}-\d\d-\d\d$/.test(d || '') || toMin(t) == null)) return err.textContent = 'Lộ trình giờ dậy: mỗi dòng dạng "2026-12-24 08:45".';
    try {
      await setProfile({ sdItems: items, sdVer: 2, gymPerWeek: +f.gymPerWeek >= 0 ? +f.gymPerWeek : 4, makeupDays: +f.makeupDays || 3, prepMC: +f.prepMC >= 0 ? +f.prepMC : 90, prepTour: +f.prepTour >= 0 ? +f.prepTour : 60, commuteMin: +f.commuteMin || 0, mealMin: +f.mealMin || 0, morningMin: +f.morningMin || 0, heavyH: +f.heavyH || 9, sdDays: +f.sdDays || 7, sdStart: f.sdStart || '', sdAuto: !!f.sdAuto, sdToCal: !!f.sdToCal,
        sdLightDays: DOW.map((_, i) => i).filter(i => f['light_' + i]), restDays: DOW.map((_, i) => i).filter(i => f['rest_' + i]), wakeSteps: steps.map(([d, t]) => [d, hm(toMin(t))]) });
      err.textContent = ''; toast('Đã lưu. Bấm "Xếp lại" ở Kế hoạch › Nguồn lịch để xếp theo cài đặt mới.', 5000);
    } catch (x) { err.textContent = x.message; }
  };
  const al = () => ALARM.save({ on: $('#al-on', el).checked, sound: $('#al-snd', el).checked, voice: $('#al-voice', el).checked, pre: Math.max(0, Math.min(60, +$('#al-pre', el).value || 0)) });
  ['al-on', 'al-snd', 'al-voice', 'al-pre'].forEach(id => $('#' + id, el).onchange = al);
  $('#al-test', el).onclick = () => { unlockAudio(); testAlarm(); };
  $('#al-wake', el).onclick = async e => {
    if (!(await ask(`Tạo sự kiện lặp hằng ngày "Báo thức: Dậy" lúc ${p.wakeTarget || '08:30'} trên Google Calendar, có thông báo đúng giờ?`, 'Tạo'))) return;
    e.target.disabled = true;
    const d = addDays(vn().date, 1), s = toMin(p.wakeTarget || '08:30');
    try { await calCreateRaw({ summary: 'Báo thức: Dậy', startTime: isoLocal(d, s), endTime: isoLocal(d, s + 15), timeZone: TZ, recurrenceData: ['RRULE:FREQ=DAILY'], colorId: '11', description: 'Báo thức do Anh thư ký tạo. Đổi giờ dậy trong app rồi tạo lại. [TL01]', overrideReminders: [{ method: 'popup', minutes: 0 }] }); toast('Đã tạo. Bật thông báo Google Calendar trên điện thoại để nhận báo thức.', 6000); }
    catch (err) { toast(errText(err), 6000); }
    finally { e.target.disabled = false; }
  };
  $$('[data-cm]', el).forEach(s => s.onchange = async () => {
    const t = S.tasks.get(s.dataset.cm); if (!t) return;
    const key = norm(t.title), cat = s.value;
    try {
      await setProfile({ catMap: { ...(S.profile.catMap || {}), [key]: cat } });
      for (const x of A.all()) if (x.origin === 'calendar' && norm(x.title) === key && x.cat !== cat) await patchTask(x.id, { cat });
      toast(`"${t.title}" → ${CATS[cat][0]}.`);
    } catch (err) { toast(err.message); }
  });
  $$('[data-fx]', el).forEach(b => b.onclick = () => setMemory(S.memory.filter((_, i) => i !== +b.dataset.fx)).catch(err => toast(err.message)));
  $('#s-addf', el).onclick = async () => { const v = $('#s-fact', el).value.trim(); if (!v) return; try { await setMemory([...S.memory, { text: v.slice(0, 300), src: 'bạn dạy', at: vn().date }]); toast('Đã ghi nhớ.'); } catch (err) { toast(err.message); } };
  $('#s-exp', el).onclick = () => {
    const data = { profile: S.profile, goals: S.goals, memory: S.memory, bio: S.bio, tasks: [...S.tasks.values()], days: [...S.days.values()], posts: [...S.posts.values()], money: [...S.money.values()], plans: [...S.plans.values()] };
    navigator.clipboard.writeText(JSON.stringify(data, null, 1)).then(() => toast('Đã copy JSON.'), () => toast('Trình duyệt chặn copy.'));
  };
}

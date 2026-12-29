// Khởi động: kho dữ liệu, connector Google, định tuyến theo #hash, đồng bộ Calendar định kỳ, báo thức trong app.
import { esc, vn } from './util.js';
import { S, initStore, onChange, whenLoaded } from './store.js';
import { G, CAL, DRIVE, SHEETS, ok, initGoogle } from './google.js';
import { $, $$, toast, HOT } from './ui.js';
import * as A from './actions.js';
import { tick, unlockAudio } from './alarm.js';
import * as today from './v-today.js';
import * as plan from './v-plan.js';
import * as shifts from './v-shifts.js';
import * as quay from './v-quay.js';
import * as goals from './v-goals.js';
import * as channels from './v-channels.js';
import * as money from './v-money.js';
import * as bio from './v-bio.js';
import * as chat from './v-chat.js';
import * as setup from './v-setup.js';

document.documentElement.dataset.ok = '1'; document.getElementById('boot-fail')?.remove();   // các module đã tải xong → bỏ lớp báo lỗi khởi động

const R = { 'hom-nay': today, 'ke-hoach': plan, 'ca-fro': shifts, 'lich-quay': quay, 'muc-tieu': goals, 'kenh': channels, 'thu-chi': money, 'sinh-hoc': bio, 'tro-chuyen': chat, 'cai-dat': setup };
let cur = 'hom-nay', lastMin = -1;

function route() {
  const h = location.hash.slice(1);
  cur = R[h] ? h : 'hom-nay';
  for (const k in R) $('#v-' + k).hidden = k !== cur;
  $$('#nav a').forEach(a => { const on = a.getAttribute('href') === '#' + cur; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  draw(true);
}
function draw(force = false) {
  const sec = $('#v-' + cur);
  if (!force && (cur === 'tro-chuyen' || sec.dataset.dirty)) return;
  delete sec.dataset.dirty;
  try { const r = R[cur].render(sec); if (r?.catch) r.catch(e => console.error(e)); }
  catch (e) { console.error(e); sec.innerHTML = `<p class="dn">Lỗi hiển thị màn này: ${esc(e.message)}</p>`; }
}
function header() {
  const dot = (label, good, bad) => `<span class="${good ? 'ok' : bad ? 'bad' : ''}">${esc(label)}</span>`;
  const st = k => G.st[k];
  const lk = S.loaded.tasks ? A.locked() : false;
  $('#dots').innerHTML = [
    dot(S.state === 'ok' ? 'Dữ liệu' : S.state === 'loading' ? 'Đang tải dữ liệu' : 'Dữ liệu lỗi', S.state === 'ok', ['error', 'off'].includes(S.state)),
    dot('Calendar', st(CAL) === 'ok', ['missing', 'reauth', 'off'].includes(st(CAL))),
    dot(ok(SHEETS) ? 'Sheets' : 'Drive', ok(SHEETS) || st(DRIVE) === 'ok', !ok(SHEETS) && ['missing', 'reauth', 'off'].includes(st(DRIVE))),
    lk ? '<span class="bad"><b>Đang khóa</b></span>' : ''
  ].join('');
  const b = $('#state');
  b.hidden = !S.err; b.textContent = S.err || ''; b.className = 'banner' + (S.state === 'error' || S.state === 'off' ? ' bad' : '');
}

function start(data = {}) {
  Object.assign(HOT, data || {});
  globalThis.claude?.hot?.snapshot?.(() => ({ ...HOT }));
  addEventListener('hashchange', route);
  for (const k in R) {
    const sec = $('#v-' + k);
    sec.addEventListener('input', () => { sec.dataset.dirty = '1'; });
    sec.addEventListener('click', e => { if (e.target.closest('button')) setTimeout(() => { delete sec.dataset.dirty; }, 0); });
  }
  document.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
  document.addEventListener('keydown', unlockAudio, { once: true, capture: true });
  onChange(key => { header(); if (key !== 'chat') draw(); });
  route(); header();
  initStore();
  initGoogle().then(async () => {
    header();
    await Promise.all([whenLoaded('tasks'), whenLoaded('profile')]);
    if (ok(CAL)) {
      try { const r = await A.syncCalendar(); if (r?.created) toast(`Đã kéo ${r.created} sự kiện mới từ Google Calendar.`); }
      catch { toast('Calendar: ' + (A.SYNC.err || 'không đồng bộ được'), 6000); }
      header(); draw();
    }
    await autoSD();
  });
  setInterval(() => {
    const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    if (S.loaded.tasks) tick();
    if (m !== lastMin) { lastMin = m; header(); if (cur === 'hom-nay' && $('#modal').hidden) draw(); }
    if (document.visibilityState === 'visible' && ok(CAL) && S.loaded.tasks && A.SYNC.at && Date.now() - A.SYNC.at > 10 * 60e3) A.syncCalendar().then(() => { if (Date.now() - A.SDRUN.at > 3 * 3600e3 || sdDay !== vn().date) autoSD(); }).catch(() => {});
  }, 20000);
}
// SD: tự xếp các ngày tới (sau khi đã kéo lịch Calendar về, để không xếp đè)
let sdDay = '';
async function autoSD() {
  if (S.profile.sdAuto === false || !S.profile.sdStart) return;
  sdDay = vn().date;
  try {
    const r = await A.fillSD();
    if (r && (r.made || r.moved || r.cal || r.owed)) toast(`Nhịp ngày: tạo ${r.made}, xếp lại ${r.moved}${r.cal ? `, ghi ${r.cal} sự kiện lên Calendar` : ''}${r.owed ? `, ${r.owed} khối phải bù` : ''}${r.prep ? `, ${r.prep} buổi chuẩn bị job` : ''}.${r.errs.length ? ' Lỗi: ' + r.errs[0] : ''}`, 5000);
    header(); draw();
  } catch (e) { toast('Nhịp ngày: ' + (A.SDRUN.err || 'không xếp được'), 6000); }
}

const hot = globalThis.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});

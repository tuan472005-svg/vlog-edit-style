// Báo thức trong app: chuông (WebAudio), giọng đọc (tts), màn hình báo. Chỉ chạy khi app đang mở —
// báo thức chắc chắn trên điện thoại là thông báo của Google Calendar (app luôn ghi nhắc vào sự kiện).
import { vn, hm } from './util.js';
import { S } from './store.js';
import { $, toast } from './ui.js';
import * as A from './actions.js';
import { doneDialog, makeupDialog } from './dialogs.js';

const KEY = 'tl01-alarm';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
export const ALARM = {
  on: saved.on ?? true, sound: saved.sound ?? true, voice: saved.voice ?? true, pre: saved.pre ?? 10,
  save(p) { Object.assign(this, p); try { localStorage.setItem(KEY, JSON.stringify({ on: this.on, sound: this.sound, voice: this.voice, pre: this.pre })); } catch {} }
};

let ac = null, ttsP = null, ring = null;
export function unlockAudio() { try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch {} }
function beep(times = 6) {
  if (!ALARM.sound || !ac) return;
  const t0 = ac.currentTime;
  for (let i = 0; i < times; i++) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = i % 2 ? 660 : 880;
    g.gain.setValueAtTime(0.0001, t0 + i * 0.35); g.gain.exponentialRampToValueAtTime(0.25, t0 + i * 0.35 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.35 + 0.25);
    o.connect(g).connect(ac.destination); o.start(t0 + i * 0.35); o.stop(t0 + i * 0.35 + 0.3);
  }
}
async function speak(text) {
  if (!ALARM.voice) return;
  ttsP ||= (globalThis.claude?.use ? globalThis.claude.use('tts') : Promise.resolve(null)).catch(() => null);
  const t = await ttsP;
  t?.speak(text, { language: 'vi' }).catch(() => {});
}

const fired = new Set(), snooze = new Map();
try { const f = JSON.parse(sessionStorage.getItem(KEY + '-f') || '[]'); f.forEach(k => fired.add(k)); } catch {}
const mark = k => { fired.add(k); try { sessionStorage.setItem(KEY + '-f', JSON.stringify([...fired].slice(-200))); } catch {} };

function show({ key, task, head, title, msg, kind }) {
  const box = $('#alarm');
  $('#alw').textContent = head; $('#alt').textContent = title; $('#alm').textContent = msg;
  const okb = $('#alok'), sn = $('#alsn'), x = $('#alx');
  okb.textContent = kind === 'end' || kind === 'late' ? 'Báo xong' : kind === 'test' ? 'Ổn' : 'Bắt đầu ngay';
  const cnt = snooze.get(task?.id)?.n || 0;
  sn.hidden = !task || cnt >= 2;
  box.hidden = false; okb.focus();
  beep(); clearInterval(ring); ring = setInterval(beep, 4000);
  speak(`${head}. ${title}. ${msg}`);
  const close = () => { box.hidden = true; clearInterval(ring); };
  okb.onclick = () => {
    close(); if (!task) return;
    const t = S.tasks.get(task.id); if (!t) return;
    if (kind === 'end' || kind === 'late') doneDialog(t);
    else { const r = A.startTask(t.id); toast(r.ok ? 'Bắt đầu: ' + t.title : r.why, 5000); if (!r.ok && A.locked()) location.hash = '#hom-nay'; }
  };
  sn.onclick = () => { close(); snooze.set(task.id, { n: cnt + 1, at: Date.now() + 5 * 60e3, item: { key, task, head, title, msg, kind } }); toast(`Hoãn 5 phút (lần ${cnt + 1}/2).`); };
  x.onclick = () => { close(); if (task && (kind === 'late')) { const t = S.tasks.get(task.id); if (t) makeupDialog(t, { markMiss: true }); } };
}
export function testAlarm() { show({ head: 'Thử báo thức', title: 'Chuông và giọng đọc', msg: 'Nếu nghe thấy là đã hoạt động.', kind: 'test' }); }

export function tick() {
  if (!ALARM.on || !$('#alarm').hidden) return;
  const n = vn(), now = Date.now();
  for (const [id, s] of snooze) if (s.at <= now && s.item) { s.item = { ...s.item }; const it = s.item; s.at = Infinity; return show(it); }
  const list = A.all().filter(t => t.date === n.date && !t.allDay && t.start != null && ['todo', 'doing'].includes(t.status));
  for (const t of list) {
    const k = (s) => `${n.date}|${t.id}|${s}`;
    if (t.status === 'todo' && ALARM.pre > 0 && n.min >= t.start - ALARM.pre && n.min < t.start && !fired.has(k('pre'))) { mark(k('pre')); return show({ key: k('pre'), task: t, head: `Còn ${t.start - n.min} phút`, title: t.title, msg: `Bắt đầu lúc ${hm(t.start)}. Chuẩn bị ngay, dừng việc đang dở.`, kind: 'pre' }); }
    if (t.status === 'todo' && n.min >= t.start && n.min < t.start + 10 && !fired.has(k('s'))) { mark(k('s')); return show({ key: k('s'), task: t, head: 'Đến giờ', title: t.title, msg: `${hm(t.start)}–${hm(t.end)}. Bấm Bắt đầu — không lướt điện thoại.`, kind: 'start' }); }
    if (t.status === 'doing' && t.end != null && n.min >= t.end && n.min < t.end + 10 && !fired.has(k('e'))) { mark(k('e')); return show({ key: k('e'), task: t, head: 'Hết giờ', title: t.title, msg: 'Xong chưa? Báo xong, hoặc tắt để xếp lịch bù.', kind: 'end' }); }
    if (t.status === 'todo' && t.end != null && n.min >= t.end + 15 && n.min < t.end + 40 && !fired.has(k('late'))) { mark(k('late')); return show({ key: k('late'), task: t, head: 'Quá giờ — app đã khóa', title: t.title, msg: 'Việc này chưa xong. Báo xong, hoặc tắt để xếp lịch bù ngay.', kind: 'late' }); }
  }
}

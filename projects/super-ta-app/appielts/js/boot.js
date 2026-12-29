/* boot.js — khởi động: quyền, dữ liệu, router, sự kiện chung */
'use strict';
(function boot() {
  const run = (f, b, e) => {
    try { const r = f(b, e); if (r && typeof r.catch === 'function') r.catch(err => { console.error(err); toast('Có lỗi: ' + (err?.message || err?.code || err)); }); }
    catch (err) { console.error(err); toast('Có lỗi: ' + (err?.message || err?.code || err)); }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const f = ACT[b.dataset.act]; if (!f) return;
    if (b.tagName === 'A') e.preventDefault();
    run(f, b, e);
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-form]'); if (!f) return;
    e.preventDefault();
    App.emit('submit:' + f.dataset.form, f, e);
  });
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') { if (UI._cf) ACT.cfNo(); else UI.close(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) { if (UI._cf) ACT.cfNo(); else UI.close(); } });
  window.addEventListener('hashchange', () => UI.show(UI.cur()));
  window.addEventListener('beforeunload', e => { if (Store.pendingCount()) { e.preventDefault(); e.returnValue = ''; } });
  let day = today();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && day !== today()) { day = today(); UI.render(false); } });

  let tm = null;
  const soft = () => { clearTimeout(tm); tm = setTimeout(() => UI.render(false), 150); };
  for (const ev of ['data', 'meta', 'sessions', 'cal', 'caps']) App.on(ev, soft);
  App.on('data', navBadge);
  App.on('caps', setStatus);
  let started = false, warmed = false;
  App.on('caps', () => {
    if (!started && Cap.tried) { started = true; Store.init(); }
  });
  /* lộ trình theo unit: tạo Unit 1 khi dữ liệu bài thi đã tải (lần đầu mở bản này, hoặc vừa xong đầu vào) */
  App.on('meta', p => { if (p === 'exam' && Store.examExists != null) Course.ensure(); if ((p === 'errbook' || p === 'exam') && Store.ebExists === false) setTimeout(() => Errbook.migrate(), 0); });
  App.on('data', () => {
    if (!Store.loaded || warmed) return;
    warmed = true; Sessions.load();
    /* calendar already linked: bring it up to date once per visit (overdue cards move to today's event) */
    setTimeout(() => { if (Store.settings.calOn && Store.settings.calLinked) Cal.sync(); }, 4000);
  });

  UI.show(UI.cur());
  setStatus();
  initCaps();

  /* keep an in-progress review or IELTS test across a new version of the app (claude.hot) */
  const H = window.claude?.hot;
  const plainOnly = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null) ? undefined : v;
  try { H?.snapshot?.(() => JSON.parse(JSON.stringify({r: UI.route, s: UI.state}, plainOnly))); } catch (e) {}
  const restore = d => {
    const s = d?.s; if (!s || typeof s !== 'object') return;
    const X = s.ex_ielts;
    if (X) { if (X.view === 'gen') X.view = 'home'; if (X.view === 'grading') X.view = 'run'; delete X.ctl; }
    const C = s.cx;
    if (C) { if (C.view === 'gen') s.cx = {view: null}; else if (C.view === 'grading') C.view = 'run'; delete C.ctl; }
    const O = s.co;
    if (O) { if (O.view === 'gen') s.co = {view: null}; else if (O.view === 'grading') O.view = 'run'; delete O.ctl; if (O.fr) O.fr = null; O.ending = false; O.ffbL = false; if (O.f && O.f.length === 1 && !O.ffb) O.ffb = {fix: [], phrases: [], tip: ''}; }
    if (s.rv) { s.rv.checking = false; s.rv.cardT0 = Date.now(); }
    Object.assign(UI.state, s);
    if (d.r && ROUTES.includes(d.r) && d.r !== UI.route) location.hash = '#' + d.r; else UI.render(true);
  };
  try { H?.ready?.(restore); } catch (e) { console.warn('hot', e); }
})();

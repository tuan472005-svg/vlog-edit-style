/* boot.js — khởi động: quyền, dữ liệu, router, sự kiện chung (Super TA · HSK) */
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
  /* pinyin trên mọi chữ Hán (kể cả nội dung AI soạn hiện ra sau) */
  try { ZhPy.watch(); ZhPy.show(Store.settings.py !== false); App.on('meta', () => ZhPy.show(Store.settings.py !== false)); } catch (e) { console.warn('pinyin', e); }
  window.addEventListener('hashchange', () => UI.show(UI.cur()));
  window.addEventListener('beforeunload', e => { if (Store.pendingCount()) { e.preventDefault(); e.returnValue = ''; } });
  let day = today();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && day !== today()) { day = today(); UI.render(false); } });

  let tm = null;
  const soft = () => { clearTimeout(tm); tm = setTimeout(() => UI.render(false), 150); };
  for (const ev of ['data', 'meta', 'sessions', 'cal', 'caps', 'words']) App.on(ev, soft);
  App.on('data', navBadge);
  App.on('caps', setStatus);
  let started = false, warmed = false;
  App.on('caps', () => {
    if (!started && Cap.tried) { started = true; Store.init(); }
  });
  App.on('data', () => {
    if (!Store.loaded || warmed) return;
    warmed = true; Sessions.load();
    /* calendar already linked: bring it up to date once per visit (overdue cards move to today's event) */
    setTimeout(() => { if (Store.settings.calOn && Store.settings.calLinked) Cal.sync(); }, 4000);
    /* tải danh sách từ của cấp đang học; kiểm tra cổng lên cấp (thẻ có thể vừa qua lần ôn đầu) */
    const go = () => { const ph = Plan.ph(); if (ph >= 1 && ph <= 5) Words.load(ph).then(() => Plan.checkLevelUp()).catch(() => {}); };
    if (Store.hskSeen) go(); else setTimeout(go, 1500);
  });

  UI.show(UI.cur());
  setStatus();
  initCaps();

  /* giữ bài đang làm / buổi ôn khi app có phiên bản mới (claude.hot) */
  const H = window.claude?.hot;
  const plainOnly = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null) ? undefined : v;
  try { H?.snapshot?.(() => JSON.parse(JSON.stringify({r: UI.route, s: UI.state}, plainOnly))); } catch (e) {}
  const restore = d => {
    const s = d?.s; if (!s || typeof s !== 'object') return;
    const R = s.run;
    if (R) { delete R.ctl; if (R.q) R.q.busy = false; }
    if (s.rv?.phase === 'load') s.rv.phase = 'setup';
    Object.assign(UI.state, s);
    const lvs = [R?.lv, ...(s.rv?.ids || []).map(id => Store.get(id)?.lv), ...(R?.k === 'pin' || R?.k === 'pintest' ? [1, 2] : [])].filter(Boolean);
    Words.need(lvs.length ? lvs : [1]).catch(() => {}).finally(() => {
      if (R && (R.step === 'gen' || R.step === 'skgen')) { if (R.k === 'mock') Run.genMock(); else Run.genSkill(); }
      else if (R?.k === 'lesson' && R.step === 'gram' && R.gphase === 'load') Run.loadGram();
      else if (R?.step === 'rem' || R?.step === 'tintro' || R?.step === 'test') Gram.load(R.lv).then(() => UI.render(true)).catch(() => {});
      if (d.r && ROUTES.includes(d.r) && d.r !== UI.route) location.hash = '#' + d.r; else UI.render(true);
    });
  };
  try { H?.ready?.(restore); } catch (e) { console.warn('hot', e); }
})();

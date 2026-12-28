// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== KHỞI ĐỘNG ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui;
  KT.on(() => UI.render());
  G.addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (id && UI.routes[id] && id !== UI.at) UI.go(id);
  });
  G.addEventListener('beforeunload', () => {
    try {
      KT.saveNow();
    } catch (e) {}
  });
  G.addEventListener('error', e => {
    console.error(e.error || e.message);
  });
  (async function () {
    try {
      await KT.initStore();
    } catch (e) {
      console.error(e);
    }
    UI.initPer();
    const id = location.hash.slice(1);
    UI.at = UI.routes[id] ? id : 'viec';
    KT.onSaved = () => {};
    UI.render();
    if (KT.fs) KT.fs.resume().catch(e => console.error(e));
    if (KT.dbMode && KT.sync && KT.sync.empty) UI.welcome();
  })();
})(window);

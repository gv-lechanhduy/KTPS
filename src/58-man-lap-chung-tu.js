// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: LẬP CHỨNG TỪ (mọi mẫu chứng từ trên một trang) VÀ LỐI VÀO HAI LUỒNG Ở TỔNG QUAN ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S;
  const FIRST = ['thu_kh', 'chi_ncc', 'chi_phi', 'mua_hang', 'mua_cp', 'ban_hang'];
  const cur = () => {
    const o = (UI.sub.lap = UI.sub.lap || {});
    if (!KT.tpl(o.id)) o.id = 'thu_kh';
    return o;
  };
  UI.route('lap', 'Lập chứng từ', 'Nhập liệu', false, () => {
    const o = cur(),
      nq = KT.imp.norm(o.q || ''),
      gs = [];
    KT.TPL.forEach(t => {
      if (nq && !KT.imp.norm(t.name + ' ' + t.grp + ' ' + (t.hint || '')).includes(nq)) return;
      let g = gs.find(x => x[0] === t.grp);
      if (!g) gs.push((g = [t.grp, []]));
      g[1].push(t);
    });
    const b = t => '<button data-a="lappick" data-id="' + t.id + '" class="' + (t.id === o.id ? 'on' : '') + '">' + E(t.name) + '</button>';
    return (
      '<div class="ph"><div><h1>Lập chứng từ</h1><div class="sub">Chọn loại, nhập một lần. Phần mềm tự định khoản, tự đánh số và đưa vào sổ theo dõi.</div></div><span class="sp"></span><button class="btn" data-a="go" data-id="nn">Hóa đơn nhiều dòng hàng, thu chi nhanh</button></div>' +
      (o.last
        ? '<div class="notice ok small">Vừa ghi <b>' +
          E(o.last.ct) +
          '</b>, ' +
          E(o.last.dg) +
          ', ' +
          KT.f(o.last.st) +
          '. <a href="#" data-a="lapxem">Xem ở sổ theo dõi</a></div>'
        : '') +
      '<div class="lapg"><div class="card flat lapl"><input data-c="lapq" value="' +
      E(o.q || '') +
      '" placeholder="Tìm loại chứng từ" aria-label="Tìm loại chứng từ">' +
      (nq ? '' : '<h3>Hay dùng</h3>' + FIRST.map(KT.tpl).filter(Boolean).map(b).join('')) +
      gs.map(g => '<h3>' + E(g[0]) + '</h3>' + g[1].map(b).join('')).join('') +
      (gs.length ? '' : '<p class="muted small" style="padding:0 12px">Không có loại nào khớp.</p>') +
      '</div><div class="card" id="laphost"></div></div>'
    );
  });
  UI.lapMount = () => {
    const o = cur();
    if (!$('#laphost')) return;
    if (!UI.wz || UI.wz.t.id !== o.id) UI.act.tplpick({ dataset: { id: o.id }, quiet: 1 });
    UI.inl = 'laphost';
    UI.inlFoot =
      '<button class="btn pri" data-a="lapsave">Ghi sổ</button><button class="btn" data-a="lapsave" data-in="1">Ghi và in phiếu</button><button class="btn" data-a="wzsave">Ghi và mở Sổ PS</button>';
    try {
      UI.wzOpen();
    } finally {
      UI.inl = '';
      UI.inlFoot = '';
    }
  };
  UI.routes.lap.after = UI.lapMount;
  UI.act.lappick = el => {
    const o = cur();
    o.id = el.dataset.id;
    o.last = null;
    UI.wz = null;
    UI.render();
    const f = $('#laphost input:not([type=checkbox])');
    if (f && innerWidth > 900) f.focus();
  };
  UI.chg.lapq = el => {
    cur().q = el.value;
    UI.render();
  };
  UI.act.lapsave = el => {
    const J = S().journal,
      n = J.length,
      t = UI.wz && UI.wz.t,
      vr = KT.version;
    UI.act.wzsave({ dataset: { more: '1' } });
    if (KT.version === vr) return;
    const l = S().journal[n],
      o = cur();
    if (l && !t.open) {
      const k = KT.vkey(l.ct),
        d = D.parse(l.ng);
      o.last = { ct: k, ng: d, dg: l.dg, st: KT.num(l.st) || KT.num(l.sl) * KT.num(l.gia) };
      UI.render();
      if (el.dataset.in) UI.act.vprint({ dataset: { k, d } });
    }
  };
  UI.act.lapxem = () => {
    const l = cur().last;
    if (!l) return;
    const y = +l.ng.slice(0, 4),
      m = +l.ng.slice(5, 7);
    UI.per = { k: 'month', y, m, q: Math.ceil(m / 3) };
    UI.sub.ctu = { f: '', sel: l.ct + '|' + l.ng };
    UI.go('ctu');
  };
  /* hai lối vào ở Tổng quan */
  const r = UI.routes.dash,
    f0 = r.fn;
  r.fn = function () {
    const h = f0.apply(this, arguments);
    let n = 0;
    try {
      const p = UI.P(),
        k = KT.version + p.from + p.to;
      if (UI._kt !== k) {
        UI._kt = k;
        UI._kn = KT.rep.dangKy(p.from, p.to).rows.filter(x => !x.auto && x.kem && !x.goc && x.kem.some(d => d.r && !d.ok)).length;
      }
      n = UI._kn;
    } catch (e) {}
    const two =
      '<div class="two"><button data-a="go" data-id="lap"><b>Có chứng từ trong tay</b><span>Chọn loại, nhập số tiền, xem bút toán rồi ghi sổ.</span></button><button data-a="go" data-id="nhap"><b>Có sổ phụ hoặc bảng Excel</b><span>Dán cả bảng, soát tài khoản và hồ sơ, ghi một lần.</span></button><button data-a="dashkem"><b>' +
      (n ? n + ' chứng từ còn thiếu hồ sơ' : 'Sổ theo dõi chứng từ') +
      '</b><span>' +
      (n ? 'Trong kỳ đang xem. Bấm để mở danh sách.' : 'Xem mọi chứng từ, hồ sơ và nơi lưu.') +
      '</span></button></div>';
    const i = h.indexOf('<div class="grid');
    return i < 0 ? two + h : h.slice(0, i) + two + h.slice(i);
  };
  const a0 = r.after;
  r.after = function () {
    if (a0) a0.apply(this, arguments);
    const ph = $('#page .ph'),
      t = $('#page .two');
    if (ph && t && ph.firstElementChild) ph.firstElementChild.after(t);
  };
  UI.act.dashkem = () => {
    UI.sub.ctu = { f: UI._kn ? 'kem' : '' };
    UI.go('ctu');
  };
})(window);

// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== MÀN ĐỊA ĐIỂM, CHI NHÁNH: khai các nơi, xem nghĩa vụ thuế từng nơi, chia thuế cho tỉnh khác, in tờ khai của nơi khai riêng · đuôi 94 =====
   Phần tính ở phần 93 (KT.dd). */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    T = KT.tax,
    DD = KT.dd,
    S = () => KT.S,
    f = v => KT.f(v, 1) || '–',
    $ = s => document.querySelector(s);
  const o = () => (UI.sub.diadiem = Object.assign({ tab: 'ds' }, UI.sub.diadiem)),
    nut = (a, t, c, d) => '<button class="btn' + (c ? ' ' + c : '') + '" data-a="' + a + '"' + (d || '') + '>' + t + '</button>',
    r = x => '<td class="r">' + x + '</td>',
    chon = (ds, v, them) =>
      '<select ' +
      them +
      '>' +
      ds
        .map(x => '<option value="' + E(x[0]) + '"' + (String(x[0]) === String(v || '') ? ' selected' : '') + '>' + E(x[1]) + '</option>')
        .join('') +
      '</select>',
    bang = (dau, than) =>
      '<div class="tw"><table class="t"><thead><tr>' +
      dau.map(h => '<th' + (h[1] ? ' class="r"' : '') + '>' + h[0] + '</th>').join('') +
      '</tr></thead><tbody>' +
      than +
      '</tbody></table></div>',
    TINH = () => [['', 'Chọn tỉnh…']].concat(DD.TINH.map(t => [t, t])),
    ngay = () => (UI.P().to < D.today() ? UI.P().to : D.today()),
    luu = fn => {
      KT.snapshot();
      fn();
      KT.touch(true);
      UI.render();
    };

  /* ================= 1. CÁC ĐỊA ĐIỂM ================= */
  const tabDS = () => {
    const c = S().company,
      ds = DD.ds();
    return (
      '<div class="card"><h2>Trụ sở chính</h2><div class="row" style="gap:12px;align-items:end;flex-wrap:wrap"><label class="f" style="margin:0">Tỉnh, thành phố' +
      chon(TINH(), c.tinh, 'data-c="ts94"') +
      '</label><label class="row small" style="gap:6px"><input type="checkbox" data-c="sn94"' +
      (c.sieuNho === '1' ? ' checked' : '') +
      '> Doanh nghiệp siêu nhỏ (xưởng khác tỉnh không phải chia thuế)</label></div></div>' +
      '<div class="card"><div class="row"><h2 style="margin:0">Địa điểm khác</h2><span class="sp"></span>' +
      nut('sua94', '+ Thêm địa điểm', 'pri', ' data-k=""') +
      '</div>' +
      (ds.length
        ? bang(
            [['Địa điểm'], ['Tỉnh'], ['Thuế GTGT'], ['Thuế TNDN'], ['Thuế TNCN'], ['']],
            ds
              .map(x => {
                const n = DD.nghiaVu(x, ngay());
                return (
                  '<tr><td><b>' +
                  E(x.name) +
                  '</b> <span class="muted small">' +
                  E(x.code) +
                  '</span><div class="muted small">' +
                  E(DD.tenLoai(x)) +
                  '</div></td><td>' +
                  (E(x.tinh || '') || '<span class="pill warn">Chưa chọn</span>') +
                  '</td><td class="small">' +
                  E(n.gtgt) +
                  '</td><td class="small">' +
                  E(n.tndn) +
                  '</td><td class="small">' +
                  E(n.tncn) +
                  '</td><td>' +
                  nut('sua94', 'Sửa', 'sm', ' data-k="' + E(x.code) + '"') +
                  '</td></tr>'
                );
              })
              .join(''),
          )
        : '<p>Công ty chỉ có một nơi thì không cần khai gì ở đây.</p><p class="muted small">Có thêm chi nhánh, văn phòng đại diện, cửa hàng, nhà xưởng, kho hay công trình thì thêm vào. Phần mềm tự cho biết nơi nào khai chung, nơi nào khai riêng, nơi nào phải chia thuế.</p>') +
      '<p class="small muted">Chứng từ của nơi nào thì chọn mã nơi đó ở ô Đơn hàng. Đơn sản xuất ghi thêm “Làm tại”, nhân viên ghi “Nơi làm việc” trong danh mục. Không chọn là của trụ sở.</p></div>'
    );
  };
  UI.chg.ts94 = el => luu(() => (S().company.tinh = el.value));
  UI.chg.sn94 = el => luu(() => (S().company.sieuNho = el.checked ? '1' : ''));
  UI.act.sua94 = el => {
    const k = el.dataset.k,
      x = DD.ds().find(q => q.code === k) || { ld: 'CH' },
      i = (id, t, v, ty) =>
        '<label class="f">' + t + '<input id="' + id + '" type="' + (ty || 'text') + '" value="' + E(v || '') + '"></label>';
    UI.modal(
      k ? 'Địa điểm: ' + x.name : 'Thêm địa điểm',
      '<div class="form">' +
        i('ten94', 'Tên', x.name) +
        '<label class="f">Loại' +
        chon(DD.LOAI, DD.loai(x), 'id="ld94"') +
        '</label>' +
        '<label class="f">Tỉnh, thành phố' +
        chon(TINH(), x.tinh, 'id="tinh94"') +
        '</label>' +
        i('dc94', 'Địa chỉ', x.dc) +
        i('mst94', 'Mã số thuế, mã địa điểm (nếu có)', x.mst) +
        i('cqt94', 'Cơ quan thuế quản lý', x.cqt) +
        '<label class="f">Thuế GTGT' +
        chon(
          [
            ['chung', 'Khai chung ở trụ sở'],
            ['rieng', 'Khai riêng tại nơi đó'],
          ],
          x.gtgt,
          'id="gt94"',
        ) +
        '</label>' +
        '<label class="f">Thuế TNCN (khi khác tỉnh)' +
        chon(
          [
            ['chung', 'Khai chung ở trụ sở, chia cho tỉnh'],
            ['rieng', 'Khai riêng tại nơi đó'],
          ],
          x.tncn,
          'id="tn94"',
        ) +
        '</label>' +
        i('bd94', 'Ngày hoạt động', x.bd, 'date') +
        i('sx94', 'Ngày bắt đầu sản xuất (nhà xưởng)', x.sxTu, 'date') +
        i('kt94', 'Ngày đóng', x.kt, 'date') +
        i('hd94', 'Giá trị hợp đồng (công trình)', x.gtHD ? KT.f(x.gtHD) : '') +
        '</div><p class="small muted">Khai GTGT riêng khi nơi đó tự bán hàng, có tài khoản ngân hàng, dùng hóa đơn riêng và theo dõi thuế riêng. Chi nhánh vừa bán vừa có xưởng thì chọn Nhà xưởng.</p>',
      (k ? nut('xoa94', 'Xóa', '', ' data-k="' + E(k) + '"') : '') + nut('luu94', 'Lưu', 'pri', ' data-k="' + E(k) + '"'),
      true,
    );
  };
  UI.act.luu94 = el => {
    const v = id => $('#' + id).value.trim(),
      ten = v('ten94');
    if (!ten) return UI.toast('Nhập tên địa điểm');
    const moi = {
      ld: v('ld94'),
      tinh: v('tinh94'),
      dc: v('dc94'),
      mst: v('mst94'),
      cqt: v('cqt94'),
      gtgt: v('gt94'),
      tncn: v('tn94'),
      bd: v('bd94'),
      sxTu: v('sx94'),
      kt: v('kt94'),
      gtHD: KT.num(v('hd94')) || '',
    };
    UI.closeModal();
    luu(() => {
      const k = el.dataset.k || KT.bl.themCH(ten);
      Object.assign(
        DD.ds().find(x => x.code === k),
        { name: ten },
        moi,
      );
    });
  };
  UI.act.xoa94 = el => {
    const k = el.dataset.k;
    if (S().journal.some(l => l.dh === k) || S().orders.some(x => x.dd === k) || S().employees.some(e => e.dd === k || e.dh === k))
      return UI.toast('Đã có chứng từ, đơn hàng hoặc nhân viên gắn nơi này. Ghi ngày đóng thay vì xóa.');
    UI.closeModal();
    luu(() => (S().orders = S().orders.filter(x => x.code !== k)));
  };

  /* ================= 2. CHIA THUẾ ================= */
  const nhap = (key, k, v) =>
    '<input class="num" size="13" data-c="fil" data-t="n" data-key="' +
    key +
    '" data-k="' +
    k +
    '" value="' +
    (v ? KT.f(v) : '') +
    '" placeholder="0">';
  const kyXem = () => {
    const s = T.vatSeries(KT.compute().last || D.today()),
      p = UI.P();
    return s.find(x => x.per.from <= p.to && x.per.to >= p.to) || s[s.length - 1];
  };
  const tabChia = () => {
    const k = kyXem(),
      p = UI.P(),
      y = +p.to.slice(0, 4),
      g = k && !k.truc ? DD.chiaGT(k) : null,
      n = DD.chiaTN(y),
      per = T.periodsTN(p.to.slice(0, 7) + '-01', p.to)[0],
      c = DD.chiaCN(per.from, per.to),
      dong = q => {
        const key = 'pbgt:' + k.per.key;
        return (
          '<tr><td><b>' +
          E(q.o.name) +
          '</b></td><td>' +
          E(q.o.tinh) +
          '</td>' +
          r(nhap(key, '10@' + q.o.code, q.dt10)) +
          r(nhap(key, '5@' + q.o.code, q.dt5)) +
          r('<b>' + f(q.thue) + '</b>') +
          '</tr>'
        );
      };
    return (
      '<div class="card"><div class="row"><h2 style="margin:0">Thuế GTGT' +
      (k ? ', ' + E(k.per.label) : '') +
      '</h2><span class="sp"></span>' +
      (g && g.rows.length + g.ct.length ? nut('ing94', 'In, tải Excel') : '') +
      '</div>' +
      (g && g.rows.length + g.ct.length
        ? bang(
            [['Nơi'], ['Tỉnh'], ['Doanh thu thuế suất 8%, 10%', 1], ['Doanh thu thuế suất 5%', 1], ['Nộp cho tỉnh', 1]],
            g.rows.concat(g.ct).map(dong).join(''),
          ) +
          '<p class="small">Phải nộp trên tờ khai <b>' +
          f(g.nop) +
          '</b>, nộp cho tỉnh có xưởng <b>' +
          f(g.nop - g.con) +
          '</b>, còn lại nộp ở trụ sở <b>' +
          f(g.con) +
          '</b>.</p>' +
          (g.theo === 'vuot'
            ? '<div class="notice small">Tính 2%, 1% thì vượt số phải nộp, nên chia số phải nộp theo tỷ trọng doanh thu sản phẩm từng nơi làm ra.</div>'
            : '') +
          (g.ct.length
            ? '<p class="small">Công trình nộp 1% tại tỉnh bằng tờ khai 05/GTGT, rồi trừ ở chỉ tiêu [39] tờ khai của trụ sở.</p>'
            : '') +
          '<p class="small muted">Doanh thu lấy theo sản phẩm từng nơi làm ra, bán ở đâu cũng tính. Sửa được ngay trong ô.</p>'
        : '<p>' +
          (k && k.truc
            ? 'Công ty tính thuế trực tiếp trên doanh thu: ghi thông tin nơi khác tỉnh trên tờ khai 04/GTGT, hỏi cơ quan thuế nếu có xưởng.'
            : k && k.per.to > DD.HET_PB
              ? 'Từ 01/01/2027 không còn chia thuế GTGT cho xưởng, công trình khác tỉnh.'
              : 'Kỳ này không có nơi nào phải chia thuế GTGT.') +
          '</p>') +
      '</div><div class="card"><div class="row"><h2 style="margin:0">Thuế TNDN năm ' +
      y +
      '</h2><span class="sp"></span>' +
      (n.rows.length ? nut('int94', 'In, tải Excel') : '') +
      '</div>' +
      (n.rows.length
        ? bang(
            [
              ['Xưởng'],
              ['Tỉnh'],
              ['Chi phí', 1],
              ['Tỷ lệ %', 1],
              ['Quý 1', 1],
              ['Quý 2', 1],
              ['Quý 3', 1],
              ['Quý 4', 1],
              ['Cả năm', 1],
              ['Đã nộp', 1],
            ],
            n.rows
              .map(x => {
                const s = (S().filings['pbtndn:' + y] || {})['tl@' + x.o.code];
                return (
                  '<tr><td><b>' +
                  E(x.o.name) +
                  '</b></td><td>' +
                  E(x.o.tinh) +
                  '</td>' +
                  r(f(x.cp)) +
                  r(
                    '<input class="num" size="5" data-c="fil" data-key="pbtndn:' +
                      y +
                      '" data-k="tl@' +
                      E(x.o.code) +
                      '" value="' +
                      E(s != null ? s : '') +
                      '" placeholder="' +
                      (x.tl * 100).toFixed(2).replace('.', ',') +
                      '">',
                  ) +
                  x.quy.map(q => r(f(q))).join('') +
                  r('<b>' + f(x.nam) + '</b>') +
                  r(f(x.da)) +
                  '</tr>'
                );
              })
              .join(''),
          ) +
          '<p class="small muted">Chia theo chi phí của xưởng trên tổng chi phí công ty (' +
          f(n.tong) +
          '). Xưởng có thu nhập được ưu đãi thì tính riêng phần đó. Tiền nộp cho tỉnh nào thì gắn mã xưởng đó vào chứng từ nộp thuế.</p>'
        : '<p>Không có xưởng khác tỉnh đang sản xuất nên không phải chia.</p>') +
      '</div><div class="card"><div class="row"><h2 style="margin:0">Thuế TNCN, ' +
      E(per.label) +
      '</h2><span class="sp"></span>' +
      (c.length ? nut('inc94', 'In, tải Excel') : '') +
      '</div>' +
      (c.length
        ? bang(
            [['Nơi làm việc'], ['Tỉnh nhận thuế'], ['Số người', 1], ['Thu nhập trả', 1], ['Thuế', 1], ['Cách khai']],
            c
              .map(
                x =>
                  '<tr><td>' +
                  E(x.o ? x.o.name : 'Trụ sở và nơi cùng tỉnh') +
                  '</td><td>' +
                  E((x.o ? x.o.tinh : S().company.tinh) || '') +
                  '</td>' +
                  r(x.n) +
                  r(f(x.thuNhap)) +
                  r('<b>' + f(x.thue) + '</b>') +
                  '<td>' +
                  (x.rieng ? 'Khai riêng' : 'Khai chung') +
                  '</td></tr>',
              )
              .join(''),
          )
        : '<p>Chưa có bảng lương của kỳ này.</p>') +
      '</div>'
    );
  };
  const inBang = x => {
    UI.cur = x;
    UI.act.printrep();
  };
  UI.act.ing94 = () => inBang(KT.rep.chiaGTGT(kyXem()));
  UI.act.int94 = () => inBang(KT.rep.chiaTNDN(+UI.P().to.slice(0, 4)));
  UI.act.inc94 = () => inBang(KT.rep.chiaTNCN(T.periodsTN(UI.P().to.slice(0, 7) + '-01', UI.P().to)[0]));

  /* ================= 3. TỜ KHAI TỪNG NƠI ================= */
  const tabTo = () => {
    const k = kyXem(),
      per = T.periodsTN(UI.P().to.slice(0, 7) + '-01', UI.P().to)[0],
      ds = DD.ds().filter(x => DD.rieng().includes(x) || DD.kieuGT(x, ngay()) === 'doclap' || (DD.khacTinh(x) && x.tncn === 'rieng'));
    return (
      '<div class="card">' +
      (ds.length
        ? bang(
            [['Nơi khai riêng'], ['Thuế đầu ra', 1], ['Được khấu trừ', 1], ['Phải nộp GTGT', 1], ['Thuế TNCN', 1], ['']],
            ds
              .map(x => {
                const q = k && DD.rieng().includes(x) && DD.kyGT(k.per.key, x.code),
                  tn = KT.hr.pitPeriod(per.from, per.to, x.code).withheld;
                return (
                  '<tr><td><b>' +
                  E(x.name) +
                  '</b><div class="muted small">' +
                  E(x.cqt || x.tinh || '') +
                  '</div></td>' +
                  (q ? r(f(q.truc ? q.c[31] : q.v[35])) + r(f(q.v[25])) + r('<b>' + f(q.v[40]) + '</b>') : r('–') + r('–') + r('–')) +
                  r(f(tn)) +
                  '<td class="nw">' +
                  (q ? nut('togt94', 'Tờ khai GTGT', 'sm', ' data-k="' + E(x.code) + '"') + ' ' : '') +
                  nut('totn94', 'Tờ khai TNCN', 'sm', ' data-k="' + E(x.code) + '"') +
                  '</td></tr>'
                );
              })
              .join(''),
          ) +
          '<p class="small muted">Số của các nơi này đã được lấy ra khỏi tờ khai của trụ sở. Thuế đầu vào của nơi nào chỉ trừ cho nơi đó.</p>'
        : '<p>Chưa có nơi nào khai riêng. Mọi tờ khai lập chung ở trụ sở.</p>') +
      '</div>'
    );
  };
  UI.act.togt94 = el => {
    const k = kyXem();
    UI.preview('Tờ khai GTGT – ' + KT.bl.tenCH(el.dataset.k), DD.toGT(k.per.key, el.dataset.k), {
      name: 'to-khai-gtgt-' + el.dataset.k + '-' + k.per.key,
    });
  };
  UI.act.totn94 = el => {
    const per = T.periodsTN(UI.P().to.slice(0, 7) + '-01', UI.P().to)[0];
    UI.preview('Tờ khai TNCN – ' + KT.bl.tenCH(el.dataset.k), DD.toTN(per, el.dataset.k), {
      name: 'to-khai-tncn-' + el.dataset.k + '-' + per.key,
    });
  };

  UI.route('diadiem', 'Địa điểm, chi nhánh', 'Thuế', true, () => {
    const s = o();
    return (
      '<div class="ph"><div><h1>Địa điểm, chi nhánh</h1><div class="sub">Trụ sở, chi nhánh, văn phòng đại diện, cửa hàng, nhà xưởng, kho, công trình: nơi nào khai chung, khai riêng, chia thuế.</div></div></div><div class="tabs">' +
      [
        ['ds', 'Các địa điểm'],
        ['chia', 'Chia thuế cho tỉnh khác'],
        ['to', 'Tờ khai từng nơi'],
      ]
        .map(x => '<button data-a="tab94" data-k="' + x[0] + '" class="' + (s.tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>')
        .join('') +
      '</div>' +
      { ds: tabDS, chia: tabChia, to: tabTo }[s.tab]()
    );
  });
  UI.act.tab94 = el => {
    o().tab = el.dataset.k;
    UI.render();
  };
})(typeof window !== 'undefined' ? window : globalThis);

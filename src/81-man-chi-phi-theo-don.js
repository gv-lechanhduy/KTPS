// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: CHI PHÍ THEO ĐƠN · tên dùng riêng có đuôi 38 =====
   Màn “Chi phí theo đơn” bốn phần: các đơn, dòng chưa rõ đơn, dòng ghi thẳng vào 632, cách chia chi phí chung.
   Bấm số tiền → từng dòng sổ của đơn → Sổ PS; ở Sổ PS, sổ cái, nhật ký bấm mã đơn hoặc số chứng từ để sang ngược lại. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    CP = KT.cp,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    F = n => f(n) || '0';
  const lam = g => {
    KT.snapshot();
    g();
    KT.touch(true);
    KT.autoResync();
    UI.render();
  };
  const o = () => (UI.sub.don = Object.assign({ tab: 'don', dh: '', nhom: '', tick: {}, chon: {} }, UI.sub.don)),
    ky = () => [UI.P().from, UI.P().to];
  const LOAI = [
      ['SX', 'Sản xuất'],
      ['DV', 'Dịch vụ'],
      ['XD', 'Công trình'],
      ['BH', 'Bán hàng'],
      ['CH', 'Cửa hàng'],
    ],
    tenLoai = k => (LOAI.find(x => x[0] === k) || ['', ''])[1];
  const nut = (a, t, d, c) => '<button class="btn sm' + (c ? ' ' + c : '') + '" data-a="' + a + '"' + (d || '') + '>' + t + '</button>',
    dt = (k, v) => ' data-' + k + '="' + E(v) + '"',
    oChon = (ds, v) =>
      ds.map(x => '<option value="' + E(x[0]) + '"' + (x[0] === v ? ' selected' : '') + '>' + E(x[1]) + '</option>').join('');
  const nutCT = l =>
    l.id
      ? '<button class="lk" data-a="chkgo"' +
        dt('id', l.id) +
        dt('ct', l.ct) +
        ' title="Mở dòng này ở Sổ PS">' +
        E(l.ct || 'Mở dòng') +
        '</button>'
      : E(l.ct);

  /* ================= CÁC ĐƠN ================= */
  const soTien = (r, v, n) =>
    Math.abs(v) < 0.5
      ? '<td class="r muted">0</td>'
      : '<td class="r nw"><button class="lk' +
        (v < 0 ? ' neg' : '') +
        '" data-a="don38"' +
        dt('dh', r.dh) +
        dt('n', n) +
        '>' +
        f(v) +
        '</button></td>';
  /* Thông tư 133, 58 không có nhóm 62x: bỏ số tài khoản ở tên cột, đổi số tài khoản khi hiện từng dòng */
  const tt133 = () => KT.cheDo(+UI.P().to.slice(0, 4)) !== '99',
    ten62 = t => (tt133() ? t.replace(/ 62\d$/, '') : t),
    tk = a => (tt133() ? KT.tk133(a) : a);
  /* cot: cột nào có số thì mới hiện, để bảng vừa màn hình */
  const hang = (r, cot) => {
    const v = r.dh ? CP.viec(r, ky()[1]) : [];
    if (!r.dh && !cot.some(x => Math.abs(x[2](r)) >= 0.5))
      return (
        '<tr class="chua38"><td colspan="' +
        (cot.length + 2) +
        '"><button class="lk" data-a="tab38" data-k="chua"><b>Chưa gắn đơn</b></button> <span class="muted">' +
        f(r.cp) +
        ' chưa gắn đơn đã được chia cho các đơn đang làm. Gắn đúng đơn thì số từng đơn chính xác hơn.</span></td></tr>'
      );
    return (
      '<tr class="' +
      (r.dh ? '' : 'chua38') +
      '"><td>' +
      (r.dh
        ? '<button class="lk" data-a="don38"' + dt('dh', r.dh) + '><b>' + E(r.dh) + '</b></button> ' + E(r.ten)
        : '<button class="lk" data-a="tab38" data-k="chua"><b>Chưa gắn đơn</b></button>') +
      '<div class="small muted">' +
      E(r.tt || (r.dh ? '' : 'Dịch vụ lẻ, bán hàng không theo đơn, hoặc chưa rõ đơn')) +
      '</div>' +
      (v.length ? '<div class="small ' + (v[0][0] === 'canh' ? 'canh38' : 'muted') + '">' + E(v[0][1]) + '</div>' : '') +
      '</td>' +
      cot.map(x => soTien(r, x[2](r), x[3](r))).join('') +
      '<td class="r nw' +
      (r.lai < -0.5 ? ' neg' : '') +
      '">' +
      F(r.lai) +
      (r.dt > 0 ? '<div class="small muted">' + ((r.lai / r.dt) * 100).toFixed(1).replace('.', ',') + '%</div>' : '') +
      '</td></tr>'
    );
  };
  /** [tên, nhóm đầu cột, lấy số, nhóm dòng mở khi bấm, luôn hiện] */
  const COT = (() => {
    const c = (r, k) => r.truc[k] + r.chia[k],
      CPK = 'Chi phí trong kỳ';
    return [
      ['Dở dang đầu kỳ', '', r => r.dau, () => 'kc'],
      ['Vật liệu 621', CPK, r => c(r, '621'), () => 'cp', 1],
      ['Nhân công 622', CPK, r => c(r, '622'), () => 'cp', 1],
      ['Máy 623', CPK, r => c(r, '623'), () => 'cp'],
      ['Chung 627', CPK, r => c(r, '627'), () => 'cp', 1],
      ['Nhập kho 155', '', r => r.nk, () => 'nk'],
      ['Giá vốn 632', '', r => r.giaVon, r => (r.gv ? 'gv' : 'gt'), 1],
      ['Dở dang cuối kỳ', '', r => r.cuoi, () => 'kc', 1],
      ['Doanh thu', '', r => r.dt, () => 'dt', 1],
    ];
  })();
  const tabDon = () => {
    const [a, b] = ky(),
      t = CP.so(a, b),
      T = t.tong,
      R = t.rows.filter(r => o().het || r.n || Math.abs(r.cuoi) > 0.5 || Math.abs(r.dau) > 0.5),
      an = t.rows.length - R.length,
      co = t.chua.n || Math.abs(t.chua.cuoi) > 0.5;
    if (!t.coDon)
      return (
        '<div class="card"><h2>Chưa có đơn nào</h2><p>Tạo đơn hàng, hợp đồng hoặc công trình đang làm, rồi gắn mã đơn vào chi phí. Từ đó mỗi dòng 621, 622, 627 đều biết thuộc đơn nào, đơn nào còn dở dang, đơn nào lãi.</p>' +
        nut('don38sua', 'Tạo đơn đầu tiên', '', 'pri') +
        '</div>' +
        (co ? '<p class="muted">Kỳ này có ' + t.chua.n + ' dòng chi phí, giá vốn, doanh thu đang tính chung cho cả công ty.</p>' : '')
      );
    const lech = CP.khop(a, b).filter(x => x.lech),
      cot = COT.filter(x => x[4] || R.concat(t.chua).some(r => Math.abs(x[2](r)) >= 0.5)),
      nCP = cot.filter(x => x[1]).length;
    return (
      '<div class="card flat"><div class="tw"><table class="t don38"><thead><tr><th rowspan="2">Đơn hàng, công trình</th>' +
      cot
        .map((x, i) =>
          !x[1]
            ? '<th rowspan="2" class="r">' + x[0] + '</th>'
            : cot[i - 1] && cot[i - 1][1]
              ? ''
              : '<th colspan="' + nCP + '" class="c">' + x[1] + '</th>',
        )
        .join('') +
      '<th rowspan="2" class="r">Lãi gộp</th></tr><tr>' +
      cot
        .filter(x => x[1])
        .map(x => '<th class="r">' + ten62(x[0]) + '</th>')
        .join('') +
      '</tr></thead><tbody>' +
      (R.concat(co ? [t.chua] : [])
        .map(r => hang(r, cot))
        .join('') ||
        '<tr><td colspan="' + (cot.length + 2) + '" class="trong35">Kỳ này chưa có phát sinh theo đơn. Đổi kỳ ở thanh trên.</td></tr>') +
      '</tbody><tfoot><tr class="tot"><td>Tổng cộng</td>' +
      cot
        .map(x => x[2](T))
        .concat(T.lai)
        .map(v => '<td class="r nw">' + F(v) + '</td>')
        .join('') +
      '</tr></tfoot></table></div></div>' +
      '<p class="small ' +
      (lech.length ? 'canh38' : 'muted') +
      '">' +
      (lech.length
        ? 'Chưa khớp Sổ cái: ' + lech.map(x => x.ten + ' lệch ' + f(x.lech)).join(', ') + '.'
        : 'Tổng cộng khớp Sổ cái TK 154 và TK 632.') +
      (T.cc || t.rows.some(r => r.cc) ? ' Chi phí gồm phần ghi trực tiếp và phần chi phí chung được chia.' : '') +
      (an || o().het
        ? ' <button class="lk" data-a="het38">' +
          (o().het ? 'Ẩn đơn không có phát sinh' : 'Hiện ' + an + ' đơn không có phát sinh trong kỳ') +
          '</button>'
        : '') +
      '</p>'
    );
  };

  /* ================= MỘT ĐƠN ================= */
  const buocDon = r => {
    const oB = (t, v, p, n, x) =>
        '<button class="b38' +
        (x ? ' on' : '') +
        '" data-a="nhom38"' +
        dt('n', n) +
        '><span>' +
        t +
        '</span><b>' +
        F(v) +
        '</b><small>' +
        p +
        '</small></button>',
      cp = r.cp + r.cc;
    return (
      '<div class="luong38">' +
      oB('Chi phí trong kỳ', cp, 'trực tiếp ' + F(r.cp) + ', chung được chia ' + F(r.cc), 'cp') +
      oB('Dở dang 154', r.cuoi, 'đầu kỳ ' + F(r.dau), 'kc') +
      oB('Thành phẩm 155', r.nk, 'nhập kho trong kỳ', 'nk') +
      oB('Giá vốn 632', r.giaVon, r.gt ? 'ghi thẳng ' + F(r.gt) : 'chuyển từ 154', r.gv ? 'gv' : 'gt') +
      oB('Doanh thu 511', r.dt, 'lãi gộp ' + F(r.lai), 'dt') +
      '</div>'
    );
  };
  const motDon = dh => {
    const [a, b] = ky(),
      r = CP.so(a, b).rows.find(x => x.dh === dh),
      q = (r && r.o) || {},
      kh = S().partners.find(p => p.code === q.kh),
      hd = num(q.gtHD);
    if (!r) return { h1: 'Đơn ' + dh, than: '<div class="notice">Không tìm thấy đơn ' + E(dh) + ' trong danh mục.</div>' };
    const G1 = CP.dong(dh, a, b),
      v = CP.viec(r, b),
      cho = CP.chua(a, b).filter(x => x.g && x.g.dh === dh && !x.khoa),
      ids = new Set(G1.flatMap(g => g.ds.map(x => KT.vdk(x.l.ct, x.l.date)))),
      giay = KT.hs.ds().filter(t => t.tt !== 'huy' && (ids.has(t.ct) || (q.hd && t.so === q.hd)));
    const tt = [
      ['Loại', tenLoai(q.loai)],
      ['Khách hàng', kh ? kh.name : q.kh],
      ['Hợp đồng', q.hd],
      ['Giá trị hợp đồng', hd ? f(hd) + (r.dt ? ', đã ghi doanh thu ' + Math.round((r.dt / hd) * 100) + '%' : '') : ''],
      ['Bắt đầu', D.fmt(q.bd)],
      ['Dự kiến xong', D.fmt(q.dk)],
      ['Hoàn thành', D.fmt(q.ht)],
      ['Tình trạng', r.tt],
    ].filter(x => x[1]);
    const bang = G1.map(g => {
      const mo = o().nhom === g.k || g.ds.length <= 40,
        D1 = mo ? g.ds : g.ds.slice(0, 40);
      return (
        '<tr class="sub" id="n38' +
        g.k +
        '"><td colspan="5">' +
        E(g.ten) +
        '</td><td class="r nw">' +
        F(g.v) +
        '</td><td></td></tr>' +
        D1.map(
          ({ l, v: t, kh: k }) =>
            '<tr><td class="nw">' +
            D.fmt(l.date) +
            '</td><td class="nw">' +
            nutCT(l) +
            '</td><td>' +
            E(l.dg) +
            '</td><td>' +
            E(tk(l.no)) +
            '</td><td>' +
            E(tk(l.co)) +
            '</td><td class="r nw">' +
            f(t) +
            '</td><td class="nw">' +
            (g.k === 'cp' && !l.tag && k
              ? '<button class="lk" data-a="bo38"' + dt('id', l.id) + '>Bỏ khỏi đơn</button>'
              : l.tag
                ? '<span class="muted small">tự ghi</span>'
                : '') +
            '</td></tr>',
        ).join('') +
        (D1.length < g.ds.length
          ? '<tr><td colspan="7"><button class="lk" data-a="nhom38"' + dt('n', g.k) + '>Xem đủ ' + g.ds.length + ' dòng</button></td></tr>'
          : '')
      );
    }).join('');
    return {
      h1: 'Đơn ' + dh,
      sub: r.ten,
      nut: nut('don38sua', 'Sửa đơn', dt('dh', dh)) + nut('the38', 'Thẻ tính giá thành', dt('dh', dh)),
      than:
        '<div class="tt38">' +
        tt.map(x => '<div><span>' + x[0] + '</span><b>' + E(x[1]) + '</b></div>').join('') +
        '</div>' +
        buocDon(r) +
        v
          .map(
            x =>
              '<div class="notice ' +
              (x[0] === 'canh' ? 'warn' : '') +
              ' row"><span style="flex:1">' +
              E(x[1]) +
              '</span>' +
              (x[2] ? nut(x[3], x[2], dt('dh', dh)) : '') +
              '</div>',
          )
          .join('') +
        (cho.length
          ? '<div class="notice row"><span style="flex:1">Có ' +
            cho.length +
            ' dòng chi phí có thể thuộc đơn này: ' +
            cho
              .slice(0, 2)
              .map(x => E(x.l.ct + ' ' + x.l.dg.slice(0, 40)))
              .join('; ') +
            '</span>' +
            nut('tab38', 'Xem và gắn', ' data-k="chua"') +
            '</div>'
          : '') +
        (bang
          ? '<div class="card flat"><div class="tw"><table class="t"><thead><tr><th>Ngày</th><th>Chứng từ</th><th>Diễn giải</th><th>Nợ</th><th>Có</th><th class="r">Số tiền</th><th></th></tr></thead><tbody>' +
            bang +
            '</tbody></table></div></div>'
          : '<p class="muted">Kỳ này đơn chưa có phát sinh. Đổi kỳ ở thanh trên để xem kỳ khác.</p>') +
        (giay.length
          ? '<h2 class="t25">Giấy tờ của đơn</h2><div class="ds25">' +
            giay
              .slice(0, 30)
              .map(
                t =>
                  '<button class="h25" data-a="hsmo"' +
                  dt('id', t.id) +
                  '><span>' +
                  E((t.so ? t.so + ' ' : '') + t.ten) +
                  '</span><small>' +
                  D.fmt(t.lap) +
                  ' · ' +
                  E(KT.hs.TT[t.tt][0]) +
                  '</small></button>',
              )
              .join('') +
            '</div>'
          : ''),
    };
  };

  /* ================= CHƯA RÕ ĐƠN ================= */
  const CHUNG = '#chung',
    luaChon = () =>
      [
        ['', 'Chọn đơn…'],
        [CHUNG, 'Chi phí chung, chia cho các đơn'],
      ].concat(
        S().orders.map(q => [q.code, q.code + ' ' + q.name]),
        [['#moi', 'Tạo đơn mới…']],
      );
  const dangChon = x => {
      const c = o().chon[x.l.id];
      return c != null ? c : x.g ? x.g.dh || CHUNG : '';
    },
    dangTick = x => {
      const t = o().tick[x.l.id];
      return !x.khoa && !!dangChon(x) && (t != null ? t : !!(x.g && (x.g.chac || !x.g.dh)));
    };
  const dsChua = () => {
    const [a, b] = ky();
    return CP.chua(a, b).sort((x, y) => x.ro - y.ro || (x.l.date < y.l.date ? -1 : 1));
  };
  const tabChua = () => {
    const L = dsChua(),
      D1 = L.slice(0, 200),
      n = D1.filter(dangTick).length,
      lc = luaChon();
    if (!L.length) return '<div class="notice ok">Mọi dòng chi phí sản xuất trong kỳ đã có đơn, hoặc đã xác nhận là chi phí chung.</div>';
    return (
      '<p class="muted">Phần mềm đọc mã đơn, số hợp đồng, tên khách trên chứng từ để gợi ý. Dòng có căn cứ rõ được đánh dấu sẵn; dòng chỉ suy đoán thì bạn chọn.</p><div class="hang35"><button class="btn pri" data-a="gan38"' +
      (n ? '' : ' disabled') +
      '>Gắn ' +
      n +
      ' dòng đã chọn</button><button class="btn" data-a="don38sua">Tạo đơn mới</button></div><div class="card flat"><div class="tw"><table class="t"><thead><tr><th><input type="checkbox" data-c="all38" aria-label="Chọn tất cả"' +
      (n && n === D1.filter(x => !x.khoa && dangChon(x)).length ? ' checked' : '') +
      '></th><th>Ngày</th><th>Chứng từ</th><th>Diễn giải</th><th>TK</th><th class="r">Số tiền</th><th>Thuộc đơn</th></tr></thead><tbody>' +
      D1.map(x => {
        const l = x.l,
          v = dangChon(x);
        return (
          '<tr><td><input type="checkbox" data-c="tick38"' +
          dt('id', l.id) +
          (dangTick(x) ? ' checked' : '') +
          (x.khoa || !v ? ' disabled' : '') +
          ' aria-label="Chọn ' +
          E(l.ct) +
          '"></td><td class="nw">' +
          D.fmt(l.date) +
          '</td><td class="nw">' +
          nutCT(l) +
          '</td><td>' +
          E(l.dg) +
          '</td><td class="nw">' +
          E(tk(l.no)) +
          '</td><td class="r nw">' +
          f(l.amt) +
          '</td><td>' +
          (x.khoa
            ? '<span class="muted">Kỳ đã khóa</span>'
            : '<select data-c="chon38"' +
              dt('id', l.id) +
              ' aria-label="Đơn của ' +
              E(l.ct) +
              '">' +
              oChon(lc, v) +
              '</select>' +
              (x.g ? '<div class="small muted">Vì ' + E(x.g.vi) + '</div>' : '')) +
          '</td></tr>'
        );
      }).join('') +
      '</tbody></table></div></div>' +
      (L.length > 200 ? '<p class="muted">Đang hiện 200 trong ' + L.length + ' dòng, gắn xong các dòng này thì hiện tiếp.</p>' : '')
    );
  };
  UI.chg.tick38 = el => {
    o().tick[el.dataset.id] = el.checked;
    UI.render();
  };
  UI.chg.all38 = el => {
    dsChua()
      .slice(0, 200)
      .forEach(x => {
        o().tick[x.l.id] = el.checked;
      });
    UI.render();
  };
  UI.chg.chon38 = el => {
    const id = el.dataset.id;
    if (el.value === '#moi') {
      UI.render();
      moDon('', id);
      return;
    }
    o().chon[id] = el.value;
    o().tick[id] = !!el.value;
    UI.render();
  };
  UI.act.gan38 = () => {
    const m = new Map();
    dsChua()
      .slice(0, 200)
      .filter(dangTick)
      .forEach(x => {
        const c = dangChon(x);
        (m.get(c) || m.set(c, []).get(c)).push(x.l.id);
      });
    if (!m.size) return;
    KT.snapshot();
    let n = 0;
    m.forEach((ids, c) => {
      n += CP.gan(ids, c === CHUNG ? '' : c);
    });
    Object.assign(o(), { tick: {}, chon: {} });
    KT.logAct('Gắn đơn cho ' + n + ' dòng chi phí', n, true);
    UI.render();
    UI.toast('Đã gắn ' + n + ' dòng. Bút toán giá thành đã ghi được tính lại.');
  };
  UI.act.bo38 = el => lam(() => CP.go([el.dataset.id]));

  /* ================= KHOẢN NÀO ĐƯỢC ĐỂ QUA THÁNG SAU ================= */
  const QUA41 =
    '<details class="card cap38"><summary>Khoản nào được để qua tháng sau</summary><div class="tw"><table class="t"><thead><tr><th>Ví dụ quay dựng tháng 1, nghiệm thu tháng 2</th><th>Ngày ghi</th><th>Qua tháng sau</th></tr></thead><tbody>' +
    [
      ['Nợ 622 / Có 334: tính lương ê-kíp tháng 1', '31/01', 'Không. Lương của tháng nào ghi tháng đó.'],
      ['Nợ 154 / Có 622: đưa vào dở dang của đơn', '31/01', 'Không. 621, 622, 627 phải hết số dư cuối kỳ tính giá thành.'],
      ['Nợ 334 / Có 112: trả lương', '05/02', '<b>Được.</b> Cuối tháng 1 còn dư Có 334.'],
      ['Nợ 632 / Có 154: nghiệm thu, xuất hóa đơn', '20/02', '<b>Được.</b> Cuối tháng 1 còn dư Nợ 154, qua năm sau cũng được.'],
    ]
      .map(r => '<tr><td>' + r[0] + '</td><td class="nw">' + r[1] + '</td><td>' + r[2] + '</td></tr>')
      .join('') +
    '</tbody></table></div><p class="muted small" style="padding:0 14px 10px">Công ty chọn tính giá thành theo quý (Bút toán tự động, ô “Giá thành 154 tính theo”) thì 622 của tháng 1 để đến ngày cuối quý mới chuyển cũng đúng.</p></details>';

  /* ================= GHI THẲNG VÀO 632 ================= */
  const tab632 = () => {
    const [a, b] = ky(),
      L = CP.thang632(a, b).sort((x, y) => !!x.ld - !!y.ld),
      ld = o().ld || {};
    const bang3 =
      '<details class="card cap38"' +
      (L.length ? '' : ' open') +
      '><summary>Khi nào được ghi thẳng vào 632</summary><div class="tw"><table class="t"><thead><tr><th>Bút toán</th><th>Khi nào đúng</th><th>Giấy tờ cần có</th></tr></thead><tbody><tr><td class="nw">Nợ 154 / Có ' +
      (tt133() ? '152, 334, 331' : '621, 622, 627') +
      '</td><td><b>Đường đi bình thường.</b> Chi phí của từng đơn gom vào dở dang; xong thì Nợ 155 hoặc Nợ 632 / Có 154.</td><td>Bảng tính giá thành</td></tr>' +
      CP.LYDO.map(
        x =>
          '<tr><td class="nw">Nợ 632 / Có ' +
          {
            vuot: tt133() ? '152, 334' : '621, 622',
            codinh: tt133() ? '214, 331' : '627',
            thang: '112, 331',
            phu: '112, 331',
            bds: '112, 331, 214',
          }[x[0]] +
          '</td><td><b>' +
          E(x[1]) +
          '.</b> ' +
          E(x[4]) +
          '</td><td>' +
          x[3].map(t => E(t.replace(/^\*/, ''))).join('; ') +
          '</td></tr>',
      ).join('') +
      '</tbody></table></div></details>' +
      (tt133() ? '' : QUA41);
    if (!L.length) return '<div class="notice ok">Kỳ này không có dòng nào ghi thẳng Nợ 632 mà bỏ qua 154, 155, 156.</div>' + bang3;
    return (
      '<p class="muted">Mỗi dòng cần một lý do để giải trình được, kèm đúng giấy tờ. Không có lý do thì chọn cách sửa.</p><div class="card flat"><div class="tw"><table class="t"><thead><tr><th>Ngày</th><th>Chứng từ</th><th>Diễn giải</th><th>Nợ / Có</th><th class="r">Số tiền</th><th>Đơn</th><th>Lý do hoặc cách sửa</th></tr></thead><tbody>' +
      L.slice(0, 200)
        .map(x => {
          const l = x.l,
            X = CP.LYDO.find(y => y[0] === x.ld),
            v = ld[l.id] != null ? ld[l.id] : x.ld || x.g,
            moi = CP.LYDO.find(y => y[0] === v);
          return (
            '<tr><td class="nw">' +
            D.fmt(l.date) +
            '</td><td class="nw">' +
            nutCT(l) +
            '</td><td>' +
            E(l.dg) +
            '</td><td class="nw">' +
            E(tk(l.no) + ' / ' + tk(l.co)) +
            '</td><td class="r nw">' +
            f(l.amt) +
            '</td><td class="nw">' +
            (l.dh ? '<button class="lk" data-a="don38"' + dt('dh', l.dh) + '>' + E(l.dh) + '</button>' : '') +
            '</td><td>' +
            (x.khoa
              ? E(X ? X[1] : 'Kỳ đã khóa')
              : '<select data-c="ld38"' +
                dt('id', l.id) +
                ' aria-label="Lý do của ' +
                E(l.ct) +
                '">' +
                oChon([['', 'Chọn…']].concat(CP.cach632(l)), v) +
                '</select> ' +
                (x.ld && x.ld === v
                  ? '<span class="pill ok">Đã ghi lý do</span> ' + nut('giay38', 'Giấy tờ', dt('id', l.id))
                  : nut('xu38', /^\d/.test(v) ? 'Sửa bút toán' : 'Ghi lý do', dt('id', l.id) + (v ? '' : ' disabled'), 'pri')) +
                (moi
                  ? '<div class="small muted">' +
                    E(moi[4]) +
                    ' Cần: ' +
                    E(
                      moi[3]
                        .filter(t => t[0] === '*')
                        .map(t => t.slice(1).toLowerCase())
                        .join(', '),
                    ) +
                    '.</div>'
                  : '')) +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table></div></div>' +
      bang3
    );
  };
  UI.chg.ld38 = el => {
    (o().ld = o().ld || {})[el.dataset.id] = el.value;
    UI.render();
  };
  UI.act.xu38 = el => {
    const id = el.dataset.id,
      x = CP.thang632(...ky()).find(y => y.l.id === id),
      v = (o().ld || {})[id] != null ? o().ld[id] : x.ld || x.g;
    let loi = '';
    lam(() => {
      loi = CP.xu632(id, v);
    });
    delete (o().ld || {})[id];
    if (loi) UI.toast(loi);
    else UI.toast(/^\d/.test(v) ? 'Đã sửa bút toán' : 'Đã ghi lý do. Bấm Giấy tờ để xem cần kèm gì.');
  };
  UI.act.giay38 = el => {
    const j = S().journal.find(x => x.id === el.dataset.id);
    if (!j) return;
    UI.act.chkgo({ dataset: { id: j.id, ct: j.ct } });
    UI.act.ps35mo({ dataset: { i: S().journal.indexOf(j) } });
  };

  /* ================= CHIA CHI PHÍ CHUNG ================= */
  const tabChia = () => {
    const [a, b] = ky(),
      cach = S().company.chiaChung || 'tt',
      out = [],
      tay = (S().soql || {}).tyLeDon || {},
      L = KT.compute(),
      daXet = new Set();
    if (L.first)
      for (let m = (a > L.first ? a : L.first).slice(0, 7); m <= (b < L.last ? b : L.last).slice(0, 7); m = D.addMonths(m, 1)) {
        const k = KT.auto.kySX(m);
        if (daXet.has(k.key)) continue;
        daXet.add(k.key);
        const t = KT.auto.trucTiep(k.key),
          v = Object.values(t.un).reduce((x, y) => x + y, 0);
        if (v > 0.5)
          out.push({
            m: k.cuoi,
            ten: k.ten,
            v,
            un: t.un,
            c: t.direct.size ? KT.auto.tyLe(k.key, t.direct) : null,
            khoa: (S().lockedUntil || '') >= k.to,
          });
      }
    const bang = x => {
      const gom = CP.KHOAN.filter(h => x.un[h[0]] > 0.5)
        .map(h => h[1].toLowerCase() + ' ' + f(x.un[h[0]]))
        .join(', ');
      return (
        '<div class="card"><h2>' +
        x.ten[0].toUpperCase() +
        x.ten.slice(1) +
        ': ' +
        f(x.v) +
        ' chưa gắn đơn</h2><p class="muted small">Gồm ' +
        E(gom) +
        '. ' +
        (!x.c
          ? 'Kỳ này không đơn nào có chi phí trực tiếp nên không chia: công ty dịch vụ, thương mại chuyển hết vào giá vốn trong kỳ; sản xuất, xây lắp giữ ở 154.'
          : 'Chia theo ' + E(x.c.ten) + (x.c.k !== cach ? ' vì cách đang chọn chưa có số trong kỳ này' : '') + '.') +
        '</p>' +
        (x.c
          ? '<table class="t"><thead><tr><th>Đơn</th><th class="r">Tỷ lệ</th><th class="r">Được chia</th></tr></thead><tbody>' +
            [...x.c.w]
              .map(
                ([d, w]) =>
                  '<tr><td>' +
                  E(d ? d + ' ' + ((S().orders.find(q => q.code === d) || {}).name || '') : 'Thành phẩm không theo đơn') +
                  '</td><td class="r">' +
                  (cach === 'tay' && !x.khoa
                    ? '<input class="num" size="8" inputmode="decimal" data-c="tay38"' +
                      dt('m', x.m) +
                      dt('dh', d) +
                      ' value="' +
                      E((tay[x.m] || {})[d] || '') +
                      '" aria-label="Tỷ lệ của ' +
                      E(d || 'thành phẩm không theo đơn') +
                      '"> '
                    : '') +
                  (w * 100).toFixed(1).replace('.', ',') +
                  '%' +
                  '</td><td class="r nw">' +
                  f(x.v * w) +
                  '</td></tr>',
              )
              .join('') +
            '</tbody></table>'
          : '') +
        '</div>'
      );
    };
    return (
      '<div class="card"><label class="f">Chia chi phí chung theo<select data-c="chia38">' +
      oChon(KT.auto.CHIA, cach) +
      '</select></label><p class="muted small">Chi phí chung là khấu hao, điện, thuê xưởng, lương quản lý xưởng và những dòng dùng cho nhiều đơn. Chọn một cách và dùng đều cho cả năm; đổi cách thì các tháng chưa khóa được tính lại. Chọn “tỷ lệ tự nhập” thì ghi số giờ máy, số công hoặc phần trăm của từng đơn.</p></div>' +
      (out.map(bang).join('') || '<div class="notice">Kỳ này không có chi phí chung cần chia.</div>')
    );
  };
  UI.chg.chia38 = el =>
    lam(() => {
      S().company.chiaChung = el.value;
    });
  UI.chg.tay38 = el =>
    lam(() => {
      const q = (S().soql = S().soql || {}),
        t = (q.tyLeDon = q.tyLeDon || {}),
        m = (t[el.dataset.m] = t[el.dataset.m] || {}),
        v = num(el.value.replace('%', ''));
      if (v > 0) m[el.dataset.dh] = v;
      else delete m[el.dataset.dh];
    });

  /* ================= MÀN HÌNH ================= */
  UI.route('don', 'Chi phí theo đơn', 'Sổ sách & báo cáo', true, () => {
    const q = o(),
      [a, b] = ky();
    if (q.dh) {
      const x = motDon(q.dh);
      return (
        '<div class="ph"><div><h1>' +
        E(x.h1) +
        '</h1>' +
        (x.sub ? '<div class="sub">' + E(x.sub) + '</div>' : '') +
        '</div><span class="sp"></span>' +
        (x.nut || '') +
        '</div><button class="lk" data-a="don38" data-dh="">‹ Tất cả các đơn</button>' +
        x.than
      );
    }
    const n = CP.canGan(a, b).length,
      m = CP.thang632(a, b).filter(x => !x.ld && !x.khoa).length,
      T = [
        ['don', 'Các đơn'],
        ['chua', 'Chưa rõ đơn', n],
        ['632', 'Ghi thẳng vào 632', m],
        ['chia', 'Chia chi phí chung'],
      ];
    return (
      '<div class="ph"><div><h1>Chi phí theo đơn</h1><div class="sub">Mỗi khoản 621, 622, 627, 154, 632 thuộc đơn nào, còn dở dang bao nhiêu, lãi hay lỗ. Bấm số tiền để xem từng dòng sổ.</div></div><span class="sp"></span>' +
      nut('don38sua', '+ Đơn mới') +
      nut('in38', 'In, tải Excel') +
      '</div><div class="tabs">' +
      T.map(
        x =>
          '<button data-a="tab38" data-k="' +
          x[0] +
          '" class="' +
          (q.tab === x[0] ? 'on' : '') +
          '">' +
          x[1] +
          (x[2] ? ' <span class="pill warn">' + x[2] + '</span>' : '') +
          '</button>',
      ).join('') +
      '</div>' +
      ({ chua: tabChua, 632: tab632, chia: tabChia }[q.tab] || tabDon)()
    );
  });
  UI.routes.don.tuDau = () => {
    o().dh = '';
  }; // mở từ menu thì vào danh sách đơn
  const moDonHang = () => (UI.at === 'don' ? UI.render() : UI.go('don', { don: o() }));
  UI.act.tab38 = el => {
    UI.sub.don = Object.assign(o(), { tab: el.dataset.k, dh: '' });
    moDonHang();
  };
  UI.act.don38 = el => {
    UI.closeModal();
    Object.assign(o(), { dh: el.dataset.dh || '', nhom: el.dataset.n || '' });
    if (!el.dataset.dh && el.dataset.n) o().tab = 'chua';
    moDonHang();
    toiNhom();
  };
  const toiNhom = () => {
    const pg = $('#page'),
      e = o().dh && o().nhom && $('#n38' + o().nhom);
    if (e) e.scrollIntoView({ block: 'center' });
    else if (pg && o().dh) pg.scrollTop = 0;
  };
  UI.act.nhom38 = el => {
    o().nhom = el.dataset.n;
    UI.render();
    toiNhom();
  };
  UI.act.het38 = () => {
    o().het = !o().het;
    UI.render();
  };
  UI.act.mo38chua = () => {
    UI.act.tab38({ dataset: { k: 'chua' } });
  };
  UI.act.mo38tudong = () => UI.go('tudong');
  UI.act.the38 = el => {
    UI.cur = CP.the(el.dataset.dh, ...ky());
    UI.act.printrep();
  };
  UI.act.in38 = () => {
    UI.cur = KT.rep.cpDon(...ky());
    UI.act.printrep();
  };

  /* ================= THÊM, SỬA ĐƠN ================= */
  /** gan: dòng chi phí đang chờ gắn vào đơn vừa tạo */
  const moDon = (dh, gan) => {
    const q = S().orders.find(x => x.code === dh) || { loai: { SX: 'SX', XL: 'XD', DV: 'DV' }[S().company.loaiHinh] || 'DV' },
      moi = !S().orders.includes(q),
      i = (k, t, v, x) =>
        '<label class="f">' + t + '<input id="d38' + k + '" value="' + E(v == null ? '' : v) + '"' + (x || '') + '></label>';
    UI.modal(
      moi ? 'Đơn mới' : 'Sửa đơn ' + dh,
      '<div class="form">' +
        '<label class="f">Loại<select id="d38loai"' +
        (moi && !dh ? ' data-c="loai38"' : '') +
        '>' +
        oChon(LOAI, q.loai) +
        '</select></label>' +
        i('code', 'Mã đơn', dh || CP.maMoi(q.loai), moi ? '' : ' disabled') +
        '<label class="f w2">Tên đơn hàng, công trình, hợp đồng<input id="d38name" value="' +
        E(q.name || '') +
        '"></label><label class="f">Khách hàng<select id="d38kh">' +
        oChon(
          [['', 'Chưa rõ']].concat(
            S()
              .partners.filter(p => p.type === 'KH' || p.code === q.kh)
              .map(p => [p.code, p.name]),
          ),
          q.kh || '',
        ) +
        '</select></label>' +
        i('hd', 'Số hợp đồng', q.hd) +
        i('gtHD', 'Giá trị hợp đồng', num(q.gtHD) ? f(q.gtHD) : '', ' inputmode="numeric" class="num"') +
        ['bd:Ngày bắt đầu', 'dk:Dự kiến xong', 'ht:Ngày hoàn thành, nghiệm thu']
          .map(t => i(t.slice(0, 2), t.slice(3), D.fmt(q[t.slice(0, 2)]), ' placeholder="dd/mm/yyyy"'))
          .join('') +
        '</div><p class="muted small">Dịch vụ, công trình: có ngày hoàn thành thì chi phí ở 154 tự chuyển sang giá vốn 632. Sản xuất: chuyển khi nhập kho thành phẩm.</p>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="luu38"' +
        dt('dh', moi ? '' : dh) +
        dt('gan', gan || '') +
        '>Lưu đơn</button>',
    );
  };
  UI.act.don38sua = el => moDon(el.dataset.dh || '');
  UI.chg.loai38 = el => {
    $('#d38code').value = CP.maMoi(el.value);
  };
  UI.act.luu38 = el => {
    const g = k => $('#d38' + k).value.trim(),
      ma = el.dataset.dh || g('code'),
      ng = {};
    if (!ma || !g('name')) {
      UI.toast('Cần có mã và tên đơn');
      return;
    }
    if (!el.dataset.dh && S().orders.some(x => x.code === ma)) {
      UI.toast('Mã ' + ma + ' đã có');
      return;
    }
    for (const k of ['bd', 'dk', 'ht']) {
      ng[k] = g(k) ? D.parse(g(k)) : '';
      if (g(k) && !ng[k]) {
        UI.toast('Ngày “' + g(k) + '” chưa đúng');
        return;
      }
    }
    if (ng.bd && ng.ht && ng.ht < ng.bd) {
      UI.toast('Ngày hoàn thành trước ngày bắt đầu');
      return;
    }
    Object.assign(ng, { name: g('name'), loai: g('loai'), kh: g('kh'), hd: g('hd'), gtHD: num(g('gtHD')) });
    UI.closeModal();
    lam(() => {
      let q = S().orders.find(x => x.code === ma);
      if (!q) S().orders.push((q = { code: ma }));
      Object.assign(q, ng);
      if (el.dataset.gan) {
        o().chon[el.dataset.gan] = ma;
        o().tick[el.dataset.gan] = true;
      }
    });
    UI.toast('Đã lưu đơn ' + ma);
  };

  /* ================= LIÊN KẾT TỪ SỔ SANG ĐƠN VÀ NGƯỢC LẠI ================= */
  /** khối “thuộc đơn nào” trong ngăn bên phải Sổ PS */
  UI.don38Cua = j => {
    const l = KT.compute().lines.find(x => x.id === j.id),
      x = l && CP.loai(l);
    if (!x || !/^(cp|kc|nk|gv|gt|vuot|giam|dt)$/.test(x.k) || (!l.dh && !S().orders.length)) return '';
    if (l.dh)
      return (
        '<div class="don38n">Đơn: <button class="lk" data-a="don38"' +
        dt('dh', l.dh) +
        dt('n', x.k) +
        '><b>' +
        E(l.dh) +
        '</b> ' +
        E((S().orders.find(q => q.code === l.dh) || {}).name || '') +
        '</button></div>'
      );
    if (x.k !== 'cp' || l.tag) return '';
    if (j.chung)
      return '<div class="don38n">Chi phí chung, chia cho các đơn. <button class="lk" data-a="tab38" data-k="chia">Xem cách chia</button></div>';
    const g = CP.doan(l);
    return (
      '<div class="don38n canh">Chưa rõ thuộc đơn nào. ' +
      (g && g.dh ? nut('gan38n', 'Gắn ' + E(g.dh), dt('id', l.id) + dt('dh', g.dh) + ' title="Vì ' + E(g.vi) + '"', 'pri') + ' ' : '') +
      nut('gan38n', 'Là chi phí chung', dt('id', l.id) + dt('dh', '')) +
      ' ' +
      nut('tab38', 'Chọn đơn khác', ' data-k="chua"') +
      '</div>'
    );
  };
  UI.act.gan38n = el => {
    KT.snapshot();
    const n = CP.gan([el.dataset.id], el.dataset.dh);
    UI.render();
    UI.toast(n ? (el.dataset.dh ? 'Đã gắn vào ' + el.dataset.dh : 'Đã ghi là chi phí chung') : 'Dòng này nằm trong kỳ đã khóa');
  };
  /* sổ cái, nhật ký, sổ chi phí: số chứng từ mở Sổ PS, dòng thuộc đơn có mã đơn để bấm sang. Chỉ gắn trên màn hình, bản in giữ nguyên mẫu */
  UI.sauVe.push(() => {
    const r = UI.cur,
      b = r && r.cols && /^(sach|soql)$/.test(UI.at) && $('#page .rep-h + .tw table.t');
    if (!b) return;
    const ct = r.cols.findIndex(c => c.k === 'ct'),
      dg = r.cols.findIndex(c => c.k === 'dg'),
      dh = r.cols.findIndex(c => c.k === 'dh'),
      dong = b.tBodies[0].rows,
      I =
        dg >= 0
          ? new Map(
              KT.compute()
                .lines.filter(l => l.dh)
                .map(l => [l.id, l.dh]),
            )
          : null,
      bt = (a, t, d) => {
        const e = document.createElement('button');
        e.className = 'lk';
        e.dataset.a = a;
        e.textContent = t;
        Object.assign(e.dataset, d);
        return e;
      };
    r.rows.forEach((x, i) => {
      const tr = dong[i];
      if (!tr) return;
      if (ct >= 0 && x.ct && tr.cells[ct])
        tr.cells[ct].replaceChildren(x.id ? bt('chkgo', x.ct, { id: x.id, ct: x.ct }) : bt('ctups', x.ct, { k: x.ct }));
      if (dh >= 0 && x.dh && tr.cells[dh]) tr.cells[dh].replaceChildren(bt('don38', x.dh, { dh: x.dh }));
      else if (I && x.id && I.has(x.id)) tr.cells[dg].append(' ', bt('don38', I.get(x.id), { dh: I.get(x.id) }));
    });
  });
  {
    const r = UI.routes.dm_dh,
      g = r && r.fn;
    if (g)
      r.fn = function () {
        return (
          g.apply(this, arguments) +
          '<div class="card row"><div style="flex:1"><b>Chi phí theo đơn</b><p class="muted small">Xem mỗi đơn đã tốn gì, còn dở dang bao nhiêu, lãi hay lỗ.</p></div><button class="btn" data-a="don38" data-dh="">Mở sổ theo đơn</button></div>'
        );
      };
  }
})(window);
